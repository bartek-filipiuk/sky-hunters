'use strict';
const buffer=(w,h)=>{let b=document.createElement('canvas');b.width=w;b.height=h;return b};
const skies={},lunar=buffer(600,600);
const skyJobs={};
function prepareSky(type){
 type=events[type][1];
 return skyJobs[type]??=Promise.all([
  loadImg('assets/sky-'+type+'.webp').then(img=>skies[type]=img).catch(()=>null),
  type==='moon'&&prepareMoon()
 ])
}
function prepareMoon(){
 return loadImg('assets/moon.jpg').then(async img=>{
 // Orthographically project the visible lunar hemisphere from NASA's cylindrical LRO map.
 let b=buffer(img.width,img.height),g=b.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 let px=g.getImageData(0,0,b.width,b.height).data,o=lunar.getContext('2d'),fr=o.createImageData(600,600),p=fr.data;
 for(let j=0;j<600;j++){
  if(j&&j%100===0)await new Promise(resolve=>setTimeout(resolve,0));
  for(let i=0;i<600;i++){
   let x=(i-299.5)/300,y=(j-299.5)/300,r=x*x+y*y;if(r>1)continue;
   let u=(Math.atan2(x,Math.sqrt(1-r))/(2*Math.PI)+.5)*b.width|0,v=(Math.asin(y)/Math.PI+.5)*b.height|0,k=(v*b.width+u)*4;
   let l=((px[k]+px[k+1]+px[k+2])/3-115)*1.6+170;l*=1-.15*r*r;
   let q=4*(j*600+i);p[q]=l*1.04+26;p[q+1]=l*.89+21;p[q+2]=l*.72+22;p[q+3]=255;
  }
 }o.putImageData(fr,0,0)
}).catch(()=>{let g=lunar.getContext('2d');g.fillStyle='#ffdfb4';g.beginPath();g.arc(300,300,300,0,Math.PI*2);g.fill()})
}
function seeded(seed){let k=seed;return ()=>{k=(Math.imul(1664525,k)+1013904223)>>>0;return k/4294967296}}
const field=Float32Array.from({length:65536},seeded(500));
function noise(x,y){x+=16384;y+=16384;let i=x|0,j=y|0,a=x-i,b=y-j;i&=255;j&=255;let row=j<<8,row2=((j+1)&255)<<8,n=(i+1)&255;return (field[row+i]*(1-a)+field[row+n]*a)*(1-b)+(field[row2+i]*(1-a)+field[row2+n]*a)*b}
const palettes={
 moon:[[111,122,178],[54,69,123],[34,49,94],[22,31,66],[12,21,41],[4,9,21]],
 sun:[[212,122,101],[86,63,97],[66,41,77],[48,32,63],[29,22,48],[18,10,26]],
 aurora:[[32,97,128],[20,54,76],[19,49,72],[13,40,58],[11,28,43],[3,15,28]],
 meteor:[[54,74,114],[35,54,91],[28,42,71],[16,23,48],[8,17,28],[4,7,18]]
};
function pointAt(row,degrees){
 const p=((degrees%360+360)%360)*row.length/360,k=Math.floor(p);return row[k%row.length]*(1-p+k)+row[(k+1)%row.length]*(p-k)
}
function mountainCanvas(m,v,pose,width,height,detail=true){
 const w=Math.round(Math.min((detail?1680:360)*Math.min(1,width/height),width)),h=Math.round(w*height/width),c=buffer(w,h),g=c.getContext('2d');
 const z=geometry(m,v,pose,w,h),u=z.unit,pal=palettes[skyType(m)],snow=['rainier','fuji','everest','matterhorn','kilimanjaro'].includes(m.id);
 const seed=seeded(424+m.i),pic=detail?g.createImageData(w,h):null,pix=pic?.data;
 const tint=m.type==='sun'?[253,145,98]:m.type==='aurora'?[89,181,189]:m.type==='meteor'?[144,167,220]:[243,190,219];
 const tops=[],covered=new Float32Array(w).fill(h);
 for(let index=0;index<6;index++){
  let row=v.layers[index],line=new Float32Array(w),base=pal[5-index],yMin=h;
  const span=baseFov[m.i]*u;
  for(let x=0;x<w;x++){
   const yaw=z.yaw+(x-w*.5)/u;
   let t=h*.5+(z.pitch-pointAt(row,yaw))*u;
   t+=(noise(yaw*55,8+index)-.5)*span*.004+(noise(yaw*10,8+index)-.5)*span*.006;
   line[x]=t;yMin=Math.min(yMin,t);
  }
  tops[index]=line;
  if(yMin>h) continue;
  if(!detail){
   // During a gesture draw the same six horizon profiles without per-pixel noise.
   const color=snow&&index>=3?base.map((v,i)=>Math.round(v+.21*tint[i])):base;
   g.fillStyle='rgb('+color.join(',')+')';
   g.beginPath();g.moveTo(0,h);
   for(let x=0;x<w;x++)g.lineTo(x,line[x]);
   g.lineTo(w,line[w-1]);g.lineTo(w,h);g.fill();
   continue
  }
  const step=Math.max(2,Math.round(w*.009)),edge=new Float32Array(w);
  for(let i=0;i<w;i++)edge[i]=clamp((line[Math.min(w-1,i+step)]-line[Math.max(0,i-step)])/(step*2),-1,1);
  const xStart=(z.yaw-w*.5/u)/baseFov[m.i]+index*4,yStart=-z.pitch/baseFov[m.i];
  for(let y=Math.max(0,Math.floor(yMin));y<h;y++){
   let yy=y/span+yStart;
   for(let x=0;x<w;x++){
    if(y>=covered[x])continue;let depth=(y-line[x])/span;if(depth<0)continue;
    let k=4*(y*w+x);let xx=xStart+x/span,rel=(y-z.y)/span;
    const fine=noise(xx*370,yy*340),mid=noise(xx*45,yy*14),slope=edge[x],warp=xx+mid*.031+(fine-.5)*.004+yy*(.22+slope*.17);
    const rock=noise(warp*97,yy*20)*.4+noise(warp*29,yy*6)*.6;
    let nd=(rock-.47)*.44+(fine-.5)*.19,light=(.15-slope*.31+nd);
    let haze=clamp(depth*1.7,0,1);
    let mul=.85+light*.57+haze*.24;
    let r=base[0]*mul,gc=base[1]*mul,b=base[2]*mul;
    if(index>=3&&snow){
     const boundary=m.id==='fuji'?.11:m.id==='kilimanjaro'?.10:.25;
     let ridge=clamp((boundary-rel+nd*.51-(index<4?.19:0))*12,0,1);
     let shine=clamp(light*1.45+.4*(1-haze),0,1);
     let q=ridge*(.25+.64*shine),l=ridge*(1-shine)*.6;
     r+=q*(tint[0]-r)+30*l;gc+=q*(tint[1]-gc)+48*l;b+=q*(tint[2]-b)+85*l
    }else if(index===4){
     let fog=m.id==='sleza'?clamp(.65-Math.abs(depth-.19+mid*.04)*5,0,.62):0;
     let side=clamp(light+nd*.42,.01,1);
     r+=(fog*57+side*11);gc+=fog*54+side*17;b+=fog*57+side*14;
    }
    pix[k]=r;pix[k+1]=gc;pix[k+2]=b;pix[k+3]=255
   }
  }
  for(let x=0;x<w;x++)covered[x]=Math.min(covered[x],line[x]);
 }
 if(detail)g.putImageData(pic,0,0);
 // A forest edge and distant lights, textured separately from the DEM.
 if(m.id==='sleza'||m.id==='fuji'||m.id==='rainier'){
  const ratio=h/700;
  if(m.id==='sleza'){
    g.strokeStyle='#202541';g.lineWidth=Math.max(.7,w/900);g.beginPath();g.moveTo(z.x,z.y);g.lineTo(z.x,z.y-.029*h);g.stroke();g.fillStyle='#ffac86';g.beginPath();g.arc(z.x,z.y-.029*h,1,0,7);g.fill()
  }
  for(let k=0;k<Math.floor(w*.5);k++){
   let x=Math.floor(seed()*w),y=Math.min(...tops.map(l=>l[x]));
   if(y<h*.69||y>h*.94||seed()<.79)continue;
   g.fillStyle='rgba(255,195,122,'+seed()*.75+')';g.fillRect(x,y+seed()*h*.04,1.6*ratio,ratio)
  }
  // The two tree lines have independent silhouettes and deterministic branches.
  for(let l=0;l<2;l++){
   const rand=seeded(1667+l+100*m.i),size=Math.min(h,w*1.05);
   const land=q=>h*(.913+.077*l+.051*Math.sin(q*7+4)-.081*noise(q*4+z.yaw*.2,57+l));
   g.fillStyle=l?'#050b17':'#101d33';g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w+2;x+=2)g.lineTo(x,land(x/w));g.lineTo(w,h);g.fill();
   if(!detail)continue;
   for(let q=-.05;q<1.05;q+=(.0023+rand()*.008)*size/w){
    const x=q*w,y=land(q),a=(.02+rand()**1.65*.054)*size*(1+l*.52),r=a*(.105+rand()*.123);
    g.beginPath();g.moveTo(x,y-a);
    const branches=11;
    for(let k=1;k<=branches;k++){
     let p=k/branches;g.lineTo(x+r*Math.pow(p,.84)*(.77+rand()*.4),y-a*(1-p-.065));
     g.lineTo(x+r*p*.46,y-a*(1-p+.018));
    }
    g.lineTo(x,y+a*.06);
    for(let k=branches;k>0;k--){
     let p=k/branches;g.lineTo(x-r*Math.pow(p,.84)*(.77+rand()*.4),y-a*(1-p-.046));
     g.lineTo(x-r*p*.4,y-a*(1-p+.058));
    }
    g.closePath();g.fill()
   }
  }
 }
 return c
}
function glow(g,x,y,r,color,alpha=1){
 const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'rgba('+color+','+alpha+')');l.addColorStop(.28,'rgba('+color+','+alpha*.42+')');l.addColorStop(.66,'rgba('+color+','+alpha*.09+')');l.addColorStop(1,'rgba('+color+',0)');g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)
}
function makeBackground(m,v,pose,w,h){
 const c=buffer(w,h),g=c.getContext('2d'),sky=skies[skyType(m)],z=geometry(m,v,pose,w,h);
 let colors={moon:['#15225b','#827fc9','#ffb696'],aurora:['#041725','#0b3651','#348a85'],sun:['#462453','#ef6852','#ffce74'],meteor:['#070c20','#162342','#534673']}[skyType(m)];
 let bg=g.createLinearGradient(0,0,0,h*.75);colors.forEach((c,i)=>bg.addColorStop(i*.5,c));g.fillStyle=bg;g.fillRect(0,0,w,h);
 if(sky){
  let y=clamp(z.y+h*.17,.32*h,1.32*h),dw=Math.max(w*1.24,h*1.85),dx=(w-dw)/2+(dw-w)*.48*Math.sin((v.bearing-pose.yaw)*.12);
  g.drawImage(sky,dx,Math.min(0,y-h*.78),dw,Math.max(h*.78,y));
  if(y<h)g.drawImage(sky,0,sky.height-2,sky.width,2,dx,y-1,dw,h-y+2)
 }
 return c
}
function eventArt(g,m,v,t,z,ev){
 let u=z.unit*lensSpan(m),x=z.x+z.unit*ev.dx,y=z.y-z.unit*ev.dy;
 const r=u*(m.type==='moon'||m.type==='plane'?.108:.062);g.save();g.globalAlpha=ev.fade;
 if(m.type==='bolt'){
  if(Math.abs(ev.dt*ev.length)<=m.window){
   const rand=seeded((m.i??0)+Math.floor(t/ev.length));
   glow(g,x,y,u*.51,'172,174,255',.83);g.shadowColor='#868aff';g.shadowBlur=8;
   g.strokeStyle='#fafaff';g.lineWidth=u*.003;g.beginPath();g.moveTo(x,y+u*.17);
   for(let j=1;j<25;j++){
    const a=x+u*((rand()-.5)*.084+Math.sin(j*.5)*.05),b=y+u*(.17-j*.035);
    g.lineTo(a,b);if(j%5===0){g.lineTo(a+u*.11,b-u*.07);g.lineTo(a+u*.17,b-u*.21);g.moveTo(a,b)}
   }
   g.stroke()
  }
 }else if(m.type==='rainbow'){
  g.globalCompositeOperation='screen';
  ['#ff4a59','#ffa74b','#fff56e','#68e983','#5bf4fe','#8077fc','#b871ff'].forEach((color,j)=>{
   g.globalAlpha=ev.fade*.62;g.strokeStyle=color;g.lineWidth=u*.012;
   g.beginPath();g.arc(x,y+u*.38,u*(.414-j*.011),Math.PI-(m.frame?.7:0),2*Math.PI+(m.frame?.7:0));g.stroke()
  })
 }else if(m.type==='eclipse'){
  glow(g,x,y,u*.34,'255,199,82',1);
  g.fillStyle='#ffedb5';g.beginPath();g.arc(x,y,u*.101,0,7);g.fill();
  g.fillStyle='#151124';g.beginPath();g.arc(x+ev.dt*u*.36,y,u*.095,0,7);g.fill()
 }else if(m.type==='moon'||m.type==='plane'){
  g.globalCompositeOperation='screen';glow(g,x,y,3.8*r,'255,184,147',.5);glow(g,x,y,1.34*r,'255,225,199',.82);
  g.globalCompositeOperation='source-over';g.drawImage(lunar,x-r,y-r,r*2,r*2);glow(g,x-r*.3,y-r*.36,1.1*r,'255,245,206',.18)
  if(m.type==='plane'){
   g.translate(x+ev.dt*u*2.4,y-ev.dt*u*.52);g.scale(u*.001,u*.001);g.rotate(-.16);
   g.fillStyle='#060b15';g.fill(new Path2D('M62 0 Q58 -8 18 -7 L-18 -47 L-29 -47 L-12 -6 L-42 -4 L-55 -17 L-60 -17 L-54 0 L-60 17 L-55 17 L-42 4 L-12 6 L-29 47 L-18 47 L18 7 Q52 8 62 0'))
  }
 }else if(m.type==='sun'){
  g.globalCompositeOperation='screen';glow(g,x,y,11*r,'255,102,13',.85);glow(g,x,y,4.2*r,'255,185,57',.95);
  g.fillStyle='#fff7d1';g.beginPath();g.arc(x,y,r,0,7);g.fill()
 }else if(m.type==='meteor'){
  g.globalCompositeOperation='screen';g.translate(x,y);g.rotate(meteorAngle);
  for(let i=0;i<3;i++){let len=u*(meteorLength-i*.09),l=g.createLinearGradient(0,0,len,0);l.addColorStop(0,['#76a6ff66','#9fefffba','#ffffff'][i]);l.addColorStop(1,'#77caff00');g.fillStyle=l;g.beginPath();g.moveTo(0,-u*[.011,.004,.002][i]);g.lineTo(len,0);g.lineTo(0,u*[.011,.004,.002][i]);g.fill()}
  glow(g,0,0,u*.08,'85,160,255',1);glow(g,0,0,u*.02,'216,250,255',1);g.fillStyle='white';g.beginPath();g.arc(0,0,u*.005,0,7);g.fill()
 }else{
  g.globalAlpha=.7+.3*ev.fade;g.globalCompositeOperation='screen';
  for(let i=0;i<2;i++){
   for(let p=-u*.04;p<z.w+u*.06;p+=2){
    let a=(p-x)/u,hh=y-u*(.115*i+.105*Math.sin(a*7+i*1.7)+.035*Math.sin(a*15+t*.3)),len=u*(.29+Math.sin(a*12+i+t*.4)*.08),ab=clamp(.45+.44*Math.cos(a*4)+.065*Math.sin(a*120+t),.08,1)*(.46+noise(a*48,1+t*.3)*.65)*(1-i*.5);
    let l=g.createLinearGradient(0,hh,0,hh-len);l.addColorStop(0,'#1affbc00');l.addColorStop(.09,'rgba(39,255,162,'+ab*.8+')');l.addColorStop(.35,'rgba(13,241,172,'+ab*.35+')');l.addColorStop(.77,'rgba(149,99,255,'+ab*.12+')');l.addColorStop(1,'#8a85ff00');g.fillStyle=l;g.fillRect(p,hh-len,2.1,len)
   }
  }glow(g,x,y-u*.06,u*.29,'61,255,164',ev.fade*.62)
 }
 g.restore();return {x,y,r}
}
function photoLayer(m,z){
 const c=buffer(z.w,z.h),g=c.getContext('2d'),img=m.backdrop;
 const w=z.unit*baseFov[m.i]*2,h=w*img.height/img.width;
 g.drawImage(img,0,img.height*m.cut,img.width,img.height*(1-m.cut),z.x-w*m.ax,z.y+h*(m.cut-m.ay),w,h*(1-m.cut));
 return c
}
function atlasScene(m,v,z){
 const {width,height,left=0,top=0,ax,ay,ridge}=m.frame;
 const k=z.scale,x=z.x-k*ax,y=z.y-k*ay;
 const sky=new Path2D();
 sky.moveTo(x,y);
 for(const [a,b] of ridge)sky.lineTo(x+a*k,y+b*k);
 sky.lineTo(x+width*k,y);sky.closePath();
 return (g,t,best)=>{
  const ev=passAt(m,v,t,best);
  g.drawImage(m.backdrop,left,top,width,height,x,y,width*k,height*k);
  g.save();g.clip(sky);
  const star=eventArt(g,m,v,t,z,ev);
  g.restore();
  return {z,ev,star}
 }
}
function buildScene(m,v,pose,w,h,detail=true){
 const z=geometry(m,v,pose,w,h);
 if(m.frame)return atlasScene(m,v,z);
 const k=detail?1:Math.min(1,640/Math.max(w,h));
 const sky=makeBackground(m,v,pose,Math.round(w*k),Math.round(h*k)),ridge=m.backdrop?photoLayer(m,z):m.area?skyline(m,v,z,detail):mountainCanvas(m,v,pose,w,h,detail);
 return function(g,t,best){
  const ev=passAt(m,v,t,best);
  g.drawImage(sky,0,0,w,h);
  const star=eventArt(g,m,v,t,z,ev);
  g.drawImage(ridge,0,0,w,h);
  if(m.type==='sun'&&ev.dy>-.8){
   g.save();g.globalCompositeOperation='screen';g.globalAlpha=ev.fade*clamp((ev.dy+.8)/2,0,1);
   glow(g,star.x,star.y,star.r*2.85,'255,139,49',.74);g.translate(star.x,star.y);for(let i=0;i<12;i++){
    const len=star.r*(i%2===0?4.7:2.6);g.rotate(Math.PI/6);let gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,'#fffac9cd');gr.addColorStop(1,'#fdb85700');g.fillStyle=gr;g.beginPath();g.moveTo(0,-star.r*.082);g.lineTo(len,0);g.lineTo(0,star.r*.082);g.fill()
   }g.restore()
  }
  const shade=g.createRadialGradient(.5*w,.48*h,.16*h,.5*w,.5*h,Math.hypot(w,h)*.54);shade.addColorStop(0,'#02041600');shade.addColorStop(1,'#00041960');g.fillStyle=shade;g.fillRect(0,0,w,h);
  return {z,ev,star}
 }
}
