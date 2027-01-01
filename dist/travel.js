'use strict';
// A single eased zoom target survives changes of projection and DOM layers.
const travel=(()=>{
 const home=by('explore'),plan=by('planner'),floor=.08;
 let z=1,dest=1,map=null,overview=false,entry=null,loading=false,dirty=false,raf=0,prev=0;
 let targetPoint,initialCenter,lastWheel=0,lastPaint=0,lastZ=0,fold=4,free=false,nearby=null,asked='',request=null;
 // Mission stops are relative to the bounds of all three stations. World zoom stays geographic.
 const region=4,sites=5,station=7.5,panorama=9;
 const stops=[1,region,sites,station,panorama];
 let scaleBar=null;
 let lastStep=1,photoChoice=null,selected=-1,zoomTip='',landing=panorama,prepared='',hold=0,held=false,pinch=null,panDrag=false;
 const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
 const active=()=>!by('dialog').open&&((scene==='explore'&&by('shelf').hidden)||scene==='planner');
 const restart=()=>{if(!raf){prev=performance.now();raf=requestAnimationFrame(tick)}};
 const latlon=p=>L.latLng(p.lat,p.lon??p.lng);
 function reset(){
  cancelAnimationFrame(raf);clearTimeout(hold);held=false;raf=0;z=dest=1;entry=map=null;loading=dirty=free=false;
  initialCenter=targetPoint=scaleBar=null;landing=panorama;selected=-1;fold=4;overview=false;lastWheel=0;
  request?.abort();request=nearby=null;photoChoice=null;panDrag=false;asked=prepared=zoomTip='';pinch=null;
  ground.hide();restoreHome()
 }
 function restoreHome(){
  home.classList.remove('bridge','descending');home.style.removeProperty('--flight');home.style.opacity='';home.inert=false
 }
 function anchorMap(point,anchor){
   const rect=by('map').getBoundingClientRect();
   targetPoint={coords:point,offset:L.point(anchor.x-rect.left-rect.width/2,anchor.y-rect.top-rect.height/2)}
 }
 function setStart(e){
   if(map){
    initialCenter=map.getCenter();targetPoint=null;
    if(e&&!ground.opened){
     const anchor={x:e.clientX,y:e.clientY},rect=by('map').getBoundingClientRect();
     const mouse=L.point(anchor.x-rect.left,anchor.y-rect.top);
     if(!L.bounds([0,0],map.getSize()).contains(mouse))return;
     // Use fractional projected pixels so trackpad ticks do not accumulate rounding errors.
     const value=map.getZoom(),offset=mouse.subtract(map.getSize().divideBy(2));
     const point=map.unproject(map.project(initialCenter,value).add(offset),value);
     anchorMap(point,anchor);
     if(!overview)free=true;
     else if(home.hidden&&(!entry.anchor||Math.abs(entry.lat-point.lat)>1e-5||Math.abs(ang(entry.lon-point.lng))>1e-5)){
      const lat=point.lat,lon=point.wrap().lng;
      entry={i:-1,lat,lon,anchor,initial:{lat,lon},returning:true}
     }
    }
   }else if(!entry||e){
    if(entry?.anchor&&entry.anchor.x===e.clientX&&entry.anchor.y===e.clientY)return;
    const point=globe.pickPoint(e?.clientX,e?.clientY);
    if(!point)return false;
    entry=point;
    if(entry.i>=0)loadTerrain(missions[entry.i]).catch(()=>{})
   }
 }
 function canLand(){return !overview||nearby&&(ground.opened||photoChoice)}
 function limit(){
  if(overview)return canLand()?22.7:19;
  return entry?.i<0?19:panorama+Math.log2(3.2)/.39
 }
 function seek(to,e){
   if(!active()||(!map&&scene==='planner'&&!entry))return;
   if((e||!entry||!raf&&!loading)&&setStart(e)===false)return;
   if(!entry)return;
   if(to!==dest)lastStep=Math.sign(to-dest);
   const max=e&&map&&!ground.opened&&!overview?station:limit();
   dest=clamp(to,floor,max);restart()
 }
 function step(delta,e){
   if(!active())return;
   if(!raf&&map&&overview&&z<landing-.4)z=dest=map.getZoom();
   if(z<=1.05&&!map&&!raf)entry=null;
   if(!map&&delta<0&&z<=1)delta*=.48;
   seek(dest+delta,e)
 }
 function mount(m,world,arrived){
  map=m;overview=world;loading=false;free=false;selected=world?-1:spotIndex;
  landing=world?19.15:panorama;zoomTip='';prepared='';lastPaint=0;lastZ=m.getZoom();dirty=false;
  if(world&&arrived)fold=3.7;
  if(!arrived){
   z=dest=world?m.getZoom():sites;fold=world?2:4;const mid=m.getCenter();
   entry={i:world?-1:current,lat:mid.lat,lon:mid.lng,initial:world?{lat:mid.lat,lon:mid.lng}:{lat:chosen().lat-17,lon:chosen().lon+9}}
  }
  if(!world){
   scaleBar=document.createElement('div');scaleBar.setAttribute('role','group');
   scaleBar.className='zoomStops';
   scaleBar.setAttribute('aria-label','Poziom przybliżenia');
   for(const [i,name] of ['Glob','Okolica','Stanowiska','Wybrane stanowisko','Panorama'].entries()){
    const btn=document.createElement('button');
    btn.setAttribute('aria-label',name);
    btn.onclick=()=>{
     free=false;targetPoint=null;
     if(stops[i]===panorama)look();else seek(stops[i])
    };
    scaleBar.append(btn)
   }
   by('map').parentElement.append(scaleBar);
   markStop()
  }
  initialCenter=m.getCenter();targetPoint=null;
  if(world&&entry.anchor)anchorMap(latlon(entry),entry.anchor);
  if(pinch)m.dragging.disable();
  m.on('dragstart',()=>{
   if(map!==m)return;
   cancelAnimationFrame(raf);raf=0;dest=z=world?m.getZoom():z;free=true;finishMap();panDrag=true
  });
  m.on('dragend',()=>{panDrag=false;if(overview)search();else hint()});
  m.on('moveend',()=>{if(m===map&&!raf&&!dirty&&overview&&z>=14.7)search()});
  m.on('resize',()=>{
   if(m!==map)return;
   if(!world&&!free&&!ground.opened){
    m.fitMission();
    if(!raf)restart()
   }
   hint()
  });
  hint();
  if(arrived){bridge();restart()}else if(world&&z>=14.7)search()
 }
 function markStop(){
  if(!scaleBar)return;
  const i=z<3?0:z<4.55?1:z<6?2:z<landing-.55?3:4;
  const btn=scaleBar.children[i];
  if(!btn.hasAttribute('aria-current')){
   scaleBar.querySelector('[aria-current]')?.removeAttribute('aria-current');
   btn.setAttribute('aria-current','step')
  }
 }
 function reorient(){if(!map&&!loading){entry=null;cancelAnimationFrame(raf);raf=0;dest=z}}
 function expand(bounds){
  if(!overview||!map)return;
  if(z>=18){mapPlaces();return}
  initialCenter=map.getCenter();
  const destZoom=clamp(map.getBoundsZoom(bounds,false,[96,160]),z+1,Math.min(19,z+4));
  const point=bounds.getCenter();
  seek(destZoom);
  targetPoint={coords:point,from:z,to:destZoom}
 }
 function refit(){
  if(!map)return;
  ground.hide();cancelAnimationFrame(raf);raf=0;finishMap();free=false;targetPoint=null;
  map.fitMission();z=dest=overview?map.getZoom():sites;initialCenter=map.getCenter();markStop();
  if(overview){nearby=null;fold=2;asked='';request?.abort();map.showPhotos()}
  hint()
 }
 function choose(i){
  if(!map||overview||selected===i)return;
  selected=i;free=false;prepared='';
  if(ground.opened){
   map.setView(coords(view()),map.getZoom(),{animate:false});
   ground.change(true)
  }else if(z>sites+.8){map.panTo(coords(view()),{animate:!reduce(),duration:.35})}
  else if(z<sites-.3&&!loading)look(false,true);
  hint()
 }
 function look(photo=false,focusOnly=false){
  if(!map)return;
  if(!overview){
   free=false;
   if(!focusOnly){photoChoice=photo;ground.prefer(photo)}
   if(z>landing-.95&&ground.opened){ground.change();return}
  }
  if(overview)photoChoice=true;
  setStart();seek(focusOnly?sites:landing)
 }
 function hint(text){
   if(!map||!by('zoomTip'))return;
   let t=text||(overview?(nearby?'Zdjęcie 360° · '+Math.round(nearby.distance)+' m':z>15?'Szukam panoram w okolicy…':'Wybierz aparat lub przybliż grupę zdjęć'):(letters[spotIndex]+' · '+view().name+' · widok 360°'));
   const enabled=!overview||!!nearby;
   if(zoomTip===t+enabled)return;
   zoomTip=t+enabled;
   by('zoomTip').innerHTML=enabled?actionButton('look','Binoculars',safe(t),'panoTip'):'<span class="panoTip">'+icon('MapPin')+safe(t)+'</span>'
 }
 async function search(){
  if(!map||!overview||ground.opened||panDrag)return;
  if(z<14.7){request?.abort();if(asked)map.showPhotos();nearby=null;asked='';hint();return}
  const p=map.getCenter().wrap(),key=p.lat.toFixed(4)+'/'+p.lng.toFixed(4);
  if(asked===key)return;
  asked=key;request?.abort();nearby=null;map.showPhotos();request=new AbortController();let own=request;
  hint('Szukam panoram w okolicy…');
  const timeout=setTimeout(()=>own.abort(),10500);
  try{
   const list=await ground.search(p,own.signal);
   if(request!==own||!map||!overview||key!==asked)return;
   if(z<14.7||map.getCenter().wrap().distanceTo(p)>30){asked='';if(!raf)search();return}
   nearby=list[0]||null;
   if(!nearby){dest=Math.min(19,dest);hint('Brak zdjęć 360° w pobliżu. Przesuń mapę.');return}
   ground.setRoute(list);
   map.showPhotos(list,i=>{
    if(!overview||!map||asked!==key)return;
    ground.setRoute(list,i);look(true)
   });
   hint();
  }catch{if(request===own&&asked===key)hint('Zdjęcia są niedostępne. Przesuń mapę, by spróbować ponownie.')}
  finally{clearTimeout(timeout)}
 }
 function bridge(){
  let mix=ease(Math.max(1.05,fold-1.28),fold,z);
  if(map&&mix>=.9999){home.hidden=true;return}
  home.hidden=false;home.classList.toggle('bridge',!!map);home.inert=!!map;
  let amount=ease(1.48,fold,z);
  home.style.opacity=String(1-mix);home.style.setProperty('--flight',(1-ease(fold-1.8,fold-.36,z)).toFixed(3));
  home.classList.toggle('descending',z>1.55);
  const rect=map?by('map').getBoundingClientRect():null;
  const cx=rect?rect.left+rect.width/2:small()?innerWidth*.5:(innerWidth-clamp(innerWidth*.32,380,510))*.5;
  const cy=rect?rect.top+rect.height/2:small()?clamp(innerHeight*.35,255,490)*.5:innerHeight*.5;
  globe.glide(entry,2**((z-1)*.63),amount,cx,cy)
 }
 function mapCenter(value){
  if(overview&&ground.viewpoint){
   initialCenter=latlon(ground.viewpoint);targetPoint=null;
   return initialCenter
  }
  if(overview||free){
   if(targetPoint?.from!==undefined){
    const t=ease(targetPoint.from,targetPoint.to,value);
    const start=map.project(initialCenter,value),end=map.project(targetPoint.coords,value);
    return map.unproject(start.add(end.subtract(start).multiplyBy(t)),value)
   }
   const loc=targetPoint?map.unproject(map.project(targetPoint.coords,value).subtract(targetPoint.offset),value):initialCenter;
   if(overview||targetPoint||z<=sites+.5)return loc;
   const near=latlon(view()),w=ease(sites+.5,station,z);
   return L.latLng(loc.lat+(near.lat-loc.lat)*w,loc.lng+ang(near.lng-loc.lng)*w)
  }
  const point=latlon(view()),mid=map.baseCenter;
  const u=ease(sites,station,z);
  return L.latLng(mid.lat+(point.lat-mid.lat)*u,mid.lng+(point.lng-mid.lng)*u)
 }
 function finishMap(){
   if(!map||!dirty)return;
   dirty=false;map.fire('viewreset');map._moveEnd(true);lastZ=map.getZoom()
 }
 function renderMap(now){
   markStop();
   const value=overview?clamp(z,2,19):map.homeZoom+.65*(clamp(z,region,station)-sites);
   if(!ground.opened||z<landing||map.getZoom()!==value){
    if(!dirty){map.stop();map._moveStart(true);dirty=true}
    const center=mapCenter(value);
    // Transform loaded tiles continuously, and replace them at intermediate scales.
    map._move(center,value,{pinch:true,round:false});
    if(now-lastPaint>210&&Math.abs(value-lastZ)>(value<lastZ?.8:1.55)&&z<landing-.4){
     map.fire('zoom');lastPaint=now;lastZ=value
    }
   }
   if(!overview&&z>=region&&!ground.opened){
    const usePhoto=photoChoice??!!localPhotos[chosen().id],key=current+'/'+spotIndex+'/'+usePhoto;
    if(prepared!==key){prepared=key;ground.prepare(usePhoto).catch(()=>{})}
   }
   if(!overview||z<14.7||nearby)hint();
   if(overview&&nearby&&!ground.opened&&map.getCenter().wrap().distanceTo(latlon(nearby))>600){
    nearby=null;asked='';map.showPhotos();dest=Math.min(dest,19)
   }
   if(canLand()&&z>landing-1.1){
    const blend=ease(landing-1.1,landing,z);
    if(!ground.opened){
     if(!overview)ground.prefer(photoChoice??!!localPhotos[chosen().id]);
     ground.show(overview);photoChoice=null
    }
    ground.zoom(z-landing,blend);plan.inert=blend>.6
   }else if(ground.opened){
    ground.hide();plan.inert=false;photoChoice=null;
   }
 }
 function tick(now){
   raf=0;if(!active()||!entry)return;
   const dt=clamp(now-prev,2,85);prev=now;
   // Do not leave two projections half-visible after a short wheel gesture.
   if(Math.abs(dest-z)<.065&&!pinch&&!held){
    const base=fold===2?1:2.72;
    if(dest>base&&dest<fold)dest=lastStep>0?fold:fold===2?1:2.28;
    if(map&&canLand()&&dest>landing-1.1&&dest<landing)
     dest=lastStep>0?landing:landing-1.12
   }
   const diff=dest-z;
   const slow=map&&!overview&&!reduce()&&Math.abs(z-sites)<.6;
   const speed=slow ? .0025 : .020;
   z+=Math.sign(diff)*Math.min(Math.abs(diff)*(1-Math.exp(-dt/(reduce()?32:94))),dt*speed);
   if(Math.abs(dest-z)<.006)z=dest;
   if(!map&&z>2.765&&dest>2.765&&!loading){
    loading=true;if(entry.i>=0&&entry.i!==current)updateMission(entry.i,false);
    openPlan(entry.i<0,false,entry);
    if(map)return; // synchronous world map mount has already restarted the camera
   }
   if(loading&&!map){z=Math.min(2.84,z);bridge();if(dest<2.765)loading=false;else return}
   if(map&&z<Math.max(1.08,fold-1.27)&&!loading){
    request?.abort();asked='';nearby=null;photoChoice=null;
    finishMap();ground.hide();destroyMap();map=scaleBar=null;overview=false;landing=panorama;
    plan.hidden=true;plan.inert=false;home.hidden=false;restoreHome();scene='explore';by('shelf').hidden=true;
    updateMedals();updateMission(current,false);ensureCard();fold=4
   }
   if(!map||z<=fold+.12||!home.hidden)bridge();
   if(map)renderMap(now);
   if(z!==dest){if(!raf)raf=requestAnimationFrame(tick);return}
   if(!map&&z<=1.05)entry=null;
   finishMap();
   if(overview&&map)search()
 }
 function up(){
   if(ground.opened){seek(overview?16.8:sites);return true}
   return false
 }
 const accepts=a=>entry===a&&loading&&active();
 document.addEventListener('wheel',e=>{
   if(!active()||e.target.closest('dialog,#shelf'))return;
   const t=performance.now();
   if(scene==='planner'&&e.target.closest('.planning')&&!ground.opened&&t-lastWheel>650){
    const aside=e.target.closest('.planning');
    if(aside.scrollHeight>aside.clientHeight+1||small())return
   }
   if(e.target.closest('#cards')&&Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
   if(Math.abs(e.deltaY)<.01)return;
   e.preventDefault();e.stopPropagation();lastWheel=t;
   const dy=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?370:1);
   const v=clamp(-dy*(e.ctrlKey?.042:.0082),-4.1,4.1);
   step(v*(z>landing?.58:1),e)
 },{capture:true,passive:false});
 const gap=touch=>Math.hypot(touch[0].clientX-touch[1].clientX,touch[0].clientY-touch[1].clientY);
 document.addEventListener('touchstart',e=>{
   if(!active()||e.touches.length!==2||!e.target.closest('#orb,#map,#panoCanvas'))return;
   const [a,b]=e.touches;
   const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
   const target=document.elementFromPoint(x,y);
   if(!target?.closest('#orb,#map,#panoCanvas'))return;
   pinch={d:gap(e.touches)};
   e.preventDefault();if(map)map.dragging.disable()
 },{capture:true,passive:false});
 document.addEventListener('touchmove',e=>{
   if(!pinch||e.touches.length!==2||!active())return;
   e.preventDefault();let d=Math.max(2,gap(e.touches));let delta=Math.log2(d/Math.max(2,pinch.d));pinch.d=d;
   const [a,b]=e.touches;
   step(delta*(z<3.25?2.45:overview&&z<landing?3.6:1.95),{clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2})
 },{capture:true,passive:false});
 for(let evt of ['touchend','touchcancel'])document.addEventListener(evt,e=>{if(pinch&&e.touches.length<2){pinch=null;if(map)map.dragging.enable();if(entry)restart()}},true);
 const buttonDir=e=>e.target.closest('[data-act=closer],[data-act=zin]')?1:e.target.closest('[data-act=further],[data-act=zout]')?-1:0;
 document.addEventListener('pointerdown',e=>{
  const dir=buttonDir(e),lens=scene==='hunt'?game:null;
  if(!dir||(!lens&&!active())||e.button!==0)return;
  clearTimeout(hold);held=false;
  let time=performance.now()+165;
  const loop=()=>{
   if(lens){
    if(game!==lens||lens.paused||lens.done)return;
    held=true;nudgeLens(lens,dir*.1);hold=setTimeout(loop,90);return
   }
   if(!active())return;
   const now=performance.now();
   const boundary=dir>0?limit():floor;
   held=true;
   const rate=overview ? .0076 : Math.abs(dest-sites)<.6 ? .0025 : .0047;
   if(dest!==boundary)step(dir*clamp((now-time)*rate,.12,1));
   time=now;
   hold=setTimeout(loop,65)
  };
  hold=setTimeout(loop,255)
 },true);
 // Hiding a layer blurs its focused button. Only an actual window blur ends a hold.
 for(let evt of ['pointerup','pointercancel','blur'])window.addEventListener(evt,event=>{
  if(evt==='blur'&&event.target!==window)return;
  clearTimeout(hold);
  if(held)setTimeout(()=>{if(held&&entry)restart();held=false},50)
 },true);
 document.addEventListener('click',e=>{if(held&&buttonDir(e)){e.preventDefault();e.stopImmediatePropagation();held=false;if(entry)restart()}},true);
 document.addEventListener('keydown',e=>{
  if(!active()||e.target.matches('input,textarea'))return;
  if(e.key==='Escape'&&up()){e.preventDefault();e.stopImmediatePropagation();return}
  if(['+','=','-','_'].includes(e.key)){e.preventDefault();step((e.key==='-'||e.key==='_')?-1:1)}
 },true);
 return {reset,mount,expand,step,accepts,choose,look,up,refit,reorient,get pinching(){return !!pinch}}
})();
