'use strict';
const pages={home:'Главная',plan:'Тренировки',food:'Питание',chart:'Аналитика',user:'Профиль',health:'Здоровье',tests:'Тесты',gallery:'Галерея',ai:'AI Center',goals:'Цели',map:'Мышцы',journal:'Дневник',session:'Занятие'};
const widgetNames={today:'План дня и шаги',drinks:'Вода и напитки',training:'Занятие',rings:'Показатели',ready:'Готовность',quick:'Быстрые действия',habits:'Привычки',next:'Следующее занятие',body:'Вес и энергия',macros:'КБЖУ',progress:'Цикл',map:'Карта мышц',records:'Рекорды'};
function header(){
 const p=state.prefs,theme=p.theme==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p.theme;
 const el=document.documentElement;
 Object.assign(el.dataset,{theme,accent:p.accent,compact:String(!!p.compact)});
 $('meta[name=theme-color]').content=theme==='dark'?'#101210':'#f5f7f2';
 $('#top').innerHTML=`<div class="between wrap">${btn('nav:home',`<svg width="35" height="35" viewBox="0 0 30 30" fill="var(--hot)"><path d="M2 5h7l4 9-4 7zM18 5h7L14 26H7zM23 15h6l-6 11h-6z"/></svg>YOGA FIT`,'logo')}<div class="flex">${ib('reminders','clock','Напоминания')}${ib('timer','time','Таймеры')}</div></div><div class="wrap" id="alerts"></div>`;
 const tabs=state.prefs.nav||['plan','food','chart'];
 const main=tabs.includes(page)||page==='home'?page:['session','tests'].includes(page)&&tabs.includes('plan')?'plan':'user';
 $('#nav').innerHTML=['home',...tabs,'user'].map(k=>btn('nav:'+k,icon(({ai:'arrow',journal:'list',tests:'check'})[k]||k,22)+pages[k],main===k?'active':'')).join('');
 banners()
}
function widget(k){
 const d=getDay(),h=d.health||{},g={...state.targets,water:fluidGoal()},p=state.plan;
 switch(k){
 case 'training':return hero();
 case 'ready':return readinessCard();
 case 'quick':return stack(btn('nav:health',icon('health',17)+'Здоровье'),btn('meal:new',icon('plus',17)+'Еда'),btn('nav:ai','AI Center'),btn('notes','Заметка'));
 case 'today':return todayPanel();case 'drinks':return hydrationCard();case 'rings':return title(date===today()?'Сегодня в цифрах':'Показатели',link('nav:chart','Динамика'))+`<div class="stats">${[state.prefs.hidden?['steps','Шаги',h.steps,'measure:activity','shoe']:['kcal','Ккал',totals().kcal,'nav:food','flame'],['sleep','Сон, ч',h.sleep,'measure:sleep','moon'],['water','Вода',d.water,'water','water']].map(([key,l,v,a,i])=>btn(a,ring(percent(v,g[key]),'').replace('<b></b>',icon(i,20))+`<b>${key==='water'&&v!=null?waterText(v):num(v)}</b><small>${l}</small>`,'card indicator '+key)).join('')}</div>`;
 case 'habits':return habitPanel();
 case 'next':{const i=p.days.findIndex((w,j)=>j>indexAt(date)&&mainType(w.type));if(i<0)return '';const s=plus(p.start,i);return lines(row('train:'+s,'plan','Далее · '+fmt(s),p.days[i].title))}
 case 'body':if(state.prefs.hidden)return '';return lines(row('nav:health','weight','Вес · '+num(h.weight)+' кг','Энергия '+num(h.energy)+' · самочувствие '+num(h.well)));
 case 'macros':if(state.prefs.hidden)return '';return lines(row('nav:food','food','КБЖУ',portionText(totals())));
 case 'progress':{const a=summaryRange(span(p.start,p.days.length));return lines(row('nav:plan','chart','Цикл · '+p.name,a.completed+' из '+a.planned+' основных занятий',ring(a.rate,num(a.rate)+'%')))}
 case 'records':return lines(row('records','chart','Личные рекорды'));
 case 'map':return lines(row('nav:map','health','Карта мышц'));
 default:return ''
 }
}
views.home=()=>{
 const p=state.profile,widgets=state.prefs.widgets.slice(),r=summaryRange(span(weekStart(date),7));
 const extra=state.prefs.mode==='pro'?stack(btn('nav:map','Мышцы'),btn('nav:tests','Тесты'),btn('programs','Редактор'),btn('exchange','JSON')):'';
 const s=widgets.map(widget);
 return `<div class="between dateHead"><div><small>${p.name?'Привет, '+esc(p.name):'Мой день'} · ${r.completed}/${r.planned} за неделю</small><h1>${date===today()?'Сегодня':fmt(date)}</h1></div>${btn('calendar',icon('calendar',17)+fmt(date),'date')}</div>`+week()+
  (date!==today()?btn('today','К сегодняшнему дню','link'):'')+`<div class="columns"><div>${s.slice(0,2).join('')}</div><div>${s.slice(2).join('')}${extra}</div></div>`+
 (when(date)===7?big('weekly','Итоги недели'):'')+(dNote()?card(esc(dNote()),'pad pre'):'')+
 (diff(today(),state.lastBackup||state.createdAt.slice(0,10))>=7?big('backup','Пора сохранить копию'):'')+
 (!state.started?big('welcome','Первичная настройка'):'')
};
function dNote(){return getDay().note}
views.user=()=>{
 const p=state.profile,b=awards();
 return title('Профиль',btn('prefs','Настройки'))+lines(row('profile','user',p.name||'Мой брифинг',join([p.age&&p.age+' лет',p.height&&p.height+' см',!state.prefs.hidden&&p.weight&&p.weight+' кг на старте'])||'Заполнить или загрузить из JSON'))+
 panels([['nav:health','health','Здоровье и восстановление','Сон, энергия, замеры, нагрузка'],['nav:tests','plan','Физические тесты'],['nav:gallery','user','Фото прогресса'],['nav:journal','list','Дневник наблюдений'],['nav:goals','chart','Цели'],['habits','check','Привычки'],['nav:map','health','Карта мышц'],['reminders','time','Напоминания']])+
 title('Управление')+panels([['nav:ai','arrow','AI Center','Обзоры и промпты'],['exchange','up','Импорт и экспорт JSON'],['backup','shield','Резервная копия'],['programs','plan','Циклы и версии'],['prefs','edit','Интерфейс и единицы']])+
 (state.prefs.badges?card(link('showXp','Мои медали · '+b.length)):'')+
 `<p id="offline">${esc(offline)}</p>`+note('YOGA FIT 3.0.0 · Данные хранятся на устройстве. После очистки сайта записи могут исчезнуть.')+btn('erase','Удалить все данные','danger wide')
};
function prefs(){
 const p=state.prefs;
 show('Интерфейс',form('prefs',select('mode','Режим',{simple:'Simple',pro:'Pro'},p.mode)+select('theme','Тема',{dark:'Тёмная',light:'Светлая',auto:'Системная'},p.theme)+select('accent','Акцент',{lime:'Лайм',sky:'Голубой',mint:'Мята'},p.accent)+select('first','Начало недели',{mon:'Понедельник',sun:'Воскресенье'},p.first)+select('unit','Вода',{ml:'Миллилитры',l:'Литры'},p.unit)+select('format','Дата',{long:'26 декабря',num:'26.12'},p.format)+box('compact','Компактный режим',p.compact)+box('badges','Достижения',p.badges)+title('Нижнее меню')+['plan','food','chart'].map((k,i)=>select('tab'+i,'Позиция '+(i+2),Object.fromEntries(['plan','food','chart','health','journal','ai','tests'].map(k=>[k,pages[k]])),p.nav?.[i]||k)).join('')+title('Виджеты')+note('Укажи порядок цифрами. Пустое поле скрывает карточку.')+`<div class="two">${Object.entries(widgetNames).map(([k,l])=>nf('widget'+k,l,p.widgets.indexOf(k)+1||'',1,99,1)).join('')}</div>`))
}
function render(reset=false){
 header();app.innerHTML=views[page]();tick();if(reset)window.scrollTo(0,0)
}
act({prefs,welcome,nav:i=>{if(i==='home')date=today();go(i)},close,calendar:()=>{month=date.slice(0,7);calendar()},
 month:i=>{month=plus(month+'-01',+i===1?32:-1).slice(0,7);calendar()},
 today:()=>actions.pick(today()),pick:i=>{date=i;go(page==='session'?'home':page)},
 water:()=>show('Вода за день',form('water',nf('water','Выпито, мл',getDay().water||0,0,30000,1,true))),
 drink:()=>{edit().water=Math.min(30000,(getDay().water||0)+250);commit()},meal,
 deletemeal:i=>{if(confirmDelete('продукт')){edit().food.splice(i,1);commit()}},
 notes:()=>show('Заметка',form('note',area('note',fmt(date),getDay().note))),
 habit:i=>{const c=edit().checks??=[];if(c.includes(i))c.splice(c.indexOf(i),1);else c.push(i);commit()},
 habits:()=>habitHub(),changehabit:i=>show('Привычка',form('habit:'+i,tx('name','Название',state.habits[i].name,true,60))+btn('archive:'+i,state.habits[i].archived?'Восстановить':'В архив','soft wide gap')),
 archive:i=>{state.habits[i].archived=!state.habits[i].archived;save();render();habitHub()},
 timer,pauseTimer:()=>{if(state.timer.work)enableAudio();pause(state.timer);save();timer()},
 again:()=>{const t=state.timer;runTimer(t.work,t.rest,t.rounds,t.label)},count:i=>runTimer(+i),stopTimer:()=>{state.timer=null;commit()},
 erase:()=>show('Удалить все записи?',form('erase',note('Будут удалены дневник, настройки, фото и профиль. Введи УДАЛИТЬ для подтверждения.')+tx('word','Подтверждение','',true),'Удалить всё')),
 reload:()=>location.reload()
});
submit({prefs:f=>{
 const widgets=Object.keys(widgetNames).filter(k=>f['widget'+k]).sort((a,b)=>f['widget'+a]-f['widget'+b]);
 check(widgets.length,'Выбери хотя бы один виджет');
 const nav=[f.tab0,f.tab1,f.tab2];check(new Set(nav).size===3,'Выбери три разных раздела');state.prefs={...state.prefs,nav,mode:f.mode,theme:f.theme,first:f.first,unit:f.unit,accent:f.accent,format:f.format,badges:!!f.badges,compact:!!f.compact,widgets};
 Object.assign(state.profile,{mode:f.mode,theme:f.theme});commit()
},water:f=>{edit().water=+f.water;commit()},note:f=>{edit().note=f.note;commit()},
 habit:(f,i)=>{if(i==='new')state.habits.push(record({name:f.name.trim()}));else state.habits[i].name=f.name.trim();save();render();habitHub()},
 meal:(f,i)=>{
 const a=edit().food??=[],n=i==='new'?a.length:+i;
 a[n]=record({cost:a[n]?.cost!=null?+f.grams*a[n].cost/a[n].grams:f.foodId?cost(foodBy(f.foodId),+f.grams):null,name:f.name.trim(),meal:+f.meal,grams:+f.grams,...Object.fromEntries(macroKeys.map(k=>[k,asNum(f[k])]))},a[n]);commit()
 },timer:f=>runTimer(+f.work,+f.rest,+f.rounds,'Работа'),
 erase:async f=>{check(f.word==='УДАЛИТЬ','Не совпадает');if(!confirm('Подтвердить полную очистку?'))return;
 if(tracker)stopTrack();if(onDevice()){try{const n=window.devices.LocalNotifications,old=await n.getPending();if(old.notifications.length)await n.cancel(old)}catch{toast('Проверь системные уведомления')}}
 if(cloud())await cloud().auth.signOut({scope:'local'}).catch(()=>{});
 localStorage.removeItem('yf.lock');
 state=defaults();if(await save({clear:true})){localStorage.removeItem(legacyKey);location.reload()}}
});
changes.jump=el=>{if(validDate(el.value))actions.pick(el.value)};
changes.recent=el=>{if(el.value!=='')meal('new',0,{...recent()[el.value],meal:+values().meal})};
function dispatch(table,key,...args){
 const [a,...rest]=key.split(':');
 if(!Object.hasOwn(table,a))return;
 try{Promise.resolve(table[a](...args,...rest)).catch(retry)}catch(e){retry(e)}
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)dispatch(actions,el.dataset.a)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('path[data-a]'))dispatch(actions,e.target.dataset.a)});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 if(f.name!=null&&!String(f.name).trim()&&!['brief'].includes(e.target.dataset.form))return alert('Введи название');
 dispatch(forms,e.target.dataset.form,f)
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.closest('[data-form^="meal:"]'))portion();
 if(el.closest('[data-form=brief]')&&el.closest('form').checkValidity())syncBrief(el);
 dispatch(inputs,el.name||'',el)
});
document.addEventListener('change',e=>{
 const el=e.target;if(/^id\d+$/.test(el.name)&&el.closest('[data-form=day]'))return modify('change',+el.name.slice(2));
 dispatch(changes,el.name||'',el)
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(state)header()});
setInterval(tick,400);
setInterval(()=>{if(state)banners()},30000);

let offline='Подготовка офлайн-режима…';
function statusText(t){offline=t;if($('#offline'))$('#offline').textContent=t}
if(window.devices?.native)statusText('Ресурсы установлены на устройстве');else if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>statusText('Готово к работе без сети')).catch(()=>statusText('Офлайн-режим недоступен. Проверь подключение и HTTPS.'));
}else statusText('Для офлайн-режима открой сайт через HTTPS.');
let lastToday=today();
function rollover(){
 const cur=today();
 if(!state)return;
 if(cur!==lastToday&&!modal.open){
  if(date===lastToday&&page!=='session'){date=cur;render()}
  lastToday=cur
 }
 tick();
}
document.addEventListener('visibilitychange',rollover);
setInterval(rollover,60000);
