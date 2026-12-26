'use strict';
const legacyKey='yf:v1:'+location.pathname.replace(/index\.html$/,'');
let db,revision=0,queue=Promise.resolve(),failed=false;
function openDB(){
 return new Promise((ok,no)=>{
  const req=indexedDB.open(legacyKey.replace('v1:','v2:'),2);
  req.onupgradeneeded=()=>{
    for(const k of ['diary','images'])if(!req.result.objectStoreNames.contains(k))req.result.createObjectStore(k)
  };
  req.onerror=()=>no(req.error);req.onblocked=()=>no(Error('Закрой другие вкладки дневника.'));
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>db.close();ok()}
 })
}
const readDB=(store,key)=>new Promise((resolve,reject)=>{
 const q=db.transaction(store).objectStore(store).get(key);
 q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)
});
function persist(snapshot,images){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['diary','images'],'readwrite');
  const store=tx.objectStore('diary'),checkRev=store.get('revision');
  let conflict=false;
  checkRev.onsuccess=()=>{
   if((checkRev.result||0)!==revision){conflict=true;tx.abort();return}
   const photos=tx.objectStore('images');
   if(images.clear)photos.clear();
   for(const [id,data] of images.put||[])photos.put(data,id);
   for(const id of images.remove||[])photos.delete(id);
   store.put(snapshot,'root');store.put(revision+1,'revision')
  };
  tx.oncomplete=()=>{revision++;resolve(true)};
  tx.onabort=()=>reject(Error(conflict?'Дневник изменён в другой вкладке. Сохрани копию и перезагрузи.':'Запись не удалась. Проверь свободное место и сохрани копию.'))
 })
}
function storageWarning(e){
 failed=true;
 $('#warning').innerHTML='Сохранение приостановлено. '+esc(e.message)+' '+btn('backup','Копия','soft');
 return false
}
function save(images={}){
 if(failed)return Promise.resolve(false);
 state.updatedAt=new Date().toISOString();
 if(state.days[date])Object.assign(state.days[date],record({},state.days[date]));
 const snapshot=structuredClone(state);
 queue=queue.then(()=>failed?false:persist(snapshot,images)).catch(storageWarning);
 return queue
}
async function boot(){
 try{
  await openDB();
  const [stored,rev]=await Promise.all([readDB('diary','root'),readDB('diary','revision')]);
  revision=rev||0;
  if(stored){check(stored.schema===2,'Нужна новая версия приложения.');state=stored}
  else{
   let raw=localStorage.getItem(legacyKey);
   state=migrate(raw?JSON.parse(raw):null);
   if(await save()){
    if(raw){localStorage.removeItem(legacyKey);toast('Старый дневник перенесён')}
   }else if(!raw){
    // Concurrent first launch. Reuse an existing commit only before any user input.
    const committed=await readDB('diary','root');
    if(committed?.schema===2){
     const read=db.transaction('diary','readonly').objectStore('diary');
     const take=key=>new Promise((resolve,reject)=>{const q=read.get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
     [state,revision]=await Promise.all([take('root'),take('revision')]);failed=false;$('#warning').textContent=''
    }
   }
  }
  const last=allDates().reverse().find(d=>sessionAt(d)&&!sessionAt(d).done);
  if(last){date=last;page='session'}
  render();if(!state.started)welcome()
 }catch(e){
  app.innerHTML=card('Не удалось открыть хранилище. Проверь доступ к данным сайта и обнови страницу.'+big('reload','Повторить'));
  console.warn('YOGA FIT: storage unavailable')
 }
}
