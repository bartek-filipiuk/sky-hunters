import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
function checkPolicy(policy){
 const directives=policy.split(';').map(d=>d.trim());
 for(const rule of ["script-src 'self'","base-uri 'none'","object-src 'none'","frame-ancestors 'none'",
                    "connect-src 'self' https://api.panoramax.xyz https://stats.67projects.app/api/send"]){
  const name=rule.split(' ')[0];
  assert.deepEqual(directives.filter(d=>d.split(' ')[0]===name),[rule]);
 }
 const hosts=read('panorama.js').match(/photoHosts=new Set\(`([^`]+)`/)[1].split(/\s+/);
 assert(hosts.every(h=>/^[a-z0-9.-]+$/.test(h)));
 const img=directives.find(d=>d.startsWith('img-src '));
 assert.deepEqual(img.split(/\s+/),['img-src',"'self'",'data:','blob:','https://tile.openstreetmap.org',...hosts.map(h=>'https://'+h)]);
}
const policy=read('_headers').match(/Content-Security-Policy: (.+)/)[1];
checkPolicy(policy);
if(process.argv.includes('--selftest')){
 for(const rule of ["script-src 'self'","img-src 'self'","connect-src 'self'"]){
  assert.throws(()=>checkPolicy(policy.replace(rule,rule+' *')));
 }
}
console.log('Script, frame, image and connection policies OK');
