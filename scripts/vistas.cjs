// Bake spherical terrain views from the polar digital elevation model.
// Each column is one ray around the observer. Draw only the visible surface at each elevation.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {missions,rad:r}=require('../dist/model.js'),rad=Math.PI/180;
const dir=path.join(require('os').tmpdir(),'sky-terrain/polar'),dest='dist/assets/vistas/';
fs.mkdirSync(dest,{recursive:true});
const W=4096,H=1440,U=W/(Math.PI*2),K=2048,D=K+1;
let seed=577;
function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
const values=Float32Array.from({length:65536},rand);
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),p=x-a,q=y-b;
 p*=p*(3-2*p);q*=q*(3-2*q); a&=255;b&=255;
 const i=b*256,j=(b+1&255)*256,aa=a+1&255;
 return ((1-p)*values[i+a]+p*values[i+aa])*(1-q)+((1-p)*values[j+a]+p*values[j+aa])*q
}
let clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),mix=(a,b,f)=>a+(b-a)*f;
const themes={
 moon:[[13,18,56],[81,101,166],[251,165,141],[82,91,154],[182,166,205]],
 aurora:[[3,8,23],[8,43,69],[124,204,196],[28,83,106],[100,211,217]],
 sun:[[37,36,90],[208,93,105],[255,205,127],[148,96,123],[255,191,130]],
 meteor:[[2,7,23],[29,46,87],[240,133,110],[62,84,135],[146,184,244]]
};
async function generate(m,index,view){
 const id=m.id+'-'+index,bytes=fs.readFileSync(path.join(dir,id+'.bin'));
 const a=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4),N=a.length/D;
 const base=Buffer.alloc(W*H*3),rgb=new Uint8ClampedArray(base.buffer,base.byteOffset,base.byteLength);
 const [high,mid,lower,mist,lit]=themes[m.type],sun=m.type==='sun',moon=m.type==='moon',aur=m.type==='aurora';
 const woodland=['sleza','rainier','fuji'].includes(m.id);
 const snowline={fuji:2700,everest:5020,rainier:2340,matterhorn:3350,kilimanjaro:5510}[m.id]||12500;
 const az=view.bearing*rad,alt=view.angle*rad,light=az+(sun?-.23:1.04);
 const ang=2*Math.PI/W,cy=H/2;
 const stars=seed+11;seed=6900+m.i*141+index;
 for(let x=0;x<W;x++){
  const theta=x*ang,dt=Math.atan2(Math.sin(theta-az),Math.cos(theta-az));
  const gx=Math.sin(theta),gz=Math.cos(theta),shine=Math.exp(-dt*dt*(sun?1.8:1));
  const colU=x/16,rows=Math.ceil(cy+155);
  const eventY=cy-alt*U-(sun?14:moon?56:85);
  const waveY=cy-167+Math.sin(7*theta)*49+Math.sin(19*theta)*23+Math.sin(4*theta)*32;
  for(let y=0;y<rows;y++){
   let k=(y*W+x)*3;
   const f=clamp((y-cy+475)/425),t=clamp((y-cy+217)/233);
   const clouds=noise(colU*.25,y*.032)*.6+noise(colU,y*.082)*.24+noise(colU*4,y*.128)*.16;
   const band=Math.max(0,clouds-.5)*Math.exp(-((y-cy+85)**2)/15000)*168;
   const dist=Math.sqrt(dt*dt*U*U*.94+(y-eventY)**2);
   const halo=moon?Math.exp(-dist/51)*125+Math.exp(-dist/149)*26:sun?Math.exp(-dist/98)*170:0;
   const lightArc=aur?Math.exp(-Math.abs(y-waveY)/(waveY>y?112:12))*(.5+.25*Math.sin(theta*15)+.25*noise(colU*12,y*.0009))*213:0;
   for(let c=0;c<3;c++){
    const color=mix(mix(high[c],mid[c],Math.pow(f,1.35)),lower[c],t*t*(.46+.56*shine));
    rgb[k+c]=color+halo*(1-c*.19)+band*(c===2?-.22:.85-c*.32)+lightArc*[.16,1,.69][c]+(rand()-.5)*2;
    if(moon&&dist<24){
      const crater=(noise(x*.11,y*.1)*.52+noise(x*.24,y*.27)*.35+noise(x*.66,y*.63)*.13)*82;
      rgb[k+c]=mix(rgb[k+c],(282-crater)*(1-c*.095),clamp(24-dist));
    }else if(sun&&dist<16)rgb[k+c]=[255,255,215][c];
   }
  }
  let bottom=H;
  const col=x>>1,blend=x%2*.5,colL=(col-1+K)%K,colR=(col+1)%K,colRR=(col+2)%K;
  let previous=0;
  for(let n=0;n<N&&bottom>0;n++){
   const ix=n*D,d=a[ix],p=ix+1,h=mix(a[p+col],a[p+colR],blend);
   let projected=cy-U*Math.atan2(h,d);
   const undulation=(noise(colU*11,d*.04)-.5)*2+(noise(colU*2,d*.004)-.5)*2.5;
   projected+=undulation*Math.min(1,d/350);
   const stop=Math.max(0,Math.floor(projected));
   if(stop>=bottom)continue;
   const sx=(mix(a[p+colR],a[p+colRR],blend)-mix(a[p+colL],a[p+col],blend))/(ang*d*4);
   const sy=n===0?0:(h-mix(a[p+col-D],a[p+colR-D],blend))/(d-a[ix-D]);
   const L=clamp((.24-sy*Math.cos(theta-light)-sx*Math.sin(light-theta))/Math.sqrt(1+sx*sx+sy*sy),-.24,1);
   const fog=1-Math.exp(-d/(m.id==='kirkjufell'?5600:19700));
   const ridge=clamp((h+view.alt-snowline+noise(colU*2,d*.008)*210)/175);
   const foliage=woodland?clamp((2100-view.alt-h)*.004):0;
   const coastal=m.id==='kirkjufell'&&h+view.alt<2;
   for(let y=stop;y<bottom;y++){
    const k=(y*W+x)*3,dist=previous+(d-previous)*(bottom-y)/(bottom-stop);
    const vx=gx*dist,vz=gz*dist;
    const texture=(noise(vx*.53,vz*.51)-.5)*.24+(noise(vx*.053,vz*.05)-.5)*.28+(noise(vx*10,vz*9.4)-.5)*.24+(rand()-.5)*.13;
    const shade=clamp(.27+L*.49+texture,.045,1.15),detail=.77+texture*.84;
    const pathEdge=Math.abs(dt+.14*Math.sin(dist*.32))*(dist+.02);
    const trail=clamp((.78+texture*.7-pathEdge)*7)*clamp((160-dist)/110);
    for(let c=0;c<3;c++){
     let rock=([56,60,78][c]+(sun?16-c*9:0))*shade*(d<40?1.27:1);
     rock=mix(rock,[25,61,75][c]*shade,foliage);
     rock=mix(rock,[116,98,90][c]*shade,trail);
     if(coastal)rock=[34,114,153][c]*(.73+(noise(colU*.5,y*.78)-.5)*.3);
     const alpine=lit[c]*(.47+L*.64+texture*.42)+[5,9,24][c];
     let color=mix(rock,alpine,ridge);
     color+=Math.max(0,L)*lit[c]*detail*(sun?.21:.12)*Math.min(d/350,1);
     const haze=mist[c]*.98+shine*[63,41,21][c];
     rgb[k+c]=mix(color,haze,Math.min(.91,fog))+(rand()-.5)*3;
    }
    if(m.id==='sleza'&&d>650&&d<10500&&rand()<.003&&(noise(vx*.004,vz*.004)>.58)){
      rgb[k]=255;rgb[k+1]=175;rgb[k+2]=92
    }
   }
   previous=d;bottom=stop
  }
  if(!sun)for(let k=0;k<2;k++){
   const y=Math.floor(rand()*Math.min(bottom,cy-66)),s=rand()**3*155;
   if(y<0||y>=cy)continue;
   const j=(y*W+x)*3;
   for(let c=0;c<3;c++){rgb[j+c]+=s;rgb[j+c+3]+=s*.21;rgb[j+c+3*W]+=s*.19}
  }
 }
 await sharp(base,{raw:{width:W,height:H,channels:3}}).webp({quality:86,effort:3}).toFile(dest+id+'.webp');
 console.log(id)
}
(async()=>{
 for(const m of missions.filter(m=>!m.area)){
   if(process.argv[2]&&m.id!==process.argv[2])continue;
   const views=require('../dist/assets/terrain/'+m.id+'.json').views;
   for(let i=0;i<3;i++)await generate(m,i,views[i]);
 }
})();
