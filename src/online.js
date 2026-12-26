'use strict';
// Hosted services are off by default. Local entries never trigger a network request.
const cloud=()=>window.devices?.client;
const serviceInfo=()=>note('В этой сборке нет подключения к серверу. Доступны команды на устройстве, экспорт для любого чата и импорт JSON. Для входа, анализа фото и обмена между устройствами владелец приложения должен подключить сервер.');
const getSession=async()=>cloud()?(await cloud().auth.getSession()).data.session:null;
async function account(){
 if(!cloud())return show('Аккаунт и данные',serviceInfo()+big('backup','Локальная копия')+big('privacy','Конфиденциальность'));
 const s=await getSession();
 show('Аккаунт',s?note('Вход · '+esc(s.user.email||'без адреса'))+
 note('В облако по команде отправляется зашифрованная копия без фотографий. Она включает журнал, данные здоровья и сохранённые маршруты. На другом устройстве восстанови копию вручную. При смене аккаунта очисти локальный дневник после резервирования.')+
 form('pushCloud',field('key','Пароль копии','','password','required minlength="10" autocomplete="new-password"'),'Загрузить новую копию')+
 big('pullCloud','Мои копии')+stack(btn('signOut','Выйти'),btn('removeAccount','Удалить аккаунт','danger')):
 note('Регистрация добровольная. Для входа email или данные провайдера будут переданы серверу приложения. После входа локальный дневник остаётся на устройстве.')+
 form('login',field('email','Электронная почта','','email','required autocomplete="email"')+field('pass','Пароль','','password','required minlength="10" autocomplete="current-password"')+
 select('op','Действие',{login:'Войти',signup:'Зарегистрироваться'},'login'),'Продолжить')+
 stack(btn('oauth:apple','Apple'),btn('oauth:google','Google'))+link('privacy','Конфиденциальность'))
}
const callbackURL=()=>onDevice()?'yogafitjournal://auth':location.origin+location.pathname;
function providerResult(r){if(r.error)throw Error('Сервис недоступен или нет доступа. Проверь подключение, настройки и вход.');return r.data}
async function oauth(provider){
 const data=providerResult(await cloud().auth.signInWithOAuth({provider,options:{redirectTo:callbackURL(),skipBrowserRedirect:onDevice()}}));
 if(onDevice())await window.devices.Browser.open({url:data.url})
}
async function needUser(){
 const s=await getSession();check(s,'Войди через Профиль → Аккаунт');return s.user.id
}
async function pushCloud(f){
 const owner=await needUser();check(confirm('Передать новую зашифрованную копию без фото в облако?'));
 await queue;
 const packet=output('full_backup');verify(packet.data);
 const data=await cryptBackup(packet,f.key);
 providerResult(await cloud().from('yf_snapshots').insert({owner,data}));
 state.lastBackup=today();commit('Копия сохранена')
}
async function pullCloud(){
 const list=providerResult(await cloud().from('yf_snapshots').select('id,created_at').eq('owner',await needUser()).order('created_at',{ascending:false}));
 show('Мои копии',note('Выбери копию, введи её пароль и проверь дневник до замены.')+
 (list.map(x=>`<div class="between">${row('readSnapshot:'+x.id,'down',new Date(x.created_at).toLocaleString('ru-RU'))}${ib('dropSnapshot:'+x.id,'close','Удалить копию')}</div>`).join('')||note('Список пуст.')))
}
async function signOut(){
 await cloud().auth.signOut({scope:'local'});conversation=[];commit('Локальные данные остаются на устройстве')
}
act({account,oauth,signOut,pullCloud,readSnapshot:async id=>{
 const row=providerResult(await cloud().from('yf_snapshots').select('data').eq('owner',await needUser()).eq('id',id).single());
 await loadJSON(JSON.stringify(row.data))
},dropSnapshot:async id=>{if(confirmDelete('облачную копию')){providerResult(await cloud().from('yf_snapshots').delete().eq('owner',await needUser()).eq('id',id));await pullCloud()}},
 removeAccount:async()=>{if(confirm('Удалить аккаунт и все его облачные копии? Локальные данные останутся в приложении.')){providerResult(await cloud().functions.invoke('yoga',{body:{action:'delete'}}));await signOut()}}
});
submit({login:async f=>{
 const obj={email:f.email.trim(),password:f.pass};
 const r=providerResult(f.op==='login'?await cloud().auth.signInWithPassword(obj):await cloud().auth.signUp({...obj,options:{emailRedirectTo:callbackURL()}}));
 if(!r.session)return toast('Проверь письмо для подтверждения регистрации');await account()
},pushCloud});
let conversation=[],lastReply='';
const aiKinds={chat:'Чат',food:'Еда по фото',label:'Этикетка',fridge:'Холодильник',menu:'Меню ресторана',meal:'План питания',workout:'Программа тренировок',technique:'Кадр упражнения'};
function localInput(s){
 const m=s.toLowerCase().trim().replace(',','.').match(/^(вода|сон|вес|энергия|стресс|настроение|шаги)\s+(\d+(?:\.\d+)?)\s*(мл|л|ч|кг)?$/);
 if(!m)return null;
 const k=({вода:'water',сон:'sleep',вес:'weight',энергия:'energy',стресс:'stress',настроение:'mood',шаги:'steps'})[m[1]],unit=m[3],v=+m[2]*(unit==='л'?1000:1);
 check(!unit||({water:['мл','л'],sleep:['ч'],weight:['кг']})[k]?.includes(unit),'Проверь единицу измерения');
 const [label,u,lo,hi,st]=k==='water'?['Вода','мл',1,5000,1]:measures[k];
 check(v>=lo&&v<=hi&&(st!==1||Number.isInteger(v)),'Проверь диапазон');
 return {k,v,label,u}
}
function assistant(mode='chat'){
 const connected=!!cloud();
 show(connected?'Помощник':'Команды и AI Center',
 (conversation.length?conversation.slice(-6).map(x=>card('<b>'+ (x.role==='user'?'Ты':'Ответ')+'</b><div class="pre">'+esc(x.text)+'</div>')).join('')+stack(btn('clearChat','Очистить чат'),btn('inspectChat','Проверить JSON')):'')+
 form('localText',tx('command','Быстрая запись без отправки','',true)+note('Например «вода 250», «сон 7,5», «шаги 4500», «вес 73», «стресс 4», «банан 120 г». Можно использовать диктовку клавиатуры.'),'Проверить запись')+
 (connected?title('Онлайн')+form('askAi',select('mode','Запрос',aiKinds,mode)+area('query','Вопрос')+
 '<label>Одно фото по желанию<input type="file" name="picture" accept="image/*"></label>'+
 box('preferences','Включить цели, инвентарь, пищевые предпочтения и дневные ориентиры')+
 box('history','Включить четыре последних сообщения')+note('Перед отправкой будет показано, что получит сервер и AI-провайдер. Не прикладывай лишних личных данных. Ответы могут содержать ошибки.'),'Просмотреть запрос'):
 serviceInfo())+stack(btn('nav:ai','Промпты и отчёты'),btn('account','Аккаунт')))
}
let requestPreview;
async function imageData(f){
 check(f.size<20000000,'Выбери изображение меньше 20 МБ');
 const im=new Image(),url=URL.createObjectURL(f);
 try{im.src=url;await im.decode();const scale=Math.min(1,1152/Math.max(im.width,im.height)),c=document.createElement('canvas');
 c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(url)}
}
async function askAi(f){
 await needUser();const mode=f.mode;
 const image=f.picture?.size?await imageData(f.picture):null;
 if(['food','label','fridge','menu','technique'].includes(mode))check(image,'Добавь фото.');
 const p=state.profile,context=f.preferences?{goals:p.goals,gear:p.gear,preferences:p.preferences,targets:state.targets}:{};
 const spec=mode==='workout'?{schema:schemaFor('workout_program'),moves:Object.values(catalog()).map(e=>[e.id,e.name,e.unit])}:mode==='meal'?{schema:schemaFor('nutrition_plan'),recipes:state.recipes.map(r=>[r.id,r.name,recipeData(r).per])}:null;
 const prompt=[aiKinds[mode],f.query,JSON.stringify(context),f.history?JSON.stringify(conversation.slice(-4)):'',spec?'Верни только JSON по схеме, используй указанные id, даты начиная с '+date+'. '+JSON.stringify(spec):''].filter(Boolean).join('\n');
 check(prompt.length<=40000,'Запрос слишком длинный. Убери историю.');
 requestPreview={prompt,image};
 show('Передача данных',note('Отправить этот текст и выбранное фото через сервер приложения в OpenAI для обработки?')+
 (image?`<img src="${image}" class="shot" alt="Вложение">`:'')+`<div class="pre">${esc(prompt)}</div>`+big('sendAi','Подтверждаю отправку')+btn('cancelAi','Отмена','soft wide gap'))
}
async function sendAi(){
 const body=requestPreview;check(body);requestPreview=null;
 show('Помощник',note('Ожидаем ответ…'));
 try{
 const r=providerResult(await cloud().functions.invoke('yoga',{body}));
 check(typeof r?.text==='string','Нет ответа');
 lastReply=r.text;
 conversation.push({role:'user',text:body.prompt.slice(0,600)},{role:'assistant',text:r.text});
 conversation=conversation.slice(-10);
 if(modal.open)assistant();else toast('Ответ в помощнике')
 }catch(e){if(modal.open)assistant();throw e}
}
let proposedEntry;
act({assistant,mealText:(id,v)=>meal('new',0,{...foodBy(id),grams:+v,meal:0}),sendAi,cancelAi:()=>{requestPreview=null;close()},clearChat:()=>{conversation=[];lastReply='';assistant()},
 inspectChat:()=>loadJSON(lastReply.trim().replace(/^```(?:json)?|```$/gi,'').trim()),
 confirmEntry:()=>{const {k,v}=proposedEntry;proposedEntry=null;if(k==='water')return pour(v);(edit().health??={})[k]=v;commit('Запись сохранена')}});
submit({askAi,localText:f=>{
 proposedEntry=localInput(f.command);
 if(!proposedEntry){
  const grams=f.command.trim().match(/^(.+?)\s+(\d+(?:[,.]\d+)?)\s*г$/i);
  if(grams){
   const q=grams[1].toLowerCase(),amount=Number(grams[2].replace(',','.'));
   check(amount>0&&amount<=10000,'Проверь массу');
   const a=state.foods.filter(x=>x.name.toLowerCase().includes(q));
   check(a.length,'Продукт не найден в базе');
   return show('Выбери продукт',a.map(x=>row('mealText:'+x.id+':'+amount,'food',x.name,amount+' г')).join(''))
  }
  const q=f.command.trim();const m=q.match(/^(задача|заметка)\s+(.+)/i);
  if(m&&m[1].toLowerCase()==='задача')return forms.task({name:m[2]});
  if(m)return actions.entry(),modal.querySelector('textarea').value=m[2];
  throw Error('Пример команды · «вода 250» или «задача прогулка».')
 }
 const {k,v,label,u}=proposedEntry;
 show('Подтвердить запись',note(fmt(date)+' · '+label+' · '+num(v)+' '+u)+note(k==='water'?'Объём прибавится к дневному итогу.':'Заменит текущее значение показателя за день.')+big('confirmEntry','Записать'))
}});
