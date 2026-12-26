'use strict';
// A single restricted JSON Schema vocabulary drives the offline validator and docs.
const str=(maxLength=1600,minLength=0)=>({type:'string',minLength,maxLength});
const number=(minimum=0,maximum=1e7,type='number')=>({type,minimum,maximum});
const int=(a,b)=>number(a,b,'integer');
const arr=(items,minItems=0,maxItems=100000)=>({type:'array',items,minItems,maxItems});
const obj=(properties,required=Object.keys(properties),additionalProperties=false)=>({type:'object',properties,required,additionalProperties});
const maybe=x=>({anyOf:[x,{type:'null'}]});
const one=xs=>({enum:xs});
const idRule={...str(80,1),pattern:'^[a-zA-Z0-9_-]+$'},iso={type:'string',format:'date'},txt=str(),bool={type:'boolean'},nRule=maybe(number()),timeRule={...str(5),pattern:'^$|^([01][0-9]|2[0-3]):[0-5][0-9]$'};
const meta={id:idRule,createdAt:str(40),updatedAt:str(40)};
const rec=(p,required=Object.keys(p))=>obj({...meta,...p},required);
const typeRule=one(Object.keys(types));
const itSchema=obj({id:idRule,sets:int(1,20),value:int(1,9999),rest:int(0,600),side:bool,kg:maybe(number(0,1000)),notes:str(250)},['id','sets','value','rest']);
const daySchema=rec({title:str(80,1),type:typeRule,minutes:int(1,360),focus:txt,items:arr(itSchema,1,40)},['title','type','minutes','items']);
const planSchema=rec({name:str(90,1),start:iso,days:arr(daySchema,1,366),purpose:txt,level:txt,equipment:txt},['id','name','start','days']);
const setSchema=rec({v:maybe(number(0,9999)),right:nRule,kg:maybe(number(0,1000)),rpe:maybe(number(0,10)),rir:maybe(number(0,100)),feel:txt,comment:txt},['v']);
const logSchema=rec({workout:daySchema,actual:arr(arr(maybe(setSchema),1,20),1,40),elapsed:number(0,1e15),since:maybe(number(0,1e15)),minutes:int(0,1440),rpe:maybe(number(0,10)),note:txt,done:bool,mode:one(Object.keys(modes))},['workout','actual','done','elapsed','since','minutes','note','rpe']);
const qSchema=obj(Object.fromEntries(qFields.map(([k,l,t,m])=>[k,Array.isArray(t)?arr(one(t)):typeof t==='object'?one(Object.keys(t)):typeof t==='number'?maybe(number(t,m)):txt])),[]);
const healthSchema=obj({...Object.fromEntries(Object.entries(measures).map(([k,[,,a,b]])=>[k,maybe(number(a,b))])),ill:maybe(bool),bed:timeRule,wake:timeRule,painNote:txt},[]);
const targetSchema=obj(Object.fromEntries(Object.keys(goals).map(k=>[k,number(.01,2e5)])),[]);
const exerciseSchema=obj({...meta,name:str(70,1),en:txt,unit:one(['раз','мин','сек']),category:typeRule,cue:txt,group:arr(int(0,18),0,19),alt:str(80),caution:txt,level:txt,easy:txt,hard:txt,side:bool,equipment:txt},['id','name','unit','category','cue','group']);
const foodFields={name:str(120,1),kcal:number(0,1200),p:number(0,100),f:number(0,100),c:number(0,100),fiber:maybe(number(0,100))};
const foodSchema=rec({...foodFields,category:txt,portion:nRule,price:nRule,pack:nRule,barcode:{...str(14),pattern:'^([0-9]{8,14})?$'},source:txt,condition:txt,brand:txt,sugar:maybe(number(0,100))},['id','name','kcal','p','f','c','category','condition']);
const mealSchema=rec({...foodFields,grams:number(0.01,1e7),meal:int(0,3),cost:maybe(number(0,1e15))},['name','grams','meal','kcal','p','f','c']);
const recipeSchema=rec({name:str(80,1),ingredients:arr(obj({food:idRule,grams:number(.1,10000)}),1,200),method:txt,servings:int(1,100),minutes:int(1,1440),yield:maybe(number(1,100000))},['id','name','ingredients','method','servings','minutes']);
const menuSchema=arr(arr(idRule,1,4),7,7),habitSchema=rec({name:str(60,1),archived:bool,week:arr(int(1,7),1,7),kind:txt,routine:txt,icon:one(['check','moon','clock','water','yoga','shoe','list','health','plan']),tint:one(['lime','sky','gold','rose']),target:number(0.01,100000),unit:txt,seconds:int(0,7200),avoid:bool,begin:iso},['id','name']);
const reportSchema=rec({date:iso,text:str(1000000,1)},['date','text']);
const dict=x=>obj({},[],x);
const diarySchema=rec({
 drinks:arr(rec({ml:number(1,5000),kind:txt,caf:number(0,2000),sweet:bool,time:timeRule},['id','ml','kind','caf','sweet','time'])),
 rituals:dict(obj({value:nRule,freeze:bool,reason:txt})),tasks:arr(rec({name:txt,done:bool},['id','name','done'])),
 tracker:txt,phases:dict(number(0,1440)),symptoms:txt,cycle:txt,route:arr(arr(number(-180,180),2,2),0,10000),
 food:arr(mealSchema),water:number(0,30000),checks:arr(idRule),note:txt,health:healthSchema,session:logSchema,painMap:dict(int(0,10)),scores:dict(rec({v:number(),note:txt}))},[]);
const shopping=rec({food:idRule,grams:number(),paid:nRule,checked:bool,bought:iso,expiry:str(10)},['food','grams']);
const goalSchema=rec({name:txt,unit:txt,category:txt,status:txt,priority:txt,start:nRule,end:nRule,now:nRule,history:arr(txt),deadline:str(10),key:txt});
const backupSchema=obj({
 schema:one([2]),createdAt:txt,updatedAt:txt,profile:qSchema,initial:maybe(qSchema),started:bool,plan:planSchema,days:dict(diarySchema),
 custom:arr(exerciseSchema),versions:arr(rec({reason:txt,plan:planSchema})),templates:arr(daySchema),habits:arr(habitSchema),
 prefs:obj({theme:one(['auto','light','dark']),mode:one(['simple','pro']),first:one(['mon','sun']),accent:one(['lime','sky','mint']),currency:str(8),unit:one(['l','ml']),nav:arr(one(['plan','food','chart','health','journal','ai','tests']),3,3),skin:one(['lime','sky','mint','gold']),owned:arr(one(['mint','sky','gold']),0,3),goalWeight:nRule,glass:int(1,3000),bottle:int(1,3000),extraMl:int(0,3000),hidden:bool,badges:bool,widgets:arr(idRule),format:txt,from:timeRule,to:timeRule,compact:bool},['theme','mode','first','accent','currency','unit','badges','widgets']),
 targets:targetSchema,timer:maybe(obj({work:number(),rest:number(),rounds:int(1,100),elapsed:number(0,1e15),since:maybe(number(0,1e15)),label:txt})),
 favorites:arr(idRule),foods:arr(foodSchema,1),recipes:arr(recipeSchema,1),menu:menuSchema,basket:arr(shopping),stock:arr(shopping),budget:dict(nRule),purchases:arr(rec({source:idRule,date:iso,name:txt,paid:number(0,1e15)})),
 journal:arr(rec({date:iso,tag:txt,text:txt})),reports:arr(reportSchema),recommendations:arr(reportSchema),goals:arr(goalSchema),
 reminders:arr(rec({name:txt,time:timeRule,days:arr(int(0,6),1,7),dismiss:txt,snooze:number(0,1e15)},['id','name','time','days'])),
 photos:arr(rec({date:iso,angle:one(angles),weight:nRule,note:txt})),tests:arr(arr(txt,3,3)),aiTemplate:str(12000),lastBackup:iso,fasting:obj({since:nRule,goal:number(1,24),history:arr(obj({begin:number(1,1e15),end:number(1,1e15)}))})
},Object.keys(defaults()));
const bodies={
 user_profile:{profile:qSchema},workout_program:{program:planSchema},weekly_schedule:{days:arr(daySchema,7,7),offset:int(0,359)},
 exercise_library:{records:arr(exerciseSchema)},workout_history:{records:arr(obj({date:iso,session:logSchema}))},
 nutrition_plan:{menu:menuSchema},food_database:{records:arr(foodSchema)},recipe_collection:{records:arr(recipeSchema)},
 wellness_log:{records:arr(obj({date:iso,values:healthSchema}))},body_measurements:{records:arr(obj({date:iso,values:healthSchema}))},
 habit_collection:{records:arr(habitSchema)},weekly_report:{records:arr(reportSchema)},recommendations:{records:arr(reportSchema)},goals:{targets:targetSchema,records:arr(goalSchema)},
 full_backup:{data:backupSchema,images:maybe(dict({...str(15000000),pattern:'^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'}))}
};
const formatNames=['Профиль','Программа','Неделя','Упражнения','Тренировки','Меню','Продукты','Рецепты','Самочувствие','Замеры','Привычки','Обзоры','Рекомендации','Цели','Полная копия'];
const formats=Object.fromEntries(Object.keys(bodies).map((k,i)=>[k,formatNames[i]]));
const schemaFor=k=>({$schema:'https://json-schema.org/draft/2020-12/schema',...obj({schemaVersion:one(['2.0']),type:one([k]),...bodies[k]})});
function validate(v,r,path='JSON'){
 function valid(ok){check(ok,'Недопустимое значение · '+path)}
 if(r.anyOf){if(v===null)return;return validate(v,r.anyOf[0],path)}
 if(r.enum)return valid(r.enum.includes(v));
 if(r.type==='object'){
  valid(v&&typeof v==='object'&&!Array.isArray(v));
  for(const key of r.required)check(Object.hasOwn(v,key),'Нет поля '+path+'.'+key);
  for(const [key,x] of Object.entries(v)){
   valid(!['__proto__','constructor','prototype'].includes(key));
   const rule=Object.hasOwn(r.properties,key)?r.properties[key]:r.additionalProperties;
   check(rule,'Неизвестное поле '+path+'.'+key);validate(x,rule,path+'.'+key)
  }
 }else if(r.type==='array'){
  valid(Array.isArray(v)&&v.length>=r.minItems&&v.length<=r.maxItems);v.forEach((x,i)=>validate(x,r.items,path+'['+i+']'))
 }else if(r.type==='string'){
  valid(typeof v==='string'&&v.length>=(r.minLength||0)&&v.length<=(r.maxLength||1e9));
  if(r.minLength)valid(v.trim());if(r===idRule)valid(!Object.hasOwn(Object.prototype,v));
  if(r.pattern)valid(new RegExp(r.pattern).test(v));
  if(r.format==='date')valid(validDate(v))
 }else if(r.type==='boolean')valid(typeof v==='boolean');
 else valid(Number.isFinite(v)&&v>=r.minimum&&v<=r.maximum&&(r.type!=='integer'||Number.isInteger(v)))
}
const binds={exercise_library:'custom',habit_collection:'habits',food_database:'foods',recipe_collection:'recipes',weekly_report:'reports',recommendations:'recommendations',goals:'goals'};
function verify(b){
 validate(b,backupSchema,'Дневник');
 for(const k of ['custom','foods','recipes','habits','photos','journal','goals','reminders','basket','stock','purchases']){
  const ids=b[k].map(o=>o.id);check(ids.every(Boolean)&&new Set(ids).size===ids.length,'Повтор или отсутствие id · '+k)
 }
 const known=new Set([...Object.keys(baseInfo),...b.custom.map(x=>x.id)]);
 if(b.prefs.nav)check(new Set(b.prefs.nav).size===3,'Повтор раздела меню');
 const codes=b.foods.map(x=>x.barcode).filter(Boolean); check(codes.length===new Set(codes).size,'Дублируется штрихкод');
 for(const e of b.custom)check(!Object.hasOwn(baseInfo,e.id)&&(!e.alt||known.has(e.alt)),'Проверь id или замену · '+e.id);
 function checkDay(w){for(const it of w.items)check(known.has(it.id),'Неизвестное упражнение · '+it.id)}
 for(const p of [b.plan,...b.versions.map(v=>v.plan)])p.days.forEach(checkDay);
 b.templates.forEach(checkDay);
 for(const [d,row] of Object.entries(b.days)){
   check(Object.keys(row.scores||{}).every(k=>/^\d+$/.test(k)&&+k<baseTests.length+b.tests.length),'Неверный тест');
   check(validDate(d),'Неверная дата');
   if(row.session){const s=row.session;checkDay(s.workout);check(s.actual.length===s.workout.items.length&&s.actual.every((a,i)=>a.length===s.workout.items[i].sets),'Число подходов и записи различаются')}
   check(!row.checks||row.checks.every(id=>b.habits.some(x=>x.id===id)),'Неизвестная привычка')
 }
 for(const x of [...b.recipes.flatMap(r=>r.ingredients),...b.basket,...b.stock])check(b.foods.some(y=>y.id===x.food),'Неизвестный продукт · '+x.food);
 check(b.menu.flat().every(id=>b.recipes.some(x=>x.id===id)),'Сначала загрузи рецепты меню.');
 check(b.prefs.widgets.length&&b.prefs.widgets.every(k=>Object.hasOwn(widgetNames,k)),'Неизвестный виджет')
}
const packet=(type,data)=>({schemaVersion:'2.0',type,...clone(data)});
function output(k,ds=allDates()){
 let body;
 if(binds[k])body={records:state[binds[k]],...(k==='goals'?{targets:state.targets}:{})};
 else if(k==='user_profile')body={profile:state.profile};
 else if(k==='workout_program')body={program:state.plan};
 else if(k==='weekly_schedule'){check(state.plan.days.length>=7,'Цикл короче недели');const offset=Math.max(0,Math.min(state.plan.days.length-7,Math.floor(indexAt(date)/7)*7));body={offset,days:state.plan.days.slice(offset,offset+7)}}
 else if(k==='nutrition_plan')body={menu:state.menu};
 else if(k==='workout_history')body={records:ds.filter(sessionAt).map(date=>({date,session:sessionAt(date)}))};
 else if(k==='full_backup')body={data:{...state,photos:[]},images:null};
 else body={records:ds.map(date=>({date,values:Object.fromEntries(Object.entries(getDay(date).health||{}).filter(([m])=>groups.body[1].includes(m)===(k==='body_measurements')))})).filter(x=>Object.keys(x.values).length)};
 return packet(k,body)
}
function previewImport(p){
 const k=p.type;
 check(p.schemaVersion==='2.0'&&Object.hasOwn(bodies,k),'Неизвестная версия или тип. Нужен JSON версии 2.0.');
 validate(p,schemaFor(k));
 let next=clone(state);
 if(k==='full_backup'){
  next=p.data;
  if(p.images===null){check(!next.photos.length);next.photos=state.photos}
  else check(Object.keys(p.images).length===next.photos.length&&next.photos.every(x=>p.images[x.id]),'Не хватает снимков')
 }else if(k==='user_profile'){
  next.profile=p.profile;next.initial??=clone(p.profile);next.started=true;
  for(const t of ['mode','theme'])if(p.profile[t])next.prefs[t]=p.profile[t]
 }else if(k==='workout_program'||k==='weekly_schedule'){
  next.versions.unshift(record({reason:'Импорт',plan:state.plan}));
  if(p.program)next.plan=p.program;
  else{check(p.offset+7<=next.plan.days.length,'Неделя выходит за пределы цикла');next.plan.days.splice(p.offset,7,...p.days)}
 }else if(k==='nutrition_plan')next.menu=p.menu;
 else if(binds[k]){
  const list=next[binds[k]],seen=new Set();
  for(const x of p.records){
   check(!seen.has(x.id||JSON.stringify(x)),'Дубликат в файле');seen.add(x.id||JSON.stringify(x));
   const old=list.find(y=>y.id===x.id);
   if(old){check(JSON.stringify(old)===JSON.stringify(x),'Этот id уже занят · '+x.id);continue}
   list.push(record(x))
  }
  if(k==='goals')next.targets={...next.targets,...p.targets}
 }else{
  const dates=new Set();
  for(const x of p.records){
   check(!dates.has(x.date),'Повтор даты');dates.add(x.date);
   const d=next.days[x.date]??=record({});
   if(x.session){check(!d.session,'Занятие уже существует · '+x.date);d.session=x.session}
   else for(const [key,value] of Object.entries(x.values)){
    const h=d.health??={};check(h[key]==null||h[key]===value,'Уже записано · '+x.date+' '+key);if(value!=null)h[key]=value
   }
  }
 }
 verify(next);
 return next
}
function parse(raw){
 try{return JSON.parse(raw.trim())}catch{throw Error('Повреждён JSON. Вставь объект без блоков Markdown.')}
}
function inspect(p){
 const next=previewImport(p);
 pending={next,p,revision};
 const preview=p.type==='full_backup'?`Дней с записями · ${Object.keys(next.days).length}. Заменится весь дневник. ${p.images?'Фотографии тоже будут заменены.':'Текущие фото сохранятся.'}`:
  p.program?esc(p.program.days.map((x,i)=>`${i+1}. ${x.title} · ${x.minutes} мин\n${x.items.map(t=>ex(t.id)?.name+' '+t.sets+'×'+t.value).join(', ')}`).join('\n')):esc(JSON.stringify(p,null,2).slice(0,40000));
 show('Импорт · '+formats[p.type],note('Проверь содержимое перед применением. Для программы сохранится предыдущая версия.')+`<pre class="pre">${preview}</pre>`+big('apply','Подтвердить импорт')+btn('close','Отмена','soft wide gap'))
}
async function apply(){
 await queue;check(pending&&revision===pending.revision,'Данные изменились. Повтори проверку.');
 const {p,next}=pending,prev=state;state=next;
 if(!await save(p.images?{clear:true,put:Object.entries(p.images)}:{})){state=prev;return}
 pending=null;period=7;metric='minutes';date=today();if(onDevice())nativeAlarms(true).catch(retry);go('home');toast('Импорт завершён')
}
function exchange(){
 show('Обмен данными',filePicker('import')+form('paste',`<label>Вставь JSON<textarea name="json" rows="5" required></textarea></label>`,'Проверить')+
 title('Скачать данные')+Object.entries(formats).map(([k,n])=>row(k==='full_backup'?'backup':'out:'+k,'down',n,k)).join(''))
}
async function cryptBackup(p,password,decrypt=false){
 const enc=new TextEncoder(),b64=a=>{let s='';for(let i=0;i<a.length;i+=16000)s+=String.fromCharCode(...a.subarray(i,i+16000));return btoa(s)},un=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const salt=decrypt?un(p.salt):crypto.getRandomValues(new Uint8Array(16)),iv=decrypt?un(p.iv):crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 const aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const config={name:'AES-GCM',iv};
 if(decrypt)return parse(new TextDecoder().decode(await crypto.subtle.decrypt(config,aes,un(p.payload))));
 const bytes=await crypto.subtle.encrypt(config,aes,enc.encode(JSON.stringify(p)));
 return {type:'yoga-aes-1',salt:b64(salt),iv:b64(iv),payload:b64(new Uint8Array(bytes))}
}
let locked;
async function loadJSON(raw){
 await queue;
 const p=parse(raw);
 if(p?.schemaVersion==='1.0'){inspect(fromExample(p));return}
 if(p?.type==='yoga-aes-1'){locked=p;show('Зашифрованная копия',form('unlock',field('key','Пароль','','password','required'),'Открыть'));return}
 if(p?.format==='yogafit-profile-1'){const {format,...profile}=p;inspect(packet('user_profile',{profile}));return}
 if(p?.format==='yogafit-backup-1'){inspect(packet('full_backup',{data:migrate(p),images:null}));return}
 inspect(p)
}
changes.import=async el=>{const f=el.files[0];el.value='';if(f){check(f.size<200000000,'Файл больше 200 МБ');await loadJSON(await f.text())}};
function backup(){
 show('Резервная копия',note('Храни файл в личной папке. Без пароля копия читается как обычный JSON. Пароль невозможно восстановить.')+
 form('backup',box('photos','Включить фотографии')+field('key','Пароль по желанию, от 10 символов','','password','minlength="10" autocomplete="new-password"'),'Подготовить копию')+
 title('Восстановить')+filePicker('import')+note('Перед заменой появится подтверждение. Копии без фото сохраняют локальную галерею.'))
}
let prepared;
act({backup,exchange,apply,out:k=>{const a=output(k);validate(a,schemaFor(k));download(k,a)},downloadBackup:()=>{download('backup',prepared);state.lastBackup=today();prepared=null;commit()}});
submit({paste:f=>loadJSON(f.json),unlock:async f=>{let p;try{p=await cryptBackup(locked,f.key,true)}catch{throw Error('Неверный пароль или файл повреждён')}inspect(p)},
 backup:async f=>{
 await queue;
 const a=output('full_backup');
 if(f.photos){a.data.photos=clone(state.photos);a.images={};for(const x of state.photos)a.images[x.id]=await readDB('images',x.id)}
 verify(a.data);
 prepared=f.key?await cryptBackup(a,f.key):a;
 show('Копия подготовлена',note('Записано дней · '+Object.keys(a.data.days).length+' · фото '+a.data.photos.length)+big('downloadBackup','Скачать JSON'))
}});

const jobs=['Корректировка программы','Анализ питания','Сон и восстановление','Динамика результатов','Следующий цикл','Создание меню','Комплекс йоги','Комплексный анализ','Мобильность','Возвращение к игровому спорту','Свой вопрос','Вся система'];
const defaultPrompt=`Ты мой персональный помощник по тренировкам, йоге, питанию и восстановлению.
Проанализируй данные и предложи корректировку. Разделяй факты и предположения. Пропуски не заполняй догадками. Учитывай оборудование, опыт, ощущение нагрузки и сон. Не увеличивай нагрузку без оснований. Не рекомендуй упражнения через боль. Предлагай облегчения, не ставь диагноз и не назначай лечение. Объясни каждое изменение.
Ответь по пунктам
1. Резюме
2. Положительные изменения
3. Трудности
4. Возможные причины
5. Изменения
6. Программа
7. Цели недели
8. Питание
9. Восстановление
10. Один объект JSON без кода и комментариев, пригодный для импорта по схеме ниже.`;
const sections={profile:'Профиль и брифинг',goals:'Цели',program:'Текущий план',training:'Результаты занятий',body:'Замеры и тесты',well:'Сон и самочувствие',nutrition:'Еда и запасы',habits:'Привычки',comments:'Журнал и заметки',library:'Упражнения',changes:'Версии и рекомендации',badges:'Достижения'};
function reportData(f,dates){
 const d={period:[dates[0],dates.at(-1)]};
 const days=fn=>Object.fromEntries(dates.map(s=>[s,fn(getDay(s),s)]).filter(([,v])=>v!=null&&JSON.stringify(v)!=='{}'));
 const split=(h={},flag)=>Object.fromEntries(Object.entries(h).filter(([k])=>groups.body[1].includes(k)===flag&&(k!=='painNote'||f.comments)));
 if(f.profile)d.profile=state.profile;
 if(f.goals)d.goals={targets:state.targets,goals:state.goals};
 if(f.program)d.program=state.plan;
 if(f.training)d.sessions=days(({session:s})=>s&&({...s,note:f.comments?s.note:undefined,actual:s.actual.map(a=>a.map(x=>!x?null:{...x,comment:f.comments?x.comment:undefined}))}));
 if(f.body)d.body=days(x=>({values:split(x.health,true),tests:x.scores&&Object.fromEntries(Object.entries(x.scores).map(([k,y])=>[testList()[k]?.[0]||k,f.comments?y:y.v]))}));
 if(f.well)d.recovery=days(x=>({...split(x.health,false),painMap:x.painMap}));
 if(f.nutrition)d.nutrition={diary:days(x=>({food:x.food,water:x.water,drinks:x.drinks})),stock:state.stock,menu:state.menu,foods:state.foods,recipes:state.recipes,averages:Object.fromEntries([...macroKeys,'water','meals'].map(k=>[k,mean(actual(dates.map(s=>valueAt(s,k))))]))};
 if(f.habits)d.habits={list:state.habits,log:days(x=>x.checks)};
 if(f.comments)d.comments={journal:state.journal.filter(x=>dates.includes(x.date)),notes:days(x=>x.note)};
 if(f.library)d.exercises=catalog();
 if(f.changes)d.history={versions:state.versions,recommendations:state.recommendations};
 if(f.badges)d.achievements=awards();
 return d
}
function weekDetail(ds){
 const result=[],previous=prevSpan(ds);
 for(const e of Object.values(catalog())){
  const series=d=>d.flatMap(k=>{const s=sessionAt(k);return s?.done?logs(s,e.id).flatMap(x=>[x.v,x.right].filter(v=>v>0)):[]});
  const now=series(ds),before=series(previous);
  if(now.length)result.push(e.name+' · лучший подход '+num(Math.max(...now))+' '+e.unit+' · к прошлой неделе '+(before.length?trend(Math.max(...now),Math.max(...before)):'—'))
 }
 return result.concat(activeHabits().map(h=>h.name+' · '+ds.filter(k=>getDay(k).checks?.includes(h.id)).length+' / 7'))
}
function weekly(){
 const ds=span(plus(date,-6),7),r=summaryRange(ds),p=summaryRange(prevSpan(ds)),m=metrics(),a=advise(date);
 const lines=[`Неделя цикла ${r.week} · ${r.from} — ${date}`,`По плану ${r.completed} из ${r.planned} (${num(r.rate)}%). Всего основных занятий ${r.done}.`,
 'Значения · среднее / изменение внутри недели / к предыдущей неделе',
 ...Object.entries(r.stats).map(([k,v])=>`${m[k][0]} · ${num(v.avg)} / ${num(v.delta)} / ${trend(v.avg,p.stats[k]?.avg)} · дней ${v.n}`),
 ...weekDetail(ds),...ds.map(s=>{const x=getDay(s);return join([s,planAt(s)?.title,x.session?.done?'Записано '+x.session.minutes+' мин':'',x.session?.note,x.health?.painNote,x.note,
 ...logs(x.session).filter(y=>['hard','max','pain'].includes(y.feel)||y.rpe>=8).map(y=>ex(y.move).name+' '+(y.feel||'RPE '+y.rpe))])}),
 'Рекомендация на сегодня · '+modes[a.mode]+'. '+a.reason,
 'Следующая неделя · '+(a.pain||a.mode==='recovery'||a.mode==='light'?'Не повышай нагрузку. Начни с лёгкого варианта и проверь самочувствие.':a.mode==='progress'?'Проверь возможность изменить один параметр после следующего опроса.':'Закрепи текущую нагрузку и заполняй опрос.')];
 show('Обзор за 7 дней',form('weekly',`<label>Редактируемый отчёт<textarea name="text" rows="16" maxlength="1000000">${esc(lines.join('\n'))}</textarea></label>`,'Сохранить обзор')+big('nav:ai','Сформировать промпт'))
}
views.ai=()=>dateHead()+rangeUI()+stack(btn('weekly','Итоги недели'),btn('exchange','Импорт / экспорт'))+
 card(form('ai',select('job','Задача',jobs,0)+tx('question','Свой вопрос','',false,500)+select('schema','Ожидаемый ответ',Object.fromEntries(Object.entries(formats).filter(([k])=>k!=='full_backup')),'workout_program')+
 title('Что включить')+note('Данные никуда не отправляются автоматически. Фото всегда исключены. «Вся система» использует все даты, с учётом отмеченных разделов.')+
 Object.entries(sections).map(([k,l])=>box(k,l,!['comments','library','changes','badges'].includes(k))).join('')+
 `<details><summary>Изменить шаблон</summary><textarea name="template" maxlength="12000" rows="9">${esc(state.aiTemplate||defaultPrompt)}</textarea></details>`,'Сформировать промпт для AI'))+
 title('Обзоры и рекомендации')+lines([...state.reports,...state.recommendations].map(x=>row('savedReport:'+x.id,'list',x.date,x.text.slice(0,85))).join('')||empty('Сохрани недельный обзор или импортируй рекомендации.'));
changes.job=e=>{$('[name=schema]').value=['workout_program','recommendations','recommendations','weekly_report','workout_program','nutrition_plan','workout_program','recommendations','workout_program','workout_program','recommendations','recommendations'][+e.value]};
let aiData,aiCSV;
function report(){
 show('Проверь перед отправкой',note('Правки ниже влияют на текстовые форматы. JSON и CSV используют выбранные поля исходных записей.')+
 `<textarea rows="12" id="report">${esc(aiData.prompt)}</textarea>`+
 stack(btn('copy','Копировать','primary'),btn('send:txt','TXT'),btn('send:md','Markdown'),btn('send:json','JSON'),btn('send:csv','CSV'),navigator.share?btn('share','Поделиться'):'')+big('exchange','Импорт ответа'))
}
function csvFor(data){
 const rows=['section,path,value'];
 function visit(v,path){
  if(v!=null&&typeof v==='object'){for(const [k,x] of Object.entries(v))visit(x,[...path,k]);return}
  rows.push([path[0],path.slice(1).join('.'),v??''].map(s=>'"'+String(s).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(','))
 }
 visit(data,[]);return '\uFEFF'+rows.join('\r\n')
}
submit({weekly:f=>{check(f.text.trim());state.reports.unshift(record({date,text:f.text}));commit()},
 ai:f=>{
  const ds=f.job==='11'?allDates():rangeDates();
  const data=reportData(f,ds.length?ds:[date]);state.aiTemplate=f.template;save();
  aiCSV=csvFor(data);
  aiData={data,prompt:[f.template,'Задача · '+jobs[f.job],f.question,'Данные',JSON.stringify(data),'Доступные id упражнений · '+Object.keys(catalog()).join(', '),'JSON Schema',JSON.stringify(schemaFor(f.schema))].join('\n\n')};
  report()
 }});
act({weekly,send:k=>download('ai',k==='json'?aiData.data:k==='csv'?aiCSV:$('#report').value,'.'+k),
 copy:async()=>{try{await navigator.clipboard.writeText($('#report').value);$('button[data-a=copy]').textContent='Скопировано'}catch{$('#report').select();alert('Выделенный текст можно скопировать вручную.')}},
 share:async()=>{try{await navigator.share({text:$('#report').value})}catch(e){if(e.name!=='AbortError')throw e}},
 savedReport:id=>{const k=state.reports.some(x=>x.id===id)?'reports':'recommendations',x=state[k].find(o=>o.id===id);show(x.date,`<div class="pre">${esc(x.text)}</div>`+removable(k,id))}
});

// Convert the illustrative 1.0 API into the native import packet before validation.
function fromExample(p){
 if(p.type==='wellness_log'){
  const aliases={sleepHours:'sleep',sleepQuality:'quality',notes:'painNote'};
  return packet('wellness_log',{records:p.records.map(({date,...rest})=>({date,values:Object.fromEntries(Object.entries(rest).map(([k,v])=>[aliases[k]||k,v]))}))})
 }
 check(p.type==='workout_program','Для этого раздела нужна схема 2.0');
 const {name,id,days,durationDays,start}=p.program;
 check(Number.isInteger(durationDays)&&durationDays>=1&&durationDays<=366,'Недопустимая длина цикла');
 const first=start||state.plan.start;
 check(validDate(first)&&Array.isArray(days)&&days.length>0,'Нужен список дней и дата старта');
 const template=days.length===durationDays?null:new Map();
 if(template)for(const d of days){
  check(Number.isInteger(d.dayOfWeek)&&d.dayOfWeek>=1&&d.dayOfWeek<=7&&!template.has(d.dayOfWeek),'Проверь дни недели');
  template.set(d.dayOfWeek,d)
 }
 function convert(d){
  if(!d)return workout(weekData[6]);
  return {title:d.name,type:d.category,minutes:d.durationMinutes,items:d.exercises.map(it=>{
   const e=ex(it.exerciseId);
   check(e,'Неизвестный id упражнения · '+it.exerciseId);
   const v=e.unit==='раз'?it.reps:e.unit==='сек'?it.durationSeconds:it.durationSeconds/60;
   check(Number.isInteger(v),'Проверь единицы измерения · '+it.exerciseId);
   return {id:it.exerciseId,sets:it.sets,value:v,rest:it.restSeconds,kg:it.weightKg??null,side:it.perSide??!!e.side,notes:it.notes??''}
  })}
 }
 return packet('workout_program',{program:{name,id,start:first,days:span(first,durationDays).map((s,i)=>convert(template?template.get(when(s)):days[i]))}})
}
