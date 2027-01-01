'use strict';
// Run against a dedicated test database. All writes are in a disposable schema.
const {Pool}=require('pg');
const {randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const assert=require('node:assert/strict');
const {online}=require('./api.cjs');
const {dailyQuest,quests,idealPose,sceneScore}=require('../dist/model.js');

async function test(){
 assert(process.env.PGDATABASE,'Set PGDATABASE');
 const schema='check_'+randomUUID().replaceAll('-','');
 const db=new Pool({max:12,options:'-c search_path='+schema});
 await db.query('CREATE SCHEMA '+schema);
 let server;
 try{
  const origin='https://sky.example';
  server=await online(db,origin);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/api/';
  const base=new URL('/',url);
  const health=await fetch(new URL('/healthz',base));
  assert.equal(health.status,200);assert.equal(await health.text(),'ok');
  const page=await fetch(base);
  assert.equal(page.status,200);
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  const cached=await fetch(base,{headers:{'if-none-match':page.headers.get('etag')}});
  assert.equal(cached.status,304);
  assert.equal((await fetch(new URL('/.coolify.env',base))).status,404);
  assert.equal((await fetch(new URL('/scripts/api.cjs',base))).status,404);
  console.log('Database health, static revalidation and document root OK');
  async function post(name,data={},cookie='',site=origin,ip='192.0.2.1'){
   const response=await fetch(url+name,{method:'POST',headers:{origin:site,cookie,'x-real-ip':ip,'content-type':'application/json'},body:JSON.stringify(data)});
   const body=await response.json();
   return {status:response.status,body,cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
  assert.equal((await post('profile')).status,401);
  assert.equal((await post('profile',{},'',origin,'192.0.2.1, 192.0.2.2')).status,400);
  for(let i=0;i<60;i++)assert.equal((await post('login',{},'',origin,'192.0.2.2')).status,401);
  assert.equal((await post('login',{},'',origin,'192.0.2.2')).status,429);
  assert.equal((await post('login',{},'',origin,'192.0.2.3')).status,401);
  assert.equal((await post('register',{name:'tester'},'','https://example.invalid')).status,403);
  assert.equal((await post('register',{name:'<test>'})).status,400);
  const a=await post('register',{name:'Beta A'}),b=await post('register',{name:'Beta B'});
  assert.equal(a.status,200);assert.equal(b.status,200);
  const day=new Date().toISOString().slice(0,10),q=dailyQuest(day);
  assert.equal((await post('start',{key:'atlas-ostrow',station:0,day:null},a.cookie)).status,400);
  const start={day,key:q.key,station:q.spot};
  const attempts=await Promise.all([post('start',start,a.cookie),post('start',start,a.cookie)]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
  const id=attempts.find(r=>r.status===200).body.id;
  const v=(q.area||require('../dist/assets/terrain/'+q.id+'.json')).views[q.spot];
  const pose=idealPose(q,v,940,500),shot={id,t:1,w:940,h:500,...pose,points:10000};
  assert.equal((await post('finish',shot,b.cookie)).status,409);
  assert.equal((await post('finish',{...shot,zoom:22},a.cookie)).status,400);
  const pair=await Promise.all([post('finish',shot,a.cookie),post('finish',shot,a.cookie)]);
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
  assert.equal(pair.find(r=>r.status===200).body.points,sceneScore(q,v,v,1,pose,940,500).points);
  assert.equal((await post('ranking',{span:'week'})).body.rows.length,1);
  const card=await post('card',{id});
  assert.equal(card.body.alias,'Beta A');
  assert.equal(card.body.shot.t,1);
  assert(!('points' in card.body.shot));
  assert.equal((await post('profile',{},b.cookie)).body.rows.length,0);
  const solo=await post('start',{...start,day:null},b.cookie);
  assert.equal((await post('finish',{...shot,id:solo.body.id},b.cookie)).status,200);
  assert.equal((await post('card',{id:solo.body.id})).status,404);
  assert.equal((await post('delete',{confirm:true},b.cookie)).status,200);
  const code=a.body.code;
  const login=await post('login',{code});
  assert.equal((await post('profile',{},login.cookie)).body.rows.length,1);
  assert.equal((await post('profile',{},b.cookie)).status,401);
  assert.equal((await post('logout',{},a.cookie)).status,200);
  assert.equal((await post('profile',{},a.cookie)).status,401);
  assert.equal((await post('delete',{confirm:true},login.cookie)).status,200);
  assert.equal((await post('login',{code})).status,401);
  assert.equal((await post('card',{id})).status,404);
  assert.equal((await post('ranking',{span:'day'})).body.rows.length,0);
  assert.equal((await post('stat',{event:'pass'})).status,200);
  assert.equal((await post('stat',{event:'other'})).status,400);
  console.log('Proxy address isolation, origin, session ownership, duplicate start/finish, server scoring, recovery, deletion and metrics OK');
  if(process.argv.includes('--load')){
   const n=1000;
   const startTime=performance.now(),latencies=[];
   await Promise.all(Array.from({length:n},async (_,i)=>{
    const ip='2001:db8::'+(i+1).toString(16),begin=performance.now();
    const account=await post('register',{name:'Test '+i},'',origin,ip);
    assert.equal(account.status,200);
    const r=await post('start',start,account.cookie,origin,ip);
    assert.equal(r.status,200);
    const done=await post('finish',{...shot,id:r.body.id},account.cookie,origin,ip);
    assert.equal(done.status,200);assert.equal(done.body.points,sceneScore(q,v,v,1,pose,940,500).points);
    latencies.push(performance.now()-begin)
   }));
   assert.equal((await db.query('SELECT count(*)::int AS n FROM sky_rounds WHERE points IS NOT NULL')).rows[0].n,n);
   console.log('1000 concurrent players, 3000 successful calls. Register, start and finish p95 ms',Math.round(latencies.sort((a,b)=>a-b)[949]),'wall ms',Math.round(performance.now()-startTime))
  }
 }finally{
  if(server)server.close();
  await db.query('DROP SCHEMA '+schema+' CASCADE');await db.end()
 }
}
test().catch(error=>{console.error(error);process.exitCode=1});
