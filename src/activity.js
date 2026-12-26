'use strict';
const onDevice=()=>!!window.devices?.native;
changes.muscleFilter=e=>{muscleFilter=e.value;render()};
changes.toolFilter=e=>{toolFilter=e.value;render()};
const courseTypes={
 classic:['Foundation','Пять занятий · 45–55 мин'],
 easy:['Первые шаги','Три занятия дома · 15–20 мин'],
 flexible:['Мобильность','Две практики йоги и два занятия на подвижность'],
 home:['Сила дома','Три силовые без инвентаря и две короткие практики'],
 equipment:['Зал','Три силовые с тренажёрами, две практики']
};
function nextPlan(type,start,n){
 const p=makePlan(start,n);
 p.name='YOGA FIT · '+courseTypes[type][0];
 if(type==='classic')return p;
 const a=['База ног','strength',20,'warm4 squat8 bridge8 calves12 heel-slide6 cool3'];
 const b=['Осанка и корпус','strength',20,'warm4 chin-tuck6 scap8 tilt10 bug6 brace8 cool3'];
 const c=['Ноги и баланс','strength',20,'warm4 hinge8 abduct8 lateral6 tandem20 cool3'];
 const relax=['Передышка','recovery',10,'settle2 walk6 rest2'];
 const off=weekData[6],flow=practices[5],stretch=practices[4],back=practices[3];
 const days={easy:[a,off,back,relax,c,off,off],flexible:[back,flow,off,stretch,relax,practices[0],off],
 home:[a,flow,b,relax,c,stretch,off],
 equipment:[['Ноги в зале','strength',35,'warm6 legpress10 bridge12 calves15 heel-tap10 cool5'],flow,
 ['Спина и руки','strength',35,'warm6 seated-row8 db-curl10 scap8 brace10 cool5'],relax,
 ['Функциональная сила','strength',35,'warm5 goblet8 db-rdl8 band-row8 bug8 cool5'],stretch,off]}[type];
 p.days=span(start,n).map(k=>workout(days[when(k)-1],type==='easy'||type==='flexible'||!mainType(days[when(k)-1][1])));
 return p
}

function energyUsed(s){
 const kg=getDay().health?.weight||state.profile.weight,met=({strength:3,yoga:2.3,stretch:2.3,mobility:2.3,cardio:3.5})[s.workout.type];
 if(!kg||!met||!s.minutes||!doneCount(date)||state.prefs.hidden)return '';
 return note('Оценка расхода за всё занятие ≈ '+Math.round(met*kg*s.minutes/60)+' ккал · '+met+' MET × '+num(kg)+' кг × часы. Усреднённая интенсивность, включая покой.')
}
act({presets:()=>show('Готовые программы',note('Выбери программу для просмотра. План изменится только после подтверждения.')+Object.entries(courseTypes).map(([k,[l,t]])=>row('preset:'+k,'plan',l,t)).join('')+big('programs','Свой цикл')),
 preset:k=>show(courseTypes[k][0],form('makePreset:'+k,dateInput('date','Начало',date)+nf('n','Дни цикла',30,1,366,1,true),'Посмотреть расписание'))});
submit({makePreset:(f,k)=>{
 const proposal=nextPlan(k,f.date,+f.n);inspect(packet('workout_program',{program:proposal}))
}});
const healthKeys={steps:['steps','count'],distance:['distance','meter'],weight:['weight','kilogram'],pulse:['restingHeartRate','bpm'],fat:['bodyFat','percent'],spo2:['oxygenSaturation','percent'],hrv:['heartRateVariability','millisecond'],floors:['flightsClimbed','count'],sleep:['sleep','minute']};
const phaseNames={inBed:'В постели',asleep:'Сон',awake:'Бодрствование',rem:'Быстрый',deep:'Глубокий',light:'Лёгкий'};
function healthSource(){
 return window.devices?.platform==='ios'?'Apple Health':'Health Connect'
}
function healthConnect(){
 if(!onDevice())return show('Источники данных',note('Импорт из Apple Health и Health Connect есть в мобильных сборках. В браузере показатели можно внести вручную.')+big('measure:activity','Записать вручную'));
 show(healthSource(),note('Чтение за '+fmt(date)+' по твоему запросу. Сначала увидишь найденные значения. Приложение не изменяет данные в системном журнале.')+
 form('getHealth',Object.entries(healthKeys).map(([k])=>box(k,measures[k][0],['steps','distance'].includes(k))).join(''),'Запросить доступ')+note('Дистанция системы может включать бег. Показатели сна зависят от источника и полноты измерений.'))
}
function nightSummary(samples,start,end){
 const segments=samples.flatMap(x=>x.stages?.length?x.stages:[{...x,stage:x.sleepState||'asleep'}]).map(s=>({a:Math.max(start,Date.parse(s.startDate)),b:Math.min(end,Date.parse(s.endDate)),key:s.stage})).filter(s=>s.b>s.a&&Object.hasOwn(phaseNames,s.key));
 const merge=xs=>{let last=0,t=0;for(const {a,b} of xs.sort((x,y)=>x.a-y.a)){t+=Math.max(0,b-Math.max(a,last));last=Math.max(b,last)}return t/60000};
 const minutes=merge(segments.filter(x=>!['inBed','awake'].includes(x.key)));
 const phases=Object.fromEntries(Object.keys(phaseNames).map(k=>[k,Math.round(merge(segments.filter(x=>x.key===k)))]).filter(x=>x[1]));
 return {phases,sleep:minutes?round(minutes/60):null}
}
let previewData;
async function getHealth(f){
 const keys=Object.keys(healthKeys).filter(k=>f[k]),H=window.devices.Health,day=date;
 check(keys.length,'Отметь нужные показатели');
 check((await H.isAvailable()).available,'Нет доступа к хранилищу здоровья на этом устройстве.');
 await H.requestAuthorization({read:keys.map(k=>healthKeys[k][0]),write:[]});
 const output={},begin=dateOf(day).setHours(0,0,0,0),end=Math.min(Date.now(),dateOf(plus(day,1)).setHours(0,0,0,0));
 check(end>begin,'Выбери прошедший день или сегодня.');
 let phases;
 for(const k of keys){
  const [dataType,unit]=healthKeys[k],bounds={dataType,startDate:new Date(begin).toISOString(),endDate:new Date(end).toISOString()};
  try{
   let v;
   if(k==='sleep'){
    const a=+dateOf(plus(day,-1)),b=Math.min(+dateOf(day),Date.now());
    const r=nightSummary((await H.readSamples({dataType,startDate:new Date(a).toISOString(),endDate:new Date(b).toISOString(),limit:1000})).samples,a,b);v=r.sleep;phases=r.phases
   }else if(['steps','distance'].includes(k)){
    const {samples}=await H.queryAggregated({...bounds,bucket:'day',aggregation:'sum'});
    if(samples.length&&samples.every(x=>x.unit===unit))v=sum(samples.map(x=>x.value));
    if(k==='distance')v/=1000;
    if(!v)continue
   }else{
    const rows=(await H.readSamples({...bounds,limit:500,ascending:false})).samples.filter(x=>x.unit===unit);
    if(rows.length)v=k==='floors'?sum(rows.map(r=>r.value)):rows.sort((a,b)=>Date.parse(b.endDate)-Date.parse(a.endDate))[0].value
   }
   if(Number.isFinite(v)&&v>=measures[k][2]&&v<=measures[k][3])output[k]=['steps','floors','pulse'].includes(k)?Math.round(v):k==='distance'?Math.round(v*1000)/1000:round(v)
  }catch{ /* Partial access is expected when a permission is denied. */ }
 }
 check(Object.keys(output).length,'Нет доступных измерений. Проверь разрешения, источник и выбранную дату.');
 check(date===day,'Дата изменилась.');
 previewData={day,output,phases};
 show('Данные · '+fmt(date),form('applyHealth',note('Выбери значения для сохранения. Существующие записи по умолчанию не заменяются. Сон учитывается от полудня до полудня.')+
 Object.entries(output).map(([k,v])=>box(k,measures[k][0]+' · '+v+' '+measures[k][1]+(getDay().health?.[k]!=null?' (сейчас '+getDay().health[k]+')':''),getDay().health?.[k]==null)).join(''),'Записать в дневник'))
}
submit({getHealth,applyHealth:f=>{
 const {day,output,phases}=previewData;check(day===date&&Object.keys(f).length,'Выбери данные');
 const x=edit(),h=x.health??={};for(const k of Object.keys(output))if(f[k])h[k]=output[k];
 if(f.sleep&&phases)x.phases=phases;
 x.tracker=healthSource();previewData=null;commit('Данные сохранены')
}});
function geoDistance(a,b){
 const rad=Math.PI/180;
 const v=Math.sin((a[0]-b[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((a[1]-b[1])*rad/2)**2;
 return 12742000*Math.asin(Math.sqrt(Math.min(1,v)))
}
let tracker=null;
function motion(e){
 if(!tracker)return;
 const a=e.accelerationIncludingGravity;
 if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
 const m=Math.hypot(a.x,a.y,a.z),now=Date.now();tracker.hasMotion=true;
 if(m<10.1)tracker.low=true;
 if(m>11.8&&tracker.low&&now-tracker.lastStep>=310){tracker.steps++;tracker.low=false;tracker.lastStep=now}
}
function routeImage(points){
 if(points?.length<2)return '';
 const xx=points.map(a=>a[1]*Math.cos(points[0][0]*Math.PI/180)),yy=points.map(a=>-a[0]),x=Math.min(...xx),y=Math.min(...yy),k=Math.max((Math.max(...xx)-x)/280,(Math.max(...yy)-y)/112,1e-8);
 return `<svg viewBox="0 0 310 140" style="color:var(--hot);width:100%" role="img" aria-label="Траектория без подложки"><polyline fill="none" stroke="currentColor" stroke-width="3" points="${xx.map((v,i)=>[15+(v-x)/k,14+(yy[i]-y)/k].join(',')).join(' ')}"/></svg>`
}
function trackPanel(){
 const t=tracker;
 if(!t)return show('Прогулка или бег',note('Используй при открытом приложении. Грубый подсчёт шагов по движению телефона может ошибаться. GPS работает только с разрешения. Маршрут сохраняется локально по выбору. Во время записи не закрывай приложение.')+
 form('startTrack',select('kind','Тип',{distance:'Ходьба',running:'Бег'},'distance')+box('motion','Шагомер',true)+box('gps','Измерять дистанцию по GPS')+box('map','Сохранить маршрут в дневнике и полных копиях'),'Начать')+
 (getDay().route?.length?title('Последний маршрут')+routeImage(getDay().route)+btn('clearRoute','Удалить координаты','danger'):''));
 show('Активность',`<div id="geo"></div>`+big('endTrack','Закончить и проверить')+btn('dropTrack','Отменить запись','danger wide gap'));showTrack()
}
function showTrack(){
 if(!tracker||!$('#geo'))return;const t=tracker;
 $('#geo').innerHTML=`<div class="big">${clock(Math.floor((Date.now()-t.since)/1000))}</div>`+note('Шаги · '+(t.hasMotion?t.steps:'нет сигнала')+'<br>GPS · '+(t.error?'нет доступа':t.points.length?Math.round(t.m)+' м':'нет точек'))+routeImage(t.points.slice(-500))
}
setInterval(showTrack,1000);
function position(t,p,err){
 if(!t||t!==tracker)return;
 if(err||!p){t.error=true;return}
 const {latitude,longitude,accuracy}=p.coords;t.error=false;
 if(accuracy>35||t.points.length>=10000)return;
 const pt=[latitude,longitude],prev=t.points.at(-1),delta=prev?geoDistance(prev,pt):0;
 if(prev&&(delta<Math.max(5,accuracy*.6)||delta>12*Math.max(1,(p.timestamp-t.last)/1000)))return;
 t.m+=delta;t.last=p.timestamp;t.points.push(pt)
}
async function startTrack(f){
 check(f.motion||f.gps,'Выбери шагомер или GPS');check(!tracker);
 const t={steps:0,m:0,points:[],kind:f.kind,map:f.map,since:Date.now(),lastStep:0,day:today()};
 if(f.motion&&window.DeviceMotionEvent?.requestPermission){const access=await window.DeviceMotionEvent.requestPermission();check(access==='granted'||f.gps,'Нет разрешения на движение')}
 tracker=t;date=today();
 if(f.motion)window.addEventListener('devicemotion',motion);
 if(f.gps){
 try{
 if(onDevice()){const geo=window.devices.Geolocation;await geo.requestPermissions();t.watch=await geo.watchPosition({enableHighAccuracy:true,timeout:20000},(p,e)=>position(t,p,e))}
 else t.watch=navigator.geolocation.watchPosition(p=>position(t,p),e=>position(t,null,e),{enableHighAccuracy:true,timeout:20000})
 }catch{t.error=true}
 }
 render();trackPanel()
}
function stopTrack(){
 const t=tracker;tracker=null;
 window.removeEventListener('devicemotion',motion);
 if(t?.watch!=null){if(onDevice())window.devices.Geolocation.clearWatch({id:t.watch}).catch(()=>{});else navigator.geolocation.clearWatch(t.watch)}
 render();return t
}
let completedTrack;
act({healthConnect,track:trackPanel,dropTrack:()=>{if(confirm('Отменить запись?')){stopTrack();close()}},
 clearRoute:()=>{if(confirmDelete('маршрут')){delete edit().route;commit()}},
 endTrack:()=>{
 const t=completedTrack=stopTrack();date=t.day;
 show('Добавить к итогу дня',form('recordWalk',note('Проверь данные и убери значения, уже записанные из системы здоровья. Повторный импорт из системы заменяет выбранные поля.')+
 nf(t.kind,'Дистанция, км',t.points.length>1?Math.round(t.m)/1000:'',0,500)+nf('steps','Шаги',t.hasMotion?t.steps:'',0,250000,1)+nf('active','Активные минуты',Math.floor((Date.now()-t.since)/60000),0,1440,1)+
 (t.map&&t.points.length?note('Будет сохранён последний маршрут дня. Координаты входят в полную резервную копию.')+routeImage(t.points):'')))
 }});
submit({startTrack,recordWalk:f=>{
 const t=completedTrack;check(t&&date===t.day);const h={...getDay().health};
 for(const [k,v]of Object.entries(f))if(v!==''){h[k]=(h[k]||0)+ +v;check(h[k]<=measures[k][3],'Проверь дневной итог')}
 edit().health=h;if(t.map&&t.points.length)edit().route=t.points;completedTrack=null;commit()
}});

