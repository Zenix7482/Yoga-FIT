'use strict';
let team;
const weekTotal=start=>sum(span(start,7).map(dayPoints));
async function club(op='view',ref=null,score=null){
 if(!cloud())return account();
 if(!await getSession())return account();
 team=providerResult(await cloud().rpc('yf_club',{op,ref,score}));
 if(!team.me)return show('Группа друзей',note('Приватная группа до 20 участников. У каждого случайный псевдоним. После вступления другим участникам виден псевдоним, а очки публикуются по желанию. Один аккаунт состоит в одной группе.')+big('club:new','Создать команду')+form('enterClub',tx('code','Код приглашения','',true,36),'Вступить'));
 const me=team.me,points=weekTotal(team.start),members=team.members||[],total=sum(members.map(x=>x.xp||0));
 show('Недельное испытание',note('Неделя с '+team.start+' · понедельник по UTC. Цель команды — 150 XP на участника. Очки добровольные, без проверки достижений.')+
 card(title(total+' / '+members.length*150+' XP')+`<progress max="${members.length*150}" value="${total}"></progress>`)+
 (team.code?`<label>Код для друзей<input readonly value="${esc(team.code)}"></label>`+note('Передавай код лично. Любой, кто его знает, может войти. После удаления участника код меняется.'):'')+
 big('publishPoints','Показать группе мои '+points+' XP')+
 stack(btn('club','Обновить'),btn('club:unpublish','Убрать мои очки'))+
 title('Рейтинг команды')+members.map((m,i)=>`<div class="between"><b>${i+1}. ${m.badge===me?'Ты':'Игрок '+esc(m.badge.slice(0,5))} · ${num(m.xp)} XP</b>${m.badge===me?'<small>♥ '+num(m.claps)+'</small>':btn('club:like:'+m.badge,'♥ '+num(m.claps))}${team.code&&m.badge!==me?ib('kickMember:'+m.badge,'close','Исключить'):''}</div>`).join('')+
 title('Последние обновления')+members.filter(m=>m.stamp).sort((a,b)=>b.stamp.localeCompare(a.stamp)).map(m=>note(esc(m.badge.slice(0,5))+' · '+new Date(m.stamp).toLocaleString('ru')+' · '+num(m.xp)+' XP')).join('')+
 btn('leaveClub',team.code?'Удалить группу':'Выйти из группы','danger wide gap'))
}
async function shareXP(){
 const text='YOGA FIT · '+weekStart(date)+' · '+weekTotal(weekStart(date))+' XP за неделю';
 if(!confirm('Поделиться сообщением «'+text+'»?'))return;
 if(onDevice())await window.devices.Share.share({text});
 else if(navigator.share)await navigator.share({text});
 else download('challenge',text)
}
act({club,shareXP,publishPoints:()=>{const score=weekTotal(team.start);if(confirm('Передать только недельный итог '+score+' XP группе?'))return club('publish',null,score)},
 kickMember:id=>{if(confirm('Исключить участника и сменить код?'))return club('kick',id)},
 leaveClub:()=>{if(confirm(team.code?'Удалить всю команду, её очки и реакции?':'Выйти из группы и удалить все свои очки из неё?'))return club('leave')}
});
submit({enterClub:f=>{check(/^[0-9a-f-]{36}$/i.test(f.code.trim()),'Проверь код приглашения');return club('join',f.code.trim())}});
const skins={lime:['Росток',0,'#b5f36c'],mint:['Мята',15,'#58dec4'],sky:['Волна',35,'#9cc8ff'],gold:['Солнце',60,'#ffcb71']};
const availableCoins=()=>Math.floor(sum(allDates().map(dayPoints))/10)-sum((state.prefs.owned||[]).map(k=>skins[k][1]));
function sprout(xp){
 const color=skins[state.prefs.skin||'lime'][2],size=Math.min(28,11+Math.floor(xp/45)),face=xp<100?'M48 54Q55 60 62 54':'M46 52Q55 68 64 52Z';
 return card(`<div class="flex"><svg width="104" height="100" viewBox="0 0 110 100" role="img" aria-label="Росток"><path d="M37 74Q23 88 38 90L47 86M72 74Q88 88 74 90L65 86" fill="${color}"/><path d="M55 32 Q${55-size} 3 ${27-size/2} 17 Q26 33 55 32 M54 32Q55 2 89 6 Q89 27 54 32" fill="${color}"/><path d="M20 53 Q20 25 55 24 Q90 25 90 53 Q94 81 55 83 Q16 81 20 53" fill="${color}"/><g fill="#132521"><circle cx="40" cy="46" r="3.6"/><circle cx="70" cy="46" r="3.6"/><path d="${face}" fill="none" stroke="#132521" stroke-width="2.7" stroke-linecap="round"/></g></svg><div class="grow"><b>Росток · ${Math.min(7,Math.floor(xp/300)+1)} ур.</b><small class="block">${Math.max(0,availableCoins())} монет · 1 за 10 XP</small>${link('skinStore','Цвет питомца')}</div></div>`)
}
function skinStore(){
 const own=state.prefs.owned||[];
 show('Цвет питомца',note('Монеты начисляются за выполненные задания. Купить их за деньги нельзя. При удалении записей баланс пересчитывается.')+title(Math.max(0,availableCoins())+' монет')+Object.entries(skins).map(([k,[name,cost,c]])=>btn('skin:'+k,`<i style="background:${c};width:18px;height:18px;border-radius:50%"></i>${name} · ${k===(state.prefs.skin||'lime')?'Выбран':own.includes(k)||!cost?'Применить':cost+' монет'}`,'row')).join(''))
}
act({skinStore,skin:k=>{
 const own=state.prefs.owned??=[],cost=skins[k][1];
 if(!own.includes(k)&&cost){
 check(availableCoins()>=cost,'Пока недостаточно монет');
 if(!confirm('Потратить '+cost+' монет на цвет питомца?'))return;
 own.push(k)
 }
 state.prefs.skin=k;save();actions.showXp()
}});
const clips={warm:'warm-up',wall:'standing press-up',squat:'squat','bodyweight-squat':'squat','calf-wall':'calf stretch',chest:'chest stretch',sit:'sit to stand',sumo:'wide squat',chin:'pull-up'};
const clipPage='https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/';
function videoCard(id){
 return clips[id]?note('Демонстрация NHS на английском · найди «'+clips[id]+'» на странице. Вариант движения может отличаться.')+btn('nhs','Открыть видео NHS','soft wide'):''
}
act({nhs:()=>onDevice()?window.devices.Browser.open({url:clipPage}):window.open(clipPage,'_blank','noopener,noreferrer')});

