'use strict';
const form=by('settings'),frame=by('frame'),ctx=frame.getContext('2d');
const fields=['site','type','title','spot','direction','peak','zoom','precision','ax','ay','cut','x','y','lat','lon'];
for(const m of missions)by('site').add(new Option(m.name,m.id));
for(const [i,t] of Object.keys(events).entries())by('type').add(new Option(['Pełnia','Słońce','Meteor','Zorza','Błyskawica','Tęcza','Zaćmienie','Samolot'][i],t));
by('site').value='ostrow';
let token=0,scene,imageData='',backdrop=null,testing=false,started,pose,render,raf,time,drag,map,marker;
const message=text=>by('feedback').textContent=text;
function settings(){
 return Object.fromEntries(fields.map(key=>[key,by(key).value]))
}
function reset(){
 testing=false;cancelAnimationFrame(raf);drag=null;
 by('lens').disabled=by('snap').disabled=true;by('try').textContent='Testuj'
}
function pin(){
 const ll=[+by('lat').value,+by('lon').value];
 if(map){map.setView(ll,15);marker.setLatLng(ll)}
}
function siteCoordinates(){
 const m=missions.find(q=>q.id===by('site').value);
 by('lat').value=m.lat;by('lon').value=m.lon;pin()
}
function repaint(){
 const {m,v}=scene;
 render=buildScene(m,v,pose,frame.width,frame.height);
}
function display(t){
 const {m,v}=scene;
 time=t;render(ctx,t,v);
 const x=frame.width*m.x,y=frame.height*m.y;
 ctx.strokeStyle='#ffda47';ctx.lineWidth=2;ctx.strokeRect(x-19,y-19,38,38);
 ctx.fillStyle='#ffda47';ctx.fillRect(x-2,y-2,4,4);
 if(testing){
  if(t>=90){reset();message('Koniec czasu · 0 pkt');return}
  raf=requestAnimationFrame(now=>display((now-started)/1000))
 }
}
async function preview(){
 reset();message('');scene=null;by('try').disabled=true;
 const id=++token;
 if(!fields.every(key=>by(key).value.trim()&&by(key).checkValidity())){message('Sprawdź zakresy i wypełnij pola.');return}
 const d=settings(),site=missions.find(q=>q.id===d.site);
 try{
  const area=site.area||await fetch('assets/terrain/'+site.id+'.json').then(r=>r.json());
  await prepareSky(d.type);
  if(id!==token)return;
  const m=projectQuest(d,backdrop);
  const v=area.views[m.spot];
  scene={m,v};pose=idealPose(m,v,frame.width,frame.height);
  const t=m.peak*passAt(m,v,0,v).length;
  by('caption').textContent=d.title;
  by('info').textContent=site.name+' · '+formatZoom(m.zoom)+' · '+t.toFixed(2)+' s · tolerancja '+d.precision+'%';
  repaint();display(t);by('try').disabled=false;
  if(backdrop){
   const src=by('source'),s=src.getContext('2d');
   src.hidden=false;src.height=src.width*backdrop.height/backdrop.width;
   s.drawImage(backdrop,0,0,src.width,src.height);s.strokeStyle='#ffda47';s.lineWidth=3;
   s.strokeRect(src.width*m.ax-7,src.height*m.ay-7,14,14)
  }
 }catch{message('Nie udało się otworzyć sceny. Wybierz inne miejsce.')}
}
by('photo').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 if(file.size>4000000){message('Wybierz plik do 4 MB.');return}
 const reader=new FileReader();
 reader.onload=async()=>{
  try{
   backdrop=await photo(reader.result);imageData=reader.result;
   by('cut').value=file.type==='image/png'?0:50;preview()
  }catch{message('Użyj zdjęcia JPG lub PNG do 24 Mpx.')}
 };
 reader.onerror=()=>message('Nie udało się odczytać zdjęcia.');reader.readAsDataURL(file)
};
by('clear').onclick=()=>{backdrop=null;imageData='';by('photo').value='';by('source').hidden=true;preview()};
by('openMap').onclick=()=>{
 if(!map){
  by('map').hidden=false;map=L.map('map');marker=L.marker([0,0],{icon:L.divIcon({html:'●'})}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
  map.on('click',e=>{marker.setLatLng(e.latlng);by('lat').value=e.latlng.lat.toFixed(6);by('lon').value=e.latlng.lng.toFixed(6)})
 }
 pin()
};
by('project').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>5700000)throw Error();
  const data=JSON.parse(await file.text());
  if(data.version!==1)throw Error();
  for(const key of fields){
   const el=by(key).cloneNode(true),v=data.config[key];
   if(typeof v!=='string'||v.length>60||!v.trim())throw Error();
   el.value=v;if(el.value!==v||!el.checkValidity())throw Error()
  }
  projectQuest(data.config,null);
  backdrop=await photo(data.photo);imageData=data.photo||'';by('source').hidden=!backdrop;
  for(const key of fields)by(key).value=data.config[key];
  pin();preview()
 }catch{message('Nieprawidłowy projekt. Wybierz plik z edytora.')}
};
form.onsubmit=e=>{
 e.preventDefault();if(!scene)return;
 const data=JSON.stringify({version:1,config:settings(),photo:imageData});
 const link=document.createElement('a');link.download='sky-'+scene.m.id+'.json';link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
 message('Projekt zawiera wybrane zdjęcie i współrzędne. Udostępniaj tylko własne materiały.')
};
for(const key of fields)by(key).oninput=()=>{if(key==='site')siteCoordinates();preview()};
function mark(e,x,y){
 const b=e.currentTarget.getBoundingClientRect();
 for(const [key,n] of [[x,(e.clientX-b.left)/b.width],[y,(e.clientY-b.top)/b.height]]){
  const el=by(key);el.value=clamp(Math.round(n*100),+el.min,+el.max)
 }
 preview()
}
by('source').onclick=e=>mark(e,'ax','ay');
frame.onpointerdown=e=>{
 if(!testing){mark(e,'x','y');return}
 frame.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,...pose}
};
frame.onlostpointercapture=()=>drag=null;
frame.onpointermove=e=>{
 if(!drag||!testing)return;
 const unit=geometry(scene.m,scene.v,pose,frame.clientWidth,frame.clientHeight).unit;
 pose.yaw=drag.yaw-(e.clientX-drag.x)/unit;pose.pitch=drag.pitch+(e.clientY-drag.y)/unit;repaint()
};
by('lens').oninput=e=>{pose.zoom=+e.target.value;repaint()};
by('try').onclick=()=>{
 if(testing){preview();return}
 const {m,v}=scene;testing=true;pose=poseAt(m,v);by('lens').value=pose.zoom;
 by('lens').disabled=by('snap').disabled=false;by('try').textContent='Wróć do wzoru';
 message('Masz 90 sekund.');repaint();started=performance.now();display(0)
};
by('snap').onclick=()=>{
 const {m,v}=scene,s=sceneScore(m,v,v,time,pose,frame.width,frame.height);
 reset();message(s.points+' / 10 000 pkt · '+(s.failed||medal(s.points)||'Spróbuj ponownie'))
};
siteCoordinates();preview();
