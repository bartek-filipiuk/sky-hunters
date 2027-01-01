'use strict';
// Cheap offline checks. Run before the first change, even without npm ci.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {resolveAsset}=require('./serve.cjs');
const {quests,missions,ideal,zoomTarget}=require('../dist/model.js');
const sites=require('./terrain/sites.json');
const dist=path.resolve(__dirname,'../dist');
const read=f=>fs.readFileSync(path.join(dist,f),'utf8');

function exists(name){
  const res=resolveAsset('/'+name);
  assert(res && fs.statSync(res.file).size>0,'Brak pliku: '+name);
  return res;
}
for(const dir of [dist,__dirname]){
  for(const name of fs.readdirSync(dir).filter(n=>/\.c?js$/.test(n))){
    new vm.Script(fs.readFileSync(path.join(dir,name),'utf8'),{filename:name});
  }
}
assert.equal(resolveAsset('/?from=check').file,path.join(dist,'index.html'));
assert.equal(resolveAsset('/docs/ARCHITEKTURA.md'),undefined);
assert.equal(resolveAsset('/%2e%2e%2fpackage.json'),undefined);
for(const page of ['index.html','plan.html','editor.html']){
  for(const [,url] of read(page).matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!/^(https?:|#)/.test(url)) exists(url.split('#')[0]);
  }
}
const scripts=[...read('index.html').matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
const core=['vendor/leaflet.js','vendor/suncalc.js','model.js','world.js','optics.js','scenery.js','storage.js','campaign.js','app.js','relief.js','map.js','panorama.js','travel.js','community.js','atlas.js','play.js'];
assert.deepEqual(scripts.filter(x=>core.includes(x)),core,'Sprawdź kolejność skryptów defer');
for (const name of ['earth-blue-marble.jpg','earth-night.jpg','clouds.jpg','earth-blue-marble.webp','earth-night.webp','clouds.webp','moon.jpg','avatar.webp','space.webp','terrain/credits.txt'])exists('assets/'+name);
for (const name of ['photos.txt','credits.txt','fonts/space2.ttf','fonts/manrope.ttf','vendor/icons.svg'])exists(name);
for(const file of ['review.html','review.js','review.css','published.json','places/PL-batch.json']){
  assert.equal(resolveAsset('/'+file),undefined);
}
const catalogue=JSON.parse(read('places/index.json'));
const validatePlace=vm.runInNewContext(read('atlas.js')+'\nvalidPlace');
assert(catalogue.length<=1000&&catalogue.every(validatePlace));
assert.equal(new Set(catalogue.map(p=>p.id)).size,catalogue.length);
const publishedFiles=new Set(['credits.txt','index.json']);
for(const {photo} of catalogue)for(const ext of ['.webp','-sm.webp']){
  const name=photo.sha1+ext;
  assert(!publishedFiles.has(name));
  publishedFiles.add(name);
  exists('places/'+name)
}
assert.deepEqual(new Set(fs.readdirSync(path.join(dist,'places'))),publishedFiles);
console.log(catalogue.length+' places, matching photos and private review boundary OK');
const ids=missions.filter(m=>!m.area).map(m=>m.id);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual(sites.map(s=>s[0]).sort(),ids.slice().sort());
assert.equal(ideal.length,ids.length);
assert.equal(zoomTarget.length,missions.length);
const bounds=vm.runInNewContext(read('relief.js')+'\nreliefBounds');
const references=vm.runInNewContext(read('panorama.js').split('const ground=')[0]+'\nscouting');
const photos=vm.runInNewContext(read('panorama.js').split('const ground=')[0]+'\nlocalPhotos');
const attribution=read('photos.txt');
let n=0,f=0;
assert.equal(new Set(missions.map(m=>m.id)).size,20);
assert.equal(missions.filter(m=>m.city).length,8);
for(const m of missions.filter(m=>m.area)){
  exists('assets/'+m.id+'.webp');
  if(m.city)assert(references[m.id]);
  assert.equal(m.area.views.length,3);
  for(const v of m.area.views){
    assert([v.lat,v.lon,v.bearing,v.angle,v.distance].every(Number.isFinite));
    n++
  }
}
for(const [id,[ref,author,cc]] of Object.entries(references)){
  exists('assets/scouting/'+id+'.jpg');
  for(const item of [ref,author,cc])assert(attribution.includes(item),id)
}
for(const m of missions.filter(m=>!m.area)){
  const config=sites.find(s=>s[0]===m.id);
  const local='assets/terrain/'+m.id;
  const data=JSON.parse(read(local+'.json'));
  assert.equal(data.id,m.id);
  assert.deepEqual(config[1].slice(1),[m.lat,m.lon,data.target.alt],m.name);
  assert.equal(data.views.length,3);
  assert.equal(config[2].length,3);
  assert.ok(Number.isInteger(ideal[m.i])&&data.views[ideal[m.i]]);
  assert.ok(zoomTarget[m.i]>=.7&&zoomTarget[m.i]<=3.2);
  assert.equal(bounds[m.id].length,2);
  new Intl.DateTimeFormat('pl-PL',{timeZone:m.tz});
  exists('assets/'+m.id+'.webp');exists('assets/sky-'+m.type+'.webp');exists(local+'.webp');
  for(const [j,v] of data.views.entries()){
    assert.deepEqual([v.name,v.lat,v.lon],config[2][j],m.name);
    assert.equal(v.layers.length,6);
    assert.ok(v.layers.every(a=>a.length===1800&&a.every(Number.isFinite)));
    exists('assets/vistas/'+m.id+'-'+j+'.webp');n++;
  }
  if(!photos[m.id])exists('assets/scouting/'+m.id+'.jpg');
  for(const pic of photos[m.id]||[]){
    exists('assets/real/'+pic.src);
    assert.ok(attribution.includes(pic.src)&&attribution.includes(pic.px||pic.ref),pic.src);f++;
  }
}
console.log('Pliki gry i źródła danych ✓  Misje: '+quests.length+'  Stanowiska: '+n+'  360°: '+f);

const {events,geometry,idealPose,sceneScore,passAt}=require('../dist/model.js');
const {atlas:frames,atlasQuest,atlasCamera}=vm.runInNewContext(read('atlas.js')+'\n;({atlas,atlasQuest,atlasCamera})',{events,localPhotos:photos});
const rounds=frames.map(a=>atlasQuest(a,null));
assert.ok(rounds.length>0);
assert.equal(new Set(rounds.map(a=>a.id)).size,rounds.length);
for(const m of rounds){
  const {width,height,ax,ay,span,ridge}=m.frame;
  assert.match(m.id,/^[a-z0-9-]+$/);
  assert(m.custom&&!quests.some(q=>q.key===m.key));
  assert(m.panorama?photos[m.id]?.[0]:references[m.id],m.id);
  const camera=atlasCamera(m);
  if(m.camera||camera)assert(camera&&Math.abs(camera.lat)<=85&&Math.abs(camera.lon)<=180,m.id);
  assert(m.peak>0&&m.peak<1&&m.x>0&&m.x<1&&m.y>0&&m.y<1);
  if(m.type==='bolt')assert(m.window>0);
  assert([width,height,m.frame.left??0,m.frame.top??0].every(n=>Number.isInteger(n)&&n>=0));
  for(const field of ['name','continent','country','region','station','line','text']){
    assert(m[field]?.trim()&&!/[<>&"]/.test(m[field]),m.id+' '+field);
  }
  assert(ax>0&&ax<width&&ay>0&&ay<height&&span>0&&m.zoom>=1&&m.zoom<=3.2);
  assert.equal(ridge[0][0],0);
  assert.equal(ridge.at(-1)[0],width);
  assert(ridge.every(([x,y],i)=>Number.isFinite(x)&&y>=0&&y<height&&(!i||x>ridge[i-1][0])));
  const v=m.area.views[0],length=passAt(m,v,0,v).length;
  for(const [w,h] of [[1280,549],[360,589],[810,210],[1024,1024]]){
    const pose=idealPose(m,v,w,h);
    assert.equal(sceneScore(m,v,v,length*m.peak,pose,w,h).points,10000,m.id);
    for(const yaw of [0,90,270])for(const zoom of [1,3.2]){
      const z=geometry(m,v,{yaw,pitch:yaw-90,zoom},w,h);
      assert(z.x<=ax*z.scale+1e-6&&z.y<=ay*z.scale+1e-6);
      assert(z.x+(width-ax)*z.scale>=w-1e-6&&z.y+(height-ay)*z.scale>=h-1e-6)
    }
    const blocked={...m,frame:{...m.frame,ridge:[[0,0],[width,0]]}};
    const shot=sceneScore(blocked,v,v,length*m.peak,pose,w,h);
    assert(!shot.visible&&shot.points<7000)
  }
}
console.log('Atlas ✓',rounds.length,'frames, 4 ratios, perfect shots, crop limits and occlusion');
