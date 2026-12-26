'use strict';
const brief=[
 ['Основные сведения',['name','Имя'],['age','Возраст',1,120],['height','Рост, см',50,260],['weight','Стартовый вес, кг',1,500],['sex','Формула BMR',{'':'Не рассчитывать',m:'Мужская',f:'Женская'}]],
 ['Подготовка',['fitness','Физическая форма'],['activity','Текущая активность'],['baseline','Исторические результаты со слов пользователя','area']],
 ['Цели',['goals','Главные цели','area'],['priority','Приоритетные мышцы',muscles],['priorityGoal','Цель № 1']],
 ['Состояние тела',['context','Здоровье и ограничения','area'],['stiff','Скованность'],['posture','Осанка'],['flex','Гибкость']],
 ['Опыт',['sports','Спортивный опыт','area'],['study','Занятость'],['sitting','Сидя в день']],
 ['График',['weekly','Основных занятий в неделю',1,7],['duration','Длительность'],['schedule','Расписание'],['intensity','Интенсивность',1,10],['directions','Направления',Object.values(types)]],
 ['Условия',['places','Где занимаешься',['Дом','Улица','Зал']],['gear','Оборудование'],['extras','Короткие практики']],
 ['Питание',['nutrition','Цели питания','area'],['diet','Текущий режим'],['preferences','Продукты, ограничения и бюджет','area'],['factor','Коэффициент активности для TDEE',1,2.5]],
 ['Сон',['sleep','Обычный сон'],['targetSleep','Желаемый режим']],
 ['Восстановление',['symptoms','Самочувствие','area'],['recovery','Что помогает восстанавливаться']],
 ['Интерфейс',['theme','Тема',{dark:'Тёмная',light:'Светлая',auto:'Системная'}],['mode','Интерфейс',{simple:'Simple',pro:'Pro'}]],
 ['Аналитика',['reports','Регулярность обзора'],['cycle','Первый цикл, дней',1,366],['comment','Что ещё учитывать','area']]
];
const qFields=brief.flatMap(b=>b.slice(1));
let step=0;
function welcome(){
 show('Твой первый цикл',`<div class="welcome"><b>YOGA FIT</b><h1>30 дней движения</h1><p>Сила · йога · мобильность</p></div>`+
 note('Начни с готовой программы или загрузи личный JSON. Сохраняем на устройстве. Для переноса понадобится резервная копия. После загрузки профиля ответы можно проверить и изменить.')+
 filePicker('import')+big('accept','Начать с готовым планом')+btn('brief:0','Пройти брифинг','soft wide gap')+note('День 1 — сегодня. В плане можно выбрать другую дату.'))
}
function briefForm(i=0){
 step=+i;const [name,...fs]=brief[step],p=state.profile;
 const filled=qFields.filter(([k])=>String(p[k]??'').length).length;
 show(name,`<small>Раздел ${step+1} / 12 · Заполнено ${filled} из ${qFields.length}</small><progress max="${qFields.length}" value="${filled}"></progress>`+
 form('brief',fs.map(([k,l,t,max])=>{
  const v=p[k]??state.prefs[k];
  if(Array.isArray(t))return title(l)+`<div class="two">${t.map((s,j)=>box(k+j,s,v?.includes(s))).join('')}</div>`;
  if(typeof t==='object')return `<fieldset><legend>${l}</legend>${Object.entries(t).map(([id,title])=>`<label class="inline"><input type="radio" name="${k}" value="${id}" ${id===(v||'')?'checked':''}>${title}</label>`).join('')}</fieldset>`;
  if(t==='area')return area(k,l,v);
  if(k==='intensity')return field(k,l+' · '+(v??'выбери балл'),v??5,'range','min="1" max="10"');
  return t?nf(k,l,v,t,max,['age','cycle','weekly'].includes(k)?1:'any'):tx(k,l,v,false,500)
 }).join('')+stack(step?btn('brief:'+(step-1),'Назад'):'',btn('accept','Завершить сейчас')),step===11?'Готово':'Далее'))
}
function syncBrief(el){
 const f=values();
 for(const [k,,t] of brief[step].slice(1)){
  if(k==='intensity'&&el?.name!==k)continue;
  const v=Array.isArray(t)?t.filter((x,i)=>f[k+i]):typeof t==='number'?asNum(f[k]):f[k]??'';
  if(k==='theme'||k==='mode')state.prefs[k]=v;
  state.profile[k]=v;
 }
 if(el?.type==='range')el.parentElement.firstChild.textContent='Интенсивность · '+el.value;
 save()
}
function finishBrief(){
 state.started=true;
 if(!state.initial&&Object.keys(state.profile).length)state.initial=clone(state.profile);
 commit()
}
function profile(){
 const p=state.profile,b=bmr(p);
 show('Брифинг',filePicker('import')+big('brief:0','Изменить ответы')+stack(btn('out:user_profile','JSON'),btn('briefTxt','Текст'))+
 note('Сначала исходные ответы, затем изменения. Силовые показатели из анкеты не входят в личные рекорды.')+
 brief.map(([l,...fs],i)=>row('brief:'+i,'edit',l,fs.map(([k,label])=>{
  const v=state.initial?.[k],now=p[k];
  return now!=null||v!=null?label+' · '+(v!=null&&String(v)!==String(now)?v+' → ':'')+(now||'—'):''
 }).filter(Boolean).join(' / ')||'Заполнить')).join('')+
 title('Расчёты по профилю')+note('ИМТ '+num(bmi(p.weight,p.height))+' · BMR '+num(b)+' · TDEE '+num(b&&p.factor?b*p.factor:null)+' ккал. Оценки по стартовым данным. Укажи пол и коэффициент активности для расчёта расхода. ИМТ не измеряет процент жира.'))
}
act({accept:finishBrief,profile,brief:briefForm,briefTxt:()=>download('profile',qFields.map(([k,l])=>l+' — '+(state.profile[k]??'—')).join('\n'))});
submit({brief:()=>{syncBrief();if(step===11)finishBrief();else briefForm(step+1)}});
const scale=l=>[l,'из 10',0,10,1];
const measures={sleep:['Сон','ч',0,24],quality:scale('Качество сна'),energy:scale('Энергия'),fatigue:scale('Усталость'),stress:scale('Стресс'),soreness:scale('Боль в мышцах'),pain:scale('Боль в суставах'),mobility:scale('Подвижность'),desire:scale('Желание заниматься'),time:['Свободное время','мин',1,1440,1],well:scale('Самочувствие'),mood:scale('Настроение'),stiff:scale('Скованность'),posture:scale('Осанка'),flexibility:scale('Гибкость'),
 weight:['Вес','кг',1,500],height:['Рост','см',50,260],fat:['Жир','%',0,100],muscle:['Мышечная масса','кг',0,500],
 ...Object.fromEntries(Object.entries({waist:'Талия',chest:'Грудь',abdomen:'Живот',hips:'Таз',thigh:'Бедро',arm:'Бицепс',forearm:'Предплечье',neck:'Шея',calf:'Голень'}).map(([k,l])=>[k,[l,'см',1,350]])),
 steps:['Шаги','шаг.',0,250000,1],distance:['Ходьба','км',0,500],running:['Бег','км',0,500],active:['Активность','мин',0,1440],pulse:['Пульс в покое','уд/мин',1,300,1],heart:['Пульс','уд/мин',1,300,1],
 floors:['Этажи','эт.',0,9999,1],hrv:['ВСР','мс',0,3000],spo2:['SpO₂','%',0,100],sys:['Верхнее АД','мм рт. ст.',1,400],dia:['Нижнее АД','мм рт. ст.',1,300],sedentary:['Без движения','мин',0,1440],screen:['У экрана','мин',0,1440],nap:['Дневной сон','мин',0,1440],morning:scale('Бодрость утром')};
const groups={ready:['Перед тренировкой',Object.keys(measures).slice(0,11)],sleep:['Сон',['sleep','quality','nap','morning']],well:['Самочувствие',Object.keys(measures).slice(2,15)],body:['Замеры тела',Object.keys(measures).slice(15,28)],activity:['Активность',Object.keys(measures).slice(28,-2)]};
function measure(k,after=''){
 const [l,ks]=groups[k],h=getDay().health||{};
 show(l,form('measure:'+k+':'+after,note(fmt(date)+' · Оцени ощущения от 0 до 10. У боли 0 означает отсутствие. Оставь пустым неизвестное значение.')+
 (k==='sleep'?`<div class="two">${field('bed','Лёг',h.bed,'time')}${field('wake','Проснулся',h.wake,'time')}</div>`+note('Разница времени подставится в часы сна. Учти пробуждения вручную.'):'')+
 `<div class="two">${ks.map(m=>{const [l,u,a,b,st]=measures[m];return nf(m,l+', '+(u==='из 10'?'0–10':u),h[m],a,b,st)}).join('')}</div>`+
 (ks.includes('pain')?select('ill','Симптомы заболевания',{'':'Нет данных',no:'Нет',yes:'Есть'},h.ill==null?'':h.ill?'yes':'no')+tx('painNote','Где и когда болит',h.painNote):''),after?'Показать режимы':'Сохранить'))
}
changes.bed=changes.wake=()=>{
 const f=values(),minutes=s=>+s.slice(0,2)*60 + +s.slice(3);
 if(f.bed&&f.wake)$('[name=sleep]').value=round(((minutes(f.wake)-minutes(f.bed)+1440)%1440)/60)
};
submit({measure:(f,k,after)=>{
 const h=edit().health??={};
 for(const m of groups[k][1])if(f[m]==='')delete h[m];else h[m]=+f[m];
 if('bed'in f){Object.assign(h,{bed:f.bed,wake:f.wake});if(f.sleep==='')delete edit().phases}
 if('ill'in f)Object.assign(h,{ill:f.ill?f.ill==='yes':null,painNote:f.painNote});
 commit();if(after)pickMode()
}});
act({measure});
function readinessCard(){
 const r=advise(date);
 return btn('measure:ready',ring(r.score,num(r.score))+`<span class="grow">Готовность · ${r.score==null?'Заполнить':modes[r.mode]}<small>${esc(r.reason)}</small></span>${icon('right',16)}`,'card row gap')
}
views.health=()=>dateHead()+week()+readinessCard()+note('Условная шкала 0–100. Высокий балл не отменяет боль и другие ограничения.')+
 panels([['nav:tests','plan','Тесты формы'],['nav:gallery','user','Фото прогресса'],['nav:map','health','Карта мышц и боль']])+
 Object.entries(groups).slice(1).map(([k,[name,ks]])=>title(name,ib('measure:'+k,'edit','Изменить'))+btn('measure:'+k,ks.map(m=>`<span><small>${measures[m][0]}</small><b>${num(getDay().health?.[m])} <small>${measures[m][1]}</small></b></span>`).join(''),'card metrics')).join('')+tip()+note(urgent);
