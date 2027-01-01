'use strict';

const legacyIds=['sleza','kirkjufell','matterhorn','fuji','teide','rainier','kilimanjaro','everest'];
const validPoints=n=>Number.isInteger(n)&&n>=0&&n<=10000;
const validRecord=r=>validPoints(r?.best)&&Number.isSafeInteger(r.games)&&r.games>0&&typeof r.who==='string';
const validShot=s=>Number.isSafeInteger(s?.id)&&validPoints(s.score?.points)&&s.photo instanceof Blob&&s.photo.type==='image/jpeg';

function legacyShot(s){
 if(typeof s?.photo!=='string'||!s.photo.startsWith('data:image/jpeg;base64,/9j/'))return;
 let bytes;
 try{bytes=Uint8Array.from(atob(s.photo.split(',')[1]),c=>c.charCodeAt(0))}catch{return}
 const missionId=Number.isInteger(s.mission)?legacyIds[s.mission]:undefined;
 const shot={id:s.id,missionId,spotIndex:s.spotIndex,score:s.score,photo:new Blob([bytes],{type:'image/jpeg'})};
 if(validShot(shot))return shot
}
function legacyData(key,text=localStorage.getItem('sky3.'+key)){
 if(text===null)return key==='shots'?[]:{};
 try{return JSON.parse(text)}catch{return null}
}

function openPlayerDB(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('sky-hunters',1);
  const migrated=[];
  let skipped=false;
  request.onupgradeneeded=()=>{
   const db=request.result;
   const shots=db.createObjectStore('shots',{keyPath:'key',autoIncrement:true});
   const scores=db.createObjectStore('scores',{keyPath:'missionId'});
   for(const key of ['shots','scores']){
    let raw;
    try{raw=localStorage.getItem('sky3.'+key)}catch{request.transaction.abort();return}
    if(raw===null)continue;
    const data=legacyData(key,raw);
    let complete=true;
    if(key==='shots'&&Array.isArray(data)){
     for(const entry of data.reverse()){
      const shot=legacyShot(entry);
      if(shot)shots.add(shot);else complete=false
     }
    }else if(key==='scores'&&data&&typeof data==='object'&&!Array.isArray(data)){
     for(const [missionId,r] of Object.entries(data)){
      if(validRecord(r))scores.add({...r,missionId});else complete=false
     }
    }else complete=false;
    if(complete)migrated.push([key,raw]);else skipped=true
   }
  };
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error('Database blocked'));
  request.onsuccess=()=>{
   const db=request.result;
   db.onversionchange=()=>db.close();
   // Only release the old quota after the upgrade transaction commits.
   for(const [key,raw] of migrated){
    try{if(localStorage.getItem('sky3.'+key)===raw)localStorage.removeItem('sky3.'+key)}catch{}
   }
   if(skipped)toast('Nie udało się odczytać części zapisów. Zachowano oryginały w przeglądarce.');
   resolve(db)
  }
 }).catch(()=>null)
}

async function playerData(name,mode,operation){
 const db=await playerDB;
 if(!db)throw Error('Storage unavailable');
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(name,mode);
  const request=operation(tx.objectStore(name));
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error)
 })
}
async function loadPlayerData(name){
 try{return await playerData(name,'readonly',store=>store.getAll())}
 catch{
  toast('Pamięć gry jest niedostępna. Sprawdź ustawienia przeglądarki.');
  let old;
  try{old=legacyData(name)}catch{return []}
  if(name==='shots')return Array.isArray(old)?old.map(legacyShot).filter(Boolean).reverse():[];
  return Object.entries(old||{}).map(([missionId,r])=>({...r,missionId}))
 }
}
async function refreshRecords(){
 const rows=await loadPlayerData('scores');
 records=Object.fromEntries(rows.filter(r=>validRecord(r)&&quests.some(m=>m.key===r.missionId)).map(r=>[r.missionId,r]))
}
async function saveScore(missionId,points,date,who){
 let record,isNew;
 await playerData('scores','readwrite',store=>{
  const read=store.get(missionId);
  read.onsuccess=()=>{
   const old=validRecord(read.result)?read.result:{best:-1,games:0};
   isNew=points>old.best;
   record={missionId,games:old.games+1,best:isNew?points:old.best,date:isNew?date:old.date,who:isNew?who:old.who};
   store.put(record)
  };
  return read
 });
 records[missionId]=record;
 return isNew
}

// A separate key in the same store lets two tabs compete for exactly one attempt.
async function reserveDay(day){
 const missionId='daily:'+day;
 const previous=await playerData('scores','readwrite',store=>{
  const read=store.get(missionId);
  read.onsuccess=()=>{if(!read.result)store.add({missionId,points:0})};
  return read
 });
 return !previous
}
function dailyResult(day){
 return playerData('scores','readonly',store=>store.get('daily:'+day))
}
