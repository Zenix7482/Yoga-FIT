'use strict';
window.inHome=()=>page==='home';
window.backHome=()=>go('home');
window.dismissPanel=()=>close();
function todayPanel(){
 const t=getDay().tasks||[],steps=getDay().health?.steps;
 return card(`<div class="between"><b>План на день</b>${link('quickAdd','+ Запись')}</div>`+
 (state.prefs.hidden?'':btn('mealIdea',caloriesLeft(),'summaryLeft'))+
 `<div class="two quickTiles">${btn('track',icon('shoe',18)+'<span>'+(tracker?'Идёт запись':num(steps)+' шагов')+'<small>Цель '+num(state.targets.steps)+'</small></span>','soft')}${btn('tasks',icon('list',19)+'<span>Задачи '+t.filter(x=>x.done).length+'/'+t.length+'<small>Таймер фокуса</small></span>','soft')}</div>`+
 t.filter(x=>!x.done).slice(0,3).map(x=>btn('checkTask:'+x.id,'○ '+esc(x.name),'row')).join('')+
 (state.prefs.badges?link('showXp',dayPoints(date)+' XP за день'):''))
}
function habitCalendar(){
 const days=span(plus(date,-364),365);
 return title('Год активности')+card(`<div class="heatGrid">${days.map(d=>{
 const day=getDay(d),points=Number(!!day.health&&Object.values(day.health).some(x=>x!=null&&x!==''))+Number(!!day.food?.length)+Number(!!day.checks?.length)+Number(!!day.session?.done);
 return btn('daydetail:'+d,'','dot'+points,fmt(d)+' · '+points+' разделов')
 }).join('')}</div>`+note('Чем ярче день, тем больше заполненных разделов из четырёх — здоровье, питание, привычки, тренировка. Нажми на дату для просмотра.'))
}
function groupComparison(ds,flag,key,shift=0){
 const yes=[],no=[];
 for(const d of ds){
  const v=flag(d),y=valueAt(plus(d,shift),key);
  if(v!=null&&y!=null&&plus(d,shift)<=date)(v?yes:no).push(y)
 }
 return yes.length>=2&&no.length>=2?num(mean(yes))+' ('+yes.length+' дн.) / '+num(mean(no))+' ('+no.length+' дн.)':'Мало записей в одной из групп'
}
function sleepReport(){
 const ds=span(plus(date,-29),30),a=actual(ds.map(d=>valueAt(d,'sleep'))),g=state.targets.sleep;
 const bed=ds.map(k=>getDay(k).health?.bed).filter(Boolean).map(t=>((+t.slice(0,2)+12)%24)*60+ +t.slice(3)),phase=getDay().phases;
 return title('Сон за 30 дней',link('plot:sleep','График'))+card(
 note('Среднее за ночь · '+num(mean(a))+' ч по '+a.length+' записям. Цель · '+num(g)+' ч.')+
 note('Сумма недостающих до цели часов · '+num(g&&a.length?sum(a.map(x=>Math.max(0,g-x))):null)+'. Дневной сон и пропущенные дни не учитываются. Это арифметическая разница, без оценки состояния здоровья.')+
 note('Разброс времени отхода ко сну · '+(bed.length>=2?(Math.max(...bed)-Math.min(...bed))+' мин':'нужны два времени'))+
 (phase?title('Этапы сна · '+fmt(date))+note(Object.entries(phase).filter(([k])=>phaseNames[k]).map(([k,v])=>phaseNames[k]+' · '+v+' мин').join('<br>')):'')+
 stack(btn('measure:sleep','Записать сон'),btn('presetAlarm:Подготовка ко сну','Напомнить'),btn('meditate','Практика')))
}
function relationships(){
 const ds=rangeDates(),score=(t,k)=>`<p>${t}<small class="block">${k}</small></p>`;
 return title('Сравнение записей')+card(
 score('Сон после дней с кофеином / без него, ч',groupComparison(ds,d=>drinksOn(d).length?caffeine(d)>0:null,'sleep',1))+
 score('Сон после тренировок / в дни отдыха, ч',groupComparison(ds,d=>sessionAt(d)?.done?true:planAt(d)&&!mainType(planAt(d).type)?false:null,'sleep',1))+
 score('Настроение при достижении цели сна / ниже цели',groupComparison(ds,d=>valueAt(d,'sleep')!=null&&state.targets.sleep?valueAt(d,'sleep')>=state.targets.sleep:null,'mood'))+
 score('Настроение в дни с 3+ приёмами пищи / менее 3',groupComparison(ds,d=>valueAt(d,'meals')?valueAt(d,'meals')>=3:null,'mood'))+
 note('Минимум по две записи на группу. Пропуски исключаются. Это наблюдения по твоему дневнику, они не показывают причину.'))
}
function bodyGoal(){
 const k=state.prefs.goalWeight,w=allDates().filter(s=>s<=date&&diff(date,s)<=27&&valueAt(s,'weight')!=null),last=valueAt(w.at(-1)||date,'weight');
 let eta='Для прогноза нужны цель и минимум семь измерений за две недели.';
 if(k&&w.length>=7&&diff(w.at(-1),w[0])>=13){
 const x=w.map(s=>diff(s,w[0])),y=w.map(s=>valueAt(s,'weight')),a=mean(x),b=mean(y);
 const rate=sum(x.map((t,i)=>(t-a)*(y[i]-b)))/sum(x.map(t=>(t-a)**2)),n=(k-last)/rate;
 eta=last===k?'Последняя запись совпадает с целью.':n>0&&n<=730?'При сохранении тренда за последние 28 дней · около '+Math.ceil(n/7)+' нед. с последней записи. Линейная оценка может измениться.':'По текущему тренду срок не определяется.'
 }
 show('Цель по весу',note('Последнее измерение за 28 дней · '+num(last)+' кг')+form('weightGoal',nf('weight','Ориентир, кг',k,1,500)+note('Можно оставить пустым.'))+note(eta)+stack(btn('plot:weight','Динамика'),btn('plot:rolling','Среднее за 7 дней'),btn('presetAlarm:Замеры','Напомнить')))
}
function dailySummary(){
 const d=getDay(),h=d.health||{};
 return title('Самочувствие')+card(stack(btn('measure:well','Настроение и стресс'),btn('entry','Дневник'),btn('breath','Дыхание'))+
 note('Энергия '+num(h.energy)+' / 10 · настроение '+num(h.mood)+' / 10 · стресс '+num(h.stress)+' / 10')+
 stack(btn('symptoms','Симптомы и цикл'),btn('presetAlarm:Лекарства','Лекарства'),btn('presetAlarm:Витамины','Витамины')))
}
function quickAdd(){
 show('Быстрая запись',panels([['meal:new','food','Приём пищи'],['pour:'+glass(),'water','Вода · '+glass()+' мл'],['scan','list','Штрихкод'],['measure:sleep','moon','Сон'],['measure:body','weight','Замеры'],['measure:activity','shoe','Активность и давление'],['measure:well','health','Самочувствие'],['assistant','arrow','Ввести текстом'],['tasks','check','Задачи и фокус'],['habits','clock','Привычки']]))
}
function recap(n){
 const ds=span(plus(date,1-n),n),r=summaryRange(ds),sessions=ds.map(sessionAt).filter(x=>x?.done),checks=sum(ds.map(d=>getDay(d).checks?.length||0));
 show(n===365?'Твой год':'30 дней',card(`<div class="big">${sum(sessions.map(s=>s.minutes))} мин</div><b>${r.done} основных занятий</b>`+note('Йога и мобильность · '+sessions.filter(s=>['yoga','mobility'].includes(s.workout.type)).length+'<br>Привычки · '+checks+' отметок<br>Шагов записано · '+sum(actual(ds.map(d=>valueAt(d,'steps'))))+'<br>Сон · '+num(r.stats.sleep?.avg)+' ч в среднем'))+stack(btn('exportX:'+n,'Excel'),btn('exportP:'+n,'PDF')))
}
function reportRows(n){
 const keys=['minutes','sets','volume','steps','distance','water','sleep','energy','mood','stress',...(state.prefs.hidden?[]:['weight','kcal']),'p','f','c','habits'];
 const ds=span(plus(date,1-n),n);
 return [['Дата',...keys.map(k=>metrics()[k][0]+' ('+metrics()[k][1]+')')],...ds.map(d=>[d,...keys.map(k=>valueAt(d,k)??'')])]
}
function deliverBlob(name,blob){
 if(onDevice())return window.devices.saveFile(name,blob);
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function exportBook(n,kind){
 const data=reportRows(+n);return deliverBlob('YOGA-FIT-'+date+'.'+kind,window.devices[kind](data))
}
function privacy(){
 show('Как используются данные',note('Дневник находится в памяти приложения. Доступ к камере, геолокации и данным здоровья запрашивается для конкретных действий. Сканирование кода выполняется локально. Поиск по коду в Open Food Facts передаёт только код и технические данные соединения.')+
 note('Владельцу телефона доступны локальные записи. Внешний AI и облако по умолчанию отключены. Если подключены, проверь передаваемые данные. Копии содержат маршруты, если ты их сохранил. Открытый JSON не защищён паролем. Права доступа отзываются в настройках ОС.')+
 form('discreet',box('hidden','Скрыть вес и калории на главной, в обзоре питания и сводных файлах',state.prefs.hidden)+note('Ручные формы, подробные графики, история, отчёты AI и копии по-прежнему содержат эти данные.'))+
 (onDevice()?big('lockPrefs','Блокировка приложения'):'')+stack(btn('backup','Сделать копию'),btn('erase','Удалить локально')))
}
act({quickAdd,recap,privacy,bodyGoal,plot:k=>{metric=k;go('chart')},exportX:n=>exportBook(n||period,'xlsx'),exportP:n=>exportBook(n||period,'pdf'),
 symptoms:()=>show('Записи · '+fmt(date),form('symptoms',area('symptoms','Симптомы и самочувствие',getDay().symptoms)+area('cycle','Цикл · по желанию',getDay().cycle))+title('Дни с записями')+allDates().filter(d=>getDay(d).cycle||getDay(d).symptoms).reverse().slice(0,60).map(d=>row('daydetail:'+d,'calendar',fmt(d),join([getDay(d).cycle,getDay(d).symptoms]))).join('')),
 meditate:()=>show('Спокойный вечер',note('Устройся удобно. Заметь точки опоры. На естественном выдохе отпусти напряжение челюсти. Переводи внимание от стоп к голове, возвращайся к спокойному дыханию. Можно остановиться в любой момент.')+big('count:300','Пять минут тишины'))
});
submit({discreet:f=>{state.prefs.hidden=!!f.hidden;commit()},weightGoal:f=>{state.prefs.goalWeight=asNum(f.weight);save();render();bodyGoal()},symptoms:f=>{Object.assign(edit(),f);commit()}});
const oldHealth=views.health,oldChart=views.chart,oldUser=views.user,oldAi=views.ai;
views.health=()=>dateHead()+stack(btn('track','Шагомер и GPS'),btn('healthConnect',onDevice()?healthSource():'Источники'),btn('targets','Цель шагов'),btn('bodyGoal','Цель веса'))+
 dailySummary()+sleepReport()+oldHealth().slice(dateHead().length);
views.chart=()=>oldChart()+stack(btn('recap:30','За месяц'),btn('recap:365','За год'),btn('exportP','PDF'),btn('exportX','Excel'))+relationships()+habitCalendar();
views.user=()=>((missing)=>missing.length?lines(missing.map(k=>row('nav:'+k,k,pages[k])).join('')):'')(['plan','food','chart'].filter(k=>!(state.prefs.nav||['plan','food','chart']).includes(k)))+title('YOGA FIT',link('quickAdd','Быстрая запись'))+panels([['account','user','Аккаунт и облако',cloud()?'Вход и зашифрованные копии':'Локальный режим'],['privacy','shield','Конфиденциальность'],['assistant','arrow',cloud()?'AI-чат и фото':'Быстрые команды'],['tasks','clock','Задачи и фокус'],['track','shoe','Шагомер и GPS'],...(state.prefs.badges?[['showXp','check','Мои задания и XP']]:[])])+oldUser();
views.ai=()=>dateHead()+big('assistant',cloud()?'Открыть AI-чат':'Записать обычным текстом')+oldAi().slice(dateHead().length);
const oldHeader=header;
header=()=>{oldHeader();if(tracker)$('#alerts').insertAdjacentHTML('beforebegin',btn('track','Идёт запись прогулки · открыть','primary wide'))};

const photoDownload=actions.photoSave;
actions.photoSave=async id=>{if(!onDevice())return photoDownload(id);const uri=await readDB('images',id),data=atob(uri.split(',')[1]);await deliverBlob('Photo-'+id+'.jpg',new Blob([Uint8Array.from(data,x=>x.charCodeAt(0))],{type:'image/jpeg'}))};

