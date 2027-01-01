'use strict';

const citySites=missions.filter(m=>m.city);
const cityPins=[[61,43],[75,57],[34,83],[86,42],[41,55],[44,34],[12,16],[91,22]];
function cityGuide(i=chosen().city?current:citySites[0].i){
 const site=missions[i],list=catalog[i];
 const total=quests.filter(q=>q.city&&medal(records[q.key]?.best)).length;
 modal(`<h2>Wrocław</h2><p>Szlak nad Odrą · zdobyte medale ${total} / 24</p>
  <div class="cityMap">
   <svg viewBox="0 0 640 320" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="#424c5c" stroke-width="3">
     <path d="M32 290L280 124L644 200M270 0L260 144L370 320M0 193L313 180L455 0M94 0L324 178L220 320M470 320L525 0M114 320L591 48"/>
     <path stroke="#297693" stroke-width="24" d="M-25 16C180 90 81 137 231 130S359 69 479 170S591 194 654 250"/>
     <path stroke="#297693" stroke-width="9" d="M156 121Q281 45 390 99T661 69M230 128Q380 163 427 126"/>
     <path stroke="#b2c2d5" stroke-width="6" d="M255 94L261 151M462 197L499 145M60 86L95 20"/>
    </g>
   </svg>
   ${citySites.map((q,j)=>`<button data-act="district" data-index="${q.i}" aria-pressed="${i===q.i}" title="${q.name}" aria-label="${q.name}" style="left:${cityPins[j][0]}%;top:${cityPins[j][1]}%">${j+1}</button>`).join('')}
   <small>Schemat</small>
  </div>
  <div class="districts">${citySites.map((q,j)=>`<button data-act="district" data-index="${q.i}" aria-pressed="${i===q.i}">${j+1}. ${q.name}</button>`).join('')}</div>
  <div class="cityPanel"><img src="assets/${site.id}.webp" alt=""><div><h3>${site.name}</h3>
   ${list.map(q=>`<button data-act="chooseCity" data-index="${quests.indexOf(q)}">${icon(q.icon)} ${q.line} ${q.line2} <b>${medal(records[q.key]?.best)||trackName(q)}</b></button>`).join('')}
  </div></div>`,'cityDialog')
}
const ranks=[[1,'Amator'],[5,'Obserwator'],[10,'Łowca światła'],[15,'Fotograf krajobrazu'],[20,'Astrofotograf'],[30,'Mistrz kadru'],[50,'Sky Hunter']];
function career(){
 const won=quests.filter(q=>medal(records[q.key]?.best));
 const xp=Object.values(records).reduce((a,r)=>a+Math.floor(r.best/100),0);
 const level=Math.min(50,1+Math.floor(xp/100));
 return {won,xp,level,title:ranks.findLast(([n])=>level>=n)[1]}
}
function awards(days){
 const {won,level}=career(),all=Object.values(records),gold=won.filter(q=>records[q.key].best>=9550);
 const badges=[
  ['Pierwsza klatka','Wykonaj zdjęcie',all.length>0],
  ['Perfekcjonista','Zdobądź 10 000 pkt',all.some(r=>r.best===10000)],
  ['Bez prowadzenia','Złoto w misji Everest bez wskazówek',gold.some(q=>q.blind)],
  ['Wrocławianin','Zalicz wszystkie misje Wrocławia',won.filter(q=>q.city).length===24],
  ['Tydzień w terenie','Wykonaj Kadr dnia przez 7 dni z rzędu',days.best>=7],
  ['Nocny marek','Zalicz 5 misji z pełnią',won.filter(q=>q.type==='moon').length>=5],
  ['Podróżnik','Zalicz misję w każdym miejscu',new Set(won.map(q=>q.id)).size===missions.length],
  ['Kolekcjoner','Zalicz wszystkie misje',won.length===quests.length],
  ['W górach','Zalicz 8 górskich misji',won.filter(q=>!q.area).length>=8],
  ['Pocztówki','Zalicz 4 misje krajobrazowe',won.filter(q=>q.area&&!q.city).length>=4],
  ['Spacer nad Odrą','Zalicz 3 miejskie misje',won.filter(q=>q.city).length>=3]
 ];
 for(const [type,label] of Object.entries({sun:'Złota godzina',moon:'Księżyc',meteor:'Łowca meteorów',aurora:'Zorza',bolt:'Burza',rainbow:'Tęcza',plane:'Lotnik',eclipse:'Korona'})){
  badges.push([label,'Zdobądź złoto · '+label,gold.some(q=>q.type===type)])
 }
 for(const [n,title] of ranks.slice(1))badges.push([title,'Osiągnij poziom '+n,level>=n]);
 return badges
}
function dailyHistory(rows){
 const log=new Map(rows.filter(r=>r.finished&&validPoints(r.points)&&/^daily:\d{4}-\d{2}-\d{2}$/.test(r.missionId)).map(r=>[r.missionId.slice(6),r.points]));
 const day=Date.parse(today()),date=n=>new Date(day-n*86400000).toISOString().slice(0,10);
 let best=0,run=0,last;
 for(const d of [...log.keys()].sort()){
  const time=Date.parse(d);
  run=time-last===86400000?run+1:1;best=Math.max(best,run);last=time
 }
 let streak=0,skip=log.has(today())?0:1;
 while(log.has(date(streak+skip)))streak++;
 return {best,streak,week:Array.from({length:7},(_,i)=>[date(6-i),log.get(date(6-i))])}
}
async function achievements(){
 const rows=await loadPlayerData('scores'),days=dailyHistory(rows),badges=awards(days),{level,title,xp}=career();
 modal(`<h2>${title}</h2><p>Poziom ${level} · ${money(xp)} XP · 1 XP za każde 100 pkt rekordu misji.</p>
  <progress max="100" value="${level===50?100:xp%100}" aria-label="Postęp poziomu"></progress>
  <h3>Kadr dnia · seria ${days.streak} dni</h3><div class="days">${days.week.map(([d,n])=>`<div title="${d} · ${n??'—'}" data-medal="${medal(n)}">${d.slice(-2)}${icon(n===undefined?'CircleDot':medal(n)?'Medal':'Check')}</div>`).join('')}</div>
  <p>Ostatnie 7 dni UTC. Zdjęcie podtrzymuje serię. Kolejna misja o północy UTC.</p>
  <h3>Odznaki · ${badges.filter(x=>x[2]).length} / ${badges.length}</h3>
  ${badges.map(([name,goal,ok])=>`<div class="how ${ok?'gold':''}">${icon(ok?'Award':'CircleDot')}<span><strong>${name}${ok?' · zdobyta':''}</strong>${goal}</span></div>`).join('')}
  ${actionButton('profile','UserRound','Wróć do profilu','secondary')}`)
}
