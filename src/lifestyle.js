'use strict';
let alarmPreset='';
changes.occasion=el=>{if(el.value)modal.querySelector('[name=name]').value=el.value};
const scheduled=(h,d)=>!h.archived&&(!h.begin||d>=h.begin)&&(!h.week||h.week.includes(when(d)));
const checked=(h,d=date)=>getDay(d).checks?.includes(h.id)||false;
const dailyHabits=(d=date)=>activeHabits().filter(h=>scheduled(h,d));
const ritual=(h,d=date)=>getDay(d).rituals?.[h.id]||{};
function runLength(h,d=date){
 let n=0;
 for(let i=0;i<3650;i++){
  const k=plus(d,-i);
  if(h.begin&&k<h.begin)break;
  if(!scheduled(h,k))continue;
  if(checked(h,k))n++;
  else if(!ritual(h,k).freeze&&k!==today())break
 }
 return n
}
const habitIcons={clock:'Часы',check:'Галочка',moon:'Луна',water:'Капля',yoga:'Йога',shoe:'Кроссовок',list:'Список',health:'Пульс',plan:'Гантель'};
const habitTemplates=['Сделать перерыв от экрана','Записать благодарность','Подготовить завтрак','Пройтись после учёбы','Лечь по расписанию','Дыхание перед сном','Чтение'];
function habitLine(h){
 const v=ritual(h),target=h.target||1,done=checked(h),q=target>1;
 return `<div class="between habitLine tone-${h.tint||'lime'}">${btn((q?'detailH:':'habit:')+h.id,`<span class="box">${icon(done?'check':h.icon||'clock',16)}</span><span class="grow">${esc(h.name)}<small>${esc(join([h.routine,q?num(v.value??(done?target:0))+' / '+target+' '+(h.unit||''):v.freeze?'Пауза':null,runLength(h)+' дн.']))}</small></span>`,'habit '+(done?'checked':''))}${ib('detailH:'+h.id,'right','Календарь и прогресс','mini')}</div>`
}
function habitPanel(){
 const list=dailyHabits();
 return title('Привычки',link('habits',list.filter(h=>checked(h)).length+' из '+list.length))+
 lines(list.map(habitLine).join('')||row('habits','plus','Добавить привычку'))
}
function habitHub(){
 const list=state.habits;
 show('Привычки',big('configureH','Новая привычка')+stack(btn('suggestH','Шаблоны'),btn('presetAlarm:Привычки','Напоминания'))+
 ['Утро','День','Вечер'].map(time=>{const a=list.filter(h=>!h.archived&&(h.routine||'День')===time);return a.length?title(time)+a.map(habitLine).join(''):''}).join('')+
 list.filter(h=>h.archived).map(h=>row('configureH:'+h.id,'edit',h.name,'В архиве')).join(''))
}
function configureH(id='',name=''){
 const h=state.habits.find(h=>h.id===id)||{name};
 show(id?'Изменить привычку':'Новая привычка',form('configureH:'+id,tx('name','Название',h.name,true,60)+
 `<div class="two">${select('routine','Время',opts(['Утро','День','Вечер']),h.routine||'День')}${tx('kind','Категория',h.kind||'Личное',true,50)}${select('icon','Значок',habitIcons,h.icon)}${select('tint','Цвет',{lime:'Лайм',sky:'Небо',gold:'Золото',rose:'Роза'},h.tint)}${nf('target','Цель на день',h.target||1,1,100000,1,true)}${tx('unit','Единица',h.unit||'раз',true,20)}</div>`+
 nf('seconds','Таймер, секунд · 0 без таймера',h.seconds||0,0,7200,1,true)+box('avoid','День без вредной привычки',h.avoid)+title('Дни недели')+
 '<div class="three">'+weekdays.map((d,i)=>box('weekday'+i,d,!h.week||h.week.includes(i+1))).join('')+'</div>')+
 (id?btn('archive:'+state.habits.indexOf(h),h.archived?'Восстановить':'В архив','soft wide gap'):''))
}
function detailH(id){
 const h=state.habits.find(h=>h.id===id),v=ritual(h),days=span(plus(date,-27),28),plan=days.filter(d=>scheduled(h,d)&&d<=today()&&!ritual(h,d).freeze),done=plan.filter(d=>checked(h,d)).length;
 const reasons=days.map(d=>ritual(h,d).reason).filter(Boolean);
 show(h.name,title(fmt(date),link('configureH:'+id,'Изменить'))+
 note(esc(join([h.kind,h.avoid?'Серия воздержания':'Серия',runLength(h)+' дн.',h.routine])))+
 form('ritual:'+id,nf('value','Выполнено, '+esc(h.unit||'раз')+' · цель '+num(h.target||1),v.value??(checked(h)?h.target||1:0),0,1000000,1,true)+box('freeze','Заморозить этот день без начисления XP',v.freeze)+tx('reason','Что помешало',v.reason))+
 stack(btn('alarmH:'+id,'Напомнить'),h.seconds?btn('count:'+h.seconds,'Таймер '+clock(h.seconds)):'')+
 title('Последние 28 дней')+note(done+' / '+plan.length+' по расписанию · '+num(percent(done,plan.length))+'%')+`<div class="habitGrid">${days.map(d=>btn('atH:'+id+':'+d,pad(dateOf(d).getDate()),checked(h,d)?'filled':ritual(h,d).freeze?'frozen':scheduled(h,d)?'soft':'offDay',fmt(d))).join('')}</div>`+
 note('Цвет — выполнено, синяя рамка — заморозка. Нажми на дату для исправления.')+
 (reasons.length?note('Причины пропусков · '+esc([...new Set(reasons)].map(x=>x+' × '+reasons.filter(y=>x===y).length).join(', '))):''))
}
function markH(id,amount,freeze=false,reason=''){
 const h=state.habits.find(h=>h.id===id);
 check(date<=today(),'Будущие даты доступны для планирования.');
 const d=edit(),c=d.checks??=[];
 d.checks=c.filter(x=>x!==id);
 if(!freeze&&amount>=(h.target||1))d.checks.push(id);
 (d.rituals??={})[id]={value:freeze?0:amount,freeze,reason:freeze||amount<(h.target||1)?reason:''};
 commit()
}
function missionList(d){
 const x=getDay(d),h=x.health||{},active=mainSession(x.session)&&!h.pain&&!x.session.actual.flat().some(a=>a?.feel==='pain'||a?.feel==='max')&&!(x.session.rpe>=9);
 const rest=planAt(d)&&!mainType(planAt(d).type);
 return [
 ['Отметить самочувствие',h.mood!=null||h.energy!=null,'measure:well'],
 ['Заполнить сон',h.sleep!=null,'measure:sleep'],
 ['Записать питание',!!x.food?.length,'nav:food'],
 ['Выполнить привычку',!!x.checks?.some(id=>id!=='h5'),'habits'],
 [rest?'Отметить день отдыха':'Завершить занятие в комфортном темпе',rest?!!x.checks?.includes('h5'):!!active,rest?'habit:h5':'open'],
 ['Закрыть задачу дня',!!x.tasks?.some(t=>t.done),'tasks']
 ]
}
const dayPoints=d=>d>today()?0:missionList(d).filter(x=>x[1]).length*10;
function game(){
 const xp=sum(allDates().map(dayPoints)),ranks=['Foundation','Balance','Mobility','Strength','Endurance','Control','Athlete'],level=Math.min(6,Math.floor(xp/300));
 const weekXp=sum(span(weekStart(date),7).map(dayPoints));
 return sprout(xp)+stack(btn('shareXP','Поделиться XP'),cloud()?btn('club','Группа друзей'):'')+title('Задания',link('tasks','Мой список'))+card(`<div class="between"><b>${ranks[level]} · ${level+1}/7</b><strong>${xp} XP</strong></div><progress max="300" value="${level===6?300:xp%300}"></progress>`+note('За неделю '+weekXp+' XP · испытание 150 XP. Каждая отметка даёт 10 XP один раз за день.')+
 missionList(date).map(([l,ok,a])=>row(ok?'showXp':a,ok?'check':'right',l,ok?'+10 XP':'')).join(''))+
 title('Медали')+card(awards().map(x=>`<span class="medal">✦ ${esc(x)}</span>`).join('')||note('Медали появятся с первыми записями.'))
}
function tasks(){
 const list=getDay().tasks||[];
 show('План · '+fmt(date),form('task',tx('name','Задача','',true),'Добавить')+
 list.map(x=>`<div class="between">${btn('checkTask:'+x.id,icon(x.done?'check':'clock',18)+esc(x.name),'row '+(x.done?'muted':''))}${ib('dropTask:'+x.id,'close','Удалить')}</div>`).join('')+
 title('Концентрация')+note('Помодоро · четыре отрезка работы по 25 минут с перерывами по 5 минут. Таймер заменит текущий.')+
 stack(btn('pomodoro','Начать 25 / 5'),btn('count:900','15 минут без экрана'),btn('breath','Дыхание'))+
 title('Саморефлексия')+stack(btn('reflect:0','Утро'),btn('reflect:1','Вечер'),btn('reflect:2','Благодарность'),btn('reflect:3','Триггеры')))
}
act({tasks,checkTask:id=>{const t=edit().tasks.find(x=>x.id===id);t.done=!t.done;save();render();tasks()},
 dropTask:id=>{if(confirmDelete('задачу')){edit().tasks=edit().tasks.filter(x=>x.id!==id);save();render();tasks()}},
 reflect:i=>{actions.entry();modal.querySelector('textarea').placeholder=['Что поможет мне сегодня?','Что получилось и что изменю завтра?','За что сегодня благодарен?','Какое событие повлияло на настроение?'][i];modal.querySelector('[name=tag]').value=['Утро','Вечер','Благодарность','Триггеры'][i]},
 pomodoro:()=>runTimer(1500,300,4,'Фокус'),
 showXp:()=>show('Мои достижения',game()),
 presetAlarm:name=>{alarmPreset=name;actions.alarm()},
 alarmH:id=>actions.presetAlarm(state.habits.find(h=>h.id===id).name),
 habits:habitHub,detailH,configureH,habit:id=>{const h=state.habits.find(h=>h.id===id);if(!h)return habitHub();if(h.target>1)return detailH(id);markH(id,checked(h)?0:1)},
 atH:(id,d)=>{date=d;render();detailH(id)},
 suggestH:()=>{const tired=advise(date).mode!=='standard',options=[tired?'Отложить телефон перед сном':'Спокойная прогулка',...habitTemplates];
 show('Выбери привычку',options.map((n,i)=>row('templateH:'+i,'plus',n)).join(''))},
 templateH:i=>configureH('',[advise(date).mode!=='standard'?'Отложить телефон перед сном':'Спокойная прогулка',...habitTemplates][i])
});
tags.push('Утро','Вечер','Благодарность','Триггеры');
submit({task:f=>{(edit().tasks??=[]).push(record({name:f.name.trim(),done:false}));save();render();tasks()},
 ritual:(f,id)=>markH(id,+f.value,!!f.freeze,f.reason),
 configureH:(f,id)=>{
 const week=weekdays.map((_,i)=>f['weekday'+i]?i+1:null).filter(Boolean);check(week.length,'Выбери дни недели');
 const data={name:f.name.trim(),kind:f.kind,routine:f.routine,icon:f.icon,tint:f.tint,target:+f.target,unit:f.unit,seconds:+f.seconds,week,avoid:!!f.avoid};
 if(!id)data.begin=date;
 upsert(state.habits,id,data);save();render();habitHub()
}});
let alarmSync=false;
async function nativeAlarms(quiet=false){
 if(!window.devices?.native||alarmSync)return;
 alarmSync=true;
 try{
 const n=window.devices.LocalNotifications,{from,to}=state.prefs;
 const inQuiet=t=>from&&to&&(from<to?t>=from&&t<to:t>=from||t<to);
 const pool=state.reminders.flatMap(x=>inQuiet(x.time)?[]:x.days.map(day=>({x,day})));
 check(pool.length<=60,'Сократи расписание до 60 недельных сигналов.');
 if((await n.checkPermissions()).display!=='granted'){
 if(quiet)return;check((await n.requestPermissions()).display==='granted','Для уведомлений нужен доступ в настройках.')
 }
 const old=(await n.getPending()).notifications;if(old.length)await n.cancel({notifications:old.map(x=>({id:x.id}))});
 if(pool.length)await n.schedule({notifications:pool.map(({x,day},i)=>({id:9000+i,title:'YOGA FIT',body:x.name,schedule:{on:{weekday:(day+1)%7+1,hour:+x.time.slice(0,2),minute:+x.time.slice(3)},repeats:true}}))});
 if(!quiet)toast('Запланировано сигналов · '+pool.length)
 }finally{alarmSync=false}
}
act({nativeAlarms:()=>nativeAlarms(false)});
for(const k of ['alarm','quiet']){const f=forms[k];forms[k]=(...a)=>{f(...a);nativeAlarms(true).catch(retry)}}
const dropOld=actions.del;
actions.del=(k,id)=>{dropOld(k,id);if(k==='reminders')nativeAlarms(true).catch(retry)};

