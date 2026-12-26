'use strict';
const meals=['Завтрак','Обед','Ужин','Перекус'];
const macros={kcal:'Калории',p:'Белки',f:'Жиры',c:'Углеводы',fiber:'Клетчатка'};
const goals={...macros,water:'Вода, мл',sleep:'Сон, ч',steps:'Шаги',meals:'Приёмы пищи'};
const macroKeys=Object.keys(macros);
function calculate(items){
 return Object.fromEntries(macroKeys.map(k=>[k,items.some(a=>a[k]==null)?null:sum(items.map(a=>a[k]*a.grams/100))]))
}
const totals=(s=date)=>calculate(getDay(s).food||[]);
const categories='Мясо Птица Рыба Яйца Молочные Крупы Макароны Овощи Фрукты Бобовые Орехи Хлеб Масла Напитки Соусы Блюда Свои'.split(' ');
function seedFoods(){
 return [
 ['Овсяные хлопья',5,379,13,6.5,68,10],['Молоко 2,5%',4,52,3,2.5,4.7,0],['Банан',8,89,1.1,.3,23,2.6],['Яйцо',3,143,12.6,9.5,.7,0],
 ['Гречка',5,343,13,3.4,72,10],['Свинина постная',0,145,21,6,0,0],['Овощная смесь',7,35,1.5,.2,7,2],['Масло растительное',12,884,0,100,0,0],
 ['Творог 5%',4,121,16,5,3,0],['Яблоко',8,52,.3,.2,14,2.4],['Картофель',7,77,2,.1,17,2.1],['Куриная грудка',1,120,23,2.6,0,0],
 ['Хлеб',11,250,8,3,47,3],['Рис',5,365,7,.7,80,1.3],['Кефир',4,53,3,2.5,4,0],['Макароны',6,371,13,1.5,75,3.2],
 ['Фасоль',9,333,24,1,60,25],['Рыба белая',2,82,18,.7,0,0],['Чечевица',9,352,25,1,63,11],['Грецкий орех',10,654,15,65,14,7],
 ['Чай без сахара',13,1,0,0,.3,0],['Томатная паста',14,82,4,.5,19,4]
 ].map(([name,k,kcal,p,f,c,fiber],i)=>record({id:'food'+i,name,category:categories[k],kcal,p,f,c,fiber,price:null,pack:null,portion:i===3?50:100,condition:[5,6,9].includes(k)?'Сухой':'Как куплено',source:'Справочный ориентир, уточни по упаковке'}))
}
function seedRecipes(){
 const list=[
 ['Овсянка, яйца и банан','0:70 1:250 2:120 3:100','Свари хлопья на молоке. Добавь банан, подай с варёными яйцами.'],
 ['Гречка со свининой','4:100 5:180 6:200 7:10'],['Творог и яблоко','8:150 9:180','Нарежь яблоко и смешай с творогом.'],
 ['Картофель с курицей','10:350 11:120 6:200 7:10'],['Омлет с хлебом и овощами','3:150 12:80 6:150 7:5','Приготовь омлет с овощами до полной готовности, подай с хлебом.'],
 ['Рис со свининой','13:100 5:180 6:200 7:10'],['Кефир с творогом','14:250 8:150','Смешай или подай отдельно.'],
 ['Макароны с курицей','15:100 11:150 6:150 7:10'],['Овсянка с творогом','0:70 8:150 1:200','Свари кашу, смешай с творогом.'],
 ['Картофель со свининой','10:350 5:180 6:200 7:10'],['Яйца и банан','3:100 2:120','Отвари яйца и подай с бананом.'],
 ['Гречка с фасолью','4:80 16:70 6:150 7:10','Приготовь фасоль по инструкции на упаковке до полной готовности. Смешай с гречкой и овощами.'],
 ['Яичница с хлебом','3:150 12:80 7:5','Приготовь яйца до полной готовности, добавь хлеб.'],['Макароны со свининой','15:100 5:150 6:150 7:10'],
 ['Рис с курицей','13:100 11:150 6:200 7:10'],['Овсянка и яйца','0:70 3:100 1:250','Свари хлопья на молоке, отдельно отвари яйца.'],
 ['Картофель с рыбой','10:350 17:180 6:150 7:10'],['Омлет и банан','3:150 1:80 2:120','Приготовь омлет с молоком до полной готовности. Банан подай отдельно.'],
 ['Плов со свининой','13:100 5:180 6:150 7:10','Потуши мясо с овощами, добавь рис и воду и доведи до полной готовности.'],
 ['Рис с чечевицей','13:80 18:70 6:150 7:10','Отвари рис и чечевицу, прогрей с овощами.']
 ];
 return list.map(([name,parts,method],i)=>record({id:'dish'+i,name,method:method||'Приготовь гарнир отдельно. Нарежь основной продукт и потуши с овощами до полной готовности. Соедини с гарниром.',servings:1,minutes:[2,6,10].includes(i)?10:35,ingredients:parts.split(' ').map(s=>{const [k,v]=s.split(':');return {food:'food'+k,grams:+v}})}))
}
const defaultMenu=()=>[[0,1,3,2],[4,5,7,6],[8,9,11,10],[12,13,14,2],[15,1,16,6],[17,18,7,2],[15,9,19,6]].map(r=>r.map(i=>'dish'+i));
function seedBasket(){return [500,1500,1000,900,500,1400,3500,250,1100,1200,2000,900,500,500,1500,500,200,300,200].map((grams,i)=>record({food:'food'+i,grams,paid:null,checked:false}))}
const foodBy=id=>state.foods.find(x=>x.id===id);
const recipeBy=id=>state.recipes.find(x=>x.id===id);
const money=x=>x==null?'нет цены':num(x)+' '+state.prefs.currency;
const cost=(x,g)=>x.price!=null&&x.pack>0?x.price*g/x.pack:null;
const totalCost=a=>a.some(x=>x==null)?null:sum(a);
const portionText=t=>`${num(t.kcal)} ккал · Б ${num(t.p)} · Ж ${num(t.f)} · У ${num(t.c)}`;
function recipeData(r){
 const foods=r.ingredients.map(x=>({...foodBy(x.food),grams:x.grams}));
 const t=calculate(foods),divide=n=>Object.fromEntries(macroKeys.map(k=>[k,t[k]==null?null:t[k]/n]));
 const price=totalCost(foods.map(x=>cost(x,x.grams)));
 return {t,price,per:divide(r.servings),unit:r.yield?divide(r.yield/100):null,each:price==null?null:price/r.servings}
}
const stockQty=id=>sum(state.stock.filter(x=>x.food===id&&(!x.expiry||x.expiry>=today())).map(x=>x.grams));
const mealLog=(j=0)=>getDay().food?.map((x,i)=>[x,i]).filter(([x])=>x.meal===j)||[];
let foodTab='day',cat='',recipeDraft;
function dayFood(){
 const d=getDay(),t=totals(),g=state.targets,water=d.water||0;
 return card((state.prefs.hidden?`<b>Макронутриенты</b>`:`<div class="between"><div><b>Калории</b><div class="big">${num(t.kcal)} <small>${g.kcal?'/ '+g.kcal:''} ккал</small></div></div>${ring(percent(t.kcal,g.kcal),g.kcal?num(percent(t.kcal,g.kcal))+'%':'—')}</div>`+note(caloriesLeft()))+
 `<div class="three nutrients">${['p','f','c'].map(k=>`<div><small>${macros[k]}</small><b>${num(t[k])} г</b>${g[k]?`<progress max="${g[k]}" value="${t[k]}"></progress><small>${num(percent(t[k],g[k]))}%</small>`:''}</div>`).join('')}</div>`+
 note('Клетчатка · '+num(t.fiber)+' г'+(state.prefs.hidden?'':' · По БЖУ '+num(calories(t))+' ккал'))+link('targets','Настроить цели'))+
 hydrationCard()+
 foodTools()+title('Приёмы пищи',btn('meal:new','Добавить','primary'))+stack(btn('copyMeal','Из другого дня'),btn('foodTab:foods','База продуктов'))+
 meals.map((name,j)=>card(`<div class="between"><b>${name}</b>${ib('meal:new:'+j,'plus','Добавить')}</div>`+mealLog(j).map(([x,i])=>row('meal:'+i,'food',x.name,`${num(x.grams)} г ${state.prefs.hidden?'':'· '+num(x.kcal*x.grams/100)+' ккал'}`)).join(''),'meal')).join('')
}
function waterText(v){return state.prefs.unit==='l'?String(v/1000).replace('.',',')+' л':v+' мл'}
function foodLibrary(){
 return title('Продукты',btn('product','+ Создать'))+stack(btn('scan','Штрихкод'),btn('favfoods','★ Избранные'))+note('В базе примерные значения. Уточни их по своей упаковке. Крупы и бобовые указаны в сухом виде.')+select('cat','Категория',{'':'Все',...opts(categories)},cat)+searchBox()+
 lines(state.foods.filter(x=>!cat||x.category===cat).map(x=>searchable(x.name+' '+(x.brand||''),row('fromFood:'+x.id,'food',x.name,x.kcal+' ккал / 100 г · '+x.condition)+link('product:'+x.id,'Свойства и цена')+btn('star:'+x.id,isStar(x.id)?'★':'☆','circle','Избранное'))).join('')||empty('Нет продуктов'))
}
changes.cat=el=>{cat=el.value;render()};
function product(id,seed){
 const x=foodBy(id)||seed||{};
 show('Карточка продукта',form('product:'+(id||''),tx('name','Продукт',x.name,true,80)+field('barcode','Штрихкод',x.barcode||'','text','inputmode="numeric" maxlength="14"')+select('category','Раздел',opts(categories),x.category||'Свои')+tx('brand','Производитель',x.brand)+tx('condition','Состояние',x.condition||'Сырой')+tx('source','Источник',x.source||'Этикетка')+title('На 100 г')+`<div class="two">${Object.entries({...macros,sugar:'Сахар',pack:'Масса пачки, г',price:'Цена пачки',portion:'Порция, г'}).map(([k,l])=>nf(k,l,x[k],k==='pack'||k==='portion'?.1:0,k==='kcal'?1200:['pack','price','portion'].includes(k)?1e7:100,'any',['kcal','p','f','c'].includes(k))).join('')}</div>`))
}
function recipeList(){
 return title('Рецепты',btn('recipeEdit','+ Создать'))+searchBox()+lines([...state.recipes].sort((a,b)=>+isStar(b.id)-+isStar(a.id)).map(r=>searchable(r.name,row('recipe:'+r.id,'food',(isStar(r.id)?'★ ':'')+r.name,portionText(recipeData(r).per)))).join(''))
}
function recipe(id,j=0){
 const r=recipeBy(id),x=recipeData(r);
 show(r.name,note(esc(r.method))+note(r.minutes+' мин · '+r.servings+' порц.')+r.ingredients.map(a=>row('product:'+a.food,'food',foodBy(a.food).name,a.grams+' г')).join('')+
 title('Всё блюдо')+note(esc(portionText(x.t)+' · '+money(x.price)))+title('Одна порция')+note(esc(portionText(x.per)+' · '+money(x.each)))+
 (x.unit?note('На 100 г · '+portionText(x.unit)):'')+
 form('eat:'+id,select('meal','Приём пищи',meals,j)+nf('qty','Количество порций',1,.01,100,'any',true),'В дневник')+
 stack(btn('recipeEdit:'+id,'Состав'),btn('star:'+id,isStar(id)?'Убрать ★':'В избранное')))
}
function recipeEdit(id){
 recipeDraft=clone(recipeBy(id)||{servings:1,minutes:20,ingredients:[{food:state.foods[0].id,grams:100}]});recipeEditor()
}
function recipeEditor(){
 const r=recipeDraft;
 show('Конструктор рецептов',form('recipe',tx('name','Блюдо',r.name,true,80)+area('method','Как готовить',r.method)+`<div class="two">${nf('servings','Порции',r.servings,1,100,1,true)}${nf('minutes','Минут',r.minutes,1,1440,1,true)}</div>`+nf('yield','Готовое блюдо, г',r.yield,1,100000)+
 r.ingredients.map((a,i)=>`<div class="two">${select('food'+i,'Ингредиент',options(state.foods),a.food)}${nf('grams'+i,'Граммы',a.grams,0.1,10000,'any',true)}</div>`+link('dropIngredient:'+i,'Убрать')).join('')+btn('addIngredient','+ Ингредиент','soft wide gap')))
}
function readRecipe(f=values()){
 return {...recipeDraft,name:f.name,method:f.method,servings:+f.servings,minutes:+f.minutes,yield:asNum(f.yield),ingredients:recipeDraft.ingredients.map((_,i)=>({food:f['food'+i],grams:+f['grams'+i]}))}
}
function menuView(){
 return title('Меню недели',btn('generate','Подобрать'))+note('Одна порция каждого блюда. Нажми на название, чтобы увидеть состав или записать еду. Карандаш заменяет блюдо.')+
 state.menu.map((day,i)=>card(`<b>${weekdays[i]} · ${num(sum(day.map(id=>recipeData(recipeBy(id)).per.kcal)))} ккал</b>`+day.map((id,j)=>`<div class="between">${row('recipe:'+id+':'+j,'food',recipeBy(id).name,meals[j])}${ib(`dish:${i}:${j}`,'edit','Заменить')}</div>`).join(''))).join('')
}
function basketFromMenu(menu){
 const map={};
 for(const id of menu.flat()){const r=recipeBy(id);for(const x of r.ingredients)map[x.food]=(map[x.food]||0)+x.grams/r.servings}
 return Object.entries(map).map(([food,g])=>record({food,grams:Math.max(0,Math.ceil(g-stockQty(food))),checked:false})).filter(x=>x.grams)
}
function spendStats(){
 const ds=span(plus(date,-29),30).map(s=>getDay(s).food||[]).filter(arr=>arr.length);
 const meals=ds.flatMap(a=>[...new Set(a.map(x=>x.meal))].map(j=>totalCost(a.filter(x=>x.meal===j).map(x=>x.cost))));
 const days=ds.map(a=>totalCost(a.map(x=>x.cost)));
 return note(esc('За 30 дней по записям с полной ценой · приём '+money(mean(actual(meals)))+' · день '+money(mean(actual(days)))));
}
function budgetView(){
 const remaining=state.basket.filter(x=>!x.checked),known=remaining.map(x=>x.paid??cost(foodBy(x.food),x.grams));
 return title('Покупки',link('budgets','Лимиты'))+spendStats()+card(['day','week','month'].map((k,i)=>{
 const start=[date,weekStart(date),date.slice(0,7)+'-01'][i],spent=sum(state.purchases.filter(x=>x.date>=start&&x.date<=date).map(x=>x.paid));
 return note(esc(['День','Неделя','Месяц'][i]+' · '+money(spent)+(state.budget[k]!=null?' · остаток '+money(state.budget[k]-spent):'')))
 }).join(''))+stack(btn('stock','Запасы'),btn('history','Чеки'),btn('basketMenu','Из меню'),btn('buy','Добавить'))+
 note(esc('Осталось купить · '+money(sum(actual(known)))+' по известным ценам. Без цены · '+known.filter(x=>x==null).length))+
 lines(state.basket.map(x=>`<div class="between">${btn('toggleBuy:'+x.id,`<span class="box">${icon('check',15)}</span><span class="grow">${esc(foodBy(x.food).name)}<small>${esc(' · '+x.grams+' г · '+money(x.paid??cost(foodBy(x.food),x.grams)))}</small></span>`,'habit '+(x.checked?'checked':''))}${ib('buy:'+x.id,'edit','Изменить')}</div>`).join('')||empty('Список пуст'))
}
views.food=()=>dateHead()+`<div class="tabs">${Object.entries({day:'Дневник',foods:'База',menu:'Меню',recipes:'Блюда',budget:'Бюджет'}).map(([k,l])=>btn('foodTab:'+k,l,k===foodTab?'on':'')).join('')}</div>`+({day:dayFood,foods:foodLibrary,menu:menuView,recipes:recipeList,budget:budgetView})[foodTab]();
function stock(){
 show('Мои запасы',big('stockEdit','Добавить')+state.stock.map(x=>row('stockEdit:'+x.id,'food',foodBy(x.food).name,x.grams+' г · '+(x.expiry||'без даты'))).join('')+title('Хватает на порцию')+(state.recipes.filter(r=>r.ingredients.every(x=>stockQty(x.food)>=x.grams/r.servings)).map(r=>row('recipe:'+r.id,'food',r.name)).join('')||empty('Добавь ингредиенты и их массу.')))
}
function buy(id,k='basket'){
 const x=state[k].find(o=>o.id===id)||{};check(!x.checked,'Сними отметку покупки перед изменением.');
 show(k==='stock'?'Запасы':'Покупка',form('buy:'+k+':'+(id||''),select('food','Продукт',options(state.foods),x.food)+nf('grams','Количество, г',x.grams,1,1e6,'any',true)+nf('paid','Цена за всё количество',x.paid,0,1e7)+
 (k==='stock'?dateInput('bought','Куплено',x.bought||date)+dateInput('expiry','Годен до',x.expiry,false):''))+(id?btn('del:'+k+':'+id,'Удалить','danger wide'):''))
}
function generate(){
 show('Подбор меню',form('generate',note('Подбор из твоих рецептов по энергии, белку, времени и запасам. Для лимита расходов укажи цены всех ингредиентов.')+
 select('scope','Заменить',{week:'Всю неделю',day:'Только '+weekdays[when(date)-1]},'week')+nf('limit','Лимит на день',state.budget.day,0,1e6)+nf('time','До минут на блюдо',60,1,1440,1,true)+nf('count','Приёмов',state.targets.meals||4,3,4,1,true)+tx('avoid','Исключить продукты через запятую','')+box('home','Только из имеющихся продуктов'),'Предпросмотр'))
}
let proposedMenu;
act({foodTab:k=>{foodTab=k;render()},product,recipe,recipeEdit,fromFood:id=>{const x=foodBy(id);meal('new',0,{...x,meal:0,grams:x.portion||100})},
 addIngredient:()=>{recipeDraft=readRecipe();recipeDraft.ingredients.push({food:state.foods[0].id,grams:100});recipeEditor()},
 dropIngredient:i=>{check(recipeDraft.ingredients.length>1);recipeDraft=readRecipe();recipeDraft.ingredients.splice(+i,1);recipeEditor()},
 copyMeal:()=>show('Скопировать приём',form('copyMeal',dateInput('from','Дата',plus(date,-1))+select('meal','Приём пищи',meals,0))),
 dish:(i,j)=>show('Заменить блюдо',form('dish:'+i+':'+j,select('id',meals[j],options(state.recipes),state.menu[i][j]))),
 stock,buy,stockEdit:id=>buy(id,'stock'),generate,applyMenu:()=>{state.menu=proposedMenu;commit()},
 budgets:()=>show('Бюджет',form('budgets',['day','week','month'].map((k,i)=>nf(k,['День','Неделя','Месяц'][i],state.budget[k],0,1e8)).join('')+tx('currency','Валюта',state.prefs.currency,true,8))),
 history:()=>show('Покупки',state.purchases.map(x=>row('del:purchases:'+x.id,'close',x.name,x.date+' · '+money(x.paid))).join('')||empty('Укажи цену и отметь покупку.')),
 toggleBuy:id=>{const x=state.basket.find(x=>x.id===id),food=foodBy(x.food),paid=x.paid??cost(food,x.grams);
 if(x.checked)state.purchases=state.purchases.filter(p=>p.source!==id);
 else if(paid!=null)state.purchases.unshift(record({source:id,date,name:food.name,paid}));
 else if(!confirm('Цена неизвестна. Отметить без записи расхода?'))return;
 x.checked=!x.checked;commit()},
 basketMenu:()=>{if(confirm('Заменить список покупок по текущему меню с вычетом запасов?')){state.basket=basketFromMenu(state.menu);commit()}}
});
submit({product:(f,id)=>{if(f.barcode){check(validCode(f.barcode),'Проверь контрольную цифру штрихкода');check(!state.foods.some(x=>x.id!==id&&x.barcode===f.barcode),'Штрихкод уже есть в базе')}for(const k of [...macroKeys,'sugar','price','pack','portion'])f[k]=asNum(f[k]);upsert(state.foods,id,f);commit()},
 recipe:f=>{const r=readRecipe(f);upsert(state.recipes,r.id,r);commit();recipe(state.recipes.find(x=>x.id===r.id)?.id||state.recipes.at(-1).id)},
 eat:(f,id)=>{const r=recipeBy(id),v=recipeData(r);const grams=r.yield?r.yield/r.servings:100;
 (edit().food??=[]).push(record({meal:+f.meal,name:r.name+(r.yield?'':' · 100 г = порция'),grams:grams*f.qty,...(v.unit||v.per),cost:v.each==null?null:v.each*f.qty}));foodTab='day';commit()},
 copyMeal:f=>{const rows=getDay(f.from).food?.filter(x=>x.meal===+f.meal);check(rows?.length,'В этот день нет такого приёма пищи');(edit().food??=[]).push(...rows.map(x=>record({...x,id:uid(),createdAt:null})));commit()},
 buy:(f,k,id)=>{upsert(state[k],id,{...f,grams:+f.grams,paid:asNum(f.paid)});commit();if(k==='stock')stock()},
 budgets:f=>{state.prefs.currency=f.currency;for(const k of ['day','week','month'])state.budget[k]=asNum(f[k]);commit()},
 dish:(f,i,j)=>{state.menu[i][j]=f.id;commit()},
 generate:f=>{
  const avoid=f.avoid.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean),n=+f.count;
  const choices=state.recipes.filter(r=>r.minutes<=f.time&&r.ingredients.every(x=>!avoid.some(a=>foodBy(x.food).name.toLowerCase().includes(a))&&(!f.home||stockQty(x.food)>=x.grams/r.servings))).map(r=>{
   const {each,per}=recipeData(r);
   return {id:r.id,each,cost:Math.abs(per.kcal-(state.targets.kcal||2275)/n)+4*Math.abs(per.p-(state.targets.p||130)/n)-r.ingredients.filter(x=>stockQty(x.food)>=x.grams/r.servings).length*25}
  }).filter(x=>!f.limit||x.each!=null&&x.each<=f.limit/n).sort((a,b)=>a.cost-b.cost);
  check(choices.length,'Нет подходящих блюд. Проверь фильтры и цены.');
  proposedMenu=weekdays.map((_,i)=>Array.from({length:n},(_,j)=>choices[(i+j)%Math.min(choices.length,n+2)].id));
  if(f.scope==='day')proposedMenu=state.menu.map((prev,i)=>i===when(date)-1?proposedMenu[i]:prev);
  show('Проверка меню',note('Ориентировочный подбор. Запасы проверяются на одну порцию каждого блюда. Проверь суммарный дефицит через «Из меню».')+proposedMenu.map((r,i)=>note(esc(weekdays[i]+' · '+r.map(id=>recipeBy(id).name).join(', ')))).join('')+big('applyMenu','Заменить меню'))
}});
