'use strict';
let leaflet=null,worldList=false,spotIndex=0,localDuel=false,turn=0,firstScore=null;
const dataCache={},letters=['A','B','C'];
const terrain=()=>chosen().area||dataCache[chosen().id],view=()=>terrain().views[spotIndex],bestView=()=>terrain().views[chosen().spot];
const fmtAngle=n=>n.toFixed(1).replace('.',',')+'°';
const txtDistance=v=>v.distance<1000?Math.round(v.distance)+' m':(v.distance/1000).toFixed(1).replace('.',',')+' km';
const coords=v=>[v.lat,v.lon];
const terrainJobs={};
async function loadTerrain(m){
 if(m.area)return m.area;
 if(!dataCache[m.id])terrainJobs[m.id]??=fetch('assets/terrain/'+m.id+'.json').then(r=>{
    if(!r.ok)throw Error('Missing terrain');return r.json()
 }).then(d=>dataCache[m.id]=d).finally(()=>delete terrainJobs[m.id]);
 return dataCache[m.id]||terrainJobs[m.id]
}
function skyNow(m){
 const now=new Date(),format=new Intl.DateTimeFormat('pl-PL',{hour:'2-digit',minute:'2-digit',timeZone:m.tz});
 let sun=SunCalc.getPosition(now,m.lat,m.lon),moon=SunCalc.getMoonPosition(now,m.lat,m.lon),sunTimes=SunCalc.getTimes(now,m.lat,m.lon);
 return `<div class="skydata"><div class="skytitle">Niebo teraz <span>${format.format(now)} · czas lokalny</span></div>
 <div><span>${icon('Sun')} Słońce</span><strong>${fmtAngle(sun.altitude/rad)}</strong></div><div><span>${icon('Moon')} Księżyc</span><strong>${fmtAngle(moon.altitude/rad)}</strong></div>
 <div><span>${icon('Sunrise')} Wschód</span><strong>${isNaN(sunTimes.sunrise)?'–':format.format(sunTimes.sunrise)}</strong></div><div><span>${icon('Sunset')} Zachód</span><strong>${isNaN(sunTimes.sunset)?'–':format.format(sunTimes.sunset)}</strong></div>
 <small>Wysokość nad horyzontem w miejscu misji. Runda ma własny, symulowany przebieg.</small></div>`
}
function destroyMap(){if(leaflet){leaflet.remove();leaflet=null}}
// Keep geographic groups stable while panning. A projected grid limits comparisons to nearby pins.
function cameraGroups(level){
 const groups=[],cells=new Map();
 for(const frame of atlasItems){
  const camera=atlasPoint(frame);
  if(!camera)continue;
  const p=L.CRS.EPSG3857.latLngToPoint(L.latLng(coords(camera)),level);
  const x=Math.floor(p.x/56),y=Math.floor(p.y/56);
  let group;
  if(level<5)group=cells.get(frame.country);
  else for(let i=x-1;i<=x+1&&!group;i++)for(let j=y-1;j<=y+1&&!group;j++)
   group=cells.get(i+','+j)?.find(g=>g.p.distanceTo(p)<56);
  if(!group){
   group={name:frame.country,frames:[],bounds:L.latLngBounds([]),p};
   groups.push(group);
   if(level<5)cells.set(frame.country,group);
   else{
    const key=x+','+y;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(group)
   }
  }
  group.frames.push(frame);group.bounds.extend(coords(camera))
 }
 for(const g of groups){
  const center=g.bounds.getCenter();
  g.lat=center.lat;g.lon=center.lng
 }
 return groups
}
function mapPlaces(){
 const bounds=leaflet.getBounds();
 const visible=point=>point&&bounds.contains(coords(point));
 const rows=atlasItems.map((a,i)=>visible(atlasPoint(a))?`<button data-act="frame" data-index="${i}"><img loading="lazy" src="${atlasSource(a).url}" alt=""><span><strong>${safe(a.name)}</strong><small>${safe(a.kind||a.station)}</small></span>${icon(a.photo?'MapPin':'Camera')}</button>`:'').join('');
 const sites=missions.map(n=>`<button data-act="fromlist" data-index="${n.i}"><img loading="lazy" src="assets/${n.id}.webp" alt=""><span><strong>${n.name}</strong><small>${n.country}</small></span>${icon(n.icon)}</button>`).join('');
 modal(`${rows?'<h2>Widoki w okolicy</h2><div class="worldlist">'+rows+'</div>':''}<h2>Wszystkie misje</h2><div class="worldlist">${sites}</div>`)
}
function mountMap(el,overview,savePick,entry,start){
 const map=L.map(el,{zoomControl:false,worldCopyJump:true,minZoom:2,maxZoom:19,attributionControl:true,zoomSnap:0,scrollWheelZoom:false,touchZoom:false,keyboard:false,doubleClickZoom:false,zoomAnimation:false,fadeAnimation:true});
 leaflet=map;
 // Leaflet div icons have a button role but no native keyboard activation.
 map.getContainer().addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.leaflet-marker-icon[role="button"]')){
   e.preventDefault();
   if(!e.repeat)e.target.click()
  }
 });
 const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',maxZoom:19,updateWhenIdle:true,updateWhenZooming:false,referrerPolicy:'strict-origin-when-cross-origin'});
 map.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener">Leaflet</a>');
 map.on('dblclick',e=>travel.step(e.originalEvent.shiftKey?-1.5:1.5,e.originalEvent));
 let relief,terrainOn=false,timeout;
 const dropBtn=by('surface'),notice=by('noMap');
 function surface(use){
  clearTimeout(timeout);
  notice.hidden=true;
  terrainOn=use;
  if(use){
   layer.remove();relief.addTo(map);
   if(!chosen().area&&!map.getBounds().intersects(relief.getBounds()))map.fitMission()
  }else{
   relief?.remove();layer.addTo(map)
  }
  if(dropBtn){dropBtn.innerHTML=icon(use?'Map':'Mountain')+(use?'OpenStreetMap':chosen().area?'Schemat':'Rzeźba terenu');dropBtn.onclick=()=>surface(!terrainOn)}
 }
 function unavailable(){
  if(map!==leaflet||terrainOn)return;
  if(!overview){
   surface(true);
   notice.textContent='Mapa ulic niedostępna. Przywrócono widok lokalny.';
   timeout=setTimeout(()=>notice.hidden=true,3200)
  }
  notice.hidden=false
 }
 // Leaflet still uses its map after firing tileerror and load.
 layer.on('loading',()=>{
  clearTimeout(timeout);notice.hidden=true;
  timeout=setTimeout(unavailable,8000)
 }).on('tileerror',()=>queueMicrotask(unavailable)).on('load',()=>clearTimeout(timeout));
 map.on('unload',()=>clearTimeout(timeout));
 // Spread overlapping labels in screen space. Keep the station coordinates and bearings intact.
 function spread(pins,gap){
  const anchors=pins.map(pin=>map.latLngToLayerPoint(pin.getLatLng()));
  const points=anchors.map(p=>p.clone());
  for(let pass=0;pass<4;pass++){
   for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
    const a=points[i],b=points[j],d=a.distanceTo(b);
    if(d>=gap)continue;
    const shift=d?a.subtract(b).multiplyBy((gap-d)/(2*d)):L.point(gap/2,0);
    points[i]=a.add(shift);points[j]=b.subtract(shift)
   }
  }
  pins.forEach((pin,i)=>{
   const offset=points[i].subtract(anchors[i]).round(),el=pin.getElement();
   el.style.translate=offset.x+'px '+offset.y+'px';
   el.style.setProperty('--leader',Math.hypot(offset.x,offset.y)+'px');
   el.style.setProperty('--direction',Math.atan2(offset.x,-offset.y)+'rad')
  })
 }
 const setPin=(v,html,cn,size,title)=>L.marker(coords(v),{icon:L.divIcon({html,className:'pin-map '+cn,iconSize:[size,size],iconAnchor:[size/2,size/2]}),title,alt:title,riseOnHover:true}).addTo(map);
 if(overview){
  if(start?.bounds)map.fitBounds(start.bounds,{padding:[39,82],maxZoom:12});
  else map.setView(entry?[entry.lat,entry.lon]:start?.center||[24,16],entry?3.3:start?.z||2);
  map.fitMission=()=>map.setView([24,16],2,{animate:false});surface(false);
  const photos=L.layerGroup().addTo(map);
  map.showPhotos=(points=[],select)=>{
   photos.clearLayers();
   for(let i=points.length-1;i>=0;i--){
    const point=points[i],title='Panorama 360° · '+Math.round(point.distance)+' m';
    const dot=L.marker(coords(point),{
     icon:L.divIcon({className:'photo-map'+(i?'':' nearest'),iconSize:[24,24],iconAnchor:[12,12]}),
     title,alt:title,riseOnHover:true,zIndexOffset:i?80:150
    }).addTo(photos);
    dot.on('click',()=>select(i))
   }
  };
  const group=L.layerGroup().addTo(map);
  let level,area;
  function locationsOnMap(e){
   const next=Math.round(map.getZoom());
   if(e?.type==='zoom'&&level===next)return;
   if(level!==next||!area.contains(map.getBounds())){
    level=next;area=map.getBounds().pad(.5);group.clearLayers();
    function add(point,html,style,label,click){
     if(!area.contains(coords(point)))return;
     const pin=setPin(point,html,style,38,label);
     group.addLayer(pin);
     pin.getElement().setAttribute('aria-label',label);
     pin.bindTooltip(safe(label),{direction:'top',offset:[0,-20]});
     pin.on('click',click)
    }
    for(const m of missions){
     const multi=m.city&&level<13;
     if(multi&&m!==citySites[0])continue;
     add(m,multi?'8':icon(m.icon),'quest-mark',multi?'Wrocław · 8 miejsc':m.name,()=>multi?cityGuide():newSite(m))
    }
    for(const g of cameraGroups(level)){
     const a=g.frames[0],count=g.frames.length;
     if(count===1)add(g,icon(a.photo?'MapPin':'Camera'),'atlasPin','Atlas · '+(a.photo?a.name:a.station),()=>previewFrame(a));
     else{
      const label=(level<5?g.name:'Atlas')+' · widoki: '+count;
      add(g,count,'atlasPin photoCluster',label,()=>travel.expand(g.bounds))
     }
    }
   }
   spread(group.getLayers(),45)
  }
  locationsOnMap();map.on('zoom moveend',locationsOnMap);
  if(atlasItems.length===atlas.length)atlasReady.then(()=>{
   if(map===leaflet&&atlasItems.length>atlas.length){level=null;locationsOnMap()}
  });
 }else{
  const area=terrain(),views=area.views,m=chosen();
  if(m.area){
   const lines=[];
   for(let r=1;r<6;r++)lines.push(L.circle(coords(m),{radius:r*views[1].distance/3,color:'#659db9',weight:1,opacity:.32,fill:false,interactive:false}));
   for(const v of views)lines.push(L.polyline([coords(v),coords(m)],{color:'#accde3',weight:1,opacity:.48,interactive:false}));
   relief=L.layerGroup(lines);
   map.getContainer().classList.add('survey')
  }else relief=L.imageOverlay('assets/terrain/'+m.id+'.webp',reliefBounds[m.id],{attribution:'<a href="assets/terrain/credits.txt" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>'});
  const bounds=L.latLngBounds([coords(m),...views.map(coords)]);
  map.fitMission=()=>{
   const compact=small();
   map.fitBounds(bounds,{animate:false,paddingTopLeft:compact?[45,88]:[85,110],
    paddingBottomRight:compact?[86,m.area?54:87]:[113,114],maxZoom:m.area?16.5:15});
   map.homeZoom=map.getZoom();map.baseCenter=map.getCenter()
  };
  map.fitMission();surface(true);
  const marker=setPin(m,icon(m.area?'MapPin':'MountainSnow'),'summit',48,m.name);
  marker.bindTooltip(m.name,{permanent:true,opacity:1,direction:'top',offset:[0,-28],className:'tag-map'});
  const pins=views.map((v,i)=>{let point=setPin(v,letters[i],'position',34,v.name);point.on('click',()=>{savePick(i);fx()});point.bindTooltip(v.name,{direction:'top',offset:[0,-18]});return point});
  const spacePins=()=>spread(pins,39);
  map.on('zoom',spacePins);spacePins();
  const line=L.polyline([],{color:'#ffd34e',weight:3,opacity:1,dashArray:'6 7'}).addTo(map);
  const beam=L.polygon([],{color:'#ffd34e',opacity:.34,weight:1,fillOpacity:.15}).addTo(map);
  function ray(p,d,b){let k=d/111200;return [p.lat+k*Math.cos(b*rad),p.lon+k*Math.sin(b*rad)/Math.cos(p.lat*rad)]}
  map.updatePin=()=>{
   let v=view();line.setLatLngs([coords(v),coords(m)]);
   beam.setLatLngs([coords(v),ray(v,v.distance*.98,v.bearing+9),ray(v,v.distance*.98,v.bearing-9)]);
   pins.forEach((p,i)=>{p.getElement().classList.toggle('on',i===spotIndex);p.setZIndexOffset(i===spotIndex?500:0)});
   if(!entry&&map.getZoom()<map.homeZoom+1&&(!map.getBounds().contains(coords(v))||!map.getBounds().contains(coords(m))))map.fitMission()
  };
 }
 const refit=by('refit');
 refit.onclick=()=>travel.refit();
 travel.mount(map,overview,entry);
 return map;
}
function newSite(m,day=null,opponent=null){
 closeDialog();draft=m.custom?m:null;current=m.i;track=m.slot;dailyDay=day;rival=opponent;spotIndex=0;
 if(day||opponent!==null||draft)localDuel=false;
 openPlan(false)
}
async function describeDay(el,day){
 try{
  const result=await dailyResult(day);
  el.textContent='Kadr dnia · '+day+' UTC · '+(result?'Wynik '+money(result.points)+' pkt. Teraz trening.':'Wejście do wizjera zużywa jedyną próbę.')
 }catch{el.textContent='Pamięć niedostępna. Możesz zagrać treningowo.'}
}
function choosePoint(i){
 spotIndex=i;let v=view();
 document.querySelectorAll('.location').forEach((el,k)=>{el.classList.toggle('on',i===k);el.setAttribute('aria-pressed',String(i===k))});
 leaflet?.updatePin?.();travel.choose(i)
}
function switchDuel(enabled){
 localDuel=enabled;
 document.querySelectorAll('.playmode').forEach((e,i)=>{e.classList.toggle('on',i===+enabled);e.setAttribute('aria-pressed',String(i===+enabled))});
 by('startButton').innerHTML=icon('Camera')+(enabled?'Gracz 1 · Start':'Wejdź do wizjera')
}
async function openPlan(overview=false,retain=false,entry=null,start=null){
 if(!entry)travel.reset();
 else if(!overview){
  try{await loadTerrain(chosen())}catch{travel.reset();globe.focus(current);toast('Nie udało się wczytać profilu terenu.');return}
  if(!travel.accepts(entry))return
 }
 destroyMap();let el=by('planner'),m=chosen();worldList=overview;
 if(entry){
  // Keep the globe composited during the crossfade instead of hiding and rebuilding it.
  scene='planner';el.hidden=false;by('explore').classList.add('bridge');by('layers').hidden=true;window.scrollTo(0,0)
 }else show('planner');
 if(!retain){turn=0;firstScore=null;spotIndex=0}
 el.classList.toggle('worldMap',overview);
 const back=actionButton('home','Earth','Glob','secondary small');
 const shell=`<div class="mapstage"><div id="map" aria-label="Interaktywna mapa"></div><div class="mapTools">${back}${overview?actionButton('places','MapPin','Miejsca','secondary small'):'<button class="secondary small" id="surface"></button>'}<button id="refit" class="round" aria-label="Pokaż wszystkie punkty" title="Pokaż wszystkie punkty">${icon('LocateFixed')}</button></div><div class="mapzoom rocker"><button class="round" data-act="closer" aria-label="Powiększ">${icon('Plus')}</button><button class="round" data-act="further" aria-label="Pomniejsz">${icon('Minus')}</button></div><div id="zoomTip"></div><div id="noMap" role="status" hidden>Mapa niedostępna. Skorzystaj z przycisku „Miejsca”.</div></div>`;
 if(overview){
  el.innerHTML=shell;
  mountMap('map',true,null,entry,start);return;
 }
 prepareSky(m.type);
 if(!terrain()){
  el.innerHTML='<div class="load"><div class="pulse">'+icon('MountainSnow')+'</div>Wczytuję profil terenu… '+back+'</div>';
  try{
   await loadTerrain(m);
  }catch{if(scene!=='planner'||m!==chosen()||worldList)return;el.innerHTML='<div class="load">Nie udało się wczytać terenu. '+actionButton('plan','RefreshCcw','Spróbuj ponownie')+back+'</div>';return}
  if(scene!=='planner'||m!==chosen()||worldList)return;
 }
 let area=terrain();
 el.innerHTML=shell+`<aside class="planning">
 <div class="planTop"><img src="assets/${m.id}.webp" alt=""><div><div class="eyebrow">${icon(m.icon)} ${m.country}</div><h2>${m.name}</h2><span>${m.area?'Stanowiska wirtualne':area.target.alt+' m n.p.m.'} · ${m.difficulty}</span></div></div>
 ${m.custom||m.area||m.pro||dailyDay||rival!==null?'<div class="brief"><strong>'+m.line+' '+m.line2+'</strong> · '+m.text+'</div>':''}
 <h3>Wybierz stanowisko ${m.city?actionButton('city','Map','Wrocław','textlink'):''}</h3>
 <p class="hint">Zjawisko przejdzie na azymucie <strong>${fmtAngle(bestView().bearing)}</strong>. Wybierz najbliższy kierunek.</p>
 <div class="options">${area.views.map((v,i)=>`<button data-act="point" data-index="${i}" class="location"><span class="letter">${letters[i]}</span><span class="locName">${v.name}<small>${txtDistance(v)} od celu</small></span><b>${fmtAngle(v.bearing)}</b></button>`).join('')}</div>
 <div class="real"><button class="gold" data-act="look">${icon('Binoculars')} Panorama 360°</button>${localPhotos[m.id]?'<button data-act="photolook" title="Prawdziwe zdjęcia panoramiczne z okolicy">'+icon('Images')+'Zdjęcia 360°</button>':scouting[m.id]?actionButton('scout','Image','Zdjęcie',''):''}<button data-act="now">${icon('SunMoon')}Niebo teraz</button></div>
 ${m.custom?'':dailyDay?'<div class="brief gold" id="dayNotice" role="status"></div>':rival!==null?'<div class="brief gold">Pobij '+money(rival)+' pkt · wynik z linku, bez weryfikacji</div>':turn===1?'<div class="eyebrow">Pojedynek · Drugi gracz</div>':'<div class="seg">'+actionButton('solo','UserRound','Solo','playmode')+actionButton('duel','Users','2 graczy lokalnie','playmode')+'</div>'}
 <button class="primary" data-act="begin" id="startButton"></button>
 <small class="note">90 sekund · jedno zdjęcie · symulacja</small>
 </aside>`;
 if(dailyDay)describeDay(by('dayNotice'),dailyDay);
 if(turn===1)by('startButton').innerHTML=icon('Camera')+'Gracz 2 · Start';else switchDuel(localDuel);
 mountMap('map',false,choosePoint,entry);choosePoint(spotIndex)
}
