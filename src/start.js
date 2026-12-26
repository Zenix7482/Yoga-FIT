'use strict';
let unlocking=false,lockedUI=false,booted=false;
const lockEnabled=()=>onDevice()&&localStorage.getItem('yf.lock')==='1';
async function prove(){
 const plugin=window.devices.BiometricAuth;
 const b=await plugin.checkBiometry();
 check(b.isAvailable||b.deviceIsSecure,'Сначала включи блокировку экрана телефона.');
 await plugin.authenticate({reason:'Открыть личный дневник',androidTitle:'YOGA FIT',allowDeviceCredential:true})
}
async function unlock(){
 if(unlocking)return;
 unlocking=true;
 try{
  await prove();lockedUI=false;document.documentElement.classList.remove('locked');
  $('#gate').hidden=true;if(!booted){booted=true;await boot()}
 }catch{toast('Для открытия дневника подтверди вход на телефоне.')}finally{unlocking=false}
}
function lockScreen(){
 if(unlocking||!lockEnabled())return;
 lockedUI=true;
 document.documentElement.classList.add('locked');
 const gate=$('#gate');gate.hidden=false;gate.innerHTML='<h1>YOGA FIT</h1>'+big('unlockScreen','Открыть дневник')
}
act({unlockScreen:unlock,lockPrefs:async()=>{
 const active=lockEnabled();
 check(confirm((active?'Выключить':'Включить')+' блокировку приложения? Используется проверка телефона при запуске и после ухода в фон. Она не шифрует базу данных.'));
 unlocking=true;
 try{await prove();localStorage.setItem('yf.lock',active?'0':'1');commit(active?'Блокировка выключена':'Блокировка включена')}finally{unlocking=false}
}});
function startApp(){
 if(onDevice())window.devices.App.addListener('appStateChange',({isActive})=>{if(!isActive)lockScreen()});
 if(lockEnabled())lockScreen();else{booted=true;boot()}
}
if(typeof localStorage!=='undefined')startApp()
