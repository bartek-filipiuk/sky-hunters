'use strict';
// Coordinates are thousandths of the reference lens span. The marked landmark is at (0,0).
function skyline(m,v,z,detail){
 const c=buffer(z.w,z.h),g=c.getContext('2d'),rand=seeded(m.i*511+v.side+2);
 const scale=z.unit*baseFov[m.i]/1000,edge=Math.ceil(z.w/scale+1500);
 const warm=skyType(m)==='sun',ink=warm?'#28192e':'#101529',roof=warm?'#49223a':'#202641',light='#ffcb76';
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 function path(color,...a){
  g.fillStyle=color;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()
 }
 function line(color,width,...a){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()
 }
 function oval(color,x,y,w,h){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
 }
 function facade(x,y,w,h,color=ink,step=14){
  fill(color,x,y,w,h);fill('#ed917225',x,y,w*.18,h);
  if(detail)for(let a=x+5;a<x+w-5;a+=step)for(let b=y+6;b<y+h-6;b+=step*1.35){
   const f=rand();fill(f<.18?light:f<.48?'#060f218c':'#d7eaff28',a,b,step*.31,step*.58)
  }
 }
 function spire(x,tip,w,base){
  const y=tip+w*2.7;
  facade(x-w*.5,y,w,base-y,ink,w/5);
  for(let i=-1;i<=1;i++)fill('#ffc277',x+i*w*.22-2,y+14,4,w*.48);
  for(let i=0;i<4;i++)fill(roof,x-w*.58,y+i*w*.8,w*1.16,4);
  path(roof,x-w*.55,y,x-w*.24,y-w*.78,x,tip,x+w*.24,y-w*.78,x+w*.55,y);
  path(ink,x,tip,x+w*.24,y-w*.78,x+w*.55,y,x,y);
  for(const s of [-1,1])path(ink,x+s*w*.56-6,y,x+s*w*.56,y-w*.7,x+s*w*.56+6,y);
  line(ink,2,x,tip+12,x,tip-10);line(ink,2,x-6,tip-4,x+6,tip-4);oval(light,x,tip+3,2,2)
 }
 g.translate(z.x,z.y);g.scale(scale,scale);
 const water=!['tower','hala','rynek','dunes','arch'].includes(m.id);
 for(let layer=0;layer<3;layer++){
  const color=[warm?'#9b4e56':'#615578',warm?'#743d53':'#373a62',roof][layer];
  g.globalAlpha=.54+.21*layer;
  for(let x=-edge;x<edge;){
   const w=30+rand()*74,h=18+rand()*65,y=183+layer*21-h;
   if(m.city){
    fill(color,x,y,w,290-y);
    path(color,x,y,x+w*.22,y-14,x+w*.82,y-14,x+w,y);
    fill(color,x+8,y-22,5,24);
    if(detail)for(let j=0;j<12;j++)fill(rand()<.21?light:'#0002',x+rand()*w,y+rand()*h,3,5)
   }else oval(color,x,y+92,w*2.2,75);
   x+=w
  }
 }
 g.globalAlpha=1;
 g.save();g.scale(1+v.side*.085,1);g.transform(1,0,v.side*.07,1,0,0);
 switch(m.id){
 case 'ostrow':
  facade(-150,54,300,220);path(roof,-160,56,0,0,160,56);
  for(let i=-3;i<=3;i++){fill(roof,30*i-11,110,22,146);oval(roof,30*i,110,11,23);fill('#e0ac7455',30*i-2,99,4,126)}
  oval(ink,0,68,31,31);oval('#da8660',0,68,24,24);
  for(let i=0;i<12;i++)line(ink,3,0,68,Math.sin(i*.524)*25,68+Math.cos(i*.524)*25);
  for(const x of [-159,159])spire(x,-309,74,275);
  spire(-462,-87,65,278);break;
 case 'grunwald':case 'redzin':{
  const arch=m.id==='grunwald';
  for(const sign of [-1,1]){
   for(let j=1;j<=23;j++){
    const x=sign*(55+j*16),top=arch?24+132*(1-(1-j/23)**2):j*3;
    line('#302339',2,x,174,arch?x:sign*12,top);
    if(arch)line(ink,6,x,top,x-16*sign,24+132*(1-(1-(j-1)/23)**2))
   }
   if(arch){facade(sign*62-15,0,30,266);fill(ink,sign*62-21,0,42,12)}
   else line(ink,16,0,0,sign*50,260)
  }
  if(arch){fill(ink,-60,12,120,28);oval(light,0,26,6,6)}
  fill(ink,-530,174,1060,25);for(let i=-26;i<=26;i++)fill(light,i*19,174,6,3);break
 }
 case 'tower':
  facade(-69,17,138,267,'#18253b',9);path(ink,-69,20,-68,11,0,0,69,16,69,25);
  for(let x=-64;x<69;x+=7)fill('#6899bd77',x,18,2,261);
  fill('#ec965126',-59,20,20,259);facade(-141,203,255,86);break;
 case 'hala':
  for(let i=0;i<6;i++)fill(i%2?roof:ink,-257+i*34,240-i*23,514-i*68,35);
  for(let j=-12;j<=12;j++)fill(light,j*16,223,6,14);
  path(ink,-15,284,0,0,15,284);break;
 case 'rynek':
  spire(0,0,45,272);facade(-217,173,383,101);
  for(const x of [-168,-85,91]){
   path(roof,x-47,175,x,87,x+47,175);
   for(let i=-3;i<=3;i++)fill(ink,x+i*11-3,76+Math.abs(i)*22,6,110-Math.abs(i)*22);
   oval(light,x,167,13,13);line(ink,2,x,159,x,167,x+8,170)
  }break;
 case 'uni':
  facade(-356,144,712,130,roof,18);fill(ink,-369,126,738,28);
  facade(-49,75,98,195);oval(ink,0,77,49,41);
  fill(ink,-5,0,10,53);oval(light,0,18,7,7);
  for(const x of [-249,249])facade(x-34,108,68,159);break;
 case 'pergola':
  for(let j=-22;j<=22;j++){fill(ink,j*22,157,7,108);fill(roof,j*22-4,148,15,12)}
  fill(roof,-510,139,1020,13);
  for(let i=-20;i<=20;i++){
   const h=i===0?0:20+Math.abs(i)*8+rand()*34;
   g.strokeStyle=i%3?'#97e5ffbd':'#f9b9ffbf';g.lineWidth=3;g.beginPath();g.moveTo(i*4,272);g.quadraticCurveTo(i*6,h,i*13,h);g.stroke()
  }break;
 case 'beacon':
  path(ink,-60,295,-23,54,23,54,60,295);fill(roof,-36,43,72,16);fill(ink,-22,13,44,33);fill(light,-17,18,34,21);path(ink,-28,13,0,0,28,13);
  path('#fff0aa38',10,20,830,-65,830,70,10,32);break;
 case 'dunes':
  for(const [x,y,w] of [[-360,67,243],[365,122,203],[0,0,354]]){
   path('#814847',x-w,300,x,y,x+w,300);path(roof,x,y,x+w,300,x+83,300);
   for(let a=y+3;a<300;a+=6)fill('#fdd6aa1a',x-(a-y)*w/(300-y),a,(a-y)*(w+83)/(300-y),1)
  }break;
 case 'arch':
  path(roof,-310,281,-198,193,-145,27,-68,5,0,0,92,12,146,69,129,213,220,281,85,281,62,86,33,62,-41,67,-74,103,-101,268);
  path(ink,48,33,110,46,99,204,217,280,84,280,62,86);break;
 case 'wind':
  for(const x of [0,-280,340]){
   const y=x?110:0;
   path(ink,x-52,282,x-22,y,x+22,y,x+52,282);
   for(let j=0;j<4;j++){g.save();g.translate(x,y);g.rotate(j*Math.PI/2+.63);fill(roof,-3,0,6,152-y*.6);fill(ink,0,26,18,124-y*.6);g.restore()}
   oval(light,x,y,8,8)
  }
 }
 g.restore();
 fill(ink,-edge,258,edge*2,4000);
 if(water){
  const lineY=Math.round(z.y+268*scale);
  if(lineY>0&&lineY<c.height){
   g.resetTransform();g.globalAlpha=.66;
   for(let y=lineY;y<Math.min(c.height,lineY*2);y+=3){
    const shift=(rand()-.5)*(y-lineY)*.14;
    g.drawImage(c,0,Math.max(0,2*lineY-y-3),c.width,3,shift,y,c.width,3)
   }
   g.globalAlpha=1;fill('#12264271',0,lineY,z.w,z.h);
   for(let j=0;j<430;j++)fill(j%4?'#b7cfff38':'#ffb45855',rand()*z.w,lineY+rand()*(z.h-lineY),rand()*32,1)
  }
 }
 return c
}
function scenePreview(m,v){
 const w=3072,h=1080,c=buffer(w,h);
 const pose={yaw:v.bearing,pitch:0,zoom:baseFov[m.i]*zoomTarget[m.i]*w/(360*h)};
 buildScene(m,v,pose,w,h)(c.getContext('2d'),passAt(m,v,0,v).length*m.peak,m.area.views[m.spot]);
 return c
}

async function photo(data){
 if(!data)return null;
 if(typeof data!=='string'||data.length>5600000||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(data))throw Error();
 const img=await loadImg(data);
 if(img.width*img.height>24000000||img.height>img.width*3)throw Error();
 return img
}

function projectQuest(d,backdrop){
 const site=missions.find(q=>q.id===d.site);
 if(!site||typeof d.type!=='string'||!Object.hasOwn(events,d.type)||typeof d.title!=='string'||!d.title.trim()||d.title.length>60||/[<>&]/.test(d.title))throw Error('Invalid project');
 const limits={spot:[0,2],peak:[20,80],zoom:[.9,1.8],precision:[2,20],x:[25,75],y:[42,70],ax:[0,100],ay:[0,100],cut:[0,95],direction:[-1,1]};
 for(const [key,[lo,hi]] of Object.entries(limits)){
  if(typeof d[key]!=='string'||!d[key].trim()||!Number.isFinite(+d[key])||+d[key]<lo||+d[key]>hi)throw Error('Invalid setting')
 }
 if(!['0','1','2'].includes(d.spot)||!['-1','1'].includes(d.direction))throw Error('Invalid station');
  const m={...site,type:d.type,spot:+d.spot,peak:d.peak/100,x:d.x/100,y:d.y/100,zoom:+d.zoom,precision:d.precision/100,direction:+d.direction,window:d.type==='bolt'?.35:undefined,backdrop,ax:d.ax/100,ay:d.ay/100,cut:d.cut/100};
 return {...m,custom:true,key:'studio',line:d.title,line2:'',text:'Projekt lokalny · wynik poza rankingiem.',icon:events[d.type][0]}
}
