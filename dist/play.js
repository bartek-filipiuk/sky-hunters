'use strict';
let game=null,lastShot=null,playback=0,flight=0,exportURL=null;
function clearDownload(){
 if(exportURL)URL.revokeObjectURL(exportURL);
 exportURL=null
}
function cleanup(){
 clearDownload();lastShot=null;
 destroyMap();cancelAnimationFrame(playback);cancelAnimationFrame(flight);game=null;
 by('hunt').replaceChildren();by('planner').replaceChildren();by('results').replaceChildren()
}
const indexAttr=i=>'data-index="'+i+'"';

function elapsed(t){let n=Math.max(0,Math.ceil(t));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
async function begin(retry=false){
 closeDialog();
 const m=chosen();
 if(retry){
  if(scene!=='results'||localDuel||(!lastShot&&!m.frame))return
 }else{
  const start=by('startButton');
  if(!start||start.disabled)return;
  start.disabled=true;
  await prepareSky(m.type);
  if(scene!=='planner'||worldList||start!==by('startButton')||m!==chosen())return
 }
 startFinder(retry)
}
function startFinder(retry){
 const m=chosen(),v=view(),best=bestView();
 if(dailyDay&&!retry&&dailyDay!==today()){
  toast('Zmienił się dzień UTC. Sprawdź nowy cel przed startem.');
  const day=today();newSite(dailyQuest(day),day);return
 }
 const attempt=dailyDay?reserveDay(dailyDay).catch(()=>null):null;
 const pose=poseAt(m,v);
 if(!retry&&!m.frame&&ground.opened){
  pose.zoom=lensValue(ground.magnification);
  // Keep the starting composition on screen when inheriting a telephoto zoom.
  pose.yaw=v.bearing+ang(pose.yaw-v.bearing)/pose.zoom;
  pose.pitch=v.angle+(pose.pitch-v.angle)/pose.zoom
 }
 travel.reset();cleanup();show('hunt');
 const h=by('hunt'),zoom=m.zoom;
 h.innerHTML=`<div class="camTop">
  <button class="round" data-act="pause" aria-label="Pauza">${icon('Pause')}</button>
  <div class="camTitle"><strong>${m.line} ${m.line2}</strong><span>${localDuel?'Gracz '+(turn+1)+' · ':''}${m.frame?'Atlas':letters[spotIndex]} · ${v.name}</span></div>
  <div class="time">${icon('Timer')}<b id="timer">01:30</b></div>
  <div class="camActions">${actionButton('grid','Grid3X3','','round','aria-label="Siatka" title="Siatka" aria-pressed="true"')}${actionButton('guide','Scan','','round','aria-label="Wskazówki" title="Wskazówki" aria-pressed="true"')}${actionButton('sound','Volume2','','round')}</div></div>
 <div id="finder"><canvas aria-label="Wizjer aparatu. Przesuń obraz, aby wycelować." id="lens"></canvas>
 <div class="grid"></div><div class="focusMark"></div><div class="cross"></div><div id="markPeak"><span>${m.name}</span></div><div class="lineHUD"><span class="values" id="position"></span><span class="values" id="pass"></span></div>
 <button class="round reaim" data-act="reaim" title="Wróć do widoku celu" aria-label="Wróć do widoku celu">${icon('LocateFixed')}</button>
 <div class="liveHint" id="guide"></div><div class="timeline"><div id="progress"></div></div></div>
 <div class="camBottom">
  <div class="camInfo">${icon('Move')}<span>Przeciągnij kadr<small>Ustaw cel na krzyżyku</small></span></div>
  <div class="take"><button class="trigger" data-act="shoot" aria-label="Zrób zdjęcie" title="Zrób zdjęcie (spacja)"><span>${icon('Camera')}</span></button><span>Spacja</span></div>
  <div class="zoom"><label for="lensZoom">Zoom <b id="zoomRead"></b></label><div>${actionButton('zout','Minus','','','aria-label="Oddal kadr"')}<input type="range" min="${m.frame?1:0.7}" max="3.2" value="1" step="0.01" id="lensZoom" aria-label="Zoom">${actionButton('zin','Plus','','','aria-label="Przybliż kadr"')}</div><small>Cel ${formatZoom(zoom)}</small></div>
 </div><div id="flash"></div>`;
 for(const mark of h.querySelectorAll('.focusMark,.cross')){
  mark.style.left=m.x*100+'%';mark.style.top=m.y*100+'%'
 }
 if(m.frame){
  const credit=document.createElement('small');
  credit.className='photoCredit';credit.innerHTML=atlasSource(m).credit+' · symulacja';
  by('finder').after(credit)
 }
 if(m.blind){by('finder').classList.add('guideOff');h.querySelector('[data-act=guide]').hidden=true}
 updateSound();game={m,v,best,attempt,day:dailyDay,pose,start:performance.now(),paused:false,done:false,last:0,redraw:true,detail:true,showGuide:true,ladder:[],keys:new Set()};
 if(attempt){
  const round=game;
  attempt.then(first=>{
   if(game!==round||round.done)return;
   h.querySelector('.camTitle strong').textContent=first?'Kadr dnia · jedna próba':'Kadr dnia · trening';
   if(first===null)toast('Brak zapisu. Grasz treningowo.')
  })
 }
 if(!m.custom)startRound(game,spotIndex);
 countEvent('start');
 bindControls(game);resizeGame();game.start=performance.now();run(game.start)
}
function resizeGame(){
 if(scene!=='hunt'||!game||game.done)return;
 let el=by('finder'),lens=by('lens'),k=Math.min(devicePixelRatio||1,1.65,1800/Math.max(el.clientWidth,el.clientHeight));
 lens.width=Math.max(50,Math.round(el.clientWidth*k));lens.height=Math.max(50,Math.round(el.clientHeight*k));game.redraw=true;game.detail=true;
}
window.addEventListener('resize',resizeGame);
function bindControls(g){
 const finder=by('finder'),slider=by('lensZoom');
 slider.oninput=()=>setZoom(+slider.value);
 let startPose,touch=new Map();
 function distance(){let [a,b]=[...touch.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function origin(){let p=touch.values().next().value;startPose=p&&{...g.pose,...p,d:distance()}}
 finder.addEventListener('pointerdown',e=>{if(g.paused||g.done||e.target.closest('button'))return;finder.setPointerCapture(e.pointerId);touch.set(e.pointerId,{x:e.clientX,y:e.clientY});origin()});
 finder.onpointermove=e=>{
  if(!touch.has(e.pointerId)||!startPose||g.done||g.paused)return;
  touch.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touch.size>1)return setZoom(startPose.zoom*distance()/Math.max(1,startPose.d));
  let {unit}=geometry(g.m,g.v,startPose,finder.clientWidth,finder.clientHeight);
  g.pose.yaw=(startPose.yaw-(e.clientX-startPose.x)/unit+3600)%360;g.pose.pitch=clamp(startPose.pitch+(e.clientY-startPose.y)/unit,-25,66);redraw(g)
 };
 for(let name of ['pointerup','pointercancel','lostpointercapture'])finder.addEventListener(name,e=>{if(touch.delete(e.pointerId))origin()});
 finder.onwheel=e=>{
  e.preventDefault();
  const dy=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?350:1);
  nudgeLens(g,clamp(-dy*(e.ctrlKey?.009:.001),-.48,.48),false)
 };
}
function redraw(g){g.redraw=true;g.detail=false;g.hq=performance.now()+145}
const lensValue=value=>Math.round(clamp(value,game?.m.frame?1:.7,3.2)*100)/100;
function setZoom(next){
 if(!game||game.done||game.paused)return;
 game.zoomGoal=game.pose.zoom=lensValue(next);redraw(game)
}
function nudgeLens(g,delta,align=true){
 if(!g||g.done||g.paused)return;
 const current=g.zoomGoal??g.pose.zoom;
 // Buttons and keys land on the next tenth even after a pinch or slider adjustment.
 const tenths=lensValue(current)*10;
 const base=align?(delta>0?Math.floor(tenths):Math.ceil(tenths))/10:current;
 g.zoomGoal=clamp(base+delta,g.m.frame?1:.7,3.2);
 if(reduce())setZoom(g.zoomGoal)
}
function keysPan(g,dt){
 let ax=(g.keys.has('ArrowRight')?1:0)-(g.keys.has('ArrowLeft')?1:0),ay=(g.keys.has('ArrowUp')?1:0)-(g.keys.has('ArrowDown')?1:0);
 if(!ax&&!ay)return;let k=lensSpan(g.m)*Math.min(.045,dt)*.62/g.pose.zoom;
 g.pose.yaw=(g.pose.yaw+k*ax+360)%360;g.pose.pitch=clamp(g.pose.pitch+ay*k,-25,66);redraw(g)
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&e.repeat){e.preventDefault();return}
 if(by('dialog').open)return;
 if(e.key==='Escape'){
  e.preventDefault();
  if(scene==='hunt')pauseGame();else if(scene!=='explore'||!by('shelf').hidden)goHome();else by('layers').hidden=true
 }
 if(!game||scene!=='hunt'||game.paused||game.done)return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)shoot()}
 if(e.key.startsWith('Arrow')&&e.target.type!=='range'){e.preventDefault();game.keys.add(e.key)}
 if(e.key==='+'||e.key==='=')nudgeLens(game,.1);if(e.key==='-')nudgeLens(game,-.1)
});
document.addEventListener('keyup',e=>game?.keys.delete(e.key));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='hunt')pauseGame()});
function run(now){
 let g=game;if(!g||g.done||g.paused||scene!=='hunt')return;
 flight=requestAnimationFrame(run);
 const goal=lensValue(g.zoomGoal??g.pose.zoom),moving=g.pose.zoom!==goal;
 const interval=moving||g.redraw||g.keys.size?1000/60:25;
 if(g.last&&now-g.last<interval-1-(g.carry||0))return;
 g.carry=g.last?clamp(now-g.last+(g.carry||0)-interval,0,interval/2):0;
 if(moving){
  const gap=goal-g.pose.zoom;
  const step=Math.max(.01,Math.abs(gap)*(1-Math.exp(-(now-g.last)/67)));
  g.pose.zoom=lensValue(g.pose.zoom+Math.sign(gap)*Math.min(step,Math.abs(gap)));
  redraw(g)
 }
 keysPan(g,(now-g.last)/1000);g.last=now;
 let t=(now-g.start)/1000;
 if(t>=90){finishNoShot();return}
 let {m,v,best,pose}=g;
 const c=by('lens'),w=c.width,h=c.height,ctx=c.getContext('2d');
 if(!g.detail&&now>g.hq){g.redraw=true;g.detail=true}
 if(g.redraw){
  if(m.frame){
   // Record only the reachable pose so reversing direction at a photo edge works immediately.
   const z=geometry(m,v,pose,w,h);
   pose.yaw=v.bearing+(w*.5-z.x)/z.unit;
   pose.pitch=v.angle+(z.y-h*.5)/z.unit
  }
  g.draw=buildScene(m,v,pose,w,h,g.detail);g.redraw=false;
  by('position').textContent=m.frame?'Atlas · trening':fmtAngle(pose.yaw)+'  ·  '+fmtAngle(pose.pitch);
  by('lensZoom').value=pose.zoom;by('zoomRead').textContent=formatZoom(pose.zoom);
  by('zoomRead').classList.toggle('gold',pose.zoom===m.zoom);
  g.ladder.push([t,pose.yaw,pose.pitch,pose.zoom]);
 }
 let {z,ev}=g.draw(ctx,t,best);g.t=t;
 const mark=by('markPeak');let on=z.x>0&&z.x<w&&z.y>0&&z.y<h;
 mark.style.left=clamp(z.x/w*100,8,92)+'%';mark.style.top=clamp(z.y/h*100,9,90)+'%';mark.hidden=!on;
 const rem=elapsed(90-t);if(by('timer').textContent!==rem){by('timer').textContent=rem;if(t>85)fx('tick')}
 by('timer').classList.toggle('urgent',t>80);
 let pass='Przejście '+(1+Math.floor(t/ev.length))+' / '+(90/ev.length);
 if(by('pass').textContent!==pass)by('pass').textContent=pass;
 by('progress').style.transform='scaleX('+ev.phase+')';
 let state=sceneScore(m,v,best,t,pose,w,h),aligned=state.miss<Math.min(.055,m.precision??1),ready=!state.failed&&Math.abs(ev.df)<=1.5&&Math.abs(ev.dt)<(m.type==='meteor'?.052:.094)&&aligned&&state.visible;
 let msg=!on?'Użyj celownika, by wrócić do celu':m.frame&&pose.zoom!==m.zoom?'Ustaw zoom '+formatZoom(m.zoom):!aligned?'Ustaw cel na krzyżyku':Math.abs(ev.df)>1.5?'Zmień stanowisko w menu pauzy':!by('zoomRead').classList.contains('gold')?'Ustaw zoom '+formatZoom(m.zoom):ready?'Teraz! Zrób zdjęcie':ev.dt>.1?'Kolejne przejście za '+Math.ceil((1-ev.phase)*ev.length)+' s':'Poczekaj na idealny moment';
 if(by('guide').textContent!==msg)by('guide').textContent=msg;
 if(!m.blind){by('finder').classList.toggle('ready',ready);by('finder').classList.toggle('aligned',aligned)}
}
function pauseGame(){
 let g=game;if(!g||g.paused||g.done)return;g.paused=true;g.keys.clear();g.break=performance.now();cancelAnimationFrame(flight);
 modal(`<div class="eyebrow">${icon('Pause')} Pauza · ${elapsed(90-g.t)}</div><h2>${g.m.line} ${g.m.line2}</h2><p>${g.m.text}</p><p>Przeciągnij obraz tak, aby cel znalazł się na krzyżyku. Ustaw zoom ${formatZoom(chosen().zoom)}. Gdy zjawisko znajdzie się nad celem, naciśnij spację lub migawkę.</p>${actionButton('resume','Play','Wznów grę')}<div class="actions">${g.m.frame?actionButton('atlas','BookImage','Atlas','secondary'):actionButton('change','MapPin',g.day?'Zmień punkt i trenuj':'Stanowisko','secondary')}${actionButton('home','Earth','Glob','secondary')}</div>`);
 by('dialog').onclose=()=>resumeGame(g)
}
function resumeGame(g){
 by('dialog').onclose=null;
 if(game!==g||!g?.paused||scene!=='hunt')return;
 g.paused=false;g.start+=performance.now()-g.break;g.last=0;run(performance.now())
}
function finishNoShot(){
 countEvent('timeout');
 cancelAnimationFrame(flight);game.done=true;lastShot=null;
 const next=localDuel&&!turn;
 if(next)firstScore=0;
 show('results');by('results').innerHTML=`<div class="emptystate">${icon('Timer')}<h2>Koniec czasu</h2><p>Migawka nie została wyzwolona. Wynik tej rundy to 0 pkt.</p>${game.day?'<p>Kadr dnia · '+game.day+' UTC · kolejne próby to trening.</p>':''}${rival!==null?'<p>'+(rival?'Przegrana':'Remis')+' · rywal '+money(rival)+' pkt z linku</p>':''}${game.m.frame?actionButton('retry','RotateCcw','Zagraj ponownie'):next?actionButton('second','Users','Przekaż grę drugiej osobie'):actionButton('plan','RotateCcw','Zagraj ponownie')}${localDuel&&turn?'<p>'+winner(0)+'</p>':''}${actionButton('home','Earth','Wróć do globu','secondary')}</div>`
}
function winner(s){return s===firstScore?'Remis · '+money(s)+' pkt':(s>firstScore?'Wygrywa gracz 2':'Wygrywa gracz 1')+' · '+money(firstScore)+' : '+money(s)}
async function shoot(){
 const g=game;if(scene!=='hunt'||!g||g.paused||g.done||g.t==null)return;
 g.done=true;cancelAnimationFrame(flight);fx('shoot');
 const c=by('lens'),w=c.width,h=c.height,m=g.m;
 by('flash').classList.add('flash');
 const pos=g.ladder.at(-1),pose={yaw:pos[1],pitch:pos[2],zoom:pos[3]};
 const score=sceneScore(m,g.v,g.best,g.t,pose,w,h);
 const id=Date.now(),who=localDuel?'Gracz '+(turn+1):profile;
 countShot(score.points>=7000);
 const submitted=submitRound(g,pose,w,h);
 const saved=m.custom?false:saveScore(m.key,score.points,id,who).catch(()=>null);
 const first=await g.attempt;
 let daily='';
 if(g.day){
  daily=first?'Kadr dnia':'Trening';
  if(first)try{
   await playerData('scores','readwrite',store=>store.put({missionId:'daily:'+g.day,finished:true,points:score.points}))
  }catch{daily='Błąd zapisu kadru dnia'}
 }
 if(localDuel&&!turn)firstScore=score.points;
 // Let the shutter flash paint before rendering the full-size export.
 await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
 if(game!==g)return;
 const scale=1920/Math.max(w,h);
 let photo;
 try{
  const hi=buffer(Math.round(w*scale),Math.round(h*scale));
  buildScene(m,g.v,pose,hi.width,hi.height)(hi.getContext('2d'),g.t,g.best);
  photo=await new Promise(resolve=>hi.toBlob(resolve,'image/jpeg',.94))
 }catch{}
 if(!photo){
  try{photo=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94))}catch{}
  toast(photo?'Zapisano kadr w rozdzielczości wizjera.':'Nie udało się utworzyć JPG.')
 }
 const isNew=await saved;
 if(game!==g)return;
 lastShot={id,missionId:m.key,daily,day:g.day,spotIndex,pose,score,aspect:w/h,t:g.t,photo,path:replayPoses(g.ladder,g.t)};
 exportURL=photo?URL.createObjectURL(photo):null;
 results(isNew);
 submitted.then(text=>{
  if(game===g&&text)by('accountScore').textContent=text
 })
}
function tip(shot){
 const s=shot.score,bv=bestView();
 if(Math.abs(s.delta)>.8)return 'Stanowisko '+letters[chosen().spot]+' ma lepszy kierunek ('+fmtAngle(bv.bearing)+'). Różnica wyniosła '+fmtAngle(Math.abs(s.delta))+'.';
 if(chosen().frame&&!s.visible)return 'Zjawisko musi być widoczne na niebie. Sprawdź wzór w powtórce.';
 if(s.failed)return s.failed+' Bez spełnienia warunku nie dostajesz punktów za moment.';
 if(s.miss>.12)return 'Przesuń obraz tak, aby cel znalazł się bliżej krzyżyka.';
 if(Math.abs(s.timeError)>.24)return 'Migawka zadziałała o '+Math.abs(s.timeError).toFixed(2).replace('.',',')+' s za '+(s.timeError>0?'późno.':'wcześnie.');
 if(s.components[3]<920)return 'Przy następnym ujęciu ustaw zoom '+formatZoom(chosen().zoom)+'.';
 return s.points>9600?'Świetne wyczucie czasu i niemal idealny kadr.':'Dobry moment! Spróbuj dokładniej trafić w krzyżyk.'
}
function shotMission(shot){return quests.find(m=>m.key===shot.missionId)}
function download(shot,url){
 return `<a class="secondary small" href="${url}" download="Sky-Hunters-${shotMission(shot)?.id||'album'}-${shot.id}.jpg">${icon('Download')} Pobierz JPG</a>`
}
function results(isNew){
 show('results');let m=chosen(),s=lastShot,score=s.score,award=medal(score.points),passed=!!award,gap=nextMedal(score.points);
 by('results').innerHTML=`<div class="resultFrame">
  <div class="resultTop">${actionButton('home','Earth','Glob','secondary small')}<div class="eyebrow">${icon(m.icon)} ${m.name} · ${m.country}</div></div>
  <div class="resultPic">${exportURL?`<img id="finalPic" src="${exportURL}" alt="Twój kadr – ${m.name}">`:'<div id="finalPic">Nie udało się utworzyć JPG.</div>'}<canvas id="replay" hidden></canvas><div id="repStatus" hidden></div></div>
  <div class="resultActions">${actionButton('replay','Film','Powtórka','secondary small','id="repBtn"')}${m.frame?'<small class="photoCredit">'+atlasSource(m).credit+' · kadr z symulacją</small>':exportURL?m.custom?download(s,exportURL):actionButton('store','ImagePlus','Zapisz w albumie','secondary small','id="saveBtn"')+download(s,exportURL)+actionButton('share','Share2','Udostępnij','secondary small'):''}</div>
 </div><aside class="summary"><div class="eyebrow">${icon(isNew?'Trophy':'Camera')}${localDuel?(turn?winner(score.points):'Wynik gracza 1'):isNew?'Nowy rekord misji':'Twój wynik'}</div>
 <h2>${score.points>=9550?'Mistrzowski kadr!':passed?'Misja zaliczona!':'Jeszcze jedno ujęcie?'}</h2>
 <div class="total">${money(score.points)} <small>/ 10 000</small></div>
 <div class="achievement" data-medal="${award}">${icon(passed?'Medal':'Target')}${award||'Do brązu'}${gap?' · '+money(gap)+' pkt':''}${award==='Brąz'?' do srebra':award==='Srebro'?' do złota':''}</div>
 ${s.daily?'<strong>'+s.daily+' · '+s.day+' UTC</strong>':''}
 ${rival!==null?'<strong>'+(score.points>rival?'Wygrana':score.points===rival?'Remis':'Przegrana')+' · rywal '+money(rival)+' pkt z linku</strong>':''}
 <small role="status" id="accountScore" ></small>
 <div class="bars">${score.components.map((n,i)=>`<div><span>${['Moment','Kompozycja',m.frame?'Nad celem':'Stanowisko','Zoom'][i]}</span><b>${money(n)}</b><div><div style="width:${n/[40,30,20,10][i]}%"></div></div></div>`).join('')}</div>
 ${isNew===null?'<p role="alert">Nie udało się zapisać wyniku w tej przeglądarce.</p>':''}<p class="insight">${icon('Lightbulb')}${tip(s)}</p>
 ${m.frame?actionButton('retry','RotateCcw','Powtórz ujęcie')+actionButton('atlas','BookImage','Wróć do atlasu','secondary small'):localDuel&&!turn?actionButton('second','Users','Teraz gracz 2'):localDuel?actionButton('plan','RotateCcw','Nowy pojedynek'):actionButton('retry','RotateCcw',(s.day?'Trening z punktu ':'Powtórz z punktu ')+letters[spotIndex])+actionButton('plan','MapPin','Zmień stanowisko','secondary small')}
 ${m.custom||localDuel&&!turn?'':actionButton('advance','Mountain','Następna misja','secondary')}
 <small class="note">${m.frame?'Trening poza rankingiem · bez zapisu w albumie':'Zaliczone misje · '+completed()+' / '+quests.length+' · '+career().xp+' XP'}</small></aside>`
}
async function shareShot(){
 countEvent('share');
 const shot=lastShot,m=chosen(),pic=by('finalPic');
 if(!shot?.photo||!pic)return;
 const points=shot.score.points;
 const link=location.origin+location.pathname+'#vs='+m.key+','+points;
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 modal(`<div class="eyebrow">${icon('Share2')} Udostępnij kadr</div>
  <div id="postcard" role="status">Przygotowuję kartę…</div>
  <label for="invite">Rzuć wyzwanie znajomemu</label>
  <input class="nickname" id="invite" readonly>
  ${actionButton('copy','Copy','Kopiuj link')}
  <p>${local?'Podgląd lokalny. Ten link działa tylko na tym urządzeniu. ':''}Link zawiera tylko misję i wynik. Zdjęcie i nick pozostają u Ciebie.</p>`);
 by('invite').value=link;
 const slot=by('postcard');
 try{
  await pic.decode();
  const w=pic.naturalWidth,h=pic.naturalHeight,k=w/1080;
  const card=buffer(w,h+Math.ceil(192*k)),ctx=card.getContext('2d');
  ctx.drawImage(pic,0,0);
  ctx.translate(0,h);ctx.scale(k,k);
  ctx.fillStyle='#0a1020';ctx.fillRect(0,0,1080,193);
  ctx.fillStyle='#ffd557';ctx.fillRect(42,36,6,118);
  ctx.font='bold 27px Space, sans-serif';
  ctx.fillText('SKY HUNTERS   /   '+(shot.day?shot.daily+' · '+shot.day:trackName(m).toUpperCase()),74,57,640);
  ctx.fillStyle='white';ctx.font='800 44px Manrope, sans-serif';
  ctx.fillText(m.line+' '+m.line2,74,112,615);
  ctx.font='28px Manrope, sans-serif';ctx.fillStyle='#bbc9dc';ctx.fillText(m.name+' · '+m.country,74,154,615);
  ctx.textAlign='right';ctx.fillStyle='#ffd557';ctx.font='bold 60px Space, sans-serif';
  ctx.fillText(money(points),1035,107,300);
  ctx.font='bold 27px Manrope, sans-serif';ctx.fillText(medal(points)||'pkt',1035,152);
  const blob=await new Promise(resolve=>card.toBlob(resolve,'image/jpeg',.92));
  if(!blob)throw Error('JPEG unavailable');
  if(!slot.isConnected||!by('dialog').open)return;
  const file=new File([blob],'Sky-Hunters-'+m.key+'-'+points+'.jpg',{type:blob.type});
  const url=URL.createObjectURL(file);
  by('dialog').addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
  slot.innerHTML=`<img src="${url}" alt="Karta wyniku, ${points} pkt"><div class="actions"><a class="secondary" download="${file.name}" href="${url}">${icon('Download')} Pobierz kartę</a></div>`;
  if(navigator.share&&navigator.canShare?.({files:[file]})){
   const row=slot.querySelector('.actions');
   row.insertAdjacentHTML('beforeend',actionButton('send','Share2','Wyślij'));
   row.querySelector('button').onclick=async()=>{
    try{await navigator.share({files:[file]})}
    catch(error){if(error.name!=='AbortError')toast('Nie udało się wysłać karty. Pobierz JPG.')}
   }
  }
 }catch{slot.textContent='Nie udało się przygotować karty. Możesz pobrać oryginał z ekranu wyniku.'}
}
async function albumSave(){
 const b=by('saveBtn');
 if(!b||b.disabled||!lastShot?.photo)return;
 b.disabled=true;
 const {id,photo,missionId,score,spotIndex}=lastShot;
 try{
  await playerData('shots','readwrite',store=>store.add({id,photo,missionId,score,spotIndex}));
  b.innerHTML=icon('Check')+'W albumie';toast('Zdjęcie zapisano w albumie')
 }catch{
  b.disabled=false;toast('Nie udało się zapisać zdjęcia. Pobierz JPG lub zwolnij miejsce w albumie.')
 }
}
function replay(){
 const c=by('replay'),shot=lastShot,pic=by('finalPic'),b=by('repBtn'),status=by('repStatus');
 const stop=()=>{cancelAnimationFrame(playback);c.hidden=status.hidden=true;pic.hidden=false;b.innerHTML=icon('Film')+'Powtórka'};
 if(!c.hidden){stop();return}
 c.width=Math.round(1080*Math.min(shot.aspect,1));c.height=Math.round(1080/Math.max(1,shot.aspect));pic.hidden=true;c.hidden=status.hidden=false;
 let ctx=c.getContext('2d'),m=chosen(),best=bestView(),v=view(),start=performance.now(),length=Math.min(4,shot.t),poseIndex=-1,render;
 b.innerHTML=icon('X')+'Zatrzymaj';
 function tick(now){
   let elapsed=(now-start)/1000*.8,t=Math.min(shot.t,shot.t-length+elapsed);
   let i=shot.path.findLastIndex(p=>p[0]<=t);if(i<0)i=0;
   if(elapsed<length+.8&&i!==poseIndex){let a=shot.path[i]||[0,shot.pose.yaw,shot.pose.pitch,shot.pose.zoom];render=buildScene(m,v,{yaw:a[1],pitch:a[2],zoom:a[3]},c.width,c.height,i===shot.path.length-1);poseIndex=i}
   if(elapsed<length+.8){
    render(ctx,t,best);
    status.textContent=elapsed<length?'Migawka za '+(shot.t-t).toFixed(1).replace('.',',')+' s':'Twój kadr'
   }else if(elapsed<length+2.7){
    const aim=idealPose(m,best,c.width,c.height);
    if(poseIndex!==-2){render=buildScene(m,best,aim,c.width,c.height);poseIndex=-2;
    render(ctx,passAt(m,best,0,best).length*m.peak,best);status.textContent='Wzór · '+best.name+' · '+formatZoom(aim.zoom);
    }
   }else return stop();
   playback=requestAnimationFrame(tick)
 }
 playback=requestAnimationFrame(tick)
}
function clearAlbum(){
 for(const s of photos)URL.revokeObjectURL(s.url);
 photos=[]
}
function showAuthors(el){
 const frame=atlas.find(a=>a.id==='ostrow'),photo=atlasSource(frame);
 el.innerHTML=`<article class="authors" aria-labelledby="authorsTitle">
  <div class="shelftitle"><h2 id="authorsTitle">O autorach</h2>
   ${actionButton('home','X','','round','aria-label="Wróć do gry"')}</div>
  <div class="authorStory">
   <h3>Bartek Filipiuk</h3>
   <p>Twórca Sky Hunters i programista z Wrocławia. Bartek wybiera miejsca na globie i wymyśla, co warto w nich sfotografować.</p>
   <h3>Codex</h3>
   <p>Asystent AI od OpenAI. Pomaga Bartkowi pisać kod, szukać zdjęć i sprawdzać, czy każdą misję da się ukończyć z idealnym wynikiem.</p>
   <h3>Znasz dobry punkt widokowy?</h3>
   <p>Podeślij Bartkowi lokalizację i opisz, co stamtąd widać.</p>
   <a class="primary" href="https://devince.dev/contact" target="_blank" rel="noopener noreferrer">Kontakt na devince.dev ${icon('ExternalLink')}</a>
  </div>
  <figure>
   <img src="${photo.url}" alt="Oświetlone wieże katedry na Ostrowie Tumskim nad Odrą we Wrocławiu">
   <figcaption><div><strong>Ostrów Tumski, Wrocław</strong>
    <small class="photoCredit">${photo.credit}</small></div>
    ${actionButton('frame','Camera','Zagraj w tym kadrze','secondary small',indexAttr(atlas.indexOf(frame)))}</figcaption>
  </figure>
 </article>`
}
async function shelf(kind){
 const album=kind==='album';
 let el=by('shelf');el.hidden=false;el.scrollTop=0;by('layers').hidden=true;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.act===kind));
 clearAlbum();
 el.dataset.kind=kind;el.textContent='Wczytuję…';
 if(kind==='atlas'){
  await atlasReady;
  if(!el.hidden&&el.dataset.kind===kind)showAtlas(el);
  return
 }
 if(kind==='authors')return showAuthors(el);
 if(album){
  const rows=await loadPlayerData('shots');
  if(el.hidden||el.dataset.kind!==kind||scene!=='explore')return;
  clearAlbum();
  photos=rows.reverse().filter(validShot).map(s=>({...s,url:URL.createObjectURL(s.photo)}))
 }else await refreshRecords();
 if(el.hidden||el.dataset.kind!==kind||scene!=='explore')return;
 let list=album?photos:quests.slice().sort((a,b)=>(records[b.key]?.best??-1)-(records[a.key]?.best??-1));
 el.innerHTML=`<div class="shelftitle"><div><h2>${album?'Mój album':'Moje rekordy'}</h2><p>${album?'Zdjęcia zapisane w tej przeglądarce.':'Brąz 7 000 · Srebro 8 500 · Złoto 9 550 pkt'}</p>${album?'':actionButton('ranking','Trophy','Ranking Kadru dnia','textlink')}</div>${actionButton('home','X','','round','aria-label="Wróć do globu"')}</div>`+
 (album?photos.length?`<div class="library">${list.map((s,i)=>`<button class="print" data-act="openprint" data-index="${i}"><img loading="lazy" src="${s.url}" alt=""><span>${shotMission(s)?.name||'Nieznana misja'}${shotMission(s)?.pro?' · '+trackName(shotMission(s)):''}<b>${money(s.score.points)} pkt</b></span></button>`).join('')}</div>`:`<div class="emptystate">${icon('Images')}<h3>Tu trafią Twoje kadry</h3><p>Po zrobieniu zdjęcia wybierz „Zapisz w albumie”. Możesz też pobrać oryginał w formacie JPG.</p>${actionButton('plan','Camera','Rozpocznij misję')}</div>`:
 list.map(m=>{let r=records[m.key];return `<button data-index="${quests.indexOf(m)}" data-act="quest" class="scoreRow"><img src="assets/${m.id}.webp" alt=""><span>${m.name} · ${trackName(m)}<small>${r?safe(r.who)+' · Liczba prób '+r.games:m.country}</small></span><b>${r?money(r.best)+' pkt':'—'}</b><span data-medal="${medal(r?.best)}" aria-label="${medal(r?.best)}">${icon(medal(r?.best)?'Medal':'Camera')}</span></button>`}).join(''))
}
function more(kind,m){
 if(kind==='records'||kind==='album'){shelf(kind);return}
 if(kind==='profile')modal(`<div class="person"><img src="assets/avatar.webp" alt=""><h2>Twój profil</h2></div>${actionButton('awards','Award',career().title+' · poziom '+career().level+' · Odznaki','secondary small')}<p>${Object.values(records).reduce((a,r)=>a+r.games,0)} zdjęć w grze · Zaliczone misje ${completed()} / ${quests.length}</p><p>${['Złoto','Srebro','Brąz'].map(label=>label+' '+Object.values(records).filter(r=>medal(r.best)===label).length).join(' · ')}</p><form id="edit"><label for="nick">Nazwa w rekordach</label><input class="nickname" id="nick" required maxlength="20" value="${safe(profile)}"></form><p>Lokalny profil i album pozostają w tej przeglądarce.</p>${accountButtons()}${actionButton('nick','Check','Zapisz')}`);
 if(kind==='profile')by('edit').onsubmit=e=>{e.preventDefault();playAction('nick',{})};
 if(kind==='details')modal(`<img class="bigpic" alt="Inspiracja do zdjęcia" src="assets/${m.id}.webp"><div class="eyebrow">${icon(m.icon)} ${m.country}</div><h2>${m.line} ${m.line2}</h2><p>${m.text} Spróbuj przy powiększeniu ${formatZoom(m.zoom)}.</p>${skyNow(m)}${actionButton('plan','MapPin','Wybierz stanowisko')}`);
 if(kind==='info')modal(`<div class="eyebrow">${icon('Camera')} Sky Hunters</div><h2>Jak grać?</h2><a class="textlink" href="editor.html">Otwórz edytor misji</a><p><label>Graj z projektu JSON<input class="nickname" id="customProject" type="file" accept=".json,application/json"></label></p>
  <div class="how">${icon('Orbit')}<span><strong>Od globu do panoramy 360°</strong>Kółko przybliża miejsce pod kursorem. Na telefonie rozsuń dwa palce. Liczby na złotych znacznikach pokazują grupy zdjęć. Wybierz aparat, żeby zobaczyć zadanie z Atlasu. Przytrzymaj + na globie, aby zejść do wybranej misji. Oddal widok, żeby wrócić na mapę. W panoramie przeciągaj widok i zmieniaj punkty klawiszami W oraz S.</span></div>
  <div class="how">${icon('MapPin')}<span><strong>Wybierz stanowisko</strong>Porównaj kierunek na cel z azymutem zjawiska. Mniejsza różnica daje lepszy kadr.</span></div>
  <div class="how">${icon('Scan')}<span><strong>Ustaw aparat</strong>Przeciągnij widok lub użyj klawiszy kierunkowych. Ustaw cel na krzyżyku. Zoom zmienisz suwakiem, kółkiem myszy lub dwoma palcami.</span></div>
  <div class="how">${icon('Timer')}<span><strong>90 sekund, jedno zdjęcie</strong>Naciśnij spację lub migawkę, gdy zjawisko znajdzie się nad celem. Możesz poczekać na następne przejście. Misję zaliczasz od 7 000 pkt.</span></div>
  <div class="how">${icon('Target')}<span><strong>Klasyk czy wyzwanie?</strong>Każde miejsce ma trzy zadania. Na globie przycisk Wrocław otwiera plan miasta. W wyzwaniu niespełnienie warunku kadru, czasu lub zoomu zeruje punkty za moment. W Kadrze dnia liczy się pierwsze wejście do wizjera w tej przeglądarce. Kolejny cel o północy UTC.</span></div>
  <div class="how">${icon('Users')}<span><strong>Pojedynek przy jednym ekranie</strong>Na mapie wybierz „2 graczy lokalnie”. Drugi gracz dostanie ten sam cel i 90 sekund na własne ujęcie.</span></div>
  ${actionButton('sources','Info','Dane i źródła','textlink')}${actionButton('close','Check','Rozumiem')}`);
 if(kind==='info')by('customProject').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   if(file.size>5700000)throw Error();
   const data=JSON.parse(await file.text());
   if(data.version!==1)throw Error();
   const m=projectQuest(data.config,await photo(data.photo));
   if(e.target.isConnected&&by('dialog').open)newSite(m)
  }catch{e.target.value='';e.target.parentElement.firstChild.textContent='Błędny projekt. Wybierz inny plik JSON.'}
 };
 if(kind==='sources')modal(`<h2>Dane i źródła</h2><p>W górach gra korzysta z profili wysokościowych. W mieście i w krajobrazach stanowiska są wirtualne, a kształty obiektów i ich otoczenie są stylizowane. Panoramy w wizjerze to ilustracje. Widoczność w terenie, pogoda oraz dostępność punktów mogą się różnić. Widok 360° oznaczony jako symulacja pokazuje model terenu. Zakładka „Zdjęcia 360°” zawiera fotografie z okolicy. Mapa ulic pobiera kafelki z OpenStreetMap. Przy zbliżeniu na mapie świata gra wysyła widoczny obszar do Panoramax i pobiera zdjęcia z serwerów społeczności. Gra nie korzysta z GPS.</p>
 <div class="links"><a href="photos.txt" target="_blank" rel="noopener">Fotografie i licencje</a><a href="assets/terrain/credits.txt" target="_blank" rel="noopener">Mapzen Terrain Tiles · źródła wysokości</a><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a><a href="credits.txt" target="_blank" rel="noopener">Tekstury, ilustracje i licencje</a><a href="plan.html" target="_blank" rel="noopener">Przewodnik po grze</a></div><p>Tryb „Dzień i noc” uwzględnia aktualny kierunek Słońca. Chmury to ilustracja. Zegar korzysta z czasu urządzenia.</p>${actionButton('close','Check','Zamknij')}`)
}
async function playAction(a,el){
 const i=+el.dataset?.index;let g=game;
 switch(a){
 case 'publicCard':case 'stats':case 'consent':case 'ranking':case 'week':case 'account':case 'register':case 'login':case 'logout':case 'deleteAccount':case 'confirmErase':return communityAction(a,el);
 case 'atlas':case 'authors':
  if(scene!=='explore')goHome();
  shelf(a);break;
 case 'frame':previewFrame(atlasItems[i]);break;
 case 'atlasMap':{
  const camera=atlasPoint(atlasItems[i]);
  if(!camera)return;
  closeDialog();by('shelf').hidden=true;
  openPlan(true,false,null,{center:coords(camera),z:13});break
 }
 case 'atlasPano':openPanorama(atlas[i].id);break;
 case 'district':cityGuide(i);by('dialog').querySelector('.cityMap [aria-pressed=true]').focus({preventScroll:true});break;
 case 'chooseCity':newSite(quests[i]);break;
 case 'awards':achievements();break;
 case 'point':choosePoint(i);break;
 case 'look':travel.look(false);break;
 case 'photolook':travel.look(true);break;
 case 'solo':case 'duel':switchDuel(a==='duel');break;
 case 'places':mapPlaces();break;
 case 'fromlist':newSite(missions[i]);break;
 case 'quest':newSite(quests[i]);break;
 case 'now':modal('<h2>'+chosen().name+'</h2>'+skyNow(chosen())+actionButton('close','Check','Wróć do mapy'));break;
 case 'begin':begin();break;
 case 'retry':begin(true);break;
 case 'change':closeDialog();cleanup();openPlan(false,true);break;
 case 'second':turn=1;spotIndex=0;openPlan(false,true);break;
 case 'advance':newSite(quests[(quests.indexOf(chosen())+1)%quests.length]);break;
 case 'grid':case 'guide':{
   let state=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',String(state));
   by('finder').classList.toggle(a+'Off',!state);break}
 case 'pause':pauseGame();break;
 case 'resume':closeDialog();resumeGame(g);break;
 case 'zin':case 'zout':nudgeLens(g,a==='zin'?.1:-.1);break;
 case 'reaim':g.pose=poseAt(g.m,g.v);g.zoomGoal=g.pose.zoom;redraw(g);break;
 case 'shoot':shoot();break;
 case 'replay':replay();break;
 case 'share':shareShot();break;
 case 'copy':{
  const input=by('invite');
  try{await navigator.clipboard.writeText(input.value);el.textContent='Link skopiowany'}
  catch{input.select();el.textContent='Skopiuj zaznaczony link'}
  break
 }
 case 'scout':{
  const m=chosen(),frame=atlas.find(a=>a.id===m.id);
  modal(`<div class="eyebrow">${icon('Image')} Zdjęcie z okolicy</div><h2>${m.name}</h2>
   <img class="scout" src="assets/scouting/${m.id}.jpg" alt="${m.name} – widok z okolicy">
   <p>${atlasSource(m).credit}</p>
   <p>Zdjęcie referencyjne z okolicy. Stanowisko w grze może się różnić. W wizjerze zobaczysz symulację.</p>
   ${frame?actionButton('frame','BookImage','Zagraj na zdjęciu','primary',indexAttr(atlas.indexOf(frame))):''}
   ${actionButton('close','Map','Wróć do mapy',frame?'textlink':'primary')}`);break
 }
 case 'store':albumSave();break;
 case 'openprint':{
  let shot=photos[i],name=shotMission(shot)?.name||'Nieznana misja';
  modal(`<img src="${shot.url}" alt="Kadr – ${name}"><div class="caption"><div><b>${name} · ${money(shot.score.points)} pkt</b><div class="note">${new Date(shot.id).toLocaleString('pl-PL')}</div></div>${download(shot,shot.url)}${actionButton('askdelete','Trash2','Usuń','textlink',indexAttr(i))}</div>`,'lightbox');break}
 case 'askdelete':modal('<h2>Usunąć zdjęcie?</h2><p>Zniknie z tego albumu. Rekord misji pozostanie zapisany.</p><div class="actions">'+actionButton('close','X','Anuluj','secondary')+actionButton('delete','Trash2','Usuń','primary',indexAttr(i))+'</div>');break;
 case 'delete':{
  const key=photos[i].key;
  closeDialog();
  try{await playerData('shots','readwrite',store=>store.delete(key))}
  catch{toast('Nie udało się zmienić albumu.');return}
  if(scene==='explore'&&!by('shelf').hidden&&by('shelf').dataset.kind==='album')shelf('album');
  break
 }
 case 'nick':{let name=by('nick').value.trim();if(!name){by('nick').focus();return}profile=name;closeDialog();toast(putData('nick',name)?'Zapisano nazwę gracza':'Nazwa działa tylko w tej karcie. Nie udało się jej zapisać.');break}
 }
}

async function openPanorama(id){
 const i=missions.findIndex(m=>m.id===id);
 if(i<0)return;
 closeDialog();by('shelf').hidden=true;
 updateMission(i,false);await openPlan();
 if(current===i&&scene==='planner')travel.look(!!localPhotos[id])
}

const atlasReady=loadPlaces().then(()=>{
 globe.addCountries(cameraGroups(2).filter(g=>g.frames.length>1||g.frames[0].photo))
});

// Optional direct links for a road view or a position on the public map.
(async function startAtLocation(){
 const hash=location.hash;
 if(/^#card=[a-f0-9-]{36}$/.test(hash)){publicCard(hash.slice(6))}else if(hash==='#wroclaw'){cityGuide()}else if(hash.startsWith('#vs=')){
  const match=/^#vs=([a-z-]+),(\d{1,5})$/.exec(hash);
  const m=match&&quests.find(q=>q.key===match[1]);
  if(m&&validPoints(+match[2]))newSite(m,null,+match[2])
 }else if(hash.startsWith('#map=')){
  const [lat,lon,z=17]=hash.slice(5).split(',').map(Number);
  if(Math.abs(lat)<=85&&Math.abs(lon)<=180&&z>=2&&z<=19)
    await openPlan(true,false,null,{center:[lat,lon],z});
 }else if(hash.startsWith('#360='))await openPanorama(hash.slice(5));
 else if(hash==='#autorzy')shelf('authors');
 else if(hash==='#atlas'||hash.startsWith('#atlas=')){
  await shelf('atlas');
  if(by('shelf').hidden||by('shelf').dataset.kind!=='atlas')return;
  const a=atlasItems.find(a=>a.id===hash.slice(7));
  if(a)previewFrame(a)
 }
})();
