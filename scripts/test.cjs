'use strict';
const {cycleIndex,quests,medal,dailyQuest,idealPose,geometry,passAt,sceneScore,poseAt,replayPoses}=require('../dist/model.js');
const assert=require('node:assert/strict');
let shots=0;
assert.equal(new Set(quests.map(q=>q.key)).size,60);
assert.deepEqual([6999,7000,8499,8500,9549,9550].map(medal),['','Brąz','Brąz','Srebro','Srebro','Złoto']);
for(const n of [1,7,16,25,60,63,100]){
 const days=Array.from({length:n},(_,i)=>new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10));
 assert.equal(new Set(days.map(day=>cycleIndex(day,n))).size,n);
 if(n===quests.length)assert.equal(new Set(days.map(dailyQuest)).size,n)
}
for(const m of quests){
 const {views,target}=m.area||require('../dist/assets/terrain/'+m.id+'.json');
 assert.deepEqual([m.lat,m.lon],[target.lat,target.lon]);
 const best=views[m.spot],length=passAt(m,best,0,best).length;
 assert(Number.isInteger(90/length));
 for(const [w,h] of [[1280,694],[360,589],[810,310],[1024,1024]]){
  const pose=idealPose(m,best,w,h);
  const score=sceneScore(m,best,best,length*m.peak,pose,w,h);
  assert.equal(score.points,10000,m.name);
  assert(sceneScore(m,best,best,0,pose,w,h).points<7000);
  assert(sceneScore(m,best,best,length*m.peak,{...pose,yaw:pose.yaw+120},w,h).points<7000);
  const idle=poseAt(m,best);
  if(!m.pro&&!m.area)assert.equal(sceneScore(m,best,best,length*m.peak,idle,w,h).points,
    sceneScore(m,best,best,length*m.peak,idle,h,w).points,'Orientation changed score');
  if(m.zoomRange||m.precision||m.window||m.tail){
   const bad={...pose};
   if(m.zoomRange)bad.zoom+=.2;
   if(m.precision)bad.yaw+=geometry(m,best,pose,w,h).fov*.08;
   if(m.tail)bad.zoom=3.2;
   const failed=sceneScore(m,best,best,length*m.peak+(m.window?m.window+.05:0),bad,w,h);
   assert(failed.failed&&failed.points<7000,m.key);
  }
  const position=geometry(m,best,poseAt(m,best),w,h);
  assert(position.x>=0&&position.x<w&&position.y>=0&&position.y<h);
  const idleScore=sceneScore(m,best,best,length*m.peak,poseAt(m,best),w,h);
  assert.equal(idleScore.points>=7000,m.key==='sleza',m.id+' idle: '+idleScore.points);
  for(const v of views){
   const testPose={...pose,yaw:v.bearing,pitch:v.angle};
   for(let i=0;i<900;i++){
    const s=sceneScore(m,v,best,i/10,testPose,w,h);shots++;
    assert(Number.isInteger(s.points)&&s.points>=0&&s.points<=10000);
    if(v!==best)assert(s.points<10000);
    if(!s.visible)assert(s.points<7000)
   }
  }
 }
 console.log(m.key+' ✓ 10 000 pkt, 4 proporcje obrazu, 3 stanowiska');
}
const idle=[[0,1,2,1.3]];
assert.deepEqual(replayPoses(idle,87),idle);
const moves=[...idle,[11,1,2,1.3],[15,1,2,1.4],[16,1,2,1.4]];
assert.deepEqual(replayPoses(moves,17),moves.slice(1));
console.log(shots+' punktacji, powtórki w ruchu i bez ruchu ✓');
