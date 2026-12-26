'use strict';
// A separate drink log allows corrections without erasing water recorded in version 2.
const drinksOn=(d=date)=>getDay(d).drinks||[];
const caffeine=(d=date)=>sum(drinksOn(d).map(x=>x.caf));
const fluidGoal=(d=date)=>state.targets.water?state.targets.water+(mainSession(sessionAt(d))?state.prefs.extraMl||0:0):null;
const glass=()=>state.prefs.glass||250;
const bottle=()=>state.prefs.bottle||500;
const remaining=(d=date)=>state.targets.kcal?round(state.targets.kcal-totals(d).kcal):null;
function caloriesLeft(){
 const left=remaining();
 return left==null?'Укажи цель по энергии':(left<0?'Сверх ориентира ':'Осталось ')+num(Math.abs(left))+' ккал'
}
function hydrationCard(){
 const ml=getDay().water||0,goal=fluidGoal(),pct=percent(ml,goal);
 return card(`<div class="flex"><div class="bottle"><i style="height:${Math.min(100,pct||0)}%"></i></div><div class="grow">${link('water','Напитки')}<b class="block">${waterText(ml)} ${goal?'из '+waterText(goal):''}</b><small>${pct==null?'Без цели':num(pct)+'%'} · кофеин ${num(caffeine())} мг</small></div>${btn('pour:'+glass(),'+'+glass()+' мл','primary')}</div>`)
}
function pour(ml,kind='Вода',caf=0,sweet=false,time=new Date().toTimeString().slice(0,5)){
 const d=edit(),total=(d.water||0)+ml;
 check(total<=30000&&ml>0&&ml<=5000,'Проверь объём');
 (d.drinks??=[]).push(record({ml,kind,caf,sweet,time}));d.water=total;commit('Добавлено '+ml+' мл')
}
function waterPanel(){
 const drinks=drinksOn(),g=fluidGoal(),ml=getDay().water||0;
 const avgs=[7,30].map(n=>{const a=actual(span(plus(date,1-n),n).map(d=>getDay(d).water));return n+' дн. · '+num(mean(a))+' мл ('+a.length+' записей)'}).join('<br>');
 show('Напитки · '+fmt(date),title(waterText(ml)+' / '+(g?waterText(g):'—'),link('drinkPrefs','Настроить'))+
 stack(btn('pour:'+glass(),'Стакан +'+glass()),btn('pour:'+bottle(),'Бутылка +'+bottle()),btn('presetAlarm:Вода','Напомнить'))+
 form('beverage',select('kind','Напиток',opts(['Вода','Кофе','Чай','Сок','Газировка','Другое']),'Вода')+
 `<div class="two">${nf('ml','Объём, мл',glass(),1,5000,1,true)}${nf('caf','Кофеин, мг',0,0,2000,1,true)}</div>`+field('time','Время',new Date().toTimeString().slice(0,5),'time','required')+box('sweet','Сладкий напиток')+note('Кофеин по этикетке. Записывай КБЖУ напитков отдельно в питание.'),'Добавить')+
 title('История за день')+drinks.map(x=>row('removeDrink:'+x.id,'close',x.kind+' · '+x.ml+' мл',x.time+' · '+x.caf+' мг'+(x.sweet?' · сладкий':''))).join('')+
 note('Кофеин '+num(caffeine())+' мг · сладкие напитки '+sum(drinks.filter(x=>x.sweet).map(x=>x.ml))+' мл')+note(avgs)+link('plot:water','Динамика воды')+
 form('water',nf('water','Общий объём, мл',ml,0,30000,1,true)+note('Ручной итог не может быть меньше суммы напитков.'),'Исправить итог'))
}
function foodTools(){
 const t=totals(),g=state.targets;
 return stack(btn('scan',icon('food',17)+'Штрихкод'),btn('mealIdea','Что съесть'),btn('fast','Интервал'),btn('calorieGoal','Расчёт нормы'),btn('copyDay','Весь вчерашний день'),cloud()?btn('assistant:food','Фото еды'):btn('assistant','Запись текстом'))+
 (getDay().food?.length?note(['p','f','c','fiber'].filter(k=>g[k]&&t[k]!=null).map(k=>macros[k]+' · '+num(percent(t[k],g[k]))+'%').join(' / ')):'')
}
function suggestDishes(){
 const left=remaining(),food=totals(),p=state.targets.p;
 const a=state.recipes.map(r=>({r,x:recipeData(r).per})).filter(({x})=>x.kcal>0&&x.kcal<=left)
 .sort((a,b)=>Math.abs(left-a.x.kcal)+Math.max(0,(p||0)-food.p-a.x.p)*4-Math.abs(left-b.x.kcal)-Math.max(0,(p||0)-food.p-b.x.p)*4);
 show('Блюда на сегодня',note(caloriesLeft()+' · одна порция блюда')+(a.map(({r,x})=>row('recipe:'+r.id,'food',r.name,portionText(x))).join('')||note('Нет полной порции в пределах остатка. В рецепте можно изменить порцию.'))+big('foodTab:recipes','Все блюда'))
}
function kcalEstimate(p){
 const b=bmr(p);return b&&p.factor?Math.round(b*p.factor):null
}
function calorieGoal(){
 const p=state.profile,weight=valueAt(date,'weight')||p.weight;
 show('Расчёт энергии',form('kcalEstimate',note('Миффлин — Сан Жеор для взрослых. Приблизительный расход с учётом обычной активности. Калории тренировки повторно не добавляются.')+
 select('sex','Формула',{'':'Выбери вариант',m:'Мужская',f:'Женская'},p.sex)+
 `<div class="two">${nf('age','Возраст',p.age,18,120,1,true)}${nf('weight','Вес, кг',weight,1,500,'any',true)}${nf('height','Рост, см',p.height,50,260,'any',true)}${nf('factor','Активность',p.factor,1,2.5,'any',true)}</div>`+note('Примеры коэффициентов для расчёта · 1,2 при малой активности, 1,375 при лёгкой, 1,55 при умеренной. Выбирай по реальному режиму.'),'Рассчитать'))
}
function fast(){
 const x=state.fasting||{goal:12,history:[]};
 show('Интервал между едой',note('Необязательный таймер. Прекращай по самочувствию. Наград за длительные интервалы нет.')+
 (x.since?title('Прошло <span id="fastTime"></span>')+note('Выбранный интервал '+num(x.goal)+' ч')+big('endFast','Закончить сейчас'):
 form('startFast',nf('goal','Интервал, ч',x.goal,1,24,.5,true),'Запустить'))+
 title('История')+x.history.slice(-14).reverse().map(v=>note(new Date(v.begin).toLocaleDateString('ru')+' · '+clock(Math.floor((v.end-v.begin)/1000)))).join(''));
 updateFast()
}
function updateFast(){const v=$('#fastTime');if(v&&state.fasting?.since)v.textContent=clock(Math.max(0,Math.floor((Date.now()-state.fasting.since)/1000)))}
setInterval(updateFast,1000);
function validCode(code){
 if(!/^(?:\d{8}|\d{12,14})$/.test(code))return false;
 return sum([...code].reverse().map((n,i)=>+n*(i%2?3:1)))%10===0
}
let reading;
function stopReading(){reading?.stop();reading=null}
modal.addEventListener('close',stopReading);
function scan(){
 stopReading();
 show('Штрихкод',note('Сканирование работает на устройстве. Камера нужна только для считывания. Можно ввести цифры вручную.')+
 '<video muted playsinline id="scanner" hidden></video>'+big('camera','Включить камеру')+
 form('lookup',field('barcode','EAN, UPC или GTIN','','text','inputmode="numeric" required maxlength="14"'),'Найти'))
}
async function camera(){
 const v=$('#scanner');check(v&&window.devices&&navigator.mediaDevices,'Камера недоступна. Введи цифры вручную.');
 stopReading();v.hidden=false;
 try{
 const reader=window.devices.scanner();
 const control=await reader.decodeFromConstraints({video:{facingMode:{ideal:'environment'}},audio:false},v,(res,err,ctrl)=>{
  if(res&&validCode(res.getText())&&v.isConnected){ctrl.stop();lookup(res.getText())}
 });
 if(!v.isConnected)control.stop();else reading=control
 }catch{v.hidden=true;throw Error('Камера недоступна. Разреши доступ или введи штрихкод вручную.')}
}
function lookup(code){
 check(validCode(code),'Некорректный штрихкод. Проверь длину и последнюю цифру.');
 stopReading();
 const x=state.foods.find(x=>x.barcode===code);
 if(x)return actions.fromFood(x.id);
 show('Новый продукт',note(code+' · нет в локальной базе')+big('manualCode:'+code,'Ввести с этикетки')+note('При онлайн-поиске код будет передан в Open Food Facts. Проверь значения перед сохранением.')+btn('openFood:'+code,'Искать в Open Food Facts','soft wide gap'))
}
async function openFood(code){
 check(validCode(code));toast('Поиск в базе…');
 let p;
 try{const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name_ru,product_name,brands,nutriments',{referrerPolicy:'no-referrer',credentials:'omit'});
 p=(await r.json()).product}catch{}
 if(!p)return toast('Нет ответа или продукт не найден. Введи вручную.');
 const n=p.nutriments||{},x={barcode:code,name:(p.product_name_ru||p.product_name||'').slice(0,80),brand:(p.brands||'').slice(0,100),source:'Open Food Facts · ODbL',category:'Свои'};
 for(const [k,v] of Object.entries({kcal:'energy-kcal',p:'proteins',f:'fat',c:'carbohydrates',fiber:'fiber',sugar:'sugars'}))if(Number.isFinite(n[v+'_100g']))x[k]=n[v+'_100g'];
 if(modal.open)product('',x)
}
act({water:waterPanel,pour:v=>pour(+v),drink:()=>pour(glass()),removeDrink:id=>{
 const d=edit(),x=d.drinks.find(v=>v.id===id);if(!confirmDelete('напиток'))return;
 d.water=Math.max(0,d.water-x.ml);d.drinks=d.drinks.filter(v=>v.id!==id);commit()
},drinkPrefs:()=>show('Цель по напиткам',form('drinkPrefs',nf('glass','Стакан, мл',glass(),1,3000,1,true)+nf('bottle','Бутылка, мл',bottle(),1,3000,1,true)+
 nf('n','Стаканов в день',round((state.targets.water||1750)/glass()),.1,50,'any',true)+nf('extra','Дополнительно в день тренировки, мл',state.prefs.extraMl||0,0,3000,1,true)+note('Личная цель = стаканы × объём + выбранная прибавка после основного занятия. Учитывается весь объём напитков. Это ориентир для дневника.'))),
 mealIdea:suggestDishes,copyDay:()=>{
  const rows=getDay(plus(date,-1)).food;check(rows?.length,'За вчера нет еды');
  if(confirm('Добавить '+rows.length+' записей ко всем приёмам пищи?')){(edit().food??=[]).push(...rows.map(x=>record({...x,id:uid(),createdAt:null})));commit()}
 },calorieGoal,fast,endFast:()=>{const x=state.fasting;x.history.push({begin:x.since,end:Date.now()});x.since=null;commit('Интервал сохранён')},
 scan,camera,manualCode:code=>product('',{barcode:code}),openFood,
 favfoods:()=>show('Избранное',state.foods.filter(f=>isStar(f.id)).map(f=>row('fromFood:'+f.id,'food',f.name)).join('')||note('Отметь звёздочкой продукт из базы.'))
});
submit({beverage:f=>pour(+f.ml,f.kind,+f.caf,!!f.sweet,f.time),water:f=>{check(+f.water>=sum(drinksOn().map(x=>x.ml)),'Исправь или удали записи напитков');edit().water=+f.water;commit()},
 drinkPrefs:f=>{const base=Math.round(+f.glass*+f.n);check(base>=1&&base+ +f.extra<=30000,'Проверь объём');Object.assign(state.prefs,{glass:+f.glass,bottle:+f.bottle,extraMl:+f.extra});state.targets.water=base;commit('Цель обновлена')},
 startFast:f=>{state.fasting={goal:+f.goal,since:Date.now(),history:state.fasting?.history||[]};save();fast()},
 lookup:f=>lookup(f.barcode.trim()),kcalEstimate:f=>{
 check(f.sex,'Для формулы выбери пол');
 const p={sex:f.sex,age:+f.age,weight:+f.weight,height:+f.height,factor:+f.factor};
 const result=kcalEstimate(p);
 show('Расчёт · '+result+' ккал',note('Базовый обмен '+num(bmr(p))+' ккал. При подтверждении обновятся формула, возраст, рост, коэффициент и цель. Стартовый вес останется в брифинге. Цели БЖУ задаются отдельно.')+
 form('acceptGoal',nf('kcal','Моя цель, ккал',result,1,20000,1,true)+['sex','age','height','factor'].map(k=>`<input type="hidden" name="${k}" value="${p[k]}">`).join(''),'Применить'))
 },acceptGoal:f=>{Object.assign(state.profile,{sex:f.sex,age:+f.age,height:+f.height,factor:+f.factor});state.targets.kcal=+f.kcal;commit()}
});
