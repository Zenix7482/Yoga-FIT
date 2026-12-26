'use strict';
const baseTests=[
 ['Отжимания','раз','Выбери стену или пол и повторяй одинаковый вариант.'],['Приседания','раз','Запомни удобную глубину и темп.'],['Подтягивания','раз','На прочном турнике без боли. Укажи помощь.'],['Планка','с','Запиши время до потери ровной линии корпуса.'],['Ягодичный мост','с','Удерживай таз без прогиба.'],
 ['Наклон вперёд','см','Мягко наклонись. Измерь оставшееся расстояние от пальцев до пола.'],['Голеностоп','см','Коснись коленом стены без отрыва пятки. Запиши расстояние носка от стены и сторону.'],
 ['Глубина приседа','см','Используй устойчивое сиденье. Укажи высоту комфортной опоры.'],['90/90','с','Расслабь ноги. Укажи комфортное время и сторону.'],['Поворот корпуса','из 10','Сидя повернись без движения таза. Оцени свободу движения.'],['Плечи','из 10','Оцени комфорт при обычном движении руки. Не ищи предел.'],
 ['Правая нога','с','Рядом с опорой приподними левую стопу.'],['Левая нога','с','Рядом с опорой приподними правую стопу.'],['Дерево','с','Носок у щиколотки, руки вниз. Зафиксируй время.'],
 ['Ходьба','мин','Иди в разговорном темпе, остановись до утомления.'],['Дистанция','км','Пройди одинаковое время, укажи его в комментарии.'],['Усилие','из 10','Оцени нагрузку после привычной ходьбы.']
];
const testList=()=>[...baseTests,...state.tests];
const metrics=()=>({caffeine:['Кофеин','мг'],sugarDrinks:['Сладкие напитки','мл'],minutes:['Занятия','мин'],sets:['Подходы','шт.'],reps:['Повторения','раз'],seconds:['Время упражнений','с'],volume:['Внешний объём','кг'],...measures,
 bmi:['ИМТ','кг/м²'],rolling:['Средний вес за 7 дней','кг'],ready:['Готовность','из 100'],kcal:['Энергия еды','ккал'],p:['Белки','г'],f:['Жиры','г'],c:['Углеводы','г'],fiber:['Клетчатка','г'],water:['Вода','мл'],habits:['Привычки','шт.'],meals:['Приёмы пищи','шт.'],
 ...Object.fromEntries(testList().map(([n,u],i)=>['test_'+i,['Тест · '+n,u]])),
 ...Object.fromEntries(Object.values(catalog()).flatMap(e=>[['ex_'+e.id,[e.name,e.unit]],['kg_'+e.id,[e.name+' · вес','кг']]]))});
function valueAt(d,k){
 const day=getDay(d),s=day.session,h=day.health||{};
 if(k==='caffeine')return day.drinks?.length?caffeine(d):null;if(k==='sugarDrinks')return day.drinks?.length?sum(day.drinks.filter(x=>x.sweet).map(x=>x.ml)):null;
 if(k==='bmi')return bmi(h.weight,h.height||state.profile.height);
 if(k==='rolling'){const a=actual(span(plus(d,-6),7).map(d=>getDay(d).health?.weight));return a.length===7?mean(a):null}
 if(k==='ready')return readiness(h);
 if(k.startsWith('test_'))return day.scores?.[k.slice(5)]?.v;
 if(k.startsWith('kg_')||k.startsWith('ex_')){
  const a=s?.done?logs(s,k.slice(3)):[];
  if(!a.length)return null;
  if(k.startsWith('kg_')){const v=actual(a.map(x=>x.kg));return v.length?Math.max(...v):null}
  return sum(a.map(amount))
 }
 if(k==='minutes')return s?.done?s.minutes:null;
 if(['volume','sets','reps','seconds'].includes(k))return s?.done?summary(s)[k]:null;
 if(k==='habits')return day.checks?.length;
 if(k==='water')return day.water;
 if(k==='meals')return day.food?.length?new Set(day.food.map(x=>x.meal)).size:null;
 if(Object.hasOwn(macros,k))return day.food?.length?totals(d)[k]:null;
 return h[k]
}
const rangeDates=()=>span(plus(date,1-period),period);
function rangeUI(){
 return stack(...[7,14,30,90,183,365].map((n,i)=>btn('period:'+n,['7 д','14 д','30 д','90 д','6 мес','Год'][i],period===n?'filled':'soft')),btn('dates',icon('calendar',18),'soft','Свой период'))+note(fmt(rangeDates()[0])+' — '+fmt(date))
}
function summaryRange(dates){
 const planned=dates.filter(d=>planAt(d)&&mainType(planAt(d).type));
 const done=dates.filter(d=>mainSession(sessionAt(d)));
 const completed=planned.filter(d=>mainSession(sessionAt(d))).length;
 const stats={};
 for(const k of [...Object.keys(measures),...macroKeys,'meals','water','habits','minutes','volume','ready','sets','reps',...testList().map((_,i)=>'test_'+i)]){
  const vs=actual(dates.map(d=>valueAt(d,k)));
  if(vs.length)stats[k]={avg:round(mean(vs)),n:vs.length,delta:vs.length>1?round(vs.at(-1)-vs[0]):null}
 }
 return {from:dates[0],to:dates.at(-1),week:Math.floor(indexAt(dates.at(-1))/7)+1,planned:planned.length,done:done.length,completed,rate:percent(completed,planned.length),stats}
}
function chartFor(k,dates){
 const [name,unit]=metrics()[k],vs=dates.map(d=>valueAt(d,k)),nums=actual(vs),prev=actual(prevSpan(dates).map(d=>valueAt(d,k)));
 const min=Math.min(...nums,0),max=Math.max(...nums,1);
 return card(`<div class="between"><b>${esc(name)}</b><small>${nums.length} из ${dates.length}</small></div>`+
 (nums.length?`<div class="big">${num(nums.at(-1))} <small>${esc(unit)}</small></div>`+
 note('Изменение за период · '+(nums.length>1?trend(nums.at(-1),nums[0]):'—'))+
 `<div class="plot" style="gap:${Math.min(5,65/dates.length)}px">${vs.map((v,i)=>btn('daydetail:'+dates[i],`<span style="height:${v==null?0:Math.max(3,100*(v-min)/(max-min))}%"></span>`,'bar',fmt(dates[i])+' '+num(v))).join('')}</div><div class="between"><small>${fmt(dates[0])}</small><small>${fmt(dates.at(-1))}</small></div>`+
 note(`Среднее ${num(mean(nums))} · предыдущие ${dates.length} дн. ${num(mean(prev))} · разница ${trend(mean(nums),mean(prev))}`)+
 `<details><summary>По дням</summary>${dates.filter((d,i)=>vs[i]!=null).reverse().map(d=>row('daydetail:'+d,'calendar',fmt(d),num(valueAt(d,k))+' '+unit)).join('')}</details>`:empty('За выбранное время записей нет. Пропуски не считаются нулями.')))
}
views.chart=()=>{
 const r=summaryRange(rangeDates());
 return dateHead()+rangeUI()+card(`<div class="between"><div><h2>${r.done} занятий</h2>${note('По плану · '+r.completed+' из '+r.planned)}</div>${ring(r.rate,r.rate==null?'—':r.rate+'%')}</div>`+link('weekly','Итоги недели'))+
 select('metric','Показатель',Object.fromEntries(Object.entries(metrics()).map(([k,v])=>[k,v[0]])),metric)+chartFor(metric,rangeDates())+
 panels([['nav:map','health','Карта мышц'],['nav:tests','plan','Тесты формы'],['records','chart','Личные рекорды'],['nav:ai','arrow','AI Center'],['nav:gallery','user','Фотографии']])
};
changes.metric=x=>{metric=x.value;render()};
views.tests=()=>dateHead()+note('Дни 1, 15 и 30. Остановись с запасом сил, избегай боли. Повторяй в одинаковых условиях.')+big('customTest','Добавить тест')+lines(testList().map(([name,u],i)=>{
 const vs=actual(allDates().map(d=>valueAt(d,'test_'+i)));
 return row('test:'+i,'chart',name,'Старт '+num(vs[0])+' · сейчас '+num(vs.at(-1))+' '+u)
}).join(''));
function test(i){
 const [name,u,cue]=testList()[i],v=getDay().scores?.[i];
 show(name,note(esc(cue))+form('test:'+i,nf('v',fmt(date)+' · '+esc(u),v?.v,0,u==='из 10'?10:100000)+tx('note','Комментарий',v?.note))+
 chartFor('test_'+i,span(plus(date,-29),30))+allDates().reverse().filter(d=>getDay(d).scores?.[i]).map(d=>row('testAt:'+i+':'+d,'edit',d,num(getDay(d).scores[i].v)+' '+getDay(d).scores[i].note)).join(''))
}
act({test,testAt:(i,d)=>{date=d;render();test(i)},customTest:()=>show('Свой тест',form('customTest',tx('name','Название','',true)+tx('unit','Единица','',true,20)+area('cue','Инструкция'))),
 period:i=>{period=+i;render()},daydetail:d=>{date=d;go('home')},
 dates:()=>show('Свой период',form('dates',dateInput('start','С',rangeDates()[0])+dateInput('end','По',date))),
 records:()=>show('Лучший подход',Object.values(catalog()).map(e=>{
 const a=records(e.id,today());if(!a.length)return '';
 const b=a.reduce((p,x)=>x.best>p.best?x:p),kg=Math.max(...a.map(r=>r.kg));
 return row('exercise:'+e.id,'chart',e.name,`${b.best} ${e.unit} · ${b.date}${kg?' · макс. вес '+kg+' кг':''}`)
 }).join('')||empty('Результаты появятся после завершения подходов.'))});
submit({dates:f=>{const n=diff(f.end,f.start)+1;check(n>0&&n<=1096,'Выбери от 1 до 1096 дней');date=f.end;period=n;close();render()},
 customTest:f=>{state.tests.push([f.name,f.unit,f.cue]);commit()},
 test:(f,i)=>{const a=edit().scores??={};if(f.v)a[i]=record({v:+f.v,note:f.note},a[i]);else delete a[i];commit()}
});

let mapMode='sets';
function groupInfo(i,ds=rangeDates()){
 const relevant=w=>(w?.items||[]).filter(it=>ex(it.id).group.includes(i));
 const planned=ds.flatMap(d=>relevant(planAt(d)));
 const rows=ds.flatMap(d=>{
 const s=sessionAt(d),a=s?.done?logs(s).filter(x=>ex(x.move).group.includes(i)):[];
 return a.length?[{d,n:a.length,kg:volume(a)}]:[]
 });
 const pain=actual(ds.map(d=>getDay(d).painMap?.[i]));
 const fact=sum(rows.map(x=>x.n)),plan=sum(planned.map(x=>x.sets));
 const val=({plan,fact:sum(rows.map(r=>r.kg)),freq:rows.length,sets:fact,pain:pain.length?Math.max(...pain):null,priority:state.profile.priority?.includes(muscles[i])?1:null})[mapMode];
 const color=pain.some(x=>x>0)?'#e76a6a':!val?'#727977':plan&&fact>plan?'#e8ad56':val<4?'#b5f36c':'#319a83';
 return {planned,rows,fact,plan,val,color}
}
const mapModes={plan:'План, подходы',fact:'Внешняя нагрузка, кг',freq:'Частота, дней',sets:'Выполненные подходы',pain:'Болезненность',priority:'Приоритет'};
function bodySvg(back,data){
 const shape=(i,d)=>`<path tabindex="0" role="button" aria-label="${muscles[i]}" data-a="muscle:${i}" fill="${data[i].color}" stroke="var(--layer)" stroke-width="1.1" d="${d}"/>`;
 const half=back?[[4,'M70 39L62 36 44 49 69 65Z'],[3,'M49 46Q32 47 30 65L46 61Z'],[6,'M68 65L49 50 50 72 68 78Z'],[5,'M49 70L63 78 63 108 53 99Z'],[7,'M63 77H70V117L60 111Z'],[9,'M31 65L44 62 37 93 26 94Z'],[13,'M50 114Q72 108 70 138L52 145Q42 137 50 114Z'],[15,'M49 143L69 140 65 192 53 190Z'],[17,'M52 193L65 194Q69 216 55 232Q47 215 52 193Z']]:
 [[0,'M69 52Q55 43 45 60L48 74Q57 81 69 74Z'],[1,'M44 48L55 47 43 66 36 60Z'],[2,'M45 47Q28 47 29 69L37 61Z'],[8,'M33 64L43 66Q45 87 30 93L26 90Z'],[11,'M61 79H70V116L61 110Z'],[12,'M49 76L60 79 58 112 51 109Z'],[14,'M49 120L61 130 60 191 49 189Q43 150 49 120Z'],[16,'M62 126L70 133 65 178 61 188Z']];
 half.push([10,'M26 94L37 95 21 128 15 126Z']);
 const side=half.map(([i,d])=>shape(i,d)).join('');
 return `<svg viewBox="0 0 140 256" width="48%" class="anatomy"><g fill="var(--soft)"><ellipse cx="70" cy="21" rx="14" ry="18"/><path d="M62 31L60 42 39 51 51 105 45 145 54 238 44 248 63 248 70 155 77 248 96 248 86 238 95 145 89 105 101 51 80 42 78 31Z"/></g>${side}<g transform="translate(140 0) scale(-1 1)">${side}</g></svg>`
}
views.map=()=>{
 const a=muscles.map((_,i)=>groupInfo(i));
 return dateHead()+rangeUI()+select('mapMode','Режим',mapModes,mapMode)+card(bodySvg(false,a)+bodySvg(true,a)+note('Схематично. Серый — нет нагрузки или данных, зелёный — объём, жёлтый — сверх плана, красный — отмечена боль. Это не оценка восстановления.'))+
 lines(muscles.map((m,i)=>row('muscle:'+i,'health',m,num(a[i].val),`<i style="width:16px;height:16px;background:${a[i].color}"></i>`)).join(''))
};
changes.mapMode=el=>{mapMode=el.value;render()};
actions.muscle=i=>{
 const a=groupInfo(+i);
 show(muscles[i],note(`За период · ${a.rows.length} дн. · ${a.fact} из ${a.plan} подходов. Последняя запись · ${a.rows.at(-1)?.d||'—'}`)+
 form('muscle:'+i,nf('pain',fmt(date)+' · локальная боль 0–10',getDay().painMap?.[i],0,10,1))+
 title('По дням')+(a.rows.map(x=>row('train:'+x.d,'chart',x.d,x.n+' подходов · '+num(x.kg)+' кг')).join('')||empty('Нет записей'))+title('В плане')+empty([...new Set(a.planned.map(x=>ex(x.id).name))].join(', ')||'Нет')+
 title('Упражнения')+Object.values(catalog()).filter(e=>e.group.includes(+i)).map(e=>row('exercise:'+e.id,'plan',e.name)).join(''))
};
forms.muscle=(f,i)=>{const p=edit().painMap??={};if(f.pain)p[i]=+f.pain;else delete p[i];commit()};
