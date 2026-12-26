'use strict';
const tags=['Тренировки','Питание','Сон','Здоровье','Стресс','Мобильность','Восстановление','Мотивация','Вопрос для AI'];
const removable=(k,id)=>id?btn('del:'+k+':'+id,'Удалить','danger wide gap'):'';
views.journal=()=>dateHead()+big('entry','Записать наблюдение')+searchBox('Поиск по тексту или тегу')+lines([...state.journal].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>searchable(x.tag+' '+x.text,row('entry:'+x.id,'edit',x.date+' · '+x.tag,x.text))).join('')||empty('Добавь запись, чтобы вернуться к ней в отчёте.'))+
 title('Заметка дня')+row('notes','edit',getDay().note||'Добавить заметку');
views.goals=()=>dateHead()+stack(btn('targets','Дневные ориентиры'),btn('goal','+ Цель'))+state.goals.map(x=>{
 const v=x.key?valueAt(date,x.key):x.now;
 return card(row('goal:'+x.id,'edit',x.name,join([x.category,x.deadline,x.priority,x.status]))+
  empty(num(x.start)+' → '+num(v)+' / '+num(x.end)+' '+x.unit)+
  `<details><summary>Изменения</summary>${x.history.map(y=>empty(y)).join('')}</details>`)
}).join('')+note('Цели можно привязать к показателю выбранного дня или обновлять вручную.');
act({entry:id=>{const x=state.journal.find(x=>x.id===id)||{};
 show('Наблюдение',form('entry:'+(id||''),dateInput('date','Дата',x.date||date)+select('tag','Тег',opts(tags),x.tag)+area('text','Что заметил?',x.text))+removable('journal',id))},
 goal:id=>{const x=state.goals.find(x=>x.id===id)||{};
 show('Цель',form('goal:'+(id||''),tx('name','Название',x.name,true)+select('category','Горизонт',opts(['День','Неделя','Месяц','Долгосрочно']),x.category)+
 select('key','Связанный показатель',{'':'Вручную',...Object.fromEntries(Object.entries(metrics()).map(([k,v])=>[k,v[0]]))},x.key)+
 `<div class="three">${nf('start','Начало',x.start)}${nf('now','Сейчас',x.now)}${nf('end','Цель',x.end)}</div>`+tx('unit','Единица',x.unit)+dateInput('deadline','Срок',x.deadline,false)+select('priority','Приоритет',opts(['Обычный','Высокий','Низкий']),x.priority)+select('status','Статус',opts(['В работе','Достигнута','Отложена']),x.status))+removable('goals',id))},
 del:(k,id)=>{if(!confirmDelete())return;state[k]=state[k].filter(x=>x.id!==id);commit()},
 targets:()=>show('Дневные ориентиры',form('targets',note('Редактируемые стартовые ориентиры. Подстрой их по активности, аппетиту и восстановлению.')+`<div class="two">${Object.entries(goals).map(([k,l])=>nf(k,l,state.targets[k],0.1,k==='sleep'?24:200000)).join('')}</div>`+note('Оценка по БЖУ · '+num(calories(state.targets))+' ккал')))
});
submit({entry:(f,id)=>{check(f.text.trim());upsert(state.journal,id,f);commit()},
 goal:(f,id)=>{const prev=state.goals.find(x=>x.id===id);for(const k of ['now','start','end'])f[k]=asNum(f[k]);
 upsert(state.goals,id,{...f,history:[...(prev?.history||[]),today()+' · '+f.status+' · '+num(f.now)+' / '+num(f.end)]});commit()},
 targets:f=>{state.targets=Object.fromEntries(Object.entries(f).filter(([,v])=>v).map(([k,v])=>[k,+v]));commit()}
});
function streak(h){
 let n=0,s=date;while(getDay(s).checks?.includes(h.id)){s=plus(s,-1);n++}return n
}
const reminderTypes=['Лекарства','Витамины','Прогулка','Подготовка ко сну','Тренировка','Зарядка','Растяжка','Перерыв','Питание','Вода','Сон','Еженедельный отчёт','Замеры','Резервная копия'];
function reminders(){
 show('Напоминания',note('В открытом приложении появятся баннеры. Можно также экспортировать напоминания в календарь.')+
 big('alarm','Добавить')+(window.devices?.native?big('nativeAlarms','Обновить уведомления телефона')+note('Повтори синхронизацию после изменения или удаления расписания.'):'')+state.reminders.map(x=>row('alarm:'+x.id,'clock',x.name,x.time+' · '+x.days.map(i=>weekdays[i]).join(', '))).join('')+
 form('quiet',`<div class="two">${field('from','Тишина с',state.prefs.from,'time')}${field('to','до',state.prefs.to,'time')}</div>`)+
 stack(btn('ics','Календарь .ics'),btn('breakClock','Перерыв через 50 мин')))
}
function due(){
 const now=new Date(),hm=pad(now.getHours())+':'+pad(now.getMinutes()),{from,to}=state.prefs;
 if(from&&to&&(from<to?hm>=from&&hm<to:hm>=from||hm<to))return [];
 return state.reminders.filter(x=>x.days.includes(when(today())-1)&&x.time<=hm&&x.dismiss!==today()&&!(x.snooze>Date.now()))
}
function banners(){
 if(!state||!$('#alerts'))return;
 const a=due();$('#alerts').innerHTML=a.map(x=>card(`<b>${esc(x.name)}</b>`+stack(btn('later:'+x.id,'Через 10 мин'),btn('dismiss:'+x.id,'Готово')))).join('')
}
function ics(){
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//YogaFit//RU'];
 const stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 for(const a of state.reminders){
 const first=span(today(),7).find(s=>a.days.includes(when(s)-1));
 rows.push('BEGIN:VEVENT','UID:'+a.id+'@yogafit.local','DTSTAMP:'+stamp,'DTSTART:'+first.replaceAll('-','')+'T'+a.time.replace(':','')+'00','DURATION:PT10M','SUMMARY:'+a.name.replace(/[\\,;]/g,'\\$&').replace(/[\r\n]/g,''),'RRULE:FREQ=WEEKLY;BYDAY='+a.days.map(i=>['MO','TU','WE','TH','FR','SA','SU'][i]).join(','),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:YOGA FIT','TRIGGER:PT0S','END:VALARM','END:VEVENT')
 }
 check(rows.length>3,'Добавь напоминание');download('events',rows.concat('END:VCALENDAR','').join('\r\n'),'.ics')
}
act({reminders,ics,breakClock:()=>runTimer(3000,0,1,'До перерыва'),
 later:id=>{state.reminders.find(x=>x.id===id).snooze=Date.now()+600000;commit()},
 dismiss:id=>{state.reminders.find(x=>x.id===id).dismiss=today();commit()},
 alarm:id=>{const x=state.reminders.find(x=>x.id===id)||{name:alarmPreset};alarmPreset='';
 show('Напоминание',form('alarm:'+(id||''),tx('name','Повод',x.name||'Тренировка',true,60)+select('occasion','Быстрый выбор',{'':'Свой текст',...opts(reminderTypes)},'')+field('time','Время',x.time||'09:00','time','required')+`<div class="three">${weekdays.map((d,i)=>box('d'+i,d,!x.days||x.days.includes(i))).join('')}</div>`)+removable('reminders',id))}
});
submit({quiet:f=>{Object.assign(state.prefs,f);commit()},
 alarm:(f,id)=>{const days=weekdays.map((_,i)=>i).filter(i=>f['d'+i]);check(days.length,'Выбери дни');upsert(state.reminders,id,{days,time:f.time,name:f.name,dismiss:''});save();render();reminders()}});
function awards(){
 const done=historyDates().filter(d=>mainSession(sessionAt(d))&&!sessionAt(d).actual.flat().some(x=>x?.feel==='pain')&&doneCount(d));
 return [done.length&&'Первая тренировка',done.length>=5&&'Пять тренировок',done.filter(d=>sessionAt(d).workout.type==='yoga').length>=3&&'Регулярная йога',allDates().filter(d=>getDay(d).checks?.includes('h0')).length>=3&&'Зарядка',allDates().filter(d=>getDay(d).health?.sleep>=7).length>=5&&'Регулярный сон',state.journal.length&&'Дневник',done.length>=20&&'20 занятий'].filter(Boolean)
}
const angles=['Спереди','Сбоку','Сзади','Другой'];
let angle='',sincePhoto='',untilPhoto='',galleryToken=0;
const photos=()=>state.photos.filter(x=>(!angle||x.angle===angle)&&(!sincePhoto||x.date>=sincePhoto)&&(!untilPhoto||x.date<=untilPhoto)).sort((a,b)=>b.date.localeCompare(a.date));
views.gallery=()=>{
 const list=photos(),token=++galleryToken;
 setTimeout(async()=>{for(const x of list){
  if(token!==galleryToken||page!=='gallery')return;
  const img=document.getElementById('photo'+x.id);
  if(img)img.src=await readDB('images',x.id)
 }},0);
 return dateHead()+note('Сохраняй одинаковое освещение, расстояние и положение тела. Снимки хранятся на устройстве.')+big('photo','Добавить фото')+select('angle','Ракурс',{'':'Все',...opts(angles)},angle)+
 `<div class="two">${dateInput('sincePhoto','От',sincePhoto,false)}${dateInput('untilPhoto','До',untilPhoto,false)}</div>`+
 (list.length>1?big('compare','Сравнить два снимка'):'')+`<div class="two gap">${list.map(x=>btn('photo:'+x.id,`<img id="photo${x.id}" alt="${x.angle}"><small>${x.date} · ${x.angle}</small>`,'card thumb')).join('')}</div>`
};
changes.angle=e=>{angle=e.value;render()};changes.sincePhoto=e=>{sincePhoto=e.value;render()};changes.untilPhoto=e=>{untilPhoto=e.value;render()};
act({photo:id=>{
 const x=state.photos.find(x=>x.id===id)||{};
 show('Фотография',form('photo:'+(id||''),(id?'':field('image','Фото','','file','accept="image/*" required'))+dateInput('date','Дата',x.date||date)+select('angle','Ракурс',opts(angles),x.angle)+nf('weight','Вес, кг',x.weight??getDay().health?.weight,1,500)+area('note','Заметка',x.note))+
 (id?stack(btn('photoSave:'+id,'Скачать JPEG'),btn('photoDel:'+id,'Удалить','danger')):''))
},photoDel:async id=>{if(confirmDelete('фотографию')){state.photos=state.photos.filter(x=>x.id!==id);await save({remove:[id]});go('gallery')}},
 photoSave:async id=>{const a=document.createElement('a');a.download='photo-'+id+'.jpg';a.href=await readDB('images',id);a.click()},
 compare:()=>{const p=photos(),o=Object.fromEntries(p.map((x,i)=>[x.id,(i+1)+' · '+x.date+' '+x.angle]));show('До и после',form('compare',select('before','До',o,p.at(-1).id)+select('after','После',o,p[0].id),'Сравнить'))}
});
submit({photo:async(f,id)=>{
 let file;
 if(!id){
  check(f.image.size<=30000000,'До 30 МБ на изображение');
  const img=new Image(),url=URL.createObjectURL(f.image);
  try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
  const canvas=document.createElement('canvas'),s=Math.min(1,1600/Math.max(img.width,img.height));canvas.width=img.width*s;canvas.height=img.height*s;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);file=canvas.toDataURL('image/jpeg',.88);
  check(file.startsWith('data:image/jpeg;base64,'),'Не удалось обработать фото')
 }
 const key=id||uid();upsert(state.photos,key,{id:key,weight:asNum(f.weight),date:f.date,angle:f.angle,note:f.note});
 if(await save(file?{put:[[key,file]]}:{}))go('gallery')
},compare:async f=>{
 check(f.before!==f.after,'Выбери разные фото');const [a,b]=await Promise.all([f.before,f.after].map(id=>readDB('images',id)));
 show('До и после',`<div class="compare"><img src="${a}" alt="До"><img src="${b}" alt="После" id="after"></div>`+field('split','Сдвинь разделитель',50,'range','min="0" max="100"'))
}});
inputs.split=e=>$('#after').style.clipPath='inset(0 0 0 '+e.value+'%)';
