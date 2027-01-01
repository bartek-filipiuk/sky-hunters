'use strict';
const {Pool}=require('pg');
const {randomBytes,randomUUID,createHash}=require('node:crypto');
const {quests,sceneScore,dailyQuest}=require('../dist/model.js');
const {serve}=require('./serve.cjs');
const http=require('node:http');
const {isIP}=require('node:net');
const secret=()=>randomBytes(32).toString('base64url');
const digest=text=>createHash('sha256').update(text).digest('hex');
const validId=id=>typeof id==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
const metrics=new Set(['visit','first','repeat','start','shot','pass','timeout','share','return1','return7','minute','error']);
const schema=`
CREATE TABLE IF NOT EXISTS sky_players(
 id uuid PRIMARY KEY, alias varchar(20) NOT NULL, recovery text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS sky_sessions(
 token text PRIMARY KEY, player uuid NOT NULL REFERENCES sky_players ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now()+interval '30 days'
);
CREATE TABLE IF NOT EXISTS sky_rounds(
 id uuid PRIMARY KEY, player uuid NOT NULL REFERENCES sky_players ON DELETE CASCADE,
 quest text NOT NULL, station smallint NOT NULL, day date,
 opened timestamptz NOT NULL DEFAULT now(), points smallint,
 UNIQUE(player,day)
);
ALTER TABLE sky_rounds ADD COLUMN IF NOT EXISTS shot jsonb;
CREATE INDEX IF NOT EXISTS sky_rank ON sky_rounds(day,points DESC) WHERE day IS NOT NULL;
CREATE INDEX IF NOT EXISTS sky_personal ON sky_rounds(player,quest,points);
CREATE TABLE IF NOT EXISTS sky_stats(day date, event text, total integer NOT NULL, PRIMARY KEY(day,event));
`;
async function online(pool,origin){
 await pool.query(schema);
 const attempts=new Map();
 const housekeeping=setInterval(async()=>{
  attempts.clear();
  try{
   await pool.query("DELETE FROM sky_sessions WHERE expires<now(); DELETE FROM sky_rounds WHERE points IS NULL AND opened<now()-interval '2 days'")
  }catch{console.error('Database maintenance failed')}
 },60000);
 housekeeping.unref();
 const behindProxy=origin.startsWith('https:');
 const cookie='; Path=/api/; SameSite=Strict; HttpOnly'+(behindProxy?'; Secure':'');
 async function route(req,res){
  if(req.url==='/healthz'&&req.method==='GET'){
   await pool.query('SELECT 1');
   res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});
   return res.end('ok')
  }
  if(!req.url.startsWith('/api/'))return serve(req,res);
  const send=(status,body={})=>{
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});
   res.end(JSON.stringify(body))
  };
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403);
  const action=req.url.slice(5);
  let raw='';
  req.setEncoding('utf8');
  for await(const part of req){raw+=part;if(raw.length>2048)return send(413)}
  let data;
  try{data=JSON.parse(raw)}catch{return send(400)}
  if(!data||typeof data!=='object'||Array.isArray(data))return send(400);
  const token=/(?:^|; *)sky_session=([\w-]{43})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
  const session=token&&digest(token);
  // Only the trusted HTTPS proxy may expose the container and set X-Real-IP.
  const ip=behindProxy?req.headers['x-real-ip']:req.socket.remoteAddress;
  if(!ip||!isIP(ip))return send(400);
  function limited(key,max){
   const count=(attempts.get(key)||0)+1;
   attempts.set(key,count);return count>max
  }
  if(limited(ip,3000))return send(429);
  const day=new Date().toISOString().slice(0,10);
  if(action==='stat'){
   if(!metrics.has(data.event))return send(400);
   await pool.query('INSERT INTO sky_stats VALUES($1,$2,1) ON CONFLICT(day,event) DO UPDATE SET total=sky_stats.total+1',[day,data.event]);
   return send(200)
  }
  if(action==='card'){
   if(!validId(data.id))return send(400);
   const result=await pool.query(`SELECT alias,day::text,quest,station,points,shot FROM sky_rounds r JOIN sky_players p ON p.id=r.player
    WHERE r.id=$1 AND day IS NOT NULL AND points IS NOT NULL AND shot IS NOT NULL`,[data.id]);
   return result.rowCount?send(200,result.rows[0]):send(404)
  }
  if(action==='ranking'){
   if(!['day','week'].includes(data.span))return send(400);
   const {rows}=await pool.query(`SELECT p.alias, sum(r.points)::int AS points,count(*)::int AS days,
    (array_agg(r.id ORDER BY r.points DESC,r.opened) FILTER (WHERE r.shot IS NOT NULL))[1] AS card
    FROM sky_rounds r JOIN sky_players p ON r.player=p.id
    WHERE r.day BETWEEN $1::date - $2::integer AND $1::date AND r.points IS NOT NULL
    GROUP BY p.id ORDER BY points DESC, min(r.opened) ASC LIMIT 25`,[day,data.span==='day'?0:6]);
   return send(200,{rows,day})
  }
  if(action==='register'||action==='login'){
   if(limited(ip+action,action==='login'?60:100))return send(429);
   let player,code;
   if(action==='register'){
    if(typeof data.name!=='string'||!/^[-\p{L}\p{N} _]{2,20}$/u.test(data.name.trim()))return send(400);
    code=secret();player=randomUUID();
    await pool.query('INSERT INTO sky_players VALUES($1,$2,$3)',[player,data.name.trim(),digest(code)])
   }else{
    if(typeof data.code!=='string'||!/^[-\w]{43}$/.test(data.code))return send(401);
    player=(await pool.query('SELECT id FROM sky_players WHERE recovery=$1',[digest(data.code)])).rows[0]?.id;
    if(!player)return send(401)
   }
   const key=secret();
   await pool.query('INSERT INTO sky_sessions(token,player) VALUES($1,$2)',[digest(key),player]);
   res.setHeader('Set-Cookie','sky_session='+key+'; Max-Age=2592000'+cookie);
   return send(200,{code})
  }
  if(!session)return send(401);
  const player=(await pool.query('SELECT player FROM sky_sessions WHERE token=$1 AND expires>now()',[session])).rows[0]?.player;
  if(!player)return send(401);
  if(limited(player,150))return send(429);
  if(action==='logout'||action==='delete'){
   if(action==='delete'){
    if(data.confirm!==true)return send(400);
    await pool.query('DELETE FROM sky_players WHERE id=$1',[player])
   }else await pool.query('DELETE FROM sky_sessions WHERE token=$1',[session]);
   res.setHeader('Set-Cookie','sky_session=; Max-Age=0'+cookie);
   return send(200)
  }
  if(action==='profile'){
   const {rows}=await pool.query(`SELECT quest,max(points)::int AS best,count(*)::int AS games FROM sky_rounds WHERE player=$1 AND points IS NOT NULL GROUP BY quest`,[player]);
   const {alias}=(await pool.query('SELECT alias FROM sky_players WHERE id=$1',[player])).rows[0];
   return send(200,{alias,rows})
  }
  if(action==='start'){
   const q=quests.find(m=>m.key===data.key);
   if(!q||![0,1,2].includes(data.station)||!(data.day===null||data.day===day&&q===dailyQuest(day)))return send(400);
   if(limited('round'+player,30))return send(429);
   const id=randomUUID();
   const result=await pool.query('INSERT INTO sky_rounds(id,player,quest,station,day) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[id,player,q.key,data.station,data.day]);
   return result.rowCount?send(200,{id}):send(409)
  }
  if(action==='finish'){
   const {id,t,w,h,yaw,pitch,zoom}=data;
   if(!validId(id)||
    ![t,yaw,pitch,zoom].every(Number.isFinite)||t<0||t>=90||Math.abs(yaw)>720||pitch< -25||pitch>66||zoom<.7||zoom>3.2||
    ![w,h].every(n=>Number.isInteger(n)&&n>=50&&n<=1800))return send(400);
   const r=(await pool.query('SELECT quest,station FROM sky_rounds WHERE id=$1 AND player=$2 AND points IS NULL',[id,player])).rows[0];
   if(!r)return send(409);
   const q=quests.find(m=>m.key===r.quest);
   if(!q)return send(409);
   const {views}=q.area||require('../dist/assets/terrain/'+q.id+'.json');
   const {points}=sceneScore(q,views[r.station],views[q.spot],t,{yaw,pitch,zoom},w,h);
   const result=await pool.query(`UPDATE sky_rounds SET points=$1,shot=CASE WHEN day IS NOT NULL THEN $5::jsonb END WHERE id=$2 AND player=$3 AND points IS NULL
    AND now()-opened BETWEEN ($4::float-2)*interval '1 second' AND interval '180 seconds'`,[points,id,player,t,JSON.stringify({t,w,h,yaw,pitch,zoom})]);
   return result.rowCount?send(200,{points}):send(409)
  }
  send(404)
 }
 const server=http.createServer({requestTimeout:10000,headersTimeout:10000},(req,res)=>route(req,res).catch(()=>{
  console.error('Game service request failed');
  if(!res.headersSent)res.writeHead(503);res.end()
 }));
 server.on('close',()=>clearInterval(housekeeping));
 return server
}
module.exports={online};
if(require.main===module){
 const port=Number(process.env.PORT||49175),origin=process.env.SKY_ORIGIN||'http://127.0.0.1:'+port;
 const production=process.env.NODE_ENV==='production';
 if(production&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))
  throw Error('Set SKY_ORIGIN to the exact public HTTPS origin');
 if(!process.env.PGDATABASE)throw Error('Set PGDATABASE to a dedicated Sky Hunters database');
 const pool=new Pool({max:12,connectionTimeoutMillis:5000,statement_timeout:5000});
 pool.on('error',()=>console.error('PostgreSQL connection interrupted'));
 online(pool,origin).then(server=>server.listen(port,production?'0.0.0.0':'127.0.0.1',()=>console.log('Sky Hunters · '+origin)))
  .catch(()=>{console.error('Database initialization failed');process.exit(1)})
}
