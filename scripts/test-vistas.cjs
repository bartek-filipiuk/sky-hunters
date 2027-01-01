'use strict';
// Run with Node and sharp. Check the images the game actually references.
const {missions}=require('../dist/model.js');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),sharp=require('sharp');
const dist=path.resolve(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const code=read('panorama.js').split('const ground=')[0];
const photos=vm.runInNewContext(code+'\nlocalPhotos');
const scouting=vm.runInNewContext(code+'\nscouting');
const credits=read('photos.txt');
const atlas=vm.runInNewContext(read('atlas.js')+'\natlas');
async function verify(){
 let n=0,p=0;
 for(const id of Object.keys(scouting)){
   const [file,author,license]=scouting[id];
   for(const text of [id+'.jpg',file,author,license||'Public domain'])assert(credits.includes(text));
   const img=sharp(path.join(dist,'assets/scouting',id+'.jpg'),{failOn:'error'});
   const info=await img.metadata();
   if(!missions.some(m=>m.id===id&&m.city))assert.equal(info.width,960,id);
   const frame=atlas.find(a=>!a.panorama&&a.id===id)?.frame;
   if(frame)assert((frame.left||0)+frame.width<=info.width&&(frame.top||0)+frame.height<=info.height,id);
   await img.resize(96).raw().toBuffer()
 }
 for(const {id} of missions.filter(m=>!m.area)){
  if(!photos[id])assert(scouting[id]);
  const area=JSON.parse(read('assets/terrain/'+id+'.json'));
  for(const [i,v] of area.views.entries()){
   const name=id+'-'+i+'.webp';
   const image=sharp(path.join(dist,'assets/vistas',name),{failOn:'error'});
   const info=await image.metadata();
   assert.deepEqual([info.width,info.height],[4096,1440],name);
   assert(Number.isFinite(v.bearing)&&Number.isFinite(v.angle));
   await image.resize(96).raw().toBuffer();
   n++
  }
  for(const pic of photos[id]||[]){
   const source=pic.px||pic.ref;
   assert(credits.includes(pic.src)&&credits.includes(source),pic.src);
   assert(pic.author&&pic.year&&pic.cc&&Number.isFinite(pic.yaw));
   const img=sharp(path.join(dist,'assets/real',pic.src),{failOn:'error'});
   const {width,height}=await img.metadata();
   assert(width<=4096&&width>=2*height&&width>2047,pic.src);
   await img.resize(96).raw().toBuffer();
   p++
  }
 }
 for(const m of missions.filter(m=>m.area)){
  const images=['assets/'+m.id+'.webp'];
  if(m.city)images.push('assets/scouting/'+m.id+'.jpg');
  for(const file of images){
   const image=sharp(path.join(dist,file),{failOn:'error'});
   const info=await image.metadata();
   assert(info.width>=640&&info.height>=230,file);
   await image.resize(96).raw().toBuffer()
  }
 }
 console.log(Object.keys(scouting).length,'scouting photos and credits OK');
 assert.equal(n,24);assert.equal(p,9);
 assert.equal(p,fs.readdirSync(path.join(dist,'assets/real')).length);
 console.log('Panoramy terenu:',n,' · fotografie i licencje:',p,'✓')
}
verify().catch(e=>{console.error(e);process.exitCode=1});
