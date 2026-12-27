import { registerRenderer } from './ui/refresh.js';
import { translateText } from './core/i18n.js';
import { interruptPool } from './sessions/pool-recovery.js';
import { initializePoolExercises } from './exercises/pool.js';
import { applySidePolicy } from './exercises/side-policy.js';
import { applyExerciseInstructions } from './exercises/instructions.js';
import { EXERCISES } from './exercises/index.js';
import { initializeEnvironmentMetadata } from './exercises/environment.js';
import { initializeApplication } from './bootstrap.js';
import { state } from './core/model.js';
import { recoverStorage, persistAll, prepareDurableStorage, migrateCurrentStorage } from './storage/repository.js';
import { initTiming } from './sessions/timing.js';
import { settleTimers, heartbeat } from './sessions/index.js';
import { render } from './ui/index.js';
import { poolTick } from './ui/pool.js';
import { registerPWA } from './pwa/client.js';
// One writer per origin, including migrations and reset. The browser releases
// this lock automatically when this document closes.
export async function writerAvailable(){
 if(!globalThis.navigator?.locks?.request)return true;
 return new Promise((resolve,reject)=>{
  navigator.locks.request('seagym-writer',{ifAvailable:true},lock=>{
   resolve(!!lock);
   if(lock)return new Promise(done=>window.addEventListener('pagehide',()=>done(),{once:true}));
  }).catch(reject);
 });
}
const writer=await writerAvailable().catch(()=>null);
if(writer){
window.addEventListener?.('pageshow',event=>{if(event.persisted)location.reload();});
registerRenderer(render);
initializeApplication();
initializePoolExercises();
initializeEnvironmentMetadata();
applySidePolicy(EXERCISES);applyExerciseInstructions(EXERCISES);
try { await prepareDurableStorage(); } catch (error) { state.missingWorkouts=error.missing; state.notice = error.message; }
recoverStorage();
interruptPool(state.session);
try { await migrateCurrentStorage(); } catch (error) { state.notice = error.message; }
initTiming(state.session);
persistAll();
settleTimers();
render();
setInterval(()=>{poolTick();if(!state.session?.poolRun)heartbeat();},200);
document.addEventListener('visibilitychange',poolTick);
registerPWA();
window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change',()=>render());
}else{
 const el=document.getElementById('app');
 const panel=document.createElement('main');
 panel.setAttribute('role','alert');
 const message=document.createElement('p');
 message.textContent=translateText(writer===null?'Storage lock unavailable. Please retry.':'SwellReps is already open. Close the other SwellReps tab or window, then tap Retry. If you just installed the app, close the browser tab you installed it from.');
 panel.appendChild(message);
 const retry=document.createElement('button');
 retry.className='btn btn-primary';
 retry.textContent=translateText('Retry');
 retry.onclick=()=>window.location.reload();
 panel.appendChild(retry);
 el.replaceChildren(panel);
 // A blocked window does not initialize storage. Re-enter through normal startup.
 if(writer===false && window.setTimeout){
  let stopped=false;
  window.addEventListener('pagehide',()=>{stopped=true;},{once:true});
  window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
  const poll=async()=>{
   if(stopped)return;
   if(!document.hidden){
    try{
     const available=await navigator.locks.request('seagym-writer',{ifAvailable:true},lock=>!!lock);
     if(available&&!stopped){window.location.reload();return;}
    }catch{return;}
   }
   if(!stopped)window.setTimeout(poll,1500);
  };
  window.setTimeout(poll,1500);
 }
}
