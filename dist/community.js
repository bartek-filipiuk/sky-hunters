'use strict';
// Local records and account scores are deliberately separate.
let signedIn=getData('signedIn',false)===true,metricsEnabled=getData('metrics',false)===true;
async function api(action,data={}){
 const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(7000)});
 if(response.status===401){signedIn=false;putData('signedIn',false)}
 if(!response.ok)throw Error(String(response.status));
 return response.json()
}
function countEvent(event){
 if(metricsEnabled)api('stat',{event}).catch(()=>{})
}
function visit(){
 if(!metricsEnabled)return;
 const day=today(),first=getData('firstVisit',day);
 if(first===day)putData('firstVisit',day);
 if(getData('lastVisit','')!==day){
  const age=(Date.parse(day)-Date.parse(first))/86400000;
  if(age===1||age===7)countEvent('return'+age);
  if(!age)countEvent('first');
  putData('lastVisit',day)
 }
 countEvent('visit')
}
visit();
let previousShot=false;
function countShot(passed){
 if(previousShot)countEvent('repeat');
 previousShot=true;countEvent('shot');if(passed)countEvent('pass')
}
setInterval(()=>{if(!document.hidden)countEvent('minute')},60000);
window.addEventListener('error',()=>countEvent('error'),{once:true});
window.addEventListener('unhandledrejection',()=>countEvent('error'),{once:true});

async function submitRound(g,pose,w,h){
 const round=await g.remote;
 if(!round)return '';
 if(round.failed)return round.failed;
 try{
  const result=await api('finish',{id:round.id,...pose,w,h,t:g.t});
  return 'Konto · '+money(result.points)+' pkt'
 }catch{return 'Nie zapisano na koncie. Sprawdź połączenie lub limit czasu.'}
}
function startRound(g,station){
 if(!signedIn||localDuel)return;
 g.remote=Promise.resolve(g.attempt).then(first=>{
  if(g.day&&!first)return;
  return api('start',{key:g.m.key,station,day:g.day})
 }).catch(error=>({failed:error.message==='409'?'Próba dnia na koncie jest już wykorzystana.':'Brak połączenia z kontem. Wynik tylko lokalnie.'}))
}
function accountButtons(){
 return `<div class="actions">${actionButton('account','UserRound','Konto','secondary')}${actionButton('ranking','Trophy','Ranking','secondary')}</div>
  <div class="actions"><a class="secondary" href="editor.html">Edytor misji</a>${actionButton('stats','ChartNoAxesColumn','Statystyki','secondary')}</div>`
}
function privacy(){
 modal(`<h2>Statystyki bety</h2><p>Za zgodą wysyłamy liczby wejść, rozpoczętych rund, zdjęć, zaliczeń, ponownych prób, otwarć karty wyniku, minut aktywności, błędów i powrotów po 1 i 7 dniach. Serwer sumuje zdarzenia według dnia UTC bez zapisu zdjęć, identyfikatora gracza i treści błędu.</p><p>Ustawienie działa w tej przeglądarce. Wyłączenie zatrzymuje dalsze wysyłanie.</p>
 ${actionButton('consent','Check',metricsEnabled?'Wyłącz statystyki':'Włącz statystyki')}`)
}
async function account(){
 if(!signedIn){
  modal(`<h2>Konto łowcy</h2><p>Gra jako gość jest dostępna bez konta. Konto zapisuje nowe wyniki solo. Kadr dnia publikuje pseudonim, punkty i symulowane ujęcie z pierwszej próby. Usunięcie konta usuwa również publiczne karty. Prywatny album zostaje na urządzeniu.</p>
   <label for="alias">Pseudonim publiczny · 2–20 znaków</label><input id="alias" maxlength="20" class="nickname" value="${safe(profile)}">
   ${actionButton('register','UserRound','Utwórz konto')}
   <p>Masz już kod? Wpisz go, żeby zobaczyć swoje wyniki.</p>
   <input id="recovery" type="password" aria-label="Prywatny kod" autocomplete="off" class="nickname">
   ${actionButton('login','Check','Zaloguj kodem','secondary')}<p role="status" id="accountStatus"></p>`);return
 }
 try{
  const {alias,rows}=await api('profile');
  const state=new Map(rows.map(r=>[r.quest,r]));
  modal(`<h2>${safe(alias)}</h2><p>Rekordy na koncie · ${rows.filter(r=>medal(r.best)).length} / ${quests.length}</p>
   <p>Do rankingu trafia pierwsze podejście do Kadru dnia. Runda na serwerze wygasa po 3 minutach, również podczas pauzy. Lokalne wyniki pozostają oddzielne.</p>
   <div class="actions">${actionButton('ranking','Trophy','Ranking','secondary')}${actionButton('logout','UserRound','Wyloguj','secondary')}</div>
   ${quests.map(q=>state.has(q.key)?`<p>${q.line} ${q.line2} · ${money(state.get(q.key).best)} pkt</p>`:'').join('')}
   ${actionButton('confirmErase','Trash2','Usuń konto','textlink')}`)
 }catch{toast('Sesja lub serwer są niedostępne. Otwórz konto ponownie.')}
}
async function ranking(span){
 modal('<h2>Ranking</h2><div id="board" role="status">Wczytuję wyniki…</div>');
 const board=by('board');
 try{
  const {rows,day}=await api('ranking',{span});
  board.innerHTML=`<p>${day} UTC · ${span==='day'?'Kadr dnia':'Suma Kadrów dnia z ostatnich 7 dni'}</p>
   <div class="actions">${actionButton('ranking','SunMoon','Dzisiaj',span==='day'?'primary':'secondary')}${actionButton('week','Timer','7 dni',span==='week'?'primary':'secondary')}</div>
   ${rows.length?rows.map((r,i)=>`<div class="rankLine"><span>${i+1}. ${safe(r.alias)}</span>${r.card?actionButton('publicCard','Image','Kadr','textlink','data-id="'+safe(r.card)+'"'):''}<b>${money(r.points)} pkt</b></div>`).join(''):'<p>Jeszcze nie ma wyników. Zagraj w Kadr dnia po zalogowaniu.</p>'}
   ${actionButton('account','UserRound','Moje konto','secondary')}`
 }catch{board.textContent='Ranking wymaga serwera gry. Spróbuj ponownie w wersji online.'}
}
async function communityAction(a,el){
 if(a==='publicCard')return publicCard(el.dataset.id);
 if(a==='account')return account();
 if(a==='ranking'||a==='week')return ranking(a==='week'?'week':'day');
 if(a==='stats')return privacy();
 if(a==='consent'){
  metricsEnabled=!metricsEnabled;
  putData('metrics',metricsEnabled);visit();closeDialog();toast(metricsEnabled?'Włączono statystyki':'Wyłączono statystyki');return
 }
 if(a==='confirmErase'){
  modal('<h2>Usunąć konto?</h2><p>Wyniki online znikną bezpowrotnie. Album i rekordy lokalne pozostaną na urządzeniu.</p>'+actionButton('deleteAccount','Trash2','Usuń konto i wyniki')+actionButton('close','X','Anuluj','secondary'));return
 }
 const leave=a==='logout'||a==='deleteAccount';
 el.disabled=true;
 try{
  const result=await api(a==='deleteAccount'?'delete':a,leave?{confirm:true}:a==='register'?{name:by('alias').value.trim()}:{code:by('recovery').value.trim()});
  signedIn=!leave;putData('signedIn',signedIn);
  if(leave){closeDialog();toast(a==='logout'?'Wylogowano':'Usunięto konto');return}
  if(result.code)modal(`<h2>Zapisz prywatny kod</h2><p>To jedyny sposób logowania na innym urządzeniu. Każdy z kodem ma dostęp do konta. Zapisz go w menedżerze haseł.</p><input class="nickname" aria-label="Kod logowania" readonly value="${safe(result.code)}">${actionButton('account','Check','Mam zapisany kod')}`);
  else account()
 }catch(err){
  const msg=err.message==='401'?'Sprawdź swój kod.':err.message==='400'?'Użyj liter, cyfr, spacji, łącznika lub podkreślenia.':'Serwer kont niedostępny. Spróbuj później.';
  el.disabled=false;if(by('accountStatus'))by('accountStatus').textContent=msg;else toast(msg)
 }
}

// Re-render only the simulated daily shot. No camera roll upload is needed.
async function publicCard(id){
 modal('<div id="sharedCard" role="status">Wywołuję zdjęcie…</div>');
 const box=by('sharedCard');
 try{
  const {alias,day,quest,station,points,shot}=await api('card',{id});
  const m=quests.find(q=>q.key===quest);
  const [area]=await Promise.all([loadTerrain(m),prepareSky(m.type)]);
  if(!box.isConnected||!by('dialog').open)return;
  box.innerHTML=`<h2>${m.name}</h2><canvas class="scout"></canvas>
   <p>${safe(alias)} · ${money(points)} pkt · ${safe(day)} UTC</p>
   <label for="invite">Publiczna karta Kadru dnia</label>
   <input id="invite" readonly class="nickname">
   ${actionButton('copy','Copy','Kopiuj link','secondary')}
   ${actionButton('challengeCard','Target','Podejmij wyzwanie')}`;
  const c=box.querySelector('canvas'),scale=1200/Math.max(shot.w,shot.h);
  c.width=Math.round(shot.w*scale);c.height=Math.round(shot.h*scale);
  buildScene(m,area.views[station],shot,c.width,c.height)(c.getContext('2d'),shot.t,area.views[m.spot]);
  by('invite').value=location.origin+location.pathname+'#card='+id;
  box.querySelector('[data-act=challengeCard]').onclick=()=>newSite(m,null,points)
 }catch{box.textContent='Karta niedostępna. Konto mogło zostać usunięte.'}
}
