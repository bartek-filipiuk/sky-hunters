'use strict';
const icon=n=>'<svg class="icon" aria-hidden="true"><use href="vendor/icons.svg#i'+n+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const $$=s=>document.querySelectorAll(s),money=n=>Math.round(n).toLocaleString('pl-PL');
function getData(k,initial){try{return JSON.parse(localStorage.getItem('sky3.'+k))??initial}catch{return initial}}
function putData(k,v){try{localStorage.setItem('sky3.'+k,JSON.stringify(v));return true}catch{return false}}
let current=0,scene='explore',sound=getData('sound',true),profile=getData('nick','Łowca'),photos=[],records={},globe,audioCtx,toastId;
let draft=null,track=0,dailyDay=null,rival=null;
const selectedQuest=i=>catalog[i][track]||catalog[i][0];
const chosen=()=>draft||selectedQuest(current);
const completed=()=>Object.values(records).filter(x=>medal(x.best)).length;
function safe(s){let e=document.createElement('span');e.textContent=s;return e.innerHTML.replaceAll('"','&quot;')}
function toast(text){clearTimeout(toastId);by('toast').textContent=text;by('toast').hidden=false;toastId=setTimeout(()=>by('toast').hidden=true,3300)}
function fx(kind='tap'){
 if(!sound)return;try{
 const ac=audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
 const env=ac.createGain(),o=ac.createOscillator(),t=ac.currentTime;
 o.connect(env);env.connect(ac.destination);o.type='sine';o.frequency.value=kind==='tick'?710:460;o.frequency.exponentialRampToValueAtTime(190,t+.051);env.gain.setValueAtTime(.043,t);env.gain.exponentialRampToValueAtTime(.0001,t+.055);o.start();o.stop(t+.06);
 if(kind==='shoot'){
  let buf=ac.createBuffer(1,ac.sampleRate*.18,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++){let t=i/ac.sampleRate;d[i]=(Math.random()-.5)*(.84*Math.exp(-t*100)+(t>.07?.65*Math.exp(-(t-.07)*70):0))}
  let source=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.frequency.value=4100;source.buffer=buf;source.connect(filter);filter.connect(ac.destination);source.start()
 }
 }catch{}
}
function updateSound(){for(let btn of $$('[data-act="sound"]')){btn.innerHTML=icon(sound?'Volume2':'VolumeX');btn.title=btn.ariaLabel=sound?'Wycisz dźwięk':'Włącz dźwięk';btn.setAttribute('aria-pressed',String(sound))}}
function show(name){
 scene=name;for(let v of $$('.view'))v.hidden=v.id!==name;
 if(name==='explore')globe?.paint();
 by('layers').hidden=true;window.scrollTo(0,0);
}
function modal(html,kind=''){
 let el=by('dialog');el.className=kind;el.innerHTML='<button data-act="close" class="round dismiss" title="Zamknij" aria-label="Zamknij">'+icon('X')+'</button>'+html;
 if(!el.open)el.showModal();el.scrollTop=0
}
by('dialog').addEventListener('click',e=>{if(e.target===by('dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
function actionButton(a,ic,label,cls='primary',more=''){return '<button class="'+cls+'" data-act="'+a+'" '+more+'>'+icon(ic)+label+'</button>'}
function closeDialog(){by('dialog').close()}
function drawCards(){
 let el=by('cards');el.innerHTML=missions.map((m,i)=>`<button data-act="pick" data-index="${i}" class="card ${current===i?'selected':''}" aria-pressed="${current===i}"><img alt="" data-src="assets/${m.id}.webp"><span class="type">${icon(m.icon)}</span><span class="medal" hidden>${icon('Medal')}</span><strong>${m.name}</strong><span class="country">${m.country}</span></button>`).join('');
 const previews=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   target.src=target.dataset.src;previews.unobserve(target)
  }
 },{root:el,rootMargin:'0px 10%'});
 el.querySelectorAll('img').forEach(img=>previews.observe(img));
 updateMedals();updateCarousel()
}
function updateMedals(){
 by('cards').querySelectorAll('.medal').forEach((el,i)=>{
  const m=selectedQuest(i),award=medal(records[m.key]?.best);
  el.hidden=!award;el.title=el.dataset.medal=award;
  if(catalog[i].length>1){
   el.parentNode.querySelector('.type').innerHTML=icon(m.icon);
   const pin=by('pins').children[i];
   if(pin&&!m.city)pin.querySelector('.badge').innerHTML=icon(m.icon)
  }
 });
 by('progressDay').textContent=career().title+' · poziom '+career().level+' · '+career().xp+' XP';
 by('completed').textContent=completed()+' / '+quests.length;by('completed').title='Ukończone misje (min. 7 000 pkt)'
}
async function refreshDay(){
 const day=today(),result=await dailyResult(day).catch(()=>null);
 by('dayBadge').textContent=validPoints(result?.points)?' · '+money(result.points):''
}
function updateCarousel(){let el=by('cards');document.querySelector('[data-act="prev"]').disabled=el.scrollLeft<4;document.querySelector('[data-act="next"]').disabled=el.scrollWidth-el.scrollLeft<el.clientWidth+4}
function updateMission(i,focus=true,welcome=false){
 draft=null;current=i;let m=chosen();
 dailyDay=null;rival=null;
 const tracks=`<div class="tracks" role="group" aria-label="Rodzaj misji">
   ${catalog[i].map((q,k)=>actionButton(['classic','pro'][k]||'track',['Camera','Target'][k]||'Award',trackName(q),'','data-index="'+k+'" aria-pressed="'+(q===m)+'"')).join('')}
  </div>`;
 const details=actionButton('details','Info','','round','aria-label="Szczegóły misji" title="Szczegóły misji"');
 const brief=welcome?`<div class="welcome">
   <h1>Odkrywaj świat. <span>Poluj na kadr.</span></h1>
   <p>Oglądaj zdjęcia i panoramy od Wrocławia po Himalaje. W misjach złap pełnię lub zorzę nad szczytem.</p>
   <div class="starter">${icon(m.icon)}<span>Misja na start <strong>${m.line} ${m.line2}</strong></span>${details}</div>
   <div class="meta"><span>${icon('Timer')}90 sekund</span><b></b><span>${icon('Camera')}1 zdjęcie</span><b></b><span>${icon('Trophy')}do 10 000 pkt</span></div>
   ${tracks}
  </div>`:`${tracks}
  <h1 class="${Math.max(m.line.length,m.line2.length)>=10?'long':''}">${m.line} <br>${m.line2}</h1>
  <div class="meta"><span>${icon('MapPin')}${m.country}</span><b></b><span>${icon('Timer')}90 s</span><b></b><span>${icon('ChartNoAxesColumn')}${m.difficulty}</span></div>
  <p>${m.text}</p>`;
 by('mission').innerHTML=`<div class="entrance">
  ${brief}
  <div class="action">${actionButton('plan','Camera',welcome?'Zagraj':'Rozpocznij misję')}${welcome?actionButton('atlas','Earth','Zwiedzaj świat','secondary'):details}</div>
 </div>`;
 document.querySelectorAll('.card').forEach((el,k)=>{el.classList.toggle('selected',k===i);el.setAttribute('aria-pressed',String(k===i))});
 if(focus){travel.reset();globe.focus(i);ensureCard()}
}
function ensureCard(){
 const cards=by('cards'),card=cards.children[current];
 if(card&&(current||cards.scrollLeft))card.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce()?'instant':'smooth'})
}
by('cards').addEventListener('scroll',updateCarousel,{passive:true});new ResizeObserver(updateCarousel).observe(by('cards'));
function boot(){
 const q=quests.find(q=>location.hash==='#'+q.key);
 current=q?.i??0;track=q?.slot??0;
 drawCards();globe=createGlobe(missions,updateMission);updateMission(current,false,!q);globe.focus(current,true);ensureCard();updateSound()
}
function layers(){
 const el=by('layers');el.hidden=!el.hidden;el.innerHTML=['Widok kinowy','Dzień i noc · teraz','Widok dzienny'].map((t,i)=>actionButton('mode',['Film','SunMoon','Sun'][i],t,i===globe.mode?'on':'','data-index="'+i+'"')).join('')
}
function goHome(){
 travel.reset();
 closeDialog();if(typeof cleanup==='function')cleanup();
 show('explore');clearAlbum();by('shelf').hidden=true;by('shelf').replaceChildren();
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.act==='home'));
 refreshDay();updateMedals();updateMission(current,false,current===0&&track===0&&!location.hash);globe.focus(current,true);ensureCard()
}
document.addEventListener('click',e=>{
 let target=e.target.closest('[data-act]');if(!e.target.closest('#layers,[data-act=layer]'))by('layers').hidden=true;if(!target||target.disabled)return;
 let a=target.dataset.act,i=+target.dataset.index,m=chosen();if(a!=='shoot'&&a!=='sound')fx();
 switch(a){
  case 'city':cityGuide();break;
  case 'classic':case 'pro':case 'track':
   track=i;updateMission(current,false);updateMedals();
   by('mission').querySelector('[aria-pressed=true]').focus({preventScroll:true});break;
  case 'daily':{
   const day=today();newSite(dailyQuest(day),day);break
  }
  case 'pick':updateMission(i);break;
  case 'prev':case 'next':by('cards').scrollBy({left:(a==='next'?1:-1)*by('cards').clientWidth*.68,behavior:reduce()?'instant':'smooth'});break;
  case 'layer':layers();break;
  case 'mode':globe.mode=i;by('layers').hidden=true;break;
  case 'closer':globe.zoomBy(1.2);break;
  case 'further':globe.zoomBy(1/1.2);break;
  case 'center':travel.reset();globe.focus();break;
  case 'sound':sound=!sound;if(!putData('sound',sound))toast('Nie udało się zapisać ustawienia dźwięku.');updateSound();fx();break;
  case 'home':goHome();break;
  case 'close':closeDialog();break;
  case 'plan':case 'flat':closeDialog();openPlan(a==='flat');break;
  case 'profile':case 'info':case 'details':case 'sources':case 'album':case 'records':more(a,m);break;
  default:playAction(a,target)
 }
});
const playerDB=openPlayerDB();
boot();refreshDay();
refreshRecords().then(updateMedals);
window.addEventListener('focus',()=>{if(scene==='explore'){refreshDay();refreshRecords().then(updateMedals)}});
