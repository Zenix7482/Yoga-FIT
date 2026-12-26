'use strict';
let state;
const catalog=()=>({...baseInfo,...Object.fromEntries(state.custom.map(x=>[x.id,x]))});
const ex=id=>baseInfo[id]||state.custom.find(e=>e.id===id);
const allDates=()=>Object.keys(state.days).sort();
const mainSession=s=>s?.done&&s.actual.some(a=>a.some(positive))&&mainType(s.workout.type);
const positive=x=>x&&(x.v>0||x.right>0);
const amount=x=>positive(x)?(x.v||0)+(x.right||0):0;
const when=s=>dateOf(s).getDay()||7;
const mean=a=>a.length?sum(a)/a.length:null;
const actual=a=>a.filter(Number.isFinite);
const percent=(x,y)=>y&&x!=null?round(100*x/y):null;
const delta=(a,b)=>a!=null&&b!=null?a-b:null;
const trend=(a,b)=>delta(a,b)==null?'—':(a>b?'+':'')+num(a-b)+(b?' ('+num(percent(a-b,b))+'%)':'');
const prevSpan=dates=>span(plus(dates[0],-dates.length),dates.length);
const historyDates=()=>allDates().filter(s=>sessionAt(s)?.done);
function logs(s,id){
 return s?s.workout.items.flatMap((it,i)=>!id||id===it.id?s.actual[i].filter(positive).map(x=>({...x,move:it.id,unit:ex(it.id).unit})):[]):[]
}
const volume=a=>sum(a.filter(x=>x.unit==='раз'&&x.kg>0).map(x=>amount(x)*x.kg));
function summary(s){
 const a=logs(s);return {sets:a.length,volume:volume(a),reps:sum(a.filter(x=>x.unit==='раз').map(amount)),seconds:sum(a.filter(x=>x.unit!=='раз').map(x=>amount(x)*(x.unit==='мин'?60:1))),completed:s.actual.filter(r=>r.some(positive)).length}
}
function records(id,until=date){
 const dates=historyDates().filter(d=>d<=until);
 return dates.flatMap(d=>{const r=logs(sessionAt(d),id);return r.length?[{date:d,total:sum(r.map(amount)),best:Math.max(...r.flatMap(x=>[x.v||0,x.right||0])),kg:Math.max(...r.map(x=>x.kg||0)),volume:volume(r)}]:[]})
}
function readiness(h={}){
 const {sleep,quality,energy,fatigue,stress,soreness,desire}=h;
 if(![sleep,quality,energy,fatigue,stress,soreness,desire].every(Number.isFinite))return null;
 return Math.round(25*Math.min(1,sleep/8)+quality+2*energy+1.5*(10-fatigue)+10-stress+10-soreness+desire)
}
const modes={recovery:'Восстановление',light:'Облегчённый',standard:'Стандартный',progress:'Прогрессия'};
function advise(d,w=workoutAt(d)){
 const h=getDay(d).health||{},score=readiness(h);
 const dates=span(plus(d,-7),7),recent=dates.filter(k=>mainSession(sessionAt(k))),last=recent.at(-1),s=sessionAt(last);
 const pain=dates.concat(d).some(k=>{const day=getDay(k);return day.health?.pain>0||Object.values(day.painMap||{}).some(v=>v>0)||day.session?.actual.flat().some(x=>x?.feel==='pain')});
 let mode='standard',reason='Работай с запасом. Не меняй объём без записи результатов.';
 const same=historyDates().filter(k=>k<d&&sessionAt(k).workout.title===w?.title).slice(-2).map(sessionAt);
 const improving=same.length===2&&same.every(t=>t.actual.every(r=>r.every(positive))&&t.rpe!=null&&t.rpe<=6)&&summary(same[1]).reps>=summary(same[0]).reps;
 if(h.ill||Object.values(getDay(d).painMap||{}).some(v=>v>0)||h.well<=3&&h.well!=null||h.pain>0||score!=null&&score<40||h.sleep!=null&&h.sleep<5||h.fatigue>=8){mode='recovery';reason='Сегодня лучше отдохнуть. При болезни или боли не выполняй провоцирующие движения.'}
 else if(score===null||h.pain==null||h.ill==null||h.mobility==null||h.time==null){mode='light';reason='Заполни опрос перед занятием. Для оценки не хватает данных.'}
 else if(score<60||h.sleep<7||h.energy<4||h.stress>=8||h.soreness>=7||h.time<w?.minutes||h.mobility<4||s?.rpe>=8||pain){mode='light';reason='Сократи объём и увеличь отдых. Учтены сон, время, недавняя боль и предыдущая нагрузка.'}
 else if(score>=80&&improving&&w.items.some(i=>ex(i.id).unit!=='мин'&&!ex(i.id).equipment&&sameTemplate(i,w,d))&&recent.length>=2&&diff(d,last)>=1&&h.well>=6&&h.sleep>=7&&h.stress<7&&h.fatigue<=4&&h.soreness<=3&&mainType(w?.type)){
  mode='progress';reason='Два похожих занятия завершены с RPE до 6. Можно изменить один параметр одного упражнения.'
 }
 return {mode,reason,score,pain}
}
function sameTemplate(it,w,d){
 const before=historyDates().filter(k=>k<d&&sessionAt(k).workout.title===w.title).slice(-2);
 return before.length===2&&before.every(k=>{
  const s=sessionAt(k),i=s.workout.items.findIndex(m=>m.id===it.id);
  return i>=0&&s.actual[i].length>=it.sets&&s.actual[i].every(x=>x?.v>=it.value&&(!it.side||x.right>=it.value)&&(!it.kg||x.kg>=it.kg)&&!['hard','max','pain'].includes(x.feel))
 })
}
function adapt(source,mode,d){
 const w=clone(source),h=getDay(d).health||{};
 if(mode==='recovery'){
  const time=Math.min(h.time||10,10);
  return workout(['Восстановление','recovery',time,h.ill||h.pain>0||time<5?'rest'+time:'settle2 walk'+(time-3)+' rest1'])
 }
 if(mode==='light'){
  const gear=(state.profile.gear||'').toLowerCase();
  w.items=w.items.map(it=>{
   const e=ex(it.id);
   if(e.equipment&&['Турник','Гантель'].includes(e.equipment)&&!gear.includes(e.equipment.toLowerCase()))return item('scap',1,8,60);
   if(['plank','side','pushup','wall','dog','bird','ytw','catcow'].includes(it.id)&&ex(e.alt))return item(e.alt,1,ex(e.alt).unit==='сек'?20:8,60);
   return it
  });

  w.minutes=Math.max(1,Math.min(h.time||60,Math.ceil(w.minutes*.65)));
  w.items=w.items.map(it=>({...it,sets:Math.max(1,it.sets-1),value:Math.max(1,Math.floor(it.value*.75)),rest:it.rest?Math.min(600,it.rest+15):0}));
  if(h.time&&h.time<25){
   w.items=w.items.slice(0,Math.max(1,Math.floor(h.time/5)));
   for(const it of w.items)if(ex(it.id).unit==='мин')it.value=Math.min(it.value,h.time)
  }
 }
 if(mode==='progress'){
  check(advise(d,w).mode==='progress','Прогрессия пока не рекомендована.');
  const it=w.items.find(i=>ex(i.id).unit!=='мин'&&i.value<990&&!ex(i.id).equipment&&sameTemplate(i,w,d));
  if(it){if(Math.floor(diff(d,state.plan.start)/7)===2&&it.sets===2)it.sets++;else it.value+=ex(it.id).unit==='сек'?5:2}
 }
 return w
}
const bmi=(kg,cm)=>kg&&cm?kg/(cm/100)**2:null;
const bmr=p=>p.age&&p.height&&p.weight&&['m','f'].includes(p.sex)?10*p.weight+6.25*p.height-5*p.age+(p.sex==='m'?5:-161):null;
const calories=x=>[x.p,x.f,x.c].every(Number.isFinite)?x.p*4+x.f*9+x.c*4:null;
function newSession(w,mode){
 return record({workout:clone(w),actual:w.items.map(it=>Array(it.sets).fill(null)),done:false,elapsed:0,since:Date.now(),minutes:0,rpe:null,note:'',mode})
}
function archive(reason){
 state.versions.unshift(record({reason,plan:clone(state.plan)}));
}
const defaults=()=>({
 schema:2,profile:{},initial:null,started:false,plan:makePlan(),days:{},custom:[],versions:[],templates:practices.map((r,i)=>record({...workout(r,true),id:'practice'+i})),
 habits:['Утренняя зарядка','Перерыв от сидения','Вечерняя растяжка','Вода','Прогулка','Занятие или плановый отдых','Регулярное питание','Сон по режиму'].map((name,i)=>record({id:'h'+i,name})),
 prefs:{theme:'dark',mode:'simple',first:'mon',accent:'lime',currency:'₽',unit:'ml',badges:true,widgets:['training','rings','today','ready','quick','habits']},
 targets:{kcal:2275,p:130,f:75,c:270,fiber:25,water:1750,sleep:8,meals:3,steps:6000},timer:null,
 favorites:[],foods:seedFoods(),recipes:seedRecipes(),menu:defaultMenu(),basket:seedBasket(),stock:[],budget:{},purchases:[],
 journal:[],reports:[],recommendations:[],goals:[],reminders:[],photos:[],tests:[],aiTemplate:'',createdAt:new Date().toISOString()
});
function migrate(raw){
 const b=defaults();
 if(!raw)return b;
 check(raw.format==='yogafit-backup-1','Неизвестный формат старого дневника');
 b.profile=raw.profile;b.initial=clone(raw.profile);b.started=true;b.prefs.theme=raw.theme;
 b.plan={...b.plan,start:raw.start,name:'Архивный цикл',days:raw.plan.days};
 b.habits=raw.habits;b.targets={...b.targets,...raw.targets};b.days=raw.days;b.timer=raw.timer;
 for(const d of Object.values(b.days)){
   if(d.session){
    d.session.actual=d.session.actual.map(r=>r.map(x=>x==null?null:record({v:x})));
    Object.assign(d.session,record(d.session))
   }
   for(const k of ['energy','quality','stress','flexibility'])if(d.health?.[k]!=null)d.health[k]*=2;
 }
 return b
}
