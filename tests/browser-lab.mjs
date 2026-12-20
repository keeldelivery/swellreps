// Explicit local-only browser acceptance harness. Never included in dist/ZIP.
const info=await(await fetch('./build-info.json?lab='+Date.now())).json();
const load=name=>import('./'+info.assets.find(x=>x.includes('/'+name+'.')).replace(/^\.\//,''));
await load('main');
const core=await load('core-index'),storage=await load('storage-index'),engine=await load('engine-index'),sessions=await load('sessions-index'),database=await load('storage-database'),ui=await load('ui-index');
const panel=document.createElement('section');panel.id='browser-lab';panel.style='padding:16px;background:#10242d;color:white;border:2px solid #3ecfb2;position:relative;z-index:10';
panel.innerHTML='<h2>Local acceptance checks · '+info.version+'</h2><button id="lab-run">Run migration and reload checks</button><pre id="lab-results" style="white-space:pre-wrap"></pre>';document.body.prepend(panel);
const show=value=>document.getElementById('lab-results').textContent=JSON.stringify(value,null,2);
const assert=(value,message)=>{if(!value)throw Error(message);};
const phase=localStorage.getItem('qa-phase');
if(phase==='reload'){
 try{
  const expected=JSON.parse(localStorage.getItem('qa-expected')),head=JSON.parse(localStorage.getItem('seagym_current_snapshot'));
  assert(database.durableStorageInfo().backend==='indexeddb','IndexedDB unavailable');assert(head.storageFormat==='seagym-objects-1','Manifest not compact');
  assert(core.state.history.length===expected.history.length,'History count changed');
  assert(JSON.stringify(core.state.history.map(s=>s.id))===JSON.stringify(expected.history),'History IDs changed');
  assert(core.state.session.id===expected.active,'Active session lost');
  assert(!localStorage.getItem('seagym_v011_snapshot'),'Legacy copy was not archived');
  await database.flushDurableStorage();
  assert(!Object.keys(localStorage).some(k=>k.startsWith('seagym_object_')),'Pending history not flushed');
  const before=JSON.stringify(storage.snapshot().data.history),id=core.state.session.id,original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k==='seagym_current_snapshot')throw new DOMException('Quota','QuotaExceededError');return original.call(this,k,v);};
  try{sessions.finishSession();}finally{Storage.prototype.setItem=original;}
  assert(core.state.session?.id===id,'Failure discarded active session');assert(JSON.stringify(core.state.history)===before,'Failure changed history');
  storage.recoverStorage();assert(core.state.session?.id===id,'Failed finish became committed on recovery');
  const report={version:info.version,build:info.release,environment:'Real Chromium IAB; production native modules; synthetic history',passed:true,checks:['real IndexedDB migration','verified legacy archive','compact manifest','three history IDs preserved on reload','active session preserved on reload','pending journal flushed','failed finish rollback','failed finish remains active after recovery'],history:core.state.history.length,physicalAndroid:false};
  show(report);localStorage.setItem('qa-browser-result',JSON.stringify(report));localStorage.removeItem('qa-phase');
 }catch(error){show({passed:false,error:error.stack,backend:database.durableStorageInfo(),keys:Object.keys(localStorage),legacyLineage:JSON.parse(localStorage.getItem('seagym_v011_snapshot')||'null')?.lineageId,currentLineage:storage.snapshot().lineageId,notice:core.state.notice});}
}
document.getElementById('lab-run').onclick=async()=>{
 try{
  core.state.profile={...core.DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'strength'};core.state.session=null;core.state.history=[];
  core.state.checkinDraft={zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',restQuality:'rested',painToday:false,duration:20,selectionSeed:123};
  const gym=core.activeGymProfile();
  for(let i=0;i<3;i++){
   const s=engine.generateWorkout(core.state.profile,gym,core.state.checkinDraft,20);s.startedAt=Date.now()-600000;s.endedAt=s.completedAt=Date.now();s.finished=true;s.completed=false;s.elapsedSec=600;s.clock={elapsedMs:600000,runningSince:null};s.activeTimer=null;s.rest=null;delete s.timing;delete s.performanceWindow;core.state.history.push(s);
  }
  core.state.session=engine.generateWorkout(core.state.profile,gym,core.state.checkinDraft,20);
  const raw=storage.snapshot();storage.validateImport(raw);
  localStorage.setItem('seagym_current_snapshot',JSON.stringify(raw));localStorage.setItem('seagym_v011_snapshot',JSON.stringify(raw));
  await database.migrateDurableStorage(raw,['seagym_current_snapshot','seagym_v011_snapshot']);
  localStorage.setItem('qa-expected',JSON.stringify({history:core.state.history.map(s=>s.id),active:core.state.session.id}));localStorage.setItem('qa-phase','reload');location.reload();
 }catch(error){show({passed:false,error:error.stack,backend:database.durableStorageInfo(),keys:Object.keys(localStorage),legacyLineage:JSON.parse(localStorage.getItem('seagym_v011_snapshot')||'null')?.lineageId,currentLineage:storage.snapshot().lineageId,notice:core.state.notice});}
};
