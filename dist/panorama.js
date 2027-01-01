'use strict';
// A still photograph has its own coordinates and its own licence. It never replaces
// the station used to score a shot. The near-field route is independent from the game.
const scouting={
 ostrow:["Ostrów_Tumski_we_Wrocławiu_po_zmroku,_widok_z_bulwaru_Xawerego_Dunikowskiego.jpg", "Aneta Pawska", "by-sa/4.0"],
 grunwald:["Most_Grunwaldzki_-_Panorama.jpg", "Wacki4", "by-sa/3.0/pl"],
 tower:["BreslauSkyTower.jpg", "Assolut", "by-sa/3.0"],
 hala:["Wrocław_-_Hala_Stulecia_&_Iglica_(5).jpg", "Fred Romero from Paris, France", "by/2.0"],
 rynek:["Old_Town_Hall_in_Wrocław,_September_2022_07.jpg", "Szczecinolog", "by-sa/4.0"],
 uni:["Wroclaw_Uniwersytet_Wroclawski_przed_switem.jpg", "Jar.ciurus", "by-sa/3.0/pl"],
 redzin:["Most-Redzinski-z-mostu-Milenijnego.jpg", "Jg44.89", "by-sa/3.0"],
 pergola:["Wrocławska_fontanna_Piotr_Walczak2.jpg", "Piotr Walczak & Konradr", "by-sa/3.0"],
 sleza:['Ślęża_-_widok_z_Wieżycy.jpg','Adam Dziura','by-sa/3.0'],
 kilimanjaro:['Amboseli_National_Park_and_Mt._Kilimanjaro.jpg','Ninaras','by/4.0'],
 kirkjufell:['Iconic_View_of_Iceland_-_Kirkjufell.jpg','Bernd Thaller','by/2.0'],
 rainier:['Mount_Rainier_sits_high_above_Sunrise_Road_(49ef7c64-0045-473b-9a0d-2c669f8d9ed6).JPEG','NPS Photo',''],
 "warszawa":["Warszawa_panorama.jpg", "Robert Parma", "by-sa/3.0"],
 "trzy-korony":["20200606_Widok_z_Trzech_Koron_na_Tatry_1245_0220.jpg", "Jakub Hałun", "by-sa/4.0"],
 "torun":["Toruń,_Stare_Miasto_z_Kępy_Bazarowej_nocą.jpg", "1bumer", "by-sa/3.0"],
 "szczeliniec":["Widok_ze_Szczelińca_Wielkiego_na_Góry_Stołowe_i_ich_otulinę.jpg", "Janusz Krzeszowski", "by/3.0"],
 "gdansk":["Gdańsk,_Motława_w_dali_Żuraw_-_panoramio.jpg", "Jacek Nowak", "by-sa/3.0"],
 "solina":["Poland_Lake_Solina_view_from_dam.jpg", "Wojo overkill", "by-sa/4.0"],
 "ogrodzieniec":["Podzamcze,_zamek_Ogrodzieniec.jpg", "1bumer", "by-sa/4.0"],
 "mikolajki":["Mikołajki.jpg", "Lesnydzban", "by-sa/4.0"],
 "opole":["Kanał_Młynówka_i_Opolska_Wenecja.jpg", "SuperGlob", "by/3.0"],
 "lodz":["Manufaktura,_Łódź,_Polska_-_panoramio.jpg", "Mietek Ł", "by-sa/3.0"],
 "szczecin":["Szczecin,_Wały_Chrobrego_nocą_-_panoramio.jpg", "7alaskan", "by-sa/3.0"],
 "poznan":["Ostrów_Tumski_w_Poznaniu.jpg", "Strumyczek", "by-sa/4.0"],
 "cisowa":["Góra_Cisowa,_Suwalski_Park_Krajobrazowy.jpg", "Agnieszka Witkowska", "by/3.0"],
 "checiny":["Checiny_Castle.jpg", "Maczekg", "by-sa/4.0"],
 "gorzow":["Widok_z_Warty_na_panorame_Gorzowa.JPG", "P. Nisiewicz", "by-sa/4.0"],
 "kazimierz":["Widok_na_Kazimierz_Dolny_nad_Wisłą_-_panoramio.jpg", "w kuszak", "by-sa/3.0"],
 "orlowo":["Klif_Orłowski_z_boku_od_mola_2021-03-28.jpg", "Maciej Nux", "by-sa/4.0"],
 "krakow":["Widok_na_Kraków_z_Kopca_Krakusa,_20230411_1438_3407.jpg", "Jakub Hałun", "by-sa/4.0"],
 "gubalowka":["Autumn_Sunset_in_Tatra_Mountains.jpg", "Radek Kucharski", "by/4.0"],
 "pacholek":["Oliwa_Pachołek_-_panoramio.jpg", "Vilk V", "by-sa/3.0"],
 "dziewicza-gora":["Dziewicza_Góra_20180720_165936_(ubt).jpg", "Tomasz Sienicki (tsca)", "by/4.0"],
 "czolpino":["Wydma_Czołpińska,_widok_z_latarni_morskiej_Czołpino_-_sierpień_2017.jpg", "Koefbac", "by-sa/4.0"],
 "sokolica":["Sokolica_-_Widok_na_Trzy_Korony_i_Tatry_-_panoramio.jpg", "Mariusz Rzepkowski", "by-sa/3.0"],
 "lutowiska":["Punkt_widokowy_w_Lutowiskach.jpg", "Gorofil", "by-sa/4.0"],
};
const localPhotos={
 matterhorn:[{src:'alps.webp',name:'Nad Gornergratem',author:'Daniel Reust',year:2023,cc:'BY-SA 4.0',ref:'Gornergrat_360_Grad_Panorama.jpg',lat:45.982194,lon:7.782254,u:.30781,yaw:266,pitch:6,sub:'Widok z powietrza · 3 600 m n.p.m.'}],
 everest:[{src:'kala.jpg',name:'Kala Patthar',author:'Thomas Fuhrmann / snowmanstudios.de',year:2013,cc:'BY-SA 3.0',ref:'Sagarmatha_National_Park-Gorak_Shep_to_Pheriche_2013-05-06_08-10-23-2013-05-06_08-11-08.jpg',lat:27.995663,lon:86.8286,u:.7131,yaw:95,pitch:8},
 {src:'gokyo.webp',name:'Gokyo Ri',author:'Niaxilin',year:2025,cc:'BY-SA 4.0',ref:'Gokyo_Ri_Panorama_with_Lakes.jpg',u:.5497,yaw:83,pitch:5,sub:'Widok ze szczytu Gokyo Ri'}],
 teide:[{src:'caldera.webp',name:'Las Cañadas',author:'giggel',year:2014,cc:'BY 3.0',ref:'Teneriffa_%E2%80%93_360%C2%B0_Panorama_-_Caldera_de_Las_Ca%C3%B1adas_mit_Pico_del_Teide_-_panoramio.jpg',lat:28.251467,lon:-16.624456,u:.872,yaw:319,pitch:5}],
 fuji:[
 ['05c18e0d-8393-4696-8460-ef7ea682a6d2',35.4185172,138.8413638,189],
 ['3b0353e4-ce2e-47c3-9c99-2a526acee76c',35.4196548,138.8415003,186],
 ['81256433-0578-4eda-9af8-e1dc34d30609',35.420799,138.8415549,182],
 ['91ce6b98-453c-442c-9b6d-0d02c28332e2',35.4219461,138.8415271,179],
 ['fc3b4161-4bc0-4a3d-ad1d-a8acac724876',35.4230888,138.8414186,176]
 ].map(([px,lat,lon,yaw],i)=>({src:'fuji'+i+'.webp',name:'Droga w okolicy Fudżi',author:'Irvin Chen',year:2026,cc:'BY-SA 4.0',px,lat,lon,yaw,u:.5,pitch:-3}))
};
const ground=(()=>{
 // Reviewed snapshot of api.panoramax.xyz/api/instances. Keep img-src in sync.
 const photoHosts=new Set(`gastein.panoramax.at nl.panoramax.xyz osm-lens.vee.network pano.kasik-gis.eu
pano.locus.sbs pano.mahdi.cz panorama.osm-fulda.de panoramax-ulm.jjbaur.de
panoramax.basi.re panoramax.bikespaceproject.ca panoramax.burakonder.net panoramax.foxel.org
panoramax.grabier.fr panoramax.horatio.us panoramax.ign.fr panoramax.libre.net.ar
panoramax.mapcomplete.org panoramax.multimob.be panoramax.multimodall.com panoramax.ocarroeletrico.com
panoramax.openstreetmap.es panoramax.openstreetmap.fr panoramax.openstreetmap.nl panoramax.osm-hr.org
panoramax.osm.be panoramax.osm.tw panoramax.serenedeluge.se panoramax.vee.network
panoramax.veloroute.hamburg p1.geovisio.hillview.cz seespider.net www.panoramax.wales`.split(/\s+/));
 const wrap=by('pano'),cache=new Map();
 let yaw=0,pitch=0,zoomAmount=0,photo=false,foreign=false,index=0,routeStart=0,external=[],frame=0,seq=0;
 let preview,canvas,paint,sceneData,img=null,controls=null,hand=null,busy=false,repaintTimer=0;
 const spot=()=>localPhotos[chosen().id]||[],setRoute=(arr,start=0)=>{external=arr;routeStart=start};
 const route=()=>foreign?external:spot();
 const mountpoint=()=>({src:'assets/vistas/'+chosen().id+'-'+spotIndex+'.webp',name:view().name,yaw:view().bearing,u:view().bearing/360,pitch:view().angle*.62});
 const prefetched=src=>{
  if(cache.has(src))return cache.get(src);
  // Decode the local WebP off the animation path, before its first texture upload.
  let decoded;
  if(src.startsWith('assets/')&&window.createImageBitmap){
   decoded=fetch(src).then(r=>r.blob()).then(blob=>createImageBitmap(blob)).then(bitmap=>{
    const surface=buffer(bitmap.width,bitmap.height);
    surface.getContext('2d',{alpha:false}).drawImage(bitmap,0,0);
    bitmap.close();
    return surface
   }).catch(()=>loadImg(src))
  }else{
   const el=new Image();el.crossOrigin='anonymous';el.decoding='async';el.referrerPolicy='no-referrer';el.src=src;
   decoded=el.decode().then(()=>el)
  }
  const item=decoded.catch(e=>{cache.delete(src);throw e});
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  cache.set(src,item);return item
 };
 function photoUrl(data){
   return data.ref?'https://commons.wikimedia.org/wiki/File:'+data.ref:'https://panoramax.xyz/#pic='+data.px
 }
 function licenceURL(d){
  return d.cc==='Etalab 2.0'?'https://alliance.numerique.gouv.fr/licence-ouverte-open-licence/':'https://creativecommons.org/licenses/'+d.cc.toLowerCase().replace(' ','/')+'/'
 }
 function byline(d){
  return '<a rel="noopener noreferrer" target="_blank" href="'+photoUrl(d)+'">© '+safe(d.author)+' · '+safe(String(d.year))+(d.px?' · Panoramax':' · Wikimedia Commons')+'</a> · <a target="_blank" rel="noopener noreferrer" href="'+licenceURL(d)+'">'+(d.cc.startsWith('BY')?'CC ':'')+safe(d.cc)+'</a>'
 }
 function localURL(p){return 'assets/real/'+p.src}
 function distance(d,v){
  if(!Number.isFinite(d.lat)||!v)return '';
  const meters=L.latLng(v.lat,v.lon).distanceTo([d.lat,d.lon]);
  return (meters>950?(meters/1000).toFixed(1).replace('.',',')+' km':Math.round(meters)+' m')+' od punktu '+letters[spotIndex]
 }
 async function search(center,signal){
   const b=center.toBounds(1150);
   const endpoint='https://api.panoramax.xyz/api/search?bbox='+b.toBBoxString()+'&limit=30&filter=field_of_view%3D360';
   const r=await fetch(endpoint,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!r.ok)throw Error('catalog');
   const {features}=await r.json();
   if(!Array.isArray(features))return [];
   const supported={'CC-BY-SA-4.0':'BY-SA 4.0','CC-BY-SA-3.0':'BY-SA 3.0','CC-BY-4.0':'BY 4.0','etalab-2.0':'Etalab 2.0'};
   const points=[];
   for(const f of features.slice(0,30)){
    if(f?.geometry?.type!=='Point'||!Array.isArray(f.geometry.coordinates))continue;
    const p=f.properties??{},src=f.assets?.sd?.href;
    if(typeof src!=='string'||typeof f.id!=='string'||!/^[-a-f0-9]{36}$/.test(f.id))continue;
    let url;
    try{url=new URL(src)}catch{continue}
    if(url.protocol!=='https:'||url.port||url.username||url.password||!photoHosts.has(url.hostname))continue;
    if(p['pers:interior_orientation']?.field_of_view!==360||!Object.hasOwn(supported,p.license))continue;
    // Reject photospheres cropped on the left or right, even when the camera is reported as 360°.
    const crop=p['pers:interior_orientation'].visible_area;
    if(crop&&(crop[0]>0||crop[2]>0))continue;
    const [lon,lat]=f.geometry.coordinates;
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)continue;
    const distance=center.distanceTo([lat,lon]);
    if(distance>600||points.some(q=>L.latLng(q.lat,q.lon).distanceTo([lat,lon])<5))continue;
    const author=p['geovisio:producer']||p.exif?.['Exif.Image.Artist'];if(typeof author!=='string'||!author.trim()||author.length>250)continue;
    const yaw=Number(p['view:azimuth'])||0;
    if(!Number.isFinite(yaw)||Math.abs(yaw)>360)continue;
    points.push({name:'Panoramax',lat,lon,distance,u:.5,yaw,pitch:0,px:f.id,src:url.href,cc:supported[p.license],author,year:String(p.datetime).slice(0,4)})
   }
   points.sort((a,b)=>a.distance-b.distance);
   // Order nearby images as a short path, starting with the closest one.
   const out=points.length?[points.shift()]:[];
   while(points.length){
    const last=out.at(-1),loc=L.latLng(last.lat,last.lon);
    points.sort((a,b)=>loc.distanceTo([a.lat,a.lon])-loc.distanceTo([b.lat,b.lon]));
    out.push(points.shift())
   }
   return out
 }
 function makeRenderer(c){
  let gl;
  try{gl=c.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'})}catch{}
  if(!gl)return cpuRenderer(c);
  const prog=gl.createProgram();
  function attach(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(prog,s)
  }
  attach(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=p;gl_Position=vec4(p,0.,1.);}');
  attach(gl.FRAGMENT_SHADER,`precision highp float;
   varying vec2 uv; uniform vec4 lens; uniform vec2 center; uniform sampler2D tex;
   void main(){
    vec2 p=uv*lens.xy;
    float z=lens.w-p.y*lens.z;
    float y=lens.z+p.y*lens.w;
    float longitude=atan(p.x,z)*.15915494309;
    float latitude=atan(y,length(vec2(p.x,z)))*.15915494309;
    vec2 coord=vec2(fract(center.x+longitude),clamp(.5-latitude*center.y,.001,.999));
    gl_FragColor=vec4(texture2D(tex,coord).rgb,1.);
   }`);
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('link');
  gl.useProgram(prog);const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  for(let n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE);
  for(let n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.LINEAR);
  const a=gl.getAttribLocation(prog,'p'),lens=gl.getUniformLocation(prog,'lens'),center=gl.getUniformLocation(prog,'center');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
  let prev=null;
  return (im,w,h,tx,ty,u,p)=>{
   if(im!==prev){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);prev=im}
   gl.viewport(0,0,w,h);gl.uniform4f(lens,tx,ty,Math.sin(p),Math.cos(p));gl.uniform2f(center,u,im.width/im.height);gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
 // Canvas fallback is also perspective-correct. A coarse angular mesh is sampled
 // during a gesture, followed by a full-resolution pass when the view settles.
 function cpuRenderer(c){
  const g=c.getContext('2d',{alpha:false});
  // Bilinear sampling for the final still, with wrap at the 360° seam.
  function mix(a,b,x){
   const rb=0xFF00FF,g=0x00FF00;
   return (0xff000000|((((a&rb)*(256-x)+(b&rb)*x)>>>8)&rb)|((((a&g)*(256-x)+(b&g)*x)>>>8)&g))
  }
  let prev,source;
  return (im,w,h,tx,ty,u,p,full)=>{
   if(im!==prev){
    const b=buffer(im.width,im.height),s=b.getContext('2d');s.drawImage(im,0,0);
    source=new Uint32Array(s.getImageData(0,0,im.width,im.height).data.buffer);prev=im
   }
   const frame=g.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer),a=Math.sin(p),b=Math.cos(p),W=im.width,H=im.height;
   for(let j=0;j<h;j++){
    const y=ty*(1-2*(j+.5)/h),z=b-y*a,v=a+y*b;
    for(let i=0;i<w;i+=8){
     const x=tx*(2*(i+.5)/w-1),q=x+16*tx/w;
     let lon=Math.atan2(x,z),lat=Math.atan2(v,Math.sqrt(x*x+z*z)),dlon=ang((Math.atan2(q,z)-lon)/rad)*rad/8,dlat=(Math.atan2(v,Math.sqrt(q*q+z*z))-lat)/8;
     for(let k=0;k<8&&i+k<w;k++){
       const sx=(u+lon/(2*Math.PI)+4)%1*W,sy=clamp(H*.5-lat*W/(2*Math.PI),0,H-1);
       const cx=sx|0,cy=sy|0,pos=cy*W+cx;
       if(full){
        const next=cx===W-1?pos-cx:pos+1,dy=cy<H-1?W:0,dx=(sx-cx)*256|0;
        pixels[j*w+i+k]=mix(mix(source[pos],source[next],dx),mix(source[pos+dy],source[next+dy],dx),(sy-cy)*256|0)
       }else pixels[j*w+i+k]=source[pos];
       lon+=dlon;lat+=dlat
     }
    }
   }
   g.putImageData(frame,0,0)
  }
 }
 let low=false,scaleRadians=0;
 const magnification=()=>Math.round(100*2**(Math.max(0,zoomAmount)*.39))/100;
 function fov(){
   const span=img?360*img.height/img.width:126;
   const ratio=innerWidth/innerHeight;
   const vertical=Math.min(span*.958,ratio>1?Math.max(31,Math.min(69,92/ratio)):87);
   return clamp(vertical*2**(-zoomAmount*.39),Math.min(12,vertical*.38),Math.min(104,span*.96))
 }
 function draw(full=false){
  frame=0;if(!img||wrap.hidden)return;
  const span=360*img.height/img.width,vertical=fov(),pmax=Math.max(0,span/2-vertical/2-.2);
  pitch=clamp(pitch,-pmax,pmax);yaw=(yaw%360+360)%360;
  let d=Math.min(devicePixelRatio||1.0,(full?2048:low?750:1152)/Math.max(innerWidth,innerHeight));
  const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const ty=Math.tan(vertical*rad/2),tx=ty*w/h;scaleRadians=2*ty/innerHeight;
  paint(img,w,h,tx,ty,sceneData.u+(yaw-sceneData.yaw)/360,pitch*rad,full);
  by('bearingValue').textContent=String(Math.round(yaw)%360).padStart(3,'0')+'°';
  by('compassPointer').style.transform='rotate('+(-yaw)+'deg)';
  by('fovRead').textContent=formatZoom(magnification());
  if(!full){clearTimeout(repaintTimer);repaintTimer=setTimeout(()=>draw(true),175)}
 }
 function invalidate(){if(!frame)frame=requestAnimationFrame(()=>draw())}
 function orient(){
  if(!sceneData)return;yaw=sceneData.yaw;pitch=sceneData.pitch;invalidate()
 }
 function bind(){
  canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||travel.pinching)return;
   canvas.setPointerCapture(e.pointerId);hand={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch}
  });
  canvas.onpointermove=e=>{
   if(!hand||hand.id!==e.pointerId||travel.pinching)return;
   const gain=scaleRadians/rad;
   yaw=hand.yaw-(e.clientX-hand.x)*gain;pitch=hand.pitch+(e.clientY-hand.y)*gain;invalidate()
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>hand=null;
  canvas.ondblclick=()=>travel.step(1.3);
  canvas.onwebglcontextlost=e=>{e.preventDefault();useFallback();invalidate()};
 }
 function useFallback(){
   const b=canvas.cloneNode(false);canvas.replaceWith(b);canvas=b;low=true;paint=cpuRenderer(canvas);bind()
 }
 function init(){
   if(canvas)return;
   wrap.innerHTML='<canvas id="panoCanvas" aria-label="Panorama, przeciągnij widok lub użyj klawiszy kierunkowych"></canvas><div id="panoUi"></div><div id="panoMessage" role="status"></div>';
   canvas=by('panoCanvas');controls=by('panoUi');bind();
   try{paint=makeRenderer(canvas);low=!canvas.getContext('webgl')}catch{useFallback()}
 }
 // Create the second WebGL context before the first descent.
 if(window.requestIdleCallback)requestIdleCallback(init);
 else setTimeout(init,350);
 function showNotice(message){by('panoMessage').textContent=message;by('panoMessage').hidden=!message}
 const round=(act,ic,name)=>actionButton(act,ic,'','round','aria-label="'+name+'" title="'+name+'"');
 function ui(){
  const data=sceneData,real=photo||foreign,v=foreign?null:view();
  const eyebrow=real?'Zdjęcie 360°':'Panorama 360° · symulacja';
  let location=foreign?data.lat.toFixed(5)+'°, '+data.lon.toFixed(5)+'°':photo?[data.sub,distance(data,v)].filter(Boolean).join(' · '):chosen().name+' · '+txtDistance(v)+' od celu';
  let tabs=!foreign&&route().length?'<div class="panoTabs">'+['Teren','Zdjęcia 360°'].map((t,i)=>'<button data-act="panoTab" data-index="'+i+'" aria-pressed="'+(photo===!!i)+'">'+t+'</button>').join('')+'</div>':'';
  let stations=!real?'<div class="stationRow">'+terrain().views.map((v,i)=>'<button class="station" data-act="point" data-index="'+i+'" aria-label="Stanowisko '+letters[i]+' · '+v.name+'" aria-pressed="'+(i===spotIndex)+'">'+letters[i]+'</button>').join('')+'</div>':'';
  let steps=real&&route().length>1?'<div class="stationRow">'+round('earlier','ChevronLeft','Poprzednie zdjęcie')+'<b>'+(index+1)+' / '+route().length+'</b>'+round('later','ChevronRight','Następne zdjęcie')+'</div>':'';
  const frame=photo&&!foreign?atlas.findIndex(a=>a.panorama&&localPhotos[a.id][0].src===data.src):-1;
  const credit=real?byline(data):chosen().area?'Ilustracja · stanowisko wirtualne':'<a href="assets/terrain/credits.txt" target="_blank" rel="noopener">Rzeźba terenu · Mapzen Terrain Tiles</a>';
  controls.innerHTML=`<div class="panoHead">${actionButton('above','Map','Mapa','secondary small')}
   <div class="panoTitle"><div class="eyebrow">${eyebrow}</div><h2>${safe(data.name)}</h2><p>${safe(location)}</p></div>
   <div class="panoNorth"><span id="compassPointer">${icon('Compass')}</span><b id="bearingValue"></b></div></div>
   <div class="panoRail">${round('face','LocateFixed','Przywróć kierunek')}<div class="rocker">${round('closer','Plus','Przybliż panoramę')}${round('further','Minus','Oddal panoramę')}</div><b id="fovRead"></b></div>
   <div class="panoDock">${tabs}${stations}${steps}${frame<0?'':actionButton('frame','BookImage','Atlas','secondary small',indexAttr(frame))}${!foreign?actionButton('begin','Camera','Graj z punktu '+letters[spotIndex],'primary') :actionButton('above','Map','Wróć do mapy','secondary')}</div>
   <div class="panoCredit">${credit}</div>
   <div class="panoHelp">${icon('Move')} Przeciągnij, by się rozejrzeć</div>`;
  if(steps){
   controls.querySelector('[data-act=earlier]').disabled=index===0;
   controls.querySelector('[data-act=later]').disabled=index===route().length-1
  }
  if(!real&&route().length)controls.querySelector('[data-index="1"][data-act="panoTab"]').title='Zobacz prawdziwe zdjęcia w okolicy'
 }
 async function change(reset=false,keep=false){
  if(wrap.hidden)return;
  if(reset){index=0;photo=false}
  const real=photo||foreign,data=real?route()[index]:mountpoint();if(!data)return;
  const n=++seq;busy=true;clearTimeout(repaintTimer);
  const old=img;
  if(!img)showNotice('Otwieram panoramę…');
  if(old)canvas.classList.add('changing');
  if(!real&&chosen().area)data.u=.5;
  sceneData=data;ui();
  try{
   if(!real&&chosen().area){
    await prepareSky(chosen().type);
    if(n!==seq||wrap.hidden)return
   }
   const next=!real&&chosen().area?illustration(chosen(),view()):await prefetched(foreign?data.src:real?localURL(data):data.src);
   if(n!==seq||wrap.hidden)return;
   img=next;if(!keep||!old){yaw=data.yaw;pitch=data.pitch}
   showNotice('');draw();canvas.classList.remove('changing');
  }catch{
   if(n!==seq)return;
   canvas.classList.remove('changing');
   if(photo&&!foreign){photo=false;toast('Zdjęcie jest niedostępne. Pokazuję teren.');return change()}
   img=null;showNotice('Nie udało się otworzyć panoramy. Wróć do mapy lub wybierz inny punkt.')
  }finally{if(n===seq)busy=false}
 }
 function prefer(usePhoto=false){
  if(worldList)return;
  photo=!!usePhoto&&spot().length>0;index=photo&&chosen().id==='everest'&&spotIndex===2?1:0
 }
 function illustration(m,v){
  if(preview?.m!==m||preview.v!==v)preview={m,v,image:scenePreview(m,v)};
  return preview.image
 }
 async function prepare(wantPhoto){
  if(worldList)return;
  const m=chosen(),v=view();
  if(m.area){
   await prepareSky(m.type);
   if(wrap.hidden&&scene==='planner'&&!worldList&&chosen()===m&&view()===v)illustration(m,v);
   return
  }
  prefer(wantPhoto);
  const src=photo?localURL(spot()[index]):mountpoint().src;
  await prefetched(src)
 }
 function show(world){
   sendUmami('panorama');
   init();foreign=world;wrap.hidden=false;wrap.inert=false;
   if(world){index=routeStart;photo=true}
   document.body.classList.add('at-ground');change()
 }
 function hide(){
   if(!wrap.hidden){seq++;wrap.hidden=true;img=null;hand=null;busy=false;document.body.classList.remove('at-ground');by('planner').inert=false}
   foreign=photo=false;index=0;cancelAnimationFrame(frame);frame=0;clearTimeout(repaintTimer)
 }
 function zoom(amount,blend){
   zoomAmount=amount;wrap.style.opacity=blend.toFixed(3);
   wrap.style.setProperty('--drop',String(1-blend));
   wrap.style.pointerEvents=blend>.6?'auto':'none';if(!busy)invalidate()
 }
 function move(step){
   if(!(photo||foreign))return choosePoint((spotIndex+step+3)%3);
   const j=clamp(index+step,0,route().length-1);if(index===j)return;
   index=j;change(false,foreign||chosen().id==='fuji')
 }
 wrap.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');if(!btn)return;
  switch(btn.dataset.act){
   case 'panoTab':prefer(+btn.dataset.index===1);change();break;
   case 'earlier':move(-1);break;
   case 'later':move(1);break;
   case 'face':orient();break;
   case 'above':travel.up();break
  }
 });
 window.addEventListener('resize',()=>{if(!wrap.hidden)invalidate()});
 document.addEventListener('keydown',e=>{
  if(wrap.hidden||by('dialog').open)return;
  if(e.key.startsWith('Arrow')){
   e.preventDefault();yaw+=({ArrowRight:6,ArrowLeft:-6}[e.key]||0);pitch+=({ArrowUp:4,ArrowDown:-4}[e.key]||0);invalidate()
  }else if(e.key.toLowerCase()==='w')move(1);
  else if(e.key.toLowerCase()==='s')move(-1)
 });
 return {byline,get magnification(){return wrap.hidden?1:magnification()},get opened(){return !wrap.hidden},get viewpoint(){return foreign?sceneData:null},show,hide,change,prepare,zoom,search,setRoute,prefer}
})();
