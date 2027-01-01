'use strict';
const by=id=>document.getElementById(id);
const small=()=>matchMedia('(max-width:780px),(max-aspect-ratio:4/5)').matches;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function loadImg(path){let i=new Image();i.src=path;return i.decode().then(()=>i)}
// Orthographic view of an equirectangular map. The same transform projects the markers.
const fragment=`precision highp float;
varying vec2 p;
uniform sampler2D day,night,cloud;
uniform vec3 basis,light;
uniform float style;
const float pi=3.14159265358979;
void main(){
 float r=dot(p,p);if(r>1.) discard;
 float z=sqrt(1.-r);
 vec3 n=vec3(p,z);
 vec2 uv=vec2(fract(0.5+(atan(p.x,z*basis.y-p.y*basis.x)+basis.z)/(2.*pi)),.5-asin(clamp(p.y*basis.y+z*basis.x,-1.,1.))/pi);
 vec3 d=texture2D(day,uv).rgb;
 vec3 t=texture2D(night,uv).rgb;
 float clouds=texture2D(cloud,uv).r;
 float a=dot(n,light);
 float dayFac=style==2.?(.45+.45*z):smoothstep(-.19,.33,a);
 float sun=style==2.?1.:max(a,0.);
 float lum=dot(d,vec3(.3,.57,.13));
 float darkLand=smoothstep(.04,.44,lum);
 vec3 ground=vec3(.018,.051,.098)+vec3(.080,.148,.221)*pow(lum,.69)+t*vec3(.18,.22,.21);
 ground=mix(ground,vec3(.018,.052,.11)+d*vec3(.92,1.08,1.22)*(.46+sun*.76),dayFac);
 float city=clamp((t.r-.038)*2.1,0.,1.);
 vec3 lamps=vec3(1.,.51,.115)*pow(city,.76)*1.48+vec3(.22,.48,.39)*pow(city,2.4);
 ground+=lamps*(1.-dayFac*.96);
 float lit=dayFac*(.38+.66*sun);
 ground=mix(ground,vec3(.285,.415,.56)*(.69+lit*1.72),clouds*(.33+.65*lit));
 float rim=1.-z;
 float side=max(0.,dot(p,vec2(-.64,.768)));
 ground*=.86+z*.14;
 ground+=vec3(.035,.145,.32)*pow(rim,1.65)+vec3(.07,.31,.78)*pow(rim,5.3);
 ground+=vec3(.60,.78,.96)*pow(rim,20.);
 if(style==0.) ground+=vec3(1.,.63,.24)*pow(side,14.)*pow(rim,2.1)*1.3;
 gl_FragColor=vec4(ground,1.);
}`;
// Only draw the sphere when a transform changes. Fallback also works without GPU access.
function makeGL(c,images){
 const gl=c.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!gl)return;
 const pg=gl.createProgram();
 function attach(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(pg,s)}
 attach(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 p;void main(){p=pos;gl_Position=vec4(pos,0.,1.);}');attach(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
 let at=gl.getAttribLocation(pg,'pos');gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
 const loc=name=>gl.getUniformLocation(pg,name);
 images.forEach((img,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
 for(let a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(loc(['day','night','cloud'][i]),i)});
 const b=loc('basis'),l=loc('light'),s=loc('style');
 return (size,basis,light,style)=>{if(c.width!=size)c.width=c.height=size;gl.viewport(0,0,size,size);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3fv(b,basis);gl.uniform3fv(l,light);gl.uniform1f(s,style);gl.drawArrays(gl.TRIANGLES,0,3)};
}
function software(c,images){
 const g=c.getContext('2d');
 const tw=2048,th=tw/2;
 const [d,n,h]=images.map(im=>{let b=document.createElement('canvas');b.width=tw;b.height=th;let x=b.getContext('2d');x.drawImage(im,0,0,b.width,b.height);return x.getImageData(0,0,b.width,b.height).data});
 return (size,[a,b,lon],[lx,ly,lz],style,move)=>{
  size=Math.min(move?370:1170,size);c.width=c.height=size;
  const frame=g.createImageData(size,size),buf=frame.data;
  for(let j=0;j<size;j++){const y=1-2*(j+.5)/size;
   for(let i=0;i<size;i++){const x=2*(i+.5)/size-1;if(x*x+y*y>=1)continue;
    const z=Math.sqrt(1-x*x-y*y),u=((.5+(Math.atan2(x,z*b-y*a)+lon)/(2*Math.PI)+2)%1*tw)|0,v=clamp((.5-Math.asin(clamp(y*b+z*a,-1,1))/Math.PI)*th|0,0,th-1),m=4*(u+v*tw);
    let dot=x*lx+y*ly+z*lz,f=style==2?.85:clamp((dot+.19)*1.95,0,1);f=f*f*(3-2*f);
    const sc=style==2?.95:Math.max(dot,0),q=(d[m]*.3+d[m+1]*.57+d[m+2]*.13)/255,city=clamp((n[m]-10)/123,0,1),t=(1-.96*f),amber=city**.76*t*374,white=city*city*t*117;
    const r=1-z,r3=r*r,r6=r3*r3*r*r,blu=r3+2*r6,shine=175*(r6**3),sun=style==0?Math.pow(Math.max(0,-x*.64+y*.768),14)*r3*330:0;
    const cloud=h[m]*(.05+(.22+sc*.79)*f),k=(j*size+i)*4;
    buf[k]=5+q*35*(1-f)+d[m]*f*(.45+.7*sc)+amber+white*.5+cloud+9*blu+shine+sun;
    buf[k+1]=12+q*61*(1-f)+d[m+1]*f*(.5+.85*sc)+amber*.52+white+cloud*1.12+38*blu+shine+sun*.61;
    buf[k+2]=25+q*90*(1-f)+d[m+2]*f*(.57+.92*sc)+amber*.115+white*.9+cloud*1.34+84*blu+shine+sun*.25;buf[k+3]=255;
   }
  }g.putImageData(frame,0,0)
 }
}
function createGlobe(sites,onSelect){
 const orb=by('orb'),pins=by('pins');let c=by('earth');
 let lat=32,lon=26,scale=1,selected=0,mode=0,render,anim,pointer=new Map(),moving=false,paintID,finishTimeout;
 const markers=sites.slice(),nodes=[],countriesFirst=sites.map((_,i)=>i);
 function addMarker(site,i){
  const el=document.createElement('button'),group=site.frames;
  const name=site.city?'Wrocław':site.name;
  el.className=group?'spot photoGroup':'spot';
  el.setAttribute('aria-label',group?name+' · widoki Atlasu: '+group.length:site.name+', '+site.country);
  el.innerHTML='<span class="stem"></span><span class="badge">'+(group?icon('Camera')+group.length:site.city?'8':icon(site.icon))+'</span><span class="label">'+safe(name)+'</span>';
  el.onclick=()=>{
   if(!group)return site.city?cityGuide():onSelect(i);
   if(group.length===1)return previewFrame(group[0]);
   openPlan(true,false,null,{bounds:site.bounds})
  };
  pins.append(el);nodes.push(el)
 }
 sites.forEach(addMarker);
 function addCountries(countries){
  for(const site of countries.sort((a,b)=>a.frames.length-b.frames.length)){
   countriesFirst.unshift(markers.length);addMarker(site,markers.length);
   markers.push(site)
  }
  paint()
 }
 function project(n,e,a,b){let s=Math.sin(n*rad),cs=Math.cos(n*rad),x=ang(e-lon)*rad,co=Math.cos(x);return [cs*Math.sin(x),s*b-cs*a*co,s*a+cs*b*co]}
 function lighting(a,b){
  if(mode!=1)return [-.63,.755,-.49];
  const d=new Date();let alt=SunCalc.getPosition(d,lat,lon);let az=alt.azimuth+Math.PI;
  return [Math.sin(az)*Math.cos(alt.altitude),Math.cos(az)*Math.cos(alt.altitude),Math.sin(alt.altitude)]
 }
 function repaint(){
  paintID=0;let a=Math.sin(lat*rad),b=Math.cos(lat*rad),box=orb.getBoundingClientRect(),D=box.width;
  if(!D)return;
  if(render)render(Math.min(moving?(scale>1.3?580:850):1680,Math.ceil(D*Math.min(2,Math.max(1.3,devicePixelRatio)))),[a,b,lon*rad],lighting(a,b),mode,moving);
  const taken=[],mobile=small(),controls=by('globeControl').getBoundingClientRect();
  const deckTop=by('deck').getBoundingClientRect().top;
  const bottom=mobile?by('mission').getBoundingClientRect().top:deckTop;
  let label=null;
  const order=[selected,...countriesFirst.filter(i=>i!==selected)];
  for(let i of order){
   const el=nodes[i],site=markers[i],v=project(site.lat,site.lon,a,b);
   if(site.city&&i!==(sites[selected].city?selected:sites.findIndex(m=>m.city))){el.hidden=true;continue}
   let posX=v[0]*D/2,posY=-v[1]*D/2;
   // Reserve rectangular hit areas for the wide Atlas badges and the round mission pins.
   const w=site.frames?(mobile?25:32):(mobile?17:23)+(i===selected?7:0);
   const h=site.frames?(mobile?17:19):w;
   let dx=0,dy=site.frames?0:-(mobile?24:36),near=mobile?41:57;
   if(i==selected)dy-=mobile?20:28;
   if(v[2]<.095||posY+box.top+D/2>(mobile?deckTop-110:deckTop+90)||posX+box.left+D/2>innerWidth+75){el.hidden=true;continue}
   const occupied=()=>{
    const sx=posX+dx+D/2+box.left,sy=posY+dy+D/2+box.top,r=w+4;
    if(sx>controls.left-r&&sy>controls.top-r&&sy<controls.bottom+r)return true;
    if(sy<(mobile?73:93)||sy+h>bottom-6||sx<r||sx>innerWidth-r||(!mobile&&sx<innerWidth*.372))return true;
    if(label&&sx>label.start-r&&sx<label.end+r&&Math.abs(sy-label.y)<r+18)return true;
    return taken.some(([x,y,hw,hh])=>Math.abs(x-posX-dx)<w+hw+4&&Math.abs(y-posY-dy)<h+hh+4)
   };
   for(let j=0;j<(site.frames?14:20)&&i!==selected&&occupied();j++){
    dx=near*Math.cos((j*50+195)*rad)*(1+Math.floor(j/7)*.4);dy=near*Math.sin((j*50+195)*rad)*(1+Math.floor(j/7)*.4);
   }
   let x=posX+dx,y=posY+dy;let sx=x+D/2+box.left,sy=y+D/2+box.top;
   el.hidden=i===selected?sx<13||sx>innerWidth-15||sy<48||sy>bottom-7||(!mobile&&sx<innerWidth*.372):occupied();
   if(el.hidden)continue;
   taken.push([x,y,w,h]);el.style.left=(50+100*x/D)+'%';el.style.top=(50+100*y/D)+'%';el.style.opacity=clamp((v[2]-.095)*7,.36,1);
   const labelSize=site.name.length*(mobile?7.4:9.5)+(mobile?16:30),labelGap=mobile?30:42;
   const left= sx+labelGap+labelSize+6>controls.left && sx>labelGap+labelSize+10;
   if(i===selected){let start=sx+(left?-labelGap-labelSize:labelGap);label={start,end:start+labelSize,y:sy}}
   el.classList.toggle('lefty',left);el.classList.toggle('current',i===selected);if(!site.frames)el.setAttribute('aria-pressed',String(i===selected));
   const stem=el.firstChild;stem.style.height=Math.hypot(dx,dy)+'px';stem.style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
  }
 }
 function paint(inMotion=false){moving=inMotion;if(!paintID)paintID=requestAnimationFrame(repaint);clearTimeout(finishTimeout);if(inMotion)finishTimeout=setTimeout(()=>paint(false),130)}
 function pickPoint(px,py){
  const initial={lat,lon};
  if(!Number.isFinite(px))return {i:selected,initial,lat:sites[selected].lat,lon:sites[selected].lon};
  const box=orb.getBoundingClientRect();
  const x=(px-box.left)/box.width*2-1,y=1-(py-box.top)/box.height*2;
  if(x*x+y*y>1)return null;
  const zz=Math.sqrt(1-x*x-y*y),a=Math.sin(lat*rad),b=Math.cos(lat*rad);
  return {i:-1,initial,anchor:{x:px,y:py},lat:clamp(Math.asin(clamp(y*b+zz*a,-1,1))/rad,-85,85),lon:ang(lon+Math.atan2(x,zz*b-y*a)/rad)}
 }
 // Orient the returning globe so a new map anchor also fits at the globe's resting size.
 function orientAt(entry,x,y){
  const phi=entry.lat*rad,ratio=x/Math.cos(phi);
  if(x*x+y*y>=1||Math.abs(ratio)>1)return false;
  const delta=Math.asin(ratio);
  const tilt=Math.atan2(Math.sin(phi),Math.cos(phi)*Math.cos(delta))-Math.asin(y/Math.sqrt(1-x*x));
  if(Math.abs(tilt)>87*rad)return false;
  entry.initial={lat:tilt/rad,lon:ang(entry.lon-delta/rad)};
  return true
 }
 function glide(entry,k,blend,cx,cy){
  cancelAnimationFrame(anim);
  scale=k;selected=current;
  let x=0,y=0;
  if(entry.anchor){
   // Integer offsetLeft/offsetWidth errors grow into whole towns at map scale.
   const rect=orb.offsetParent.getBoundingClientRect(),style=getComputedStyle(orb),radius=parseFloat(style.width)/2;
   x=entry.anchor.x-rect.left-parseFloat(style.left);
   y=entry.anchor.y-rect.top-parseFloat(style.top);
   if(entry.returning&&orientAt(entry,x/radius,-y/radius))entry.returning=false;
   ({lat,lon}=entry.initial);
   const [u,v]=project(entry.lat,entry.lon,Math.sin(lat*rad),Math.cos(lat*rad));
   x-=u*radius*k;y+=v*radius*k;
   // A cursor outside the resting disc cannot be anchored once the globe shrinks.
   if(entry.returning){
    const back=clamp((k-1)/.55,0,1);
    x*=back;y*=back
   }
  }else{
   const a=entry.initial;
   lat=a.lat+(entry.lat-a.lat)*blend;lon=ang(a.lon+ang(entry.lon-a.lon)*blend);
   x=(cx-orb.offsetLeft)*blend;y=(cy-orb.offsetTop)*blend
  }
  orb.classList.toggle('enlarged',scale>1.045);
  orb.style.transform='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0) scale('+scale+')';
  pins.style.setProperty('--pin-scale',1/scale);paint(true)
 }
 function focus(i=selected,immediate=false){
  orb.classList.remove('enlarged');selected=i;let dest=sites[i],old=lat,startLon=lon,base=scale,goal=Math.max(-65,Math.min(64,dest.lat-17)),move=ang(dest.lon+9-lon);
  cancelAnimationFrame(anim);let time=performance.now(),duration=immediate||reduce()?0:620+Math.abs(move)*2.7;
  function tick(now){let u=duration?clamp((now-time)/duration,0,1):1,e=u<.5?4*u*u*u:1-(-2*u+2)**3/2;
   lat=old+(goal-old)*e;lon=ang(startLon+move*e);scale=base+(1-base)*e-.11*Math.sin(Math.PI*e);orb.style.transform='translate(-50%,-50%) scale('+scale+')';pins.style.setProperty('--pin-scale',1/scale);paint(u<1);if(u<1)anim=requestAnimationFrame(tick)}
  tick(time)
 }
 let drag=null;
 const diff=()=>{let [a,b]=[...pointer.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 function setDrag(){let p=pointer.values().next().value;drag=p&&{...p,lat,lon,scale,diff:diff()}}
 orb.addEventListener('pointerdown',e=>{if(e.target.closest('.spot')||e.button>0)return;cancelAnimationFrame(anim);orb.setPointerCapture(e.pointerId);pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});setDrag()});
 orb.addEventListener('pointermove',e=>{if(!pointer.has(e.pointerId)||!drag)return;pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointer.size>1||travel.pinching)return;let step=136/Math.max(210,orb.getBoundingClientRect().width);
  lon=ang(drag.lon-(e.clientX-drag.x)*step);lat=clamp(drag.lat+(e.clientY-drag.y)*step,-87,87);travel.reorient();paint(true)});
 for(let t of ['pointerup','pointercancel','lostpointercapture'])orb.addEventListener(t,e=>{if(pointer.delete(e.pointerId)){setDrag();paint()}});

 orb.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')){e.preventDefault();lon=ang(lon+({ArrowLeft:-9,ArrowRight:9}[e.key]||0));lat=clamp(lat+({ArrowUp:7,ArrowDown:-7}[e.key]||0),-87,87);travel.reorient();paint(true)}});
 new ResizeObserver(()=>paint()).observe(orb);window.addEventListener('resize',()=>paint());
 setInterval(()=>{if(mode===1&&!document.hidden)paint()},60000);
 Promise.all(['earth-blue-marble','earth-night','clouds'].map(n=>loadImg('assets/'+n+'.webp').catch(()=>loadImg('assets/'+n+'.jpg')))).then(images=>{
  const fallback=()=>{let next=c.cloneNode(false);c.replaceWith(next);c=next;render=software(c,images);paint()};
  try{render=makeGL(c,images)}catch(err){console.warn(err.message)}
  if(!render)fallback();else{c.addEventListener('webglcontextlost',fallback,{once:true});paint()}
 }).catch(()=>{by('earth').style.background='url(assets/earth-night.jpg) center/cover'});
 return {addCountries,focus,pickPoint,glide,zoomBy:k=>travel.step(k>1?1:-1),paint,get mode(){return mode},set mode(m){mode=m;orb.classList.toggle('other',mode!=0);paint()}};
}
