'use strict';
const $=q=>document.querySelector(q);
const app=$('#app'),modal=$('#modal');
const pad=n=>String(n).padStart(2,'0');
const keyOf=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const today=()=>keyOf(new Date());
const dateOf=s=>new Date(s+'T12:00:00');
function plus(s,n){let d=dateOf(s);d.setDate(d.getDate()+n);return keyOf(d)}
const diff=(a,b)=>Math.round((dateOf(a)-dateOf(b))/86400000);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&keyOf(dateOf(d))===d;
const fmt=(s,opts=state.prefs.format==='num'?{day:'2-digit',month:'2-digit'}:{day:'numeric',month:'long'})=>dateOf(s).toLocaleDateString('ru-RU',opts);
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const weekStart=s=>plus(s,-((dateOf(s).getDay()+(state.prefs.first==='sun'?0:6))%7));
const span=(start,n)=>Array.from({length:n},(_,i)=>plus(start,i));
const round=v=>Math.round(v*10)/10;
const num=v=>v==null?'—':String(round(v)).replace('.',',');
const sum=a=>a.reduce((x,y)=>x+y,0);
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const clone=x=>JSON.parse(JSON.stringify(x));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const paths={
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  plan:'M3 14l7 7M14 3l7 7M2 17l5 5M17 2l5 5M5 12l7 7M12 5l7 7M9 15l6-6',
  food:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-3 1-5 5-5 11h5',
  health:'M3 10C0 3 9 1 12 6c4-5 12-3 9 5M5 15l7 6 7-6M2 12h6l2-3 3 6 2-3h7',
  chart:'M4 20v-6m5 6V7m6 13V11m5 9V3',
  time:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 13l3-4M10 1h4m-2 0v3m6 2 2-2',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h1m5 0h1',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
  arrow:'M4 12h16m-7-7 7 7-7 7',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
  plus:'M4 12h16M12 4v16',close:'M5 5l14 14M19 5 5 19',check:'M4 12l5 5L20 6',
  moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
  water:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z',
  flame:'M12 2c1 6-7 7-7 13a7 7 0 0 0 14 0c0-3-1-6-3-7 0 2-1 3-2 3 1-4 0-7-2-9ZM12 14c-3 4-4 6 0 8 4-2 3-5 0-8Z',
  shoe:'M3 6l4-2 4 6 5 3 4 1q2 1 1 5H3zM3 16h18M10 13l3-2',
  edit:'M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5',
  shield:'M12 2l8 3v7c0 5-5 8-8 10-3-2-8-5-8-10V5zM8 12l3 3 5-6',
  yoga:'M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M2 15l4-1 3-5h6l3 5 4 1M9 12v4l-5 3 2 2h12l2-2-5-3v-4M9 16l6 3',
  down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',up:'M12 16V3M7 8l5-5 5 5M4 16v5h16v-5',
  weight:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 8q5-4 10 0l-2 4H9zM12 12l2-4'
};
const icon=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const btn=(a,html,cls='soft',label='')=>`<button type="button" class="${cls}" data-a="${esc(a)}" ${label?'aria-label="'+esc(label)+'"':''}>${html}</button>`;
const ib=(a,i,label,cls='circle')=>btn(a,icon(i),cls,label);
const row=(a,i,title,hint='',extra=icon('right',17))=>btn(a,`<span class="tile">${icon(i)}</span><span class="grow">${esc(title)}${hint?`<small>${esc(hint)}</small>`:''}</span>${extra}`,'row');
const opt=(obj,sel)=>Object.entries(obj).map(([v,n])=>`<option value="${esc(v)}" ${String(sel)===v?'selected':''}>${esc(n)}</option>`).join('');
const select=(key,label,options,v)=>`<label>${label}<select name="${key}">${opt(options,v)}</select></label>`;
const field=(key,label,v='',type='text',attrs='')=>`<label>${label}<input type="${type}" name="${key}" value="${esc(v)}" ${attrs}></label>`;
const nf=(k,l,v,min=0,max=99999,step='any',req=false)=>field(k,l,v,'number',`inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" ${req?'required':''}`);
const area=(k,l,v='')=>`<label>${l}<textarea name="${k}" maxlength="1600" rows="3">${esc(v)}</textarea></label>`;
const form=(a,html,submit='Сохранить')=>`<form data-form="${a}">${html}<button class="primary wide">${submit}</button></form>`;
const title=(name,action='')=>`<div class="between section"><h2>${name}</h2>${action}</div>`;
const link=(a,text)=>btn(a,text+icon('right',15),'link');
const note=t=>`<p class="note">${t}</p>`;
const tip=()=>`<div class="safety">${icon('shield',19)}<span>${safety}</span></div>`;
let toastTimeout;
function toast(message){$('#toast').textContent=message;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').textContent='',3200)}
function show(name,body){
  modal.innerHTML=`<div class="between dialogtop"><h2>${esc(name)}</h2>${ib('close','close','Закрыть')}</div><div class="sheet">${body}</div>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function close(){modal.close();modal.innerHTML=''}
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientY<modal.getBoundingClientRect().top)close()});
let date=today(),page='home',month,metric='minutes',period=7,planView='all',draft,editIndex,pending;
const getDay=(s=date)=>state.days[s]||{};
const edit=()=>state.days[date]??={};
const indexAt=s=>diff(s,state.plan.start);
const planAt=s=>state.plan.days[indexAt(s)];
const sessionAt=s=>getDay(s).session;
const workoutAt=s=>sessionAt(s)?.workout||planAt(s);
const activeHabits=()=>state.habits.filter(h=>!h.archived);
const doneCount=s=>sessionAt(s)?.actual.flat().filter(x=>x?.v>0||x?.right>0).length||0;
const tIcon=t=>({strength:'plan',recovery:'moon',yoga:'yoga',rest:'moon',cardio:'shoe'}[t]||'yoga');
function dateHead(){
  const home=page==='home',d=fmt(date);
  return `<div class="between dateHead"><h1>${home?(date===today()?'Сегодня':d):pages[page]}</h1><div class="flex">${date!==today()?btn('today','Сегодня','link'):''}${btn('calendar',icon('calendar',17)+(home&&date!==today()?'Календарь':d),'date')}</div></div>`;
}
function week(){
  return `<div class="week">${span(weekStart(date),7).map((s,i)=>btn('pick:'+s,`<small>${weekdays[(dateOf(s).getDay()+6)%7]}</small><b>${+s.slice(-2)}</b><i class="${sessionAt(s)?.done?'complete':planAt(s)?.type||''}"></i>`,s===date?'selected':s===today()?'current':'',fmt(s))).join('')}</div>`
}
function hero(){
  const w=workoutAt(date),session=sessionAt(date),idx=indexAt(date);
  if(!w)return `<div class="card pad"><h2>День вне программы</h2>${note('Открой план или выбери занятие для этой даты.')}${btn('choose','Выбрать занятие','primary')}</div>`;
  const day=idx>=0&&idx<state.plan.days.length?`День ${pad(idx+1)} / ${state.plan.days.length}`:'Дневник';
  return `<section class="hero ${w.type} ${w.title.length>15?'long':''}"><div class="sun"></div><img src="./athlete.webp" alt=""><div class="heroText"><div class="eyebrow"><i></i>${day}</div><div><div class="kind">${types[w.type]}</div><h2>${esc(w.title)}</h2></div><div class="meta">${icon('clock',16)} ${w.minutes} мин <span>·</span> ${icon('list',16)} ${w.items.length} упр.</div>
  ${btn('open',icon(session?.done?'check':'arrow',19)+(session?.done?'Итоги':session?'Продолжить':date>today()?'Посмотреть':'Начать'),'start')}</div></section>`
}
function habitList(){
  const list=activeHabits(),count=list.filter(h=>getDay().checks?.includes(h.id)).length;
  return title('Привычки',link('habits',count+' из '+list.length))+
    `<div class="card">${list.map(h=>btn('habit:'+h.id,`<span class="box">${icon('check',15)}</span>${esc(h.name)}`,'habit '+(getDay().checks?.includes(h.id)?'checked':''))).join('')||row('habits','plus','Добавить привычку')}</div>`
}
function stats(){
  const d=getDay(),h=d.health||{},k=totals().kcal;
  const stat=(a,i,label,v,u,c)=>btn(a,`<span class="flex"><span class="doticon ${c}">${icon(i,18)}</span>${label}</span><b>${num(v)} <small>${u}</small></b>`,'card stat');
  return title('Показатели',link('nav:chart','Динамика'))+`<div class="stats">${stat('nav:food','flame','Еда',k,'ккал','orange')}${stat('measure:sleep','moon','Сон',h.sleep,'ч','purple')}${stat('water','water','Вода',d.water||0,'мл','blue')}</div>`
}
function calendar(){
  const start=month+'-01';
  show('Календарь',`<div class="between">${ib('month:-1','left','Назад')}<b class="cap">${fmt(start,{month:'long',year:'numeric'})}</b>${ib('month:1','right','Вперёд')}</div><div class="calendar">${(state.prefs.first==='sun'?['Вс',...weekdays.slice(0,6)]:weekdays).map(x=>`<small>${x}</small>`).join('')}${span(weekStart(start),42).map(s=>btn('pick:'+s,`${+s.slice(-2)}<i class="${sessionAt(s)?.done?'complete':planAt(s)?.type||''}"></i>`,(date===s?'selected ':'')+(s.slice(0,7)!==month?'dim ':'')+(getDay(s).health||getDay(s).food?.length||getDay(s).checks?.length||getDay(s).session?'logged':''))).join('')}</div><small>Подчёркнуты даты с записями</small><div class="legend">${Object.keys(types).map(t=>`<span><i class="${t}"></i>${types[t]}</span>`).join('')}<span><i class="complete"></i>Готово</span></div>${field('jump','Перейти к дате',date,'date')}${btn('today','Сегодня','soft wide gap')}`)
}
function go(p){close();page=p;render(true)}
const elapsed=s=>s.elapsed+(s.since?Math.max(0,Date.now()-s.since):0);
function pause(s){
  if(s.since){s.elapsed=elapsed(s);s.since=null}else s.since=Date.now();
}
const clock=sec=>[...(sec>=3600?[Math.floor(sec/3600)]:[]),Math.floor(sec/60)%60,sec%60].map(pad).join(':');
function timerInfo(t){
  const passed=Math.floor(elapsed(t)/1000);
  if(!t.work)return {label:'Секундомер',left:passed};
  const cycle=t.work+t.rest,round=Math.floor(passed/cycle),pos=passed%cycle;
  if(passed>=cycle*t.rounds-t.rest)return {label:'Время вышло',left:0,done:true};
  return {label:(pos<t.work?t.label:t.label==='Вдох'?'Выдох':'Отдых')+(t.rounds>1?` · ${round+1}/${t.rounds}`:''),left:pos<t.work?t.work-pos:cycle-pos};
}
let sound,phase;
function enableAudio(){
  try{
    sound??=new (window.AudioContext||window.webkitAudioContext)();
    if(sound.state==='suspended')sound.resume().catch(()=>{});
  }catch{}
}
function signal(){
  if(!sound||sound.state!=='running'||document.hidden)return;
  const osc=sound.createOscillator(),gain=sound.createGain(),now=sound.currentTime;
  osc.frequency.value=790;gain.gain.setValueAtTime(0.12,now);
  gain.gain.exponentialRampToValueAtTime(0.001,now+0.38);
  osc.connect(gain);gain.connect(sound.destination);
  osc.start();osc.stop(now+0.4);
}
function runTimer(work=0,rest=0,rounds=1,label='Таймер'){
  if(work)enableAudio();phase=null;
  state.timer={work,rest,rounds,label,elapsed:0,since:Date.now()};save();close();tick();
}
function timer(){
  const t=state.timer;
  show('Таймеры', (t?`<div id="clock"></div><div class="flex">${btn('pauseTimer',t.since?'Пауза':'Пуск')}${btn('again','Заново')}${btn('stopTimer','Сброс')}</div>`:'')+
   title('Быстрый старт')+`<div class="sets">${[30,60,90].map(t=>btn('count:'+t,t+' с')).join('')}${btn('count:0','Секундомер')+btn('breath','Дыхание')}</div>`+
   title('Интервалы')+form('timer',`<div class="three">${nf('work','Работа, с',40,1,7200,1,true)}${nf('rest','Пауза, с',20,0,3600,1,true)}${nf('rounds','Круги',5,1,100,1,true)}</div>`+note('Запуск заменит текущий таймер. При блокировке экрана время пересчитается после возврата. Сигнал на заблокированном экране не гарантирован.'),'Запустить'));
  tick();
}
function tick(){
  if(!state)return;
  if($('#elapsed')&&sessionAt(date))$('#elapsed').textContent=clock(Math.floor(elapsed(sessionAt(date))/1000));
  const t=state.timer,f=$('#floating');
  if(!t){f.replaceChildren();return}
  const info=timerInfo(t),txt=info.label+' · '+clock(info.left);
  if(phase&&phase!==info.label&&t.since)signal();
  phase=info.label;
  if($('#clock'))$('#clock').textContent=txt;
  if(f.dataset.time!==txt||!f.firstChild){
    f.dataset.time=txt;f.innerHTML=btn('timer',icon('time',17)+esc(txt),'plain')+ib('stopTimer','close','Убрать таймер','plain');
  }
}

function recent(){
 const list=new Map();
 for(const d of Object.keys(state.days).sort().reverse())for(const x of getDay(d).food||[])if(!list.has(x.name))list.set(x.name,x);
 return [...list.values()].slice(0,40);
}
function meal(i,j=0,preset){
 const x=preset||getDay().food?.[i]||{meal:+j,grams:100};
 show(i==='new'?'Добавить еду':'Изменить запись',form('meal:'+i,
  (i==='new'&&recent().length?select('recent','Из дневника',{'':'Выбрать продукт',...Object.fromEntries(recent().map((x,i)=>[i,x.name]))},''):'')+
  (preset?.id&&foodBy(preset.id)?'<input type="hidden" name="foodId" value="'+esc(preset.id)+'">':'')+select('meal','Приём пищи',meals,x.meal)+field('name','Продукт или блюдо',x.name,'text','required maxlength="120"')+
  nf('grams','Съедено, г',x.grams,0.1,10000,'any',true)+title('На 100 г')+
  `<div class="two">${Object.keys(macros).map(k=>nf(k,macros[k]+(k==='kcal'?', ккал':', г'),x[k],0,k==='kcal'?1200:100,'any',k!=='fiber')).join('')}</div><p id="portion"></p>`)+
  (i!=='new'?btn('deletemeal:'+i,'Удалить','danger wide gap'):''));
 portion();
}
function portion(){
 if(!$('#portion'))return;
 const f=values();
 $('#portion').textContent='В порции '+Object.keys(macros).map(k=>(f[k]===''?'—':num(f[k]*f.grams/100))+(k==='kcal'?' ккал':' г')).join(' / ');
}
function habits(){
 show('Привычки',note('Последние 14 дней · отметки и текущая серия')+state.habits.filter(h=>!h.archived).map(h=>`<div class="trail"><small>${esc(h.name)}</small><div>${span(plus(date,-13),14).map(s=>btn('daydetail:'+s,'',getDay(s).checks?.includes(h.id)?'hit':'',fmt(s))).join('')}</div></div>`).join('')+state.habits.map((h,i)=>row('changehabit:'+i,'edit',h.name,h.archived?'В архиве':'Серия · '+streak(h)+' дн.')).join('')+
  form('habit:new',field('name','Новая привычка','','text','required maxlength="60"'),'Добавить'));
}
const filePicker=kind=>`<label class="picker">${icon('up',17)} Выбрать JSON<input type="file" name="${kind}" accept=".json,application/json,text/plain"></label>`;
function download(name,data,ext){
 const plain=typeof data==='string',a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([plain?data:JSON.stringify(data,null,2)],{type:plain?'text/plain;charset=utf-8':'application/json'}));
 a.download='yoga-fit-'+name+'-'+date+(ext|| (plain?'.txt':'.json'));
 (modal.open?modal:document.body).append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const values=()=>Object.fromEntries(new FormData(modal.querySelector('form')));

const actions={},forms={},changes={},inputs={},views={};
const act=a=>Object.assign(actions,a), submit=a=>Object.assign(forms,a);
const card=(x,c='pad')=>`<div class="card gap ${c}">${x}</div>`;
const lines=x=>card(x,'');
const stack=(...xs)=>`<div class="sets gap">${xs.join('')}</div>`;
const box=(k,l,v=false)=>`<label class="inline"><input name="${esc(k)}" type="checkbox" ${v?'checked':''}>${esc(l)}</label>`;
const big=(a,t)=>btn(a,t,'primary wide gap');
const tx=(k,l,v,required=false,n=120)=>field(k,l,v,'text',`maxlength="${n}" ${required?'required':''}`);
const dateInput=(k,l,v,req=true)=>field(k,l,v,'date','min="1900-01-01" max="2200-01-01" '+(req?'required':''));
const asNum=v=>v===''||v==null?null:Number(v);
const options=(a,key='name')=>Object.fromEntries(a.map(o=>[o.id,o[key]]));
const opts=a=>Object.fromEntries(a.map(x=>[x,x]));
const empty=t=>note(esc(t));
const panels=(a)=>lines(a.map(r=>row(...r)).join(''));
const confirmDelete=(what='запись')=>confirm('Удалить '+what+'? Восстановление возможно из копии.');
const warning=t=>`<div class="safety">${icon('shield',18)}<div>${esc(t)}</div></div>`;
const ring=(ratio,label)=>`<div class="ring" style="--pct:${Math.max(0,Math.min(ratio||0,100))}%"><b>${esc(label)}</b></div>`;
function searchBox(text='Поиск'){return field('find',text,'','search','autocomplete="off"')}
inputs.find=el=>el.closest('main,dialog').querySelectorAll('[data-search]').forEach(x=>x.hidden=!x.dataset.search.toLowerCase().includes(el.value.toLowerCase()));
function searchable(t,x){return `<div data-search="${esc(t)}">${x}</div>`}
function check(ok,msg='Проверь поля формы.'){if(!ok)throw Error(msg)}
const join=(xs)=>xs.filter(Boolean).join(' · ');
function record(data,old){
 const now=new Date().toISOString();
 return {...old,...data,id:old?.id||data.id||uid(),createdAt:old?.createdAt||data.createdAt||now,updatedAt:now};
}
function upsert(list,id,data){const i=list.findIndex(x=>x.id===id);list[i<0?list.length:i]=record(data,list[i])}
function commit(message=''){save();close();render();if(message)toast(message)}
function backTo(p){save();go(p)}
function retry(e){alert(e.message||'Ошибка. Проверь данные.')}

