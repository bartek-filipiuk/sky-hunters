'use strict';
const get=id=>document.getElementById(id);
const form=document.querySelector('form');
const statusNames=Object.fromEntries([...get('filter').options].map(o=>[o.value,o.text]));
const key='sky-atlas-review-v1';
const saved=new Map(),published=new Map();
let places=[],visible=[],current,dirty=false;
function notice(message){get('notice').textContent=message}
function decision(p){
 const live=published.get(p.id);
 const same=live&&['photo','point','country','continent'].every(k=>JSON.stringify(live[k])===JSON.stringify(p[k]));
 return saved.get(p.id)?.status||(same?'approved':'pending')
}
function link(id,url){
 const a=get(id);
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
}
function displayName(p){return saved.get(p.id)?.name||published.get(p.id)?.name||p.name}
function selectPlace(p){
 if(dirty&&!confirm('Porzucić niezapisane zmiany?'))return false;
 dirty=false;current=p;form.hidden=!p;
 if(!p)return true;
 const record=saved.get(p.id),photo=p.photo;
 get('title').textContent=displayName(p);
 get('location').textContent=[p.country,p.kind,p.point.lat+', '+p.point.lon,statusNames[decision(p)]].join(' · ');
 get('credit').textContent='Fot. '+photo.author+' · '+photo.file;
 for(const [field,id] of [['name','name'],['kind','kind'],['text','caption']])get(id).value=record?.[field]??published.get(p.id)?.[field]??p[field];
 get('reason').value=record?.reason||'';
 const picture=get('picture'),image=new Image();
 picture.textContent='Wczytuję zdjęcie…';
 get('checked').disabled=true;
 image.id='photo';image.alt=displayName(p);
 image.onload=()=>{
  if(current!==p)return;
  picture.replaceChildren(image);
  get('checked').disabled=false
 };
 image.onerror=()=>{
  if(current===p)picture.textContent='Nie udało się wczytać zdjęcia. Wybierz miejsce ponownie, aby spróbować jeszcze raz.'
 };
 image.src='places/'+photo.sha1+'.webp';
 get('licence').textContent=photo.license;
 link('licence','https://creativecommons.org/'+photo.licensePath+'/');
 link('source','https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.file));
 link('wiki','https://www.wikidata.org/wiki/'+p.id);
 link('map','https://www.openstreetmap.org/?mlat='+p.point.lat+'&mlon='+p.point.lon);
 get('checked').checked=false;get('approve').disabled=true;
 get('remove').hidden=!published.has(p.id);get('reject').hidden=published.has(p.id);
 for(const button of get('queue').children)button.setAttribute('aria-current',String(button.dataset.id===p.id));
 return true
}
function list(next){
 const term=get('search').value.toLowerCase().trim(),filter=get('filter').value;
 const matches=places.filter(p=>(!filter||decision(p)===filter)&&(p.country+' '+p.name+' '+displayName(p)).toLowerCase().includes(term));
 const choice=matches.includes(next)?next:matches[0];
 if(choice!==current&&!selectPlace(choice))return;
 visible=matches;
 get('count').textContent='Wyniki · '+matches.length+' / '+places.length+'   ·   Zmiany · '+saved.size;
 get('save').disabled=!saved.size;
 const queue=get('queue');
 const pos=queue.scrollTop,left=queue.scrollLeft;
 queue.replaceChildren();
 for(const p of matches){
  const button=document.createElement('button'),img=new Image(),label=document.createElement('span'),sub=document.createElement('small');
  img.alt='';img.onerror=()=>img.remove();img.loading='lazy';img.src='places/'+p.photo.sha1+'-sm.webp';
  label.textContent=displayName(p);sub.textContent=p.country+' · '+statusNames[decision(p)];
  label.append(sub);button.append(img,label);button.dataset.id=p.id;
  button.setAttribute('aria-current',String(p===current));
  button.onclick=()=>{if(selectPlace(p))notice('')};queue.append(button)
 }
 queue.scrollTop=pos;queue.scrollLeft=left;
 queue.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
form.oninput=e=>{
 dirty=true;
 if(e.target!==get('checked'))get('checked').checked=false;
 get('approve').disabled=!get('checked').checked
};
form.onsubmit=e=>{
 e.preventDefault();
 const status=e.submitter?.value,text=get('caption').value.trim(),reason=get('reason').value.trim();
 if(!status||!current)return;
 if(status==='approved'&&(!get('name').value.trim()||!get('kind').value.trim()))return notice('Uzupełnij nazwę i rodzaj miejsca.');
 if(status==='approved'&&(!get('checked').checked||!text||!get('photo')))return notice('Sprawdź zdjęcie i opis przed zatwierdzeniem.');
 if(['remove','fix','rejected'].includes(status)&&!reason)return notice('Wpisz powód w uwagach redakcji.');
 const entry={source:current,name:get('name').value.trim(),kind:get('kind').value.trim(),previous:published.get(current.id)||null,status,text,reason};
 const copy=new Map(saved);
 if(status==='pending')copy.delete(current.id);else copy.set(current.id,entry);
 try{localStorage.setItem(key,JSON.stringify([...copy.values()]))}
 catch{return notice('Brak miejsca w przeglądarce. Nie zapisano decyzji.')}
 saved.clear();copy.forEach((v,k)=>saved.set(k,v));dirty=false;
 const next=visible[visible.indexOf(current)+1]||current;
 notice(current.name+' · zapisano w przeglądarce');
 current=null;list(next)
};
get('search').oninput=get('filter').onchange=()=>list(current);
get('save').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify([...saved.values()],null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='atlas-review.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000)
};
window.addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
async function startReview(){
 const [drafts,live]=await Promise.all(['places/index.json','published.json'].map(async path=>{
  const res=await fetch(path);
  if(!res.ok)throw Error();
  return res.json()
 }));
 const pool=new Map();
 for(const p of live){if(!validPlace(p))throw Error();published.set(p.id,p)}
 for(const p of drafts){if(validPlace(p))pool.set(p.id,p)}
 for(const p of live)if(!pool.has(p.id))pool.set(p.id,p);
 places=[...pool.values()];
 let stale=0;
 for(const row of JSON.parse(localStorage.getItem(key)||'[]')){
  const id=row.source.id;
  if(JSON.stringify(pool.get(id))===JSON.stringify(row.source)&&JSON.stringify(published.get(id)||null)===JSON.stringify(row.previous))saved.set(id,row);
  else stale++
 }
 notice(stale?'Pominięto decyzje po zmianie danych lub wydania · '+stale:'');
 list()
}
startReview().catch(()=>notice('Nie udało się odczytać danych. Sprawdź import oraz lokalny zapis i odśwież stronę.'));
