import { interruptPool } from './sessions/pool-recovery.js';
import { initializePoolExercises } from './exercises/pool.js';
import { applySidePolicy } from './exercises/side-policy.js';
import { applyExerciseInstructions } from './exercises/instructions.js';
import { EXERCISES } from './exercises/index.js';
import { initializeEnvironmentMetadata } from './exercises/environment.js';
import { initializeApplication } from './bootstrap.js';
import { state } from './core/index.js';
import { recoverStorage, persistAll, prepareDurableStorage, migrateCurrentStorage } from './storage/index.js';
import { initTiming, settleTimers, heartbeat } from './sessions/index.js';
import { render, poolTick } from './ui/index.js';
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
 el.textContent=writer===null?'Storage lock unavailable. / Блокування недоступне. / Ошибка блокировки хранилища.':'SeaGym · Close the other workout tab, then reload. / Закрийте іншу вкладку й оновіть сторінку. / Закройте другую вкладку и обновите страницу.';
 const retry=document.createElement('button');
 retry.className='btn btn-primary';
 retry.textContent='Retry / Повторити / Повторить';
 retry.onclick=()=>window.location.reload();
 el.appendChild(retry);
}
