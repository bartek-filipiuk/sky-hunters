'use strict';
// Each frame is a crop of a credited local image. Coordinates inside the crop are in source pixels.
const atlas=[
 {id:'ostrow',name:'Ostrów Tumski',continent:'Europa',country:'Polska',region:'Wrocław',station:'Bulwar Dunikowskiego',
  type:'moon',line:'Pełnia między wieżami',text:'Złap Księżyc w prześwicie między iglicami katedry.',zoom:1.6,x:.58,y:.54,peak:.43,
  frame:{width:960,height:468,ax:690,ay:143,span:155,
   ridge:[[0,235],[146,230],[156,186],[208,192],[209,169],[218,169],[222,152],[227,152],[234,78],[240,152],[245,152],[246,194],[258,188],[316,201],[328,237],[443,245],[468,212],[522,214],[564,250],[646,237],[653,154],[663,151],[669,63],[676,151],[684,153],[685,218],[692,218],[695,148],[703,147],[711,51],[718,147],[725,149],[734,233],[820,255],[880,207],[960,219]]}},
 {id:'kilimanjaro',name:'Kilimandżaro',continent:'Afryka',country:'Kenia',region:'Amboseli',station:'Park Narodowy Amboseli',subjectCountry:'Tanzania',
  type:'sun',line:'Świt na sawannie',text:'Złap wschodzące Słońce, gdy jego dolna krawędź dotknie grani po prawej.',zoom:1.8,x:.64,y:.46,peak:.54,
  frame:{width:960,height:640,ax:795,ay:115,span:330,
   ridge:[[0,240],[98,225],[137,216],[150,196],[173,195],[189,181],[223,207],[304,217],[488,203],[530,195],[613,165],[701,122],[746,118],[795,115],[856,110],[888,118],[960,152]]}},
 {id:'everest',name:'Mount Everest',continent:'Azja',country:'Nepal',region:'Himalaje',station:'Kala Patthar',panorama:true,
  type:'rainbow',line:'Tęcza nad Himalajami',text:'Ustaw szczyt na krzyżyku i złap łuk tęczy symetrycznie nad granią.',zoom:1.4,x:.5,y:.56,peak:.39,
  frame:{left:1844,top:16,width:1000,height:660,ax:500,ay:225,span:350,
   ridge:[[0,309],[52,338],[95,335],[153,298],[201,315],[248,282],[332,322],[436,257],[464,244],[500,225],[522,230],[565,270],[580,280],[646,259],[674,230],[724,207],[764,270],[797,292],[884,324],[936,361],[1000,363]]}},
 {id:'kirkjufell',name:'Kirkjufell',continent:'Europa',country:'Islandia',region:'Snæfellsnes',station:'Okolice Kirkjufell',
  type:'bolt',line:'Burza nad wodospadem',text:'Ustaw szczyt po lewej. Zrób zdjęcie w chwili błysku. Masz 0,7 sekundy.',zoom:1.7,x:.39,y:.45,peak:.58,window:.35,
  frame:{width:960,height:540,ax:493,ay:91,span:235,
   ridge:[[0,177],[105,184],[345,207],[371,198],[409,177],[438,156],[460,132],[468,110],[493,91],[514,98],[527,110],[537,134],[558,150],[585,172],[635,198],[707,215],[860,200],[960,217]]}},
 {id:'teide',name:'Teide',continent:'Afryka',country:'Hiszpania',region:'Teneryfa',station:'Las Cañadas',panorama:true,
  type:'eclipse',line:'Pierścień nad wulkanem',text:'Złap chwilę, w której wokół ciemnej tarczy zostaje równy pierścień światła.',zoom:1.5,x:.55,y:.52,peak:.48,
  frame:{left:3080,width:1000,height:586,ax:495,ay:143,span:310,
   ridge:[[0,300],[82,291],[140,250],[256,245],[327,211],[354,205],[449,155],[478,150],[495,143],[507,151],[548,157],[661,181],[757,177],[850,187],[900,195],[1000,210]]}},
 {id:'matterhorn',name:'Matterhorn',continent:'Europa',country:'Szwajcaria',region:'Alpy',station:'Nad Gornergratem',panorama:true,
  type:'plane',line:'Przelot nad Alpami',text:'Złap sylwetkę samolotu na środku tarczy Księżyca. Widok z powietrza.',zoom:1.9,x:.42,y:.61,peak:.53,window:.35,
  frame:{left:682,top:576,width:1000,height:600,ax:501,ay:296,span:390,
   ridge:[[0,326],[73,360],[217,368],[343,352],[392,342],[452,342],[467,336],[488,312],[494,310],[501,296],[512,309],[522,333],[555,354],[681,361],[767,342],[795,327],[824,356],[902,348],[915,337],[1000,366]]}},
 {id:'warszawa',name:'Warszawa',continent:'Europa',country:'Polska',region:'mazowieckie',station:'Praski brzeg Wisły',camera:{lat:52.261749,lon:21.013262},
  type:'plane',line:'Lot nad stolicą',text:'Złap samolot na tarczy Księżyca nad iglicą Pałacu Kultury.',zoom:1.5,x:0.48,y:0.56,peak:0.52,window:.35,
  frame:{width:960,height:640,ax:466,ay:294,span:265,
   ridge:[[0,344],[100,364],[224,358],[240,336],[250,354],[292,332],[310,350],[368,344],[420,340],[458,350],[460,316],[464,314],[466,294],[470,314],[476,318],[477,330],[486,332],[490,354],[554,348],[555,316],[568,316],[570,346],[584,318],[606,320],[607,352],[624,320],[642,316],[644,350],[664,330],[680,332],[682,352],[722,346],[726,314],[744,314],[750,344],[960,334]]}},
 {id:'trzy-korony',name:'Tatry',continent:'Europa',country:'Polska',region:'małopolskie',station:'Okrąglica · Trzy Korony',camera:{lat:49.414012,lon:20.413979},
  type:'rainbow',line:'Tęcza nad Tatrami',text:'Zamknij ośnieżoną grań w łuku tęczy. Ustaw środek łuku nad najwyższym punktem po lewej.',zoom:1.4,x:0.51,y:0.56,peak:0.47,
  frame:{width:960,height:638,ax:390,ay:216,span:240,
   ridge:[[0,298],[36,298],[94,276],[192,270],[264,244],[290,248],[310,234],[336,230],[352,218],[370,222],[390,216],[434,232],[486,222],[512,238],[568,248],[598,234],[620,248],[654,236],[700,250],[796,262],[960,274]]}},
 {id:'torun',name:'Toruń',continent:'Europa',country:'Polska',region:'kujawsko-pomorskie',station:'Kępa Bazarowa',camera:{lat:53.005139,lon:18.610643},
  type:'moon',line:'Pełnia nad starówką',text:'Ustaw Księżyc tuż nad rozświetloną wieżą katedry. Zostaw niższą wieżę po lewej.',zoom:1.5,x:0.56,y:0.5,peak:0.42,
  frame:{width:960,height:400,ax:456,ay:100,span:154,
   ridge:[[0,160],[104,164],[108,154],[148,162],[284,152],[320,148],[328,110],[338,146],[354,158],[376,142],[402,144],[430,152],[436,120],[448,100],[462,100],[474,126],[530,124],[542,148],[582,146],[588,168],[700,154],[960,166]]}},
 {id:'szczeliniec',name:'Góry Stołowe',continent:'Europa',country:'Polska',region:'dolnośląskie',station:'Szczeliniec Wielki',camera:{lat:50.484982,lon:16.339674},
  type:'sun',line:'Wyspy we mgle',text:'Złap ostatni skrawek Słońca na dalekiej grani po prawej stronie kadru.',zoom:1.4,x:0.62,y:0.44,peak:0.62,
  frame:{width:960,height:640,ax:520,ay:158,span:235,
   ridge:[[0,170],[104,174],[180,170],[252,178],[320,166],[414,170],[470,166],[520,158],[560,166],[670,162],[786,152],[924,140],[960,134]]}},
 {id:'gdansk',name:'Gdańsk',continent:'Europa',country:'Polska',region:'pomorskie',station:'Nabrzeże Motławy',camera:{lat:54.347813,lon:18.656266},
  type:'eclipse',line:'Pierścień nad Żurawiem',text:'Poczekaj na równy pierścień światła nad dachem Żurawia.',zoom:1.7,x:0.45,y:0.52,peak:0.52,
  frame:{width:960,height:640,ax:444,ay:252,span:255,
   ridge:[[0,120],[70,80],[144,124],[172,24],[196,80],[200,208],[218,210],[240,180],[254,210],[284,258],[306,206],[320,258],[366,276],[396,282],[410,252],[482,252],[498,274],[499,292],[500,362],[594,352],[720,328],[830,310],[940,306],[960,100]]}},
 {id:'solina',name:'Jezioro Solińskie',continent:'Europa',country:'Polska',region:'podkarpackie',station:'Zapora w Solinie',camera:{lat:49.394776,lon:22.45348},
  type:'sun',line:'Zachód nad Soliną',text:'Złap tarczę Słońca w obniżeniu między zalesionymi brzegami jeziora.',zoom:1.6,x:0.41,y:0.61,peak:0.41,
  frame:{width:960,height:720,ax:604,ay:362,span:450,
   ridge:[[0,368],[166,362],[226,356],[264,360],[360,358],[428,362],[536,356],[586,362],[604,362],[674,350],[754,346],[826,332],[960,328]]}},
 {id:'ogrodzieniec',name:'Ogrodzieniec',continent:'Europa',country:'Polska',region:'śląskie',station:'Podzamcze · przed zamkiem',camera:{lat:50.453383,lon:19.55398},
  type:'bolt',line:'Grom nad zamkiem',text:'Złap błysk nad okrągłą basztą. Migawkę wyzwól w ciągu 0,7 sekundy.',zoom:1.6,x:0.42,y:0.53,peak:0.58,window:.35,
  frame:{width:960,height:600,ax:332,ay:158,span:226,
   ridge:[[0,344],[80,350],[84,286],[158,280],[182,302],[192,244],[222,242],[246,252],[248,270],[298,270],[300,164],[326,158],[350,158],[364,164],[365,236],[378,244],[379,294],[486,298],[512,244],[530,240],[560,260],[566,216],[616,192],[640,196],[642,260],[706,268],[732,286],[760,330],[960,316]]}},
 {id:'mikolajki',name:'Mikołajki',continent:'Europa',country:'Polska',region:'warmińsko-mazurskie',station:'Nad Jeziorem Mikołajskim',camera:{lat:53.800903,lon:21.571386},
  type:'bolt',line:'Burza w porcie',text:'Ustaw wieżę po lewej. Złap wyładowanie nad jej iglicą.',zoom:1.5,x:0.4,y:0.48,peak:0.63,window:.35,
  frame:{width:960,height:523,ax:312,ay:162,span:238,
   ridge:[[0,282],[74,236],[178,242],[218,260],[272,240],[300,244],[302,206],[312,162],[322,206],[324,236],[358,244],[400,210],[478,258],[644,228],[782,222],[960,172]]}},
 {id:'opole',name:'Opole',continent:'Europa',country:'Polska',region:'opolskie',station:'Brzeg Młynówki',camera:{lat:50.666511,lon:17.921622},
  type:'moon',line:'Noc nad Młynówką',text:'Ustaw pełnię nad jasnym szczytem kamienicy między dwiema wieżami.',zoom:1.6,x:0.55,y:0.49,peak:0.58,
  frame:{width:960,height:730,ax:570,ay:204,span:222,
   ridge:[[0,192],[74,162],[176,160],[286,188],[298,178],[314,116],[328,178],[332,234],[448,232],[490,262],[528,254],[556,220],[566,220],[568,204],[580,204],[582,222],[620,222],[656,240],[694,244],[702,186],[716,230],[724,278],[860,254],[960,318]]}},
 {id:'lodz',name:'Łódź',continent:'Europa',country:'Polska',region:'łódzkie',station:'Rynek Manufaktury',camera:{lat:51.780007,lon:19.448022},
  type:'meteor',line:'Ślad nad fabryką',text:'Złap jasną głowę meteoru nad najwyższą częścią ceglanego dachu po lewej.',zoom:1.5,x:0.4,y:0.54,peak:0.42,
  frame:{width:960,height:640,ax:196,ay:188,span:302,
   ridge:[[0,204],[140,194],[194,188],[242,210],[243,244],[370,254],[456,270],[572,256],[764,236],[766,216],[902,196],[908,222],[960,220]]}},
 {id:'szczecin',name:'Szczecin',continent:'Europa',country:'Polska',region:'zachodniopomorskie',station:'U podnóża Wałów Chrobrego',camera:{lat:53.428624,lon:14.564664},
  type:'meteor',line:'Iskra nad Wałami',text:'Złap meteor nad wąską wieżą po prawej stronie oświetlonej kopuły.',zoom:1.6,x:0.61,y:0.54,peak:0.6,
  frame:{width:960,height:718,ax:604,ay:196,span:262,
   ridge:[[0,304],[140,334],[190,222],[264,228],[272,146],[308,94],[346,146],[356,220],[404,190],[462,258],[496,336],[572,328],[576,284],[594,224],[604,196],[614,226],[636,300],[644,354],[698,312],[712,292],[740,348],[960,440]]}},
 {id:'poznan',name:'Poznań',continent:'Europa',country:'Polska',region:'wielkopolskie',station:'Most nad Cybiną',camera:{lat:52.411411,lon:16.947858},
  type:'moon',line:'Perła nad mostem',text:'Złap Księżyc nad lewą wieżą katedry. Poprowadź łuk mostu ku wieżom.',zoom:1.7,x:0.35,y:0.55,peak:0.46,
  frame:{width:960,height:638,ax:206,ay:210,span:244,
   ridge:[[0,328],[40,330],[160,288],[190,282],[194,244],[206,210],[220,242],[222,278],[250,276],[252,256],[268,218],[282,260],[284,280],[302,298],[320,250],[342,288],[360,358],[394,376],[458,314],[510,290],[608,290],[774,330],[960,354]]}},
 {id:'cisowa',name:'Góra Cisowa',continent:'Europa',country:'Polska',region:'podlaskie',station:'Suwalski Park Krajobrazowy',camera:{lat:54.255699,lon:22.911031},
  type:'eclipse',line:'Cień nad Suwalszczyzną',text:'Złap pierścień światła nad linią wzgórz po lewej, tuż nad smugą światła.',zoom:1.5,x:0.37,y:0.45,peak:0.54,
  frame:{width:960,height:640,ax:170,ay:174,span:168,
   ridge:[[0,178],[94,174],[170,174],[310,174],[442,178],[544,182],[688,184],[820,192],[960,196]]}},
 {id:'checiny',name:'Chęciny',continent:'Europa',country:'Polska',region:'świętokrzyskie',station:'U stóp zamku',camera:{lat:50.797892,lon:20.459424},
  type:'bolt',line:'Błysk za murem',text:'Złap piorun nad murem na prawo od kwadratowej wieży.',zoom:1.4,x:0.58,y:0.55,peak:0.47,window:.35,
  frame:{width:960,height:503,ax:534,ay:260,span:320,
   ridge:[[0,498],[120,492],[204,472],[224,358],[264,352],[288,38],[390,44],[394,262],[490,264],[534,260],[652,256],[668,348],[712,358],[736,430],[960,444]]}},
 {id:'gorzow',name:'Gorzów Wielkopolski',continent:'Europa',country:'Polska',region:'lubuskie',station:'Nad Wartą',camera:{lat:52.728239,lon:15.237744},
  type:'plane',line:'Tranzyt nad Wartą',text:'Złap samolot na tle pełni dokładnie nad wieżą katedry.',zoom:1.6,x:0.38,y:0.48,peak:0.46,window:.35,
  frame:{width:960,height:481,ax:214,ay:98,span:139,
   ridge:[[0,208],[128,196],[168,204],[192,198],[194,152],[208,118],[214,98],[224,118],[236,160],[238,202],[280,188],[384,214],[450,182],[528,208],[660,226],[960,236]]}},
 {id:'kazimierz',name:'Kazimierz Dolny',continent:'Europa',country:'Polska',region:'lubelskie',station:'Wzgórza nad miastem',camera:{lat:51.325409,lon:21.952572},
  type:'plane',line:'Lot nad Wisłą',text:'Złap samolot na tle Księżyca nad zakolem Wisły. Ustaw cel na skraju lasu.',zoom:1.5,x:0.55,y:0.54,peak:0.41,window:.35,
  frame:{width:960,height:720,ax:480,ay:292,span:225,
   ridge:[[0,306],[160,298],[252,288],[366,292],[402,290],[480,292],[580,282],[804,274],[960,268]]}},
 {id:'orlowo',name:'Klif Orłowski',continent:'Europa',country:'Polska',region:'pomorskie',station:'Gdynia · brzeg Bałtyku',camera:{lat:54.484571,lon:18.56768},
  type:'sun',line:'Słońce przy klifie',text:'Złap Słońce na morskim horyzoncie tuż na prawo od urwiska.',zoom:1.5,x:0.59,y:0.56,peak:0.53,
  frame:{width:960,height:540,ax:558,ay:266,span:343,
   ridge:[[0,0],[310,0],[440,0],[444,266],[558,266],[960,262]]}},
 {id:'krakow',name:'Kraków',continent:'Europa',country:'Polska',region:'małopolskie',station:'Kopiec Krakusa',camera:{lat:50.038144,lon:19.958384},
  type:'eclipse',line:'Zaćmienie nad Wawelem',text:'Złap równy pierścień nad wzgórzem zamkowym w głębi kadru.',zoom:1.6,x:0.42,y:0.48,peak:0.49,
  frame:{width:960,height:427,ax:318,ay:122,span:163,
   ridge:[[0,126],[136,124],[138,110],[144,124],[236,122],[306,120],[318,122],[376,120],[578,124],[820,116],[960,118]]}},
 {id:'gubalowka',name:'Tatry o zmierzchu',continent:'Europa',country:'Polska',region:'małopolskie',station:'Gubałówka · Zakopane',camera:{lat:49.306615,lon:19.934393},
  type:'moon',line:'Pełnia nad granią',text:'Złap pełnię nad złotym szczytem, zanim zniknie za granią.',zoom:1.5,x:0.46,y:0.49,peak:0.59,
  frame:{width:960,height:540,ax:410,ay:132,span:235,
   ridge:[[0,292],[152,240],[188,244],[276,194],[344,172],[388,140],[410,132],[432,136],[462,160],[490,172],[534,164],[628,214],[784,182],[864,142],[960,166]]}},
 {id:'pacholek',name:'Oliwa',continent:'Europa',country:'Polska',region:'pomorskie',station:'Pachołek · Gdańsk',camera:{lat:54.411686,lon:18.550811},
  type:'bolt',line:'Burza znad zatoki',text:'Złap błysk pod ciemną chmurą po lewej. Ustaw cel na linii zabudowy.',zoom:1.4,x:0.36,y:0.6,peak:0.44,window:.35,
  frame:{width:960,height:481,ax:232,ay:236,span:280,
   ridge:[[0,236],[96,236],[150,234],[232,236],[394,232],[600,232],[960,230]]}},
 {id:'dziewicza-gora',name:'Dziewicza Góra',continent:'Europa',country:'Polska',region:'wielkopolskie',station:'Puszcza Zielonka',camera:{lat:52.48,lon:17.011667},
  type:'plane',line:'Lot nad puszczą',text:'Uchwyć przelot na tle bladego Księżyca nad linią lasu.',zoom:1.6,x:0.59,y:0.56,peak:0.45,window:.35,
  frame:{width:960,height:540,ax:602,ay:256,span:250,
   ridge:[[0,256],[130,256],[290,254],[602,256],[960,254]]}},
 {id:'czolpino',name:'Wydma Czołpińska',continent:'Europa',country:'Polska',region:'pomorskie',station:'Latarnia w Czołpinie',camera:{lat:54.718312,lon:17.241267},
  type:'sun',line:'Złoto nad wydmą',text:'Uchwyć Słońce na linii morza, tuż nad jasnym pasem piasku.',zoom:1.4,x:0.51,y:0.56,peak:0.63,
  frame:{width:960,height:720,ax:452,ay:330,span:490,
   ridge:[[0,326],[158,326],[452,330],[686,334],[730,318],[776,292],[822,334],[960,334]]}},
 {id:'sokolica',name:'Pieniny',continent:'Europa',country:'Polska',region:'małopolskie',station:'Sokolica',camera:{lat:49.4175,lon:20.440556},
  type:'bolt',line:'Błysk w przełęczy',text:'Złap błyskawicę w obniżeniu między dwoma zalesionymi grzbietami.',zoom:1.5,x:0.6,y:0.58,peak:0.54,window:.35,
  frame:{width:960,height:720,ax:650,ay:314,span:365,
   ridge:[[0,278],[94,266],[208,264],[296,272],[354,282],[456,270],[554,290],[622,306],[650,314],[698,312],[718,290],[784,258],[906,186],[960,190]]}},
 {id:'lutowiska',name:'Bieszczady',continent:'Europa',country:'Polska',region:'podkarpackie',station:'Punkt widokowy nad Lutowiskami',camera:{lat:49.264311,lon:22.685148},
  type:'eclipse',line:'Zaćmienie w Bieszczadach',text:'Złap równy pierścień nad doliną. Ustaw cel na najdalszym grzbiecie.',zoom:1.6,x:0.5,y:0.56,peak:0.52,
  frame:{width:960,height:717,ax:460,ay:402,span:195,
   ridge:[[0,452],[66,448],[174,430],[226,422],[368,408],[438,400],[460,402],[648,400],[822,418],[960,390]]}}
];

// Keep photographic practice indices stable. Places never enter the scoring model.
const atlasItems=atlas.slice();
function validPlace(p){
 const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=350;
 return p?.commercialUse===false&&text(p.id)&&/^Q[1-9]\d{0,14}$/.test(p.id)&&
  [p.name,p.country,p.continent,p.kind,p.text,p.photo?.author,p.photo?.file,p.photo?.license].every(text)&&
  (p.photo.authorSite===undefined||text(p.photo.authorSite)&&/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(p.photo.authorSite))&&
  text(p.photo.sha1)&&/^[a-f0-9]{40}$/.test(p.photo.sha1)&&text(p.photo.licensePath)&&
  /^(?:publicdomain\/zero\/1\.0|licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0))$/.test(p.photo.licensePath)&&
  p.photo.license===(p.photo.licensePath==='publicdomain/zero/1.0'?'CC0':'CC '+p.photo.licensePath.slice(9).replace('/',' ').toUpperCase())&&
  Number.isFinite(p.point?.lat)&&Math.abs(p.point.lat)<=85&&Number.isFinite(p.point.lon)&&Math.abs(p.point.lon)<=180
}
async function loadPlaces(){
 try{
  const response=await fetch('places/index.json',{signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error();
  const rows=await response.json(),seen=new Set();
  if(!Array.isArray(rows)||rows.length>1000)throw Error();
  for(const p of rows){
   if(!validPlace(p)||seen.has(p.id))continue;
   seen.add(p.id);
   const {id,name,country,continent,kind,text,point,photo}=p;
   atlasItems.push({id,name,country,continent,kind,text,point,photo,commercialUse:false})
  }
 }catch{console.warn('Place catalogue unavailable. Using built-in frames.')}
}
function atlasPoint(a){return a.point||atlasCamera(a)}
function placePreview(a){
 const {file,author,authorSite,license,licensePath}=a.photo;
 const site=authorSite?' (<a target="_blank" rel="noopener noreferrer" href="https://'+authorSite+'/">'+authorSite+'</a>)':'';
 const source='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
 const body=encodeURIComponent(`${a.name} · ${a.country}\r\nhttps://skyhunters.67projects.app/#atlas=${a.id}\r\n${source}\r\n\r\nOpis problemu: `);
 const report='mailto:bartek@devince.dev?subject=Sky%20Hunters%20'+a.id+'&body='+body;
 modal(`<img class="placeImage" src="places/${a.photo.sha1}.webp" alt="${safe(a.name)}">
 <div class="atlasBrief"><h2>${safe(a.name)}</h2>
 <strong>${safe(a.country)} · ${safe(a.kind)}</strong>
 <p>${safe(a.text)}</p>
 <div class="atlasLinks">${actionButton('atlasMap','MapPin','Pokaż miejsce na mapie','textlink',indexAttr(atlasItems.indexOf(a)))}
 <a class="textlink" target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/${a.id}">Wikidata</a></div>
 <small class="photoCredit">Fot. ${safe(author)}${site} · <a target="_blank" rel="noopener" href="${source}">Wikimedia Commons · ${safe(file)}</a>
 · <a target="_blank" rel="noopener" href="https://creativecommons.org/${licensePath}/">${safe(license)}</a> · WebP po zmianie rozmiaru na podanej licencji · <a href="${safe(report)}">Zgłoś miejsce lub zdjęcie</a></small></div>`,'atlasDialog');
 by('dialog').querySelector('.placeImage').onerror=e=>e.target.alt='Zdjęcie niedostępne'
}

function atlasCamera(a){
 const point=a.panorama?localPhotos[a.id][0]:a.camera;
 if(Number.isFinite(point?.lat)&&Number.isFinite(point.lon))return point
}
function atlasSource(a){
 if(a.photo)return {url:'places/'+a.photo.sha1+'-sm.webp'};
 if(a.panorama){
  const pic=localPhotos[a.id][0];
  return {...pic,url:'assets/real/'+pic.src,credit:ground.byline(pic)}
 }
 const [ref,author,cc]=scouting[a.id];
 const license=cc?'<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/'+cc+'/">CC '+cc.replaceAll('/',' ').toUpperCase()+'</a>':'Domena publiczna';
 return {url:'assets/scouting/'+a.id+'.jpg',author,credit:`${author} · <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${ref}">Wikimedia Commons</a> · ${license}`}
}
function atlasQuest(a,backdrop){
 return {...a,backdrop,custom:true,key:'atlas-'+a.id,line2:'',icon:events[a.type][0],spot:0,
  area:{views:[{name:a.station,bearing:180,angle:0}]}}
}
function atlasImage(a){
 const {width,height}=a.frame;
 return `<span class="atlasPhoto" style="aspect-ratio:${width}/${height}"><img loading="lazy" decoding="async" alt="" src="${atlasSource(a).url}"></span>`
}
function frameImage(img,a){
 const {width,height,left=0,top=0}=a.frame;
 if(img.naturalWidth<left+width||img.naturalHeight<top+height)return false;
 // Moving a lazy image outside the viewport before it loads can prevent its request.
 img.style.left=-100*left/width+'%';
 img.style.top=-100*top/height+'%';
 img.style.width=100*img.naturalWidth/width+'%';
 img.style.visibility='visible';
 return true
}
function atlasCard(a,i){
 const photo=a.photo;
 const image=photo?`<span class="atlasPhoto"><img loading="lazy" decoding="async" src="${atlasSource(a).url}" alt=""></span>`:atlasImage(a);
 const label=photo?a.kind:a.line;
 const symbol=photo?'MapPin':events[a.type][0];
 return `<button data-act="frame" data-index="${i}" class="atlasCard${photo?' placeCard':''}">
 ${image}<span class="atlasCaption"><small>${safe(a.country)} · ${safe(a.region||a.continent)}</small><strong>${safe(a.name)}</strong>
 <span>${icon(symbol)}${safe(label)}</span></span>${a.panorama?'<b>360°</b>':''}</button>`
}
function showAtlas(el){
 sendUmami('atlas');
 const continents=[...new Set(atlasItems.map(a=>a.continent))];
 const places=atlasItems.length>atlas.length;
 el.innerHTML=`<div class="shelftitle"><div><h2>Atlas widoków</h2><p>Oglądaj zdjęcia i panoramy 360° bez limitu czasu. W wizjerze możesz fotografować symulowane zjawiska poza rankingiem.</p></div>
 ${actionButton('home','X','','round','aria-label="Zamknij atlas"')}</div>
 <div class="atlasFilters"><select id="continent" aria-label="Kontynent"><option value="">Wszystkie kontynenty</option>${continents.map(c=>'<option>'+safe(c)+'</option>').join('')}</select>
 ${places?'<select id="atlasMode" aria-label="Rodzaj widoku"><option value="">Wszystkie widoki</option><option value="place">Zwiedzanie</option><option value="frame">Ćwiczenia fotograficzne</option></select>':''}
 <input id="placeSearch" type="search" aria-label="Szukaj miejsca" placeholder="Kraj, region lub miejsce" maxlength="80">
 <span id="placeCount" role="status"></span></div>
 <div class="atlasGrid"></div>
 <button class="secondary" id="moreViews" hidden>Pokaż więcej widoków</button>
 <a class="textlink" href="photos.txt" target="_blank" rel="noopener">Autorzy zdjęć i licencje</a>
 ${places?'<a class="textlink" href="places/credits.txt" target="_blank" rel="noopener">Źródła zdjęć miejsc</a>':''}`;
 const grid=el.querySelector('.atlasGrid'),more=by('moreViews');
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').replaceAll('æ','ae');
 const items=atlasItems.map((a,i)=>({a,i,order:a.photo?i-atlas.length:i*2,
  terms:normalize([a.country,a.region,a.name,a.station,a.subjectCountry,a.line,a.kind].join(' '))}));
 items.sort((a,b)=>a.order-b.order);
 let results;
 function append(){
  const batch=results.splice(0,36);
  const old=grid.childElementCount;
  grid.insertAdjacentHTML('beforeend',batch.map(({a,i})=>atlasCard(a,i)).join(''));
  batch.forEach(({a},i)=>{
   const card=grid.children[old+i],img=card.querySelector('img');
   if(!a.photo)img.onload=()=>frameImage(img,a);
   img.onerror=()=>card.querySelector('small').textContent='Zdjęcie niedostępne';
   if(img.complete&&img.naturalWidth)img.onload?.()
  });
  more.hidden=!results.length;
  if(old)grid.children[old].focus()
 }
 function filter(){
  const q=normalize(by('placeSearch').value.trim()),c=by('continent').value,mode=by('atlasMode')?.value;
  results=items.filter(({a,terms})=>(!mode||mode===(a.photo?'place':'frame'))&&(!c||c===a.continent)&&terms.includes(q));
  by('placeCount').textContent=results.length?'Widoki · '+results.length:'Brak wyników. Zmień filtr.';
  grid.replaceChildren();append()
 }
 more.onclick=append;
 if(places)by('atlasMode').onchange=filter;
 by('placeSearch').oninput=by('continent').onchange=filter;filter()
}
async function previewFrame(a){
 if(a.photo)return placePreview(a);
 const src=atlasSource(a);
 const pin=atlasCamera(a)?actionButton('atlasMap','MapPin','Pozycja aparatu','textlink',indexAttr(atlas.indexOf(a))):'';
 modal(`${atlasImage(a)}<div class="atlasBrief"><div class="eyebrow">${icon(events[a.type][0])} ${a.region} · ${a.country}</div>
 <h2>${a.line}</h2><strong>${a.station} → ${a.name}${a.subjectCountry?' ('+a.subjectCountry+')':''}</strong>
 <p>${a.text}</p><small>Zdjęcie z symulacją · 90 s · ${formatZoom(a.zoom)} · poza rankingiem</small>
 ${actionButton('atlasStart','Camera','Wejdź do wizjera','primary','disabled')}
 <div class="atlasLinks">${a.panorama?actionButton('atlasPano','Orbit','Obejrzyj 360°','textlink','data-index="'+atlas.indexOf(a)+'"'):''}${pin}</div>
 <small class="photoCredit">${src.credit}</small></div>`,'atlasDialog');
 const dialog=by('dialog'),img=dialog.querySelector('img'),start=dialog.querySelector('[data-act=atlasStart]');
 img.loading='eager';
 try{
  await img.decode();
  if(!frameImage(img,a))throw Error();
  if(skyType(a)==='moon')await prepareSky(a.type)
 }catch{
  img.parentElement.hidden=true;
  start.textContent='Nie udało się wczytać zdjęcia';
  return
 }
 start.disabled=false;
 start.onclick=()=>{
  if(!dialog.open||!start.isConnected||start.disabled)return;
  start.disabled=true;closeDialog();
  draft=atlasQuest(a,img);dailyDay=rival=null;localDuel=false;spotIndex=0;
  startFinder(false)
 }
}
