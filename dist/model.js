'use strict';

// Shared game model. No browser APIs are needed to check the scoring rules.

const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),ang=(n)=>((n+5400+180)%360)-180;

const missions=[
 ['sleza','Ślęża','Polska','Pełnia nad','Ślężą','Uchwyć pełnię Księżyca tuż nad szczytem Ślęży, zanim zniknie za linią lasu.','moon',0,50.86407,16.70744,'Europe/Warsaw'],
 ['kirkjufell','Kirkjufell','Islandia','Taniec','zorzy','Uchwyć najjaśniejszą falę zorzy dokładnie nad szczytem Kirkjufell.','aurora',1,64.94104,-23.30569,'Atlantic/Reykjavik'],
 ['matterhorn','Matterhorn','Szwajcaria','Złoty','Matterhorn','Złap ostatni rozbłysk Słońca na samym czubku alpejskiej piramidy.','sun',1,45.9764,7.6586,'Europe/Zurich'],
 ['fuji','Fudżi','Japonia','Perła','Fudżi','Ustaw tarczę Księżyca dokładnie nad kraterem japońskiego wulkanu.','moon',0,35.36063,138.72736,'Asia/Tokyo'],
 ['teide','Teide','Hiszpania','Meteory','nad Teide','Złap jasną głowę meteoru tuż nad wulkanem na Teneryfie. Liczy się refleks!','meteor',2,28.27238,-16.64246,'Atlantic/Canary'],
 ['rainier','Mount Rainier','USA','Ostatni','promień','Uchwyć tarczę zachodzącego Słońca na krawędzi ośnieżonego wulkanu.','sun',1,46.85231,-121.76032,'America/Los_Angeles'],
 ['kilimanjaro','Kilimandżaro','Tanzania','Afrykańska','pełnia','Uchwyć wschodzący Księżyc tuż nad najwyższym szczytem Afryki.','moon',1,-3.07643,37.35425,'Africa/Dar_es_Salaam'],
 ['everest','Mount Everest','Nepal','Dach','świata','Wypatrz właściwy szczyt Himalajów i złap nad nim przelatujący meteor.','meteor',2,27.98826,86.92515,'Asia/Kathmandu']
].map(([id,name,country,line,line2,text,type,level,lat,lon,tz],i)=>({id,name,country,line,line2,text,type,level,lat,lon,tz,i,icon:({moon:'Moon',aurora:'Waves',sun:'Sun',meteor:'Sparkles'})[type],difficulty:['Łatwa','Średnia','Trudna'][level]}));

// One reference direction per prepared sky event. The photographer must find a matching line of sight.
const ideal=[0,2,1,1,2,0,1,0];

const zoomTarget=[1.6,1.3,1.8,1.6,1.4,1.7,1.4,1.5],baseFov=[10,28,21,21,24,24,19,30];
for(const m of missions)Object.assign(m,{key:m.id,spot:ideal[m.i],zoom:zoomTarget[m.i],x:.5,y:.5,peak:.5});

const challenges=[
 ['Trójpodział','na Ślęży','Złap pełnię nad wieżą. Ustaw szczyt na lewej linii trójpodziału.',1,1.8,1/3,.55,{precision:.065}],
 ['Kurtyna','światła','Zostaw dwie trzecie kadru na zorzę. Szczyt musi trafić na dolną linię.',0,1,.5,2/3,{precision:.06}],
 ['Sekunda','złota','Złap błysk na prawej linii trójpodziału. Masz pół sekundy na zdjęcie.',2,2,2/3,.54,{window:.25,peak:.38}],
 ['Superpełnia','Fudżi','Wypełnij kadr tarczą Księżyca. Użyj teleobiektywu od 2,3× do 2,5×.',0,2.4,.5,.61,{zoomRange:.1}],
 ['Ślad na','niebie','Zmieść w kadrze cały ogon meteoru. Zostaw miejsce po lewej stronie.',1,1.2,.66,.65,{tail:true}],
 ['Zielona','noc','Złap zorzę nad Rainier. W szerokim kadrze użyj zoomu od 0,7× do 0,9×.',2,.8,.39,.61,{type:'aurora',icon:'Waves',zoomRange:.1}],
 ['Wschód','pełni','Złap wschodzącą pełnię po prawej. Traf w szczyt z dokładnością do 4% kadru.',2,1.9,.65,.58,{precision:.04,peak:.65}],
 ['Bez','prowadzenia','Złap meteor nad Everestem bez znacznika szczytu i podpowiedzi. Celuj w najwyższy punkt.',1,1.6,.5,.6,{blind:true}]
].map(([line,line2,text,spot,zoom,x,y,rules],i)=>({...missions[i],key:missions[i].id+'-pro',pro:true,line,line2,text,spot,zoom,x,y,level:2,difficulty:'Trudna',...rules}));
// Reference coordinates describe landmarks. Stations are virtual camera positions.
const events={moon:['Moon','moon'],sun:['Sun','sun'],meteor:['Sparkles','meteor'],aurora:['Waves','aurora'],
 bolt:['Zap','meteor'],rainbow:['SunMoon','aurora'],eclipse:['SunMoon','sun'],plane:['Navigation','moon']};
const locations=[
 ['ostrow','Ostrów Tumski',51.1141,17.0467,29,400,'wieże katedry','Pełnia|między wieżami','moon','Błysk|nad Odrą','bolt','Lot nad|katedrą','plane'],
 ['grunwald','Most Grunwaldzki',51.1098,17.0532,113,320,'portal mostu','Złota|brama','sun','Łuk nad|mostem','rainbow','Nocny|przelot','meteor'],
 ['tower','Sky Tower',51.0945,17.0194,197,1350,'dach wieżowca','Perła|na dachu','moon','Na kursie|wieży','plane','Piorunochron|miasta','bolt'],
 ['hala','Hala Stulecia',51.1074,17.0753,84,310,'czubek Iglicy','Złota|Iglica','sun','Nad kopułą|Hali','meteor','Korona|Iglicy','eclipse'],
 ['rynek','Ratusz',51.10965,17.032,275,95,'wieżę Ratusza','Pełnia|na Rynku','moon','Burza|nad Rynkiem','bolt','Kolory|kamienic','rainbow'],
 ['uni','Uniwersytet',51.1142,17.0339,171,270,'Wieżę Matematyczną','Złote|odbicie','sun','Perła|nad uczelnią','moon','Przelot|o zmroku','plane'],
 ['redzin','Most Rędziński',51.163,16.963,324,820,'szczyt pylonu','Deszcz|iskier','meteor','Elektryczne|liny','bolt','Cień nad|mostem','eclipse'],
 ['pergola','Pergola',51.1084,17.0789,31,135,'środek fontanny','Wodny|pryzmat','rainbow','Złota|fontanna','sun','Nocny|spektakl','meteor'],
 ['beacon','Latarnia',54.833,18.336,69,410,'latarnię','Światło|Rozewia','moon','Front nad|Bałtykiem','bolt','Na północ','plane','Rozewie','Europe/Warsaw'],
 ['dunes','Giza',29.9792,31.1342,253,1250,'wierzchołek piramidy','Piasek|i ogień','sun','Zaćmienie|nad Gizą','eclipse','Gwiazda|faraona','meteor','Egipt','Africa/Cairo'],
 ['arch','Łuk skalny',38.7436,-109.4993,66,165,'środek łuku','Pustynny|łuk','sun','Kolory|Utah','rainbow','Kosmiczne|okno','moon','USA','America/Denver'],
 ['wind','Wiatraki',51.883,4.633,303,385,'środek wirnika','Żagle|na wietrze','sun','Między|skrzydłami','plane','Przed|burzą','bolt','Holandia','Europe/Amsterdam']
];
const summitFinals=[
 ['Burza|nad lasem','bolt'],['Polarny|przelot','plane'],['Cień|Matterhornu','eclipse'],['Po deszczu|nad Fudżi','rainbow'],
 ['Nad kalderą','plane'],['Burza|nad lodem','bolt'],['Pierścień|Kibo','eclipse'],['Tęcza|Himalajów','rainbow']
];
const instructions={
 moon:'Uchwyć pełnię nad celem.',sun:'Złap Słońce tuż nad celem.',meteor:'Złap głowę meteoru nad celem.',
 bolt:'Złap wyładowanie w chwili błysku. Masz 0,7 s.',rainbow:'Uchwyć łuk tęczy. Zostaw szeroki kadr, zoom 0,9–1,1×.',
 eclipse:'Złap pełny pierścień zaćmienia. Masz sekundę.',plane:'Uchwyć samolot na tle pełni. Masz 0,6 s.'
};
function makeQuest(site,slot,title,type){
 const [line,line2='']=title.split('|'),[icon]=events[type];
 const spot=(site.i+slot)%3,zoom=type==='rainbow'?1:type==='plane'?1.7:slot===0?1.4:1.6;
 const rules={bolt:{window:.35},rainbow:{zoomRange:.1},eclipse:{window:.5},plane:{window:.3}}[type]||{};
 const pair=site.id==='ostrow'&&type==='moon';
 const subject=site.subject||'szczyt';
 return {...site,key:site.id+(['','-pro','-final'][slot]),slot,pro:slot>0,icon,type,spot,zoom,line,line2,
  text:pair?'Wstaw pełnię między iglice katedry. Krzyżyk ustaw tuż nad dachem nawy.':instructions[type]+' Ustaw na krzyżyku '+subject+'.',
  difficulty:['Łatwa','Średnia','Trudna'][slot],level:slot,x:[.5,.36,.61][slot],y:type==='rainbow'?.66:.53,peak:[.5,.43,.58][slot],...rules}
}
const catalog=missions.map((m,i)=>[Object.assign(m,{slot:0}),Object.assign(challenges[i],{slot:1}),makeQuest(m,2,...summitFinals[i])]);
for(const [id,name,lat,lon,direction,distance,subject,t0,e0,t1,e1,t2,e2,country,tz] of locations){
 const i=missions.length;
 const views=[-1,0,1].map(side=>{
  const bearing=direction+side*12,d=Math.round(distance*(1+side*.12));
  return {name:['Lewa perspektywa','Na wprost','Prawa perspektywa'][side+1],side,bearing,distance:d,angle:7,
   lat:lat-d*Math.cos(rad*bearing)/111200,lon:lon-d*Math.sin(rad*bearing)/(111200*Math.cos(lat*rad))}
 });
 const site={id,name,i,country:country||'Wrocław',city:!country,tz:tz||'Europe/Warsaw',lat,lon,subject,area:{target:{lat,lon},views}};
 const set=[[t0,e0],[t1,e1],[t2,e2]].map(([title,type],slot)=>makeQuest(site,slot,title,type));
 missions.push(set[0]);catalog.push(set);baseFov.push(28);zoomTarget.push(1.4)
}
const quests=catalog.flat();
const trackName=q=>['Klasyk','Wyzwanie','Mistrz'][q.slot]||'Misja '+(q.slot+1);
const skyType=m=>events[m.type][1];
function cycleIndex(day,n){
 const index=Date.parse(day+'T00:00:00Z')/86400000;
 return (index*(n%7?7:1)%n+n)%n
}

const medals=[[9550,'Złoto'],[8500,'Srebro'],[7000,'Brąz']];
const medal=n=>medals.find(([min])=>n>=min)?.[1]||'';
function nextMedal(points){
 const next=medals.findLast(([min])=>points<min);
 return next?next[0]-points:0
}
const today=()=>new Date().toISOString().slice(0,10);
const dailyQuest=day=>quests[cycleIndex(day,quests.length)];
const meteorAngle=-2.54,meteorLength=.55;
const formatZoom=z=>z.toFixed(2).replace(/0$/,'').replace('.',',')+'×';
const lensSpan=m=>m.frame?10:baseFov[m.i];
function geometry(m,v,pose,w,h){
 if(m.frame){
  const {width,height,ax,ay,span}=m.frame;
  // Cover the finder at 1x and leave room to aim at the requested zoom on either orientation.
  const fit=Math.max(w*m.x/ax,w*(1-m.x)/(width-ax),h*m.y/ay,h*(1-m.y)/(height-ay));
  const scale=Math.max(w/width,h/height,fit*1.04/m.zoom)*pose.zoom;
  const unit=scale*span/lensSpan(m);
  const x=clamp(w*.5+ang(v.bearing-pose.yaw)*unit,w-(width-ax)*scale,ax*scale);
  const y=clamp(h*.5+(pose.pitch-v.angle)*unit,h-(height-ay)*scale,ay*scale);
  return {x,y,w,h,scale,unit,fov:Math.min(h,w*1.18)/unit}
 }
 let fov=baseFov[m.i]*zoomTarget[m.i]/pose.zoom;
 let unit=Math.min(h,w*1.18)/fov;
 return {w,h,unit,fov,zoom:pose.zoom,yaw:pose.yaw,pitch:pose.pitch,
 x:w*.5+ang(v.bearing-pose.yaw)*unit,y:h*.5+(pose.pitch-v.angle)*unit}
}

function idealPose(m,v,w,h){
 const unit=geometry(m,v,{zoom:m.zoom},w,h).unit;
 return {zoom:m.zoom,yaw:v.bearing-(m.x-.5)*w/unit,pitch:v.angle+(m.y-.5)*h/unit}
}

function passAt(m,v,t,best){
 const length={meteor:6,aurora:15,bolt:6,plane:10,rainbow:15}[m.type]||18;
 let phase=(t%length)/length,dt=phase-m.peak;
 const df=ang(best.bearing-v.bearing),base=lensSpan(m);
 let offx=dt*(m.type==='meteor'?2.9:m.type==='aurora'?1.05:.95);
 if(m.id==='kilimanjaro')offx=-offx;
 offx*=m.direction??1;
 let baseHeight={moon:.152,sun:.062,meteor:.156,aurora:.23,bolt:.18,rainbow:.25,eclipse:.14,plane:.165}[m.type];
 if(m.type==='bolt'||m.type==='eclipse')offx=dt*.25;
 return {length,phase,dt,dx:df+offx*base,dy:base*(baseHeight-dt*(m.type==='meteor'?1.96:m.type==='aurora'?.065:m.id==='kilimanjaro'?-.57:.57)),df,baseHeight,
 fade:clamp((.5-Math.abs(phase-.5))*8,0,1)}
}

function aboveSkyline(frame,x,y){
 const ridge=frame.ridge;
 for(let i=1;i<ridge.length;i++){
  const [b,h]=ridge[i];
  if(x<=b){
   const [a,k]=ridge[i-1];
   return x>=a&&y<k+(h-k)*(x-a)/(b-a)
  }
 }
 return false
}

function sceneScore(m,v,best,t,pose,width,height){
 const z=geometry(m,v,pose,width,height),ev=passAt(m,v,t,best);
 // Match the angular scale of the lens in both orientations.
 const miss=Math.hypot(z.x-width*m.x,z.y-height*m.y)/(z.unit*z.fov);
 const framing=clamp(1-miss*3.1,0,1);
 let timeError=ev.dt*ev.length;
 const timing=clamp(1-Math.abs(ev.dt)*(m.type==='meteor'?6.4:3.9),0,1);
 const abovePeak=clamp(1-Math.abs(ev.dx)*2/lensSpan(m),0,1);
 let station=clamp(1-Math.abs(ev.df)/6,0,1);
 let zoomFit=clamp(1-Math.abs(pose.zoom-m.zoom)*1.2,0,1);
 let x=z.x+ev.dx*z.unit,y=z.y-ev.dy*z.unit;
 const visible=x>0&&x<width&&y>0&&y<height&&z.x>0&&z.x<width&&z.y>0&&z.y<height&&ev.dy>0&&ev.fade>.1&&
  (!m.frame||((m.type!=='bolt'||Math.abs(timeError)<=m.window)&&aboveSkyline(m.frame,m.frame.ax+(x-z.x)/z.scale,m.frame.ay+(y-z.y)/z.scale)));
 if(m.frame)station=visible?abovePeak:0;
 const scale=meteorLength*z.unit*lensSpan(m);
 let failed='';
 if((m.slot===2||m.area)&&miss>.16)failed='Ustaw cel bliżej krzyżyka.';
 if(m.precision&&miss>m.precision)failed='Przesuń szczyt bliżej krzyżyka.';
 if(m.window&&Math.abs(timeError)>m.window)failed='Poza oknem '+(2*m.window).toLocaleString('pl-PL')+' s. Migawka zadziałała za '+(timeError>0?'późno.':'wcześnie.');
 if(m.zoomRange&&Math.abs(pose.zoom-m.zoom)>m.zoomRange+1e-8)failed='Ustaw zoom '+formatZoom(m.zoom)+'.';
 if(m.tail&&(x+scale*Math.cos(meteorAngle)<0||y+scale*Math.sin(meteorAngle)<0))failed='Ogon wychodzi poza kadr. Oddal widok lub przesuń szczyt w prawo i w dół.';
 let components=[Math.round(visible&&!failed?4000*Math.min(timing,abovePeak):0),Math.round(3000*framing),Math.round(2000*station),Math.round(1000*zoomFit)];
 return {components,points:components.reduce((s,n)=>s+n,0),timeError,miss,visible,failed,delta:ev.df}
}
function poseAt(m,v){
 if(m.frame)return {zoom:1,yaw:v.bearing+(m.x<.5?-2:2),pitch:v.angle-1};
 const unit=baseFov[m.i];
 if(m.pro||m.area)return {zoom:1,yaw:v.bearing+unit*zoomTarget[m.i]*(m.x<.5?-.26:.26),pitch:v.angle-unit*.12};
 if(m.id==='sleza')return {zoom:1,yaw:v.bearing+unit*.205,pitch:v.angle+unit*.115};
 const fov=unit*zoomTarget[m.i];
 return {zoom:1,yaw:(v.bearing+fov*(m.i%2?.26:-.26)+360)%360,pitch:v.angle+fov*.15}
}

function replayPoses(poses,time){
 // Include the last pose before the replay, even when the camera stood still.
 return poses.slice(Math.max(0,poses.findLastIndex(p=>p[0]<=time-4)))
}

if(typeof module!=="undefined"&&module.exports)module.exports={catalog,events,cycleIndex,skyType,quests,medal,dailyQuest,idealPose,missions,ideal,zoomTarget,geometry,passAt,sceneScore,poseAt,replayPoses};
