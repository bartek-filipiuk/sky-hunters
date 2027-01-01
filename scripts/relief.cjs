// Georeferenced hillshade, computed from elevation values in the terrain generator's cache.
// After running scripts/terrain/terrain.py, install sharp in your Node environment.
const fs=require('node:fs'),sharp=require('sharp');
(async()=>{
 const bounds={};
 for (let [id,tar,views,z] of require('./terrain/sites.json')){
 const ns=2**z, coords=views.concat([tar]).map(([,lat,lon])=>[(lon/360+.5)*ns,(.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI))*ns]);
 let xs=coords.map(c=>c[0]),ys=coords.map(c=>c[1]),xc=(Math.min(...xs)+Math.max(...xs))/2,yc=(Math.min(...ys)+Math.max(...ys))/2;
 const ow=1000,oh=950;
 const R=Math.max(1.7,(Math.max(...xs)-Math.min(...xs))*1.36,(Math.max(...ys)-Math.min(...ys))*1.8);
 const tiles={},dir=require("node:os").tmpdir()+'/sky-terrain/cache/';
 for(let nz of [10,z])for(let x=Math.floor((xc-R)*2**(nz-z));x<=(xc+R)*2**(nz-z);x++)for(let y=Math.floor((yc-R)*2**(nz-z));y<=(yc+R)*2**(nz-z);y++){
  let key=[nz,x,y].join('-'),p=dir+key+'.png';if(fs.existsSync(p))tiles[key]=await sharp(p).removeAlpha().raw().toBuffer();
 }
 function height(x,y){
  for(let nz of [z,10]){
   let a=(xc+(x/ow-.5)*R*2)*2**(nz-z),b=(yc+(y/oh-.5)*R*2)*2**(nz-z);
   let t=tiles[[nz,Math.floor(a),Math.floor(b)].join('-')];if(!t)continue;
   let k=((Math.floor(b*256)%256)*256+Math.floor(a*256)%256)*3;
   return t[k]*256+t[k+1]+t[k+2]/256-32768
  }
  return -1
 }
 let heights=Float32Array.from({length:ow*oh},(_,i)=>height(i%ow,Math.floor(i/ow)));
 let rgb=Buffer.alloc(ow*oh*3);
 for(let i=0;i<heights.length;i++){
  const h=heights[i],dx=(heights[i+2]||h)-(heights[i-2]||h),dy=(heights[i+ow*2]||h)-(heights[i-ow*2]||h);
  let mag=tar[3]/105,lum=Math.max(-.4,Math.min(.6,(dx+dy*.82)/Math.sqrt((mag*4)**2+dx*dx+dy*dy)))*.68,
    c=h<1?-.22:Math.max(-.2,h/tar[3]*.63+lum+(h%100<3?.075:0));
  rgb[i*3]=25+c*85;rgb[i*3+1]=44+c*106;rgb[i*3+2]=58+c*118;
 }
 await sharp(rgb,{raw:{width:ow,height:oh,channels:3}}).webp({quality:79}).toFile('dist/assets/terrain/'+id+'.webp');
 const unproject=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*y/ns)))*180/Math.PI,x/ns*360-180];
 bounds[id]=[unproject(xc-R,yc+R),unproject(xc+R,yc-R)];
 }
 fs.writeFileSync('dist/relief.js','const reliefBounds='+JSON.stringify(bounds)+';\n')
})();
