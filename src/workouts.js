'use strict';
let muscleFilter='',toolFilter='',libraryType='',selectedWorkout;
const exerciseOptions=()=>Object.fromEntries(Object.values(catalog()).sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>[x.id,x.name]));
const isStar=id=>state.favorites.includes(id);
function star(id){state.favorites=isStar(id)?state.favorites.filter(v=>v!==id):[...state.favorites,id];commit()}
function library(){
 let list=Object.values(catalog()).filter(e=>!libraryType||(libraryType==='fav'?isStar(e.id):libraryType==='own'?state.custom.includes(e):e.category===libraryType));
 list=list.filter(e=>(muscleFilter===''||e.group.includes(+muscleFilter))&&(!toolFilter||(e.equipment||'Без инвентаря')===toolFilter));
 return `<div class="two">${select('muscleFilter','Мышцы',{'':'Все',...muscles},muscleFilter)}${select('toolFilter','Оборудование',{'':'Любое',...opts(Object.values(catalog()).map(e=>e.equipment||'Без инвентаря'))},toolFilter)}</div>`+title('Упражнения',btn('newex','+ Создать'))+select('library','Направление',{'':'Все упражнения',fav:'Избранное',own:'Мои',...types},libraryType)+searchBox('Поиск по названию или мышце')+
 lines(list.map(e=>searchable([e.name,e.en,...e.group.map(k=>muscles[k])].join(' '),row('exercise:'+e.id,tIcon(e.category),(isStar(e.id)?'★ ':'')+e.name,join([e.en,e.equipment])))).join('')||empty('Список пока пуст'))
}
changes.library=el=>{libraryType=el.value;render()};
function exercise(id){
 const e=ex(id),r=records(id,today()),alt=ex(e.alt);
 const history=r.slice().reverse().map(x=>row('train:'+x.date,'chart',fmt(x.date),`Всего ${x.total} ${e.unit} · лучший подход ${x.best}${x.kg?' · '+x.kg+' кг':''}`)).join('');
 show(e.name,note(esc(join([e.en,types[e.category],e.equipment||'Без инвентаря',e.level||(['pull','chin','pushup','side','dog'].includes(id)?'Продвинутый':'Базовый')])))+
  title('Техника')+note(esc(e.cue))+videoCard(id)+note(esc(e.group.map(k=>muscles[k]).join(' · ')||'Расслабление'))+
  note(esc(e.caution||'Не ускоряйся за счёт рывков, не задерживай дыхание. В силовых движениях выдыхай при усилии.'))+
  note('Проще · '+esc(e.easy||'Уменьши амплитуду')+'<br>Сложнее · '+esc(e.hard||'Увеличь объём после адаптации'))+
  (alt&&alt.id!==id?row('exercise:'+alt.id,'arrow','Альтернатива',alt.name):'')+
  stack(btn('star:'+id,isStar(id)?'Убрать ★':'В избранное'),btn('solo:'+id,'Выполнить'),!baseInfo[id]?btn('newex:'+id,'Изменить'):'')+
  title('История')+(r.length?note('Лучший подход · '+Math.max(...r.map(x=>x.best))+' '+e.unit)+history:empty('Ещё нет записей.')))
}
function newex(id){
 const e=ex(id)||{};
 show('Своё упражнение',form('newex:'+(id||''),tx('name','Название',e.name,true,70)+tx('en','English',e.en)+select('category','Раздел',types,e.category)+
 select('unit','Единица',opts(['раз','сек','мин']),e.unit)+box('side','Записывать стороны отдельно',e.side)+tx('equipment','Оборудование',e.equipment)+tx('level','Уровень',e.level)+area('cue','Исходное положение и техника',e.cue)+area('caution','Ошибки, дыхание и ограничения',e.caution)+tx('easy','Как упростить',e.easy)+tx('hard','Как усложнить',e.hard)+select('alt','Альтернатива',{'':'Нет',...exerciseOptions()},e.alt)+title('Мышцы')+muscles.map((m,i)=>box('g'+i,m,e.group?.includes(i))).join('')))
}
submit({newex:(f,id)=>{
 const group=muscles.map((_,i)=>i).filter(i=>f['g'+i]);group.forEach(i=>delete f['g'+i]);
 if(id&&f.unit!==ex(id).unit)check(!allDates().some(d=>sessionAt(d)?.workout.items.some(it=>it.id===id)),'Есть история. Создай новое упражнение для другой единицы.');
 upsert(state.custom,id,{...f,group,side:!!f.side});commit()
}});
views.plan=()=>{
 const p=state.plan;
 const tabs={all:'План',lib:'База',yoga:'Йога',journal:'Журнал'};
 let body='';
 if(planView==='lib')body=library();
 if(planView==='yoga')body=title('Практики')+note('Выбери комплекс. Короткие практики можно отметить в привычках без второй записи занятия.')+lines(state.templates.map((w,i)=>row('template:'+i,tIcon(w.type),w.title,w.minutes+' мин')).join(''))+big('showYoga','Все асаны')+btn('breath','Дыхательный таймер','soft wide gap');
 if(planView==='journal')body=lines(allDates().reverse().filter(s=>sessionAt(s)).map(s=>{const l=sessionAt(s);return row('train:'+s,tIcon(l.workout.type),l.workout.title,`${fmt(s)} · ${l.done?l.minutes+' мин':'В процессе'} · ${doneCount(s)} подх.`)}).join('')||empty('Начатые занятия появятся здесь.'));
 if(planView==='all'){
  body=card(`<div class="between"><b>${esc(p.name)}</b>${ib('programs','edit','Управление программами')}</div>`+note(fmt(p.start)+' — '+fmt(plus(p.start,p.days.length-1))+' · '+p.days.length+' дн.')+
    stack(btn('presets','Подобрать план'),btn('programs','Циклы'),btn('swap','Перенос'),btn('choose','Вне плана'),btn('exchange','JSON')))+
    note('Интенсивность 5–6 из 10. Усложнение только после оценки результатов. Дни 1, 15 и 30 подойдут для контрольных тестов.')+link('nav:tests','Тесты формы');
  p.days.forEach((w,i)=>{
   const s=plus(p.start,i),log=sessionAt(s);
   if(i%7===0)body+=title('Неделя '+(Math.floor(i/7)+1))+note(phases[Math.floor(i/7)]||'Продолжение цикла')+'<div class="card">';
   body+=`<div class="planrow ${s===date?'focus':''}">${row('train:'+s,tIcon(w.type),w.title,`${weekdays[when(s)-1]}, ${fmt(s)} · ${w.minutes} мин${log?' · '+(log.done?'Записано':'Начато'):''}`,'')}${ib('editday:'+i,'edit','Изменить день '+(i+1),'plain')}</div>`;
   if(i%7===6||i===p.days.length-1)body+='</div>'
  });
  body+=title('Дальше')+note('Месяцы 2–3 · сила и подвижность. 4–6 · функциональная нагрузка. 6–12 · индивидуальные циклы. Пересматривай цели по результатам недели.')
 }
 return dateHead()+`<div class="tabs">${Object.entries(tabs).map(([v,l])=>btn('view:'+v,l,planView===v?'on':'')).join('')}</div>`+body
};
function programs(){
 const p=state.plan;
 show('Циклы и версии',form('program',tx('name','Программа',p.name,true,90)+dateInput('start','Начало',p.start)+nf('n','Длительность, дней',p.days.length,1,366,1,true)+
 tx('purpose','Цели и группы мышц',p.purpose)+tx('level','Уровень и интенсивность',p.level)+tx('equipment','Место и оборудование',p.equipment)+
 select('source','Основа',{keep:'Текущая с сохранением версии',copy:'Создать копию',new:'Новый цикл YOGA FIT',empty:'Свободное расписание'},'keep'))+
 title('План на неделю')+note('Основные занятия · '+p.days.slice(0,7).filter(w=>mainType(w.type)).length+'. Измени тип дня на отдых или восстановление, чтобы снизить частоту.')+title('Предыдущие версии')+note('Переключение сохраняет текущую программу. Записи упражнений привязаны к датам.')+
 (state.versions.map((v,i)=>row('version:'+i,'calendar',v.plan.name,v.reason+' · '+v.createdAt.slice(0,10)+' · '+v.plan.days.length+' дн.')).join('')||empty('Здесь будут храниться изменения.')))
}
function editor(repeat='one'){
 show('День '+(editIndex+1),form('day',tx('title','Занятие',draft.title,true,80)+`<div class="two">${select('type','Тип',types,draft.type)}${nf('minutes','Минут',draft.minutes,1,360,1,true)}</div>`+tx('focus','Направление, RPE, мышцы',draft.focus)+
  note('Изменения затронут только план. Перетаскивай карточки или используй стрелку.')+
  draft.items.map((it,i)=>`<div class="subcard" draggable="true" data-index="${i}"><div class="between"><b>${i+1}. ${esc(ex(it.id).name)}</b><div class="flex">${i?ib('move:'+i,'up','Поднять','plain'):''}${ib('remove:'+i,'close','Убрать','plain')}</div></div>${select('id'+i,'Упражнение',exerciseOptions(),it.id)}<div class="three">${nf('sets'+i,'Подходы',it.sets,1,20,1,true)}${nf('value'+i,'Объём, '+ex(it.id).unit,it.value,1,9999,1,true)}${nf('rest'+i,'Пауза, с',it.rest,0,600,1,true)}</div>${nf('kg'+i,'Вес, кг',it.kg,0,1000)}${box('side'+i,'На каждую сторону',it.side)}${tx('notes'+i,'Подсказка',it.notes,false,250)}</div>`).join('')+
  btn('addmove','Добавить упражнение','soft wide gap')+select('repeat','Куда сохранить',{one:'В этот день',all:'Также через каждые 7 дней',template:'Только в шаблоны'},repeat)+nf('copy','Дополнительно скопировать в день №','',1,state.plan.days.length,1)))
}
function readDraft(f){
 return {title:f.title,type:f.type,minutes:+f.minutes,focus:f.focus,items:draft.items.map((_,i)=>({id:f['id'+i],sets:+f['sets'+i],value:+f['value'+i],rest:+f['rest'+i],kg:asNum(f['kg'+i]),side:!!f['side'+i],notes:f['notes'+i]}))}
}
function modify(op,i,j){
 const top=modal.scrollTop,f=values();draft=readDraft(f);
 const a=draft.items;
 if(op==='remove'){check(a.length>1,'Оставь одно упражнение');a.splice(i,1)}
 if(op==='move')a.splice(j??i-1,0,a.splice(i,1)[0]);
 if(op==='add'){check(a.length<40,'До 40 упражнений');a.push(item('walk',1,5,0))}
 if(op==='change'){const it=a[i],m=ex(it.id);it.side=!!m.side;it.kg=null;it.value={'мин':3,'сек':20,'раз':8}[m.unit]}
 editor(f.repeat);modal.scrollTop=top;modal.querySelector('[name=copy]').value=f.copy
}
let drag;
modal.addEventListener('dragstart',e=>{drag=e.target.closest('[data-index]')?.dataset.index});
modal.addEventListener('dragover',e=>{if(e.target.closest('[data-index]'))e.preventDefault()});
modal.addEventListener('drop',e=>{const j=e.target.closest('[data-index]')?.dataset.index;if(j!=null&&drag!=null){e.preventDefault();modify('move',+drag,+j);drag=null}});
act({exercise,newex,star,programs,view:i=>{planView=i;render(true)},showYoga:()=>{planView='lib';libraryType='yoga';render(true)},
 editday:i=>{editIndex=+i;draft=clone(state.plan.days[i]);editor()},remove:i=>modify('remove',+i),move:i=>modify('move',+i),addmove:()=>modify('add'),
 version:i=>{const p=state.versions[i].plan;show(p.name,note(esc(p.days.map(w=>w.title).join(' · ')))+big('restorePlan:'+i,'Сделать активной')+btn('merge:'+i,'Добавить в конец текущей','soft wide gap'))},
 restorePlan:i=>{const p=clone(state.versions[i].plan);archive('Смена цикла');state.plan=p;commit()},
 merge:i=>{const p=state.versions[i].plan;check(state.plan.days.length+p.days.length<=366,'Максимум 366 дней');archive('Объединение');state.plan.days.push(...clone(p.days));commit()},
 swap:()=>{const p=state.plan,o=Object.fromEntries(p.days.map((d,i)=>[i,fmt(plus(p.start,i))+' · '+d.title]));show('Поменять дни местами',form('swap',select('a','Занятие',o,indexAt(date))+select('b','Новая дата',o,indexAt(date)+1)+note('Дневник и завершённые занятия сохранят прежние даты.')))},
 choose:()=>show('Занятие на '+fmt(date),note('Для записи на эту дату выбери занятие.')+[...state.templates,...state.plan.days].map((w,i)=>row('template:'+i,tIcon(w.type),w.title,w.minutes+' мин')).join('')),
 template:i=>{const w=[...state.templates,...state.plan.days][i];show(w.title,note(w.minutes+' мин')+lines(w.items.map(m=>row('exercise:'+m.id,'time',ex(m.id).name,m.sets+' × '+m.value+' '+ex(m.id).unit)).join(''))+
 big('use:'+i,'Начать на '+fmt(date))+(i<3?btn('practice:'+i,'Отметить в привычках','soft wide gap'):'')+form('place:'+i,nf('n','Скопировать в день №','',1,state.plan.days.length,1,true),'Вставить в план'))},
 practice:i=>{const checks=edit().checks??=[];if(!checks.includes('h'+i))checks.push('h'+i);commit('Практика отмечена')},
 use:i=>prepare([...state.templates,...state.plan.days][i]),solo:id=>prepare({title:ex(id).name,type:ex(id).category,minutes:5,items:[{...item(id),side:!!ex(id).side}]})
});
submit({program:f=>{
 const {n,source,...other}=f;const old=state.plan,next=makePlan(f.start,+n);
 if(['copy','keep'].includes(source))next.days=next.days.map((x,i)=>old.days[i]||x);
 if(source==='empty')next.days=next.days.map(()=>workout(weekData[6]));
 archive('Настройки цикла');state.plan={...next,...other};commit()
},day:f=>{
 const w=readDraft(f);
 if(f.repeat==='template')state.templates.push(record(w));
 else{archive('Редактор дня');for(let i=editIndex;i<state.plan.days.length;i+=f.repeat==='all'?7:400)state.plan.days[i]=clone(w);if(f.copy)state.plan.days[f.copy-1]=clone(w)}
 commit()
},swap:({a,b})=>{archive('Перенос');const d=state.plan.days;[d[a],d[b]]=[d[b],d[a]];commit()},
 place:({n},i)=>{if(!confirm('Заменить день '+n+'?'))return;archive('Шаблон');state.plan.days[n-1]=clone([...state.templates,...state.plan.days][i]);commit()}
});

function prepare(w){
 check(date<=today(),'Будущие занятия доступны в плане.');
 if(current())return show('В этот день уже есть занятие',note('Добавь упражнение в текущую запись.')+big('open','Открыть запись'));
 selectedWorkout=w;measure('ready','start')
}
function pickMode(){
 const {mode,reason,score}=advise(date,selectedWorkout);
 show('Готовность · '+num(score)+' / 100',note('Самооценка. '+reason)+tip()+title('Выбери режим')+
 Object.entries(modes).filter(([k])=>k!=='progress'||mode===k).map(([k,l])=>row('mode:'+k,'plan',l+(k===mode?' · совет':''),adapt(selectedWorkout,k,date).minutes+' мин')).join('')+note('При болезни или боли отложи нагрузку. Можно закрыть окно.'))
}
const current=()=>sessionAt(date);
views.session=()=>{
 const w=workoutAt(date),s=current();
 if(!w)return dateHead()+big('choose','Выбрать занятие');
 const n=sum(w.items.map(x=>x.sets)),remaining=s?s.actual.filter(a=>a.includes(null)).length:w.items.length;
 const next=s?s.actual.findIndex(a=>a.includes(null)):-1;
 let head=btn('nav:plan',icon('left',16)+' К плану','link')+`<h1>${esc(w.title)}</h1>`+note(join([fmt(date),w.minutes+' мин',esc(w.focus),s?modes[s.mode]:'']))+tip();
 if(s){
  const m=summary(s),prev=historyDates().filter(k=>k<date&&sessionAt(k).workout.title===w.title).at(-1);
  const rec=w.items.filter(it=>{const r=records(it.id,date);return r.length>1&&r.at(-1).date===date&&r.at(-1).best>Math.max(...r.slice(0,-1).map(x=>x.best))});
  head+=card(`<div class="between"><b>${s.done?s.minutes+' мин':`<span id="elapsed">${clock(Math.floor(elapsed(s)/1000))}</span>`}</b>${s.done?'RPE '+(s.rpe??'—'):btn('pause',s.since?'Пауза':'Продолжить')}${btn('finish',s.done?'Изменить':'Завершить','primary')}</div><progress max="${n}" value="${m.sets}"></progress><small>${m.sets} из ${n} подх. · ${s.done?m.completed+' упр.':'Осталось '+remaining+' упр.'}</small>`+
   (s.done?note(`${m.reps} повт. · ${num(m.volume)} кг внешней нагрузки · ${num(m.seconds)} с удержаний и активности`)+
   energyUsed(s)+(prev?note('Подходы к '+fmt(prev)+' · '+trend(m.sets,summary(sessionAt(prev)).sets)):'')+
   (rec.length?note('Новый лучший подход · '+rec.map(it=>esc(ex(it.id).name)).join(', ')):'')+empty(s.note):
   next>=0?big('scroll:'+next,'Далее · '+esc(ex(w.items[next].id).name)):''))
 }else if(date<=today())head+=big('begin','Начать занятие')
 return head+title('Упражнения',ib('timer','time','Таймер'))+w.items.map((it,i)=>{
  const e=ex(it.id),last=records(it.id,plus(date,-1)).at(-1),gear=e.equipment&&!(state.profile.gear||'').toLowerCase().includes(e.equipment.toLowerCase());
  return `<article class="card pad exercise ${i===next?'currentStep':''}" id="exercise${i}"><div class="between"><b>${i+1}. ${esc(e.name)}</b>${e.unit!=='раз'?ib('count:'+it.value*(e.unit==='мин'?60:1),'time','Таймер'):''}</div>
  <div class="dose">${it.sets} × ${it.value} ${e.unit} ${it.side?'на сторону':''} ${it.kg?'· '+num(it.kg)+' кг':''} · ${it.rest} с отдыха</div>${note(esc(join([e.cue,it.notes])))}${gear?warning('Нужен инвентарь · '+e.equipment+'. Если его нет, пропусти или замени. Сведение лопаток не заменяет силовую тягу.') :''}
  ${note(join([e.group.map(k=>muscles[k]).join(', '),last?'Прошлый раз · '+last.total+' '+e.unit:'']))}
  ${s?stack(...s.actual[i].map((x,j)=>btn(`set:${i}:${j}`,!x?'Подход '+(j+1):positive(x)?`${x.v??'—'}${it.side?'/'+(x.right??'—'):''} ${e.unit}${x.kg?' × '+num(x.kg)+' кг':''}`:'Пропуск',positive(x)?'filled':'soft'))):''}
  ${stack(link('exercise:'+e.id,'Техника'),s&&!s.done?btn('replace:'+i,'Замена','link'):'',s&&!s.done?btn('skip:'+i,'Пропуск','link'):'',s?btn('extra:'+i,'+ Подход','link'):'',s&&!s.done&&it.rest?btn('count:'+it.rest,'Отдых','link'):'')}</article>`
 }).join('')+(s?big('finish','Итоги занятия')+btn('addExercise','Ещё упражнение','soft wide gap')+btn('deletelog','Удалить занятие','danger wide gap'):date<=today()?big('begin','Начать занятие'):'')+note(urgent)
};
function setForm(i,j){
 const s=current(),it=s.workout.items[i],e=ex(it.id),x=s.actual[i][j]||{};
 show(e.name,form('set:'+i+':'+j,(!s.done&&e.unit!=='раз'?btn('count:'+it.value*(e.unit==='мин'?60:1),'Старт таймера · '+it.value+' '+e.unit,'soft wide'):'')+note(`Подход ${+j+1} из ${it.sets} · план ${it.value} ${e.unit}`)+
 nf('v',(it.side?'Левая сторона, ':'Факт, ')+e.unit,x.v||it.value,1,9999,'any',!it.side)+
 (it.side?nf('right','Правая сторона, '+e.unit,x.right??it.value,1,9999):'')+
 nf('kg','Внешнее отягощение, кг',x.kg??it.kg,0,1000)+select('feel','Ощущения',{'':'Без оценки',easy:'Слишком легко',ok:'Комфортно',medium:'Умеренно сложно',hard:'Сложно',max:'Почти предел',pain:'Появилась боль'},x.feel)+
 `<div class="two">${nf('rpe','RPE · усилие',x.rpe,0,10)}${nf('rir','RIR · запас',x.rir,0,100)}</div>`+tx('comment','Комментарий',x.comment)+
 (it.rest&&!s.done?box('rest','Запустить отдых · '+it.rest+' с',true):''),'Записать подход')+
 stack(btn(`mark:${i}:${j}:skip`,'Пропуск'),btn(`mark:${i}:${j}:clear`,'Очистить')))
}
function finish(){
 const s=current();
 show('Итоги тренировки',form('finish',nf('minutes','Фактические минуты',s.done?s.minutes:Math.round(elapsed(s)/60000),0,1440,1,true)+nf('rpe','Нагрузка 0–10',s.rpe,0,10)+area('note','Сложности, успехи и ощущения',s.note),'Сохранить в журнал'))
}
act({open:()=>go('session'),train:i=>{date=i;go('session')},begin:()=>prepare(planAt(date)),
 mode:k=>{const w=adapt(selectedWorkout,k,date);show(modes[k],note(w.minutes+' мин · '+w.items.map(x=>esc(ex(x.id).name)+' '+x.sets+'×'+x.value).join(', '))+big('launch:'+k,'Подтвердить и начать'))},
 launch:k=>{edit().session=newSession(adapt(selectedWorkout,k,date),k);backTo('session')},
 pause:()=>{pause(current());commit()},finish,set:setForm,
 scroll:i=>$('#exercise'+i).scrollIntoView({block:'start'}),
 mark:(i,j,x)=>{current().actual[i][j]=x==='skip'?record({v:0}):null;commit()},
 extra:i=>{const s=current();check(s.actual[i].length<20,'До 20 подходов');s.actual[i].push(null);s.workout.items[i].sets++;commit()},
 skip:i=>{const s=current();s.actual[i]=s.actual[i].map(x=>x||record({v:0}));commit()},
 addExercise:()=>actions.replace('new'),
 replace:i=>{const it=current().workout.items[i];show('Упражнение',form('replace:'+i,select('id','Выбери',Object.fromEntries(Object.entries(exerciseOptions()).map(([k,v])=>[k,v+' · '+ex(k).unit])),it?ex(it.id).alt:'')+note('Укажи повторы, секунды или минуты в единицах выбранного упражнения. Уже выполненные подходы при замене останутся.')+nf('sets','Подходы',2,1,20,1,true)+nf('value','Объём',8,1,9999,1,true)+nf('rest','Отдых, с',60,0,600,1,true)))},
 deletelog:()=>{if(confirmDelete('занятие')){delete edit().session;backTo('home')}},
 breath:()=>runTimer(4,5,8,'Вдох')
});
submit({replace:(f,i)=>{
 const s=current(),e=ex(f.id),it={...item(f.id,+f.sets,+f.value,+f.rest),side:e.side};
 const k=i==='new'?s.actual.length:+i,keep=s.actual[k]?.some(positive);
 if(keep||i==='new')check(s.actual.length<40,'До 40 упражнений');
 if(keep)s.actual[k]=s.actual[k].map(x=>x||record({v:0}));
 const at=k+(keep?1:0),del=keep||i==='new'?0:1;
 s.workout.items.splice(at,del,it);s.actual.splice(at,del,Array(it.sets).fill(null));commit()
},set:(f,i,j)=>{
 const s=current(),v=asNum(f.v),right=asNum(f.right);check(v||right,'Введи результат или отметь пропуск');
 s.actual[i][j]=record({v,right,kg:asNum(f.kg),rpe:asNum(f.rpe),rir:asNum(f.rir),feel:f.feel,comment:f.comment},s.actual[i][j]);
 if(f.feel==='pain'){alert('Прекрати это движение. Если боль сохраняется, обратись к врачу.');s.actual[i]=s.actual[i].map(x=>x||record({v:0}))}
 else if(f.rest)runTimer(s.workout.items[i].rest,0,1,'Отдых');
 commit()
},finish:f=>{
 const s=current();if(!doneCount(date)&&mainType(s.workout.type)&&!confirm('Нет подходов. Сохранить только заметку и время без зачёта занятия?'))return;if(s.since)pause(s);
 Object.assign(s,record({minutes:+f.minutes,rpe:asNum(f.rpe),note:f.note,done:true},s));
 if(state.timer?.label==='Отдых')state.timer=null;
 backTo('session')
}});
