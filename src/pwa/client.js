import { translateText } from '../core/i18n.js';
import { state } from '../core/model.js';
import { persistAll, storageError, storageConflict } from '../storage/repository.js';
import { hasUnfinishedWork } from './policy.js';
export const RELEASE = '__BUILD_ID__';
let installedHere=false;
let registration, installPrompt, lockTimer;
function saveBeforeUpdate(){persistAll();return !storageError&&!storageConflict;}
function showStatus(message='') {
  const host=document.getElementById('pwa-status');if(!host)return;
  host.replaceChildren();
  const label=document.createElement('span');label.textContent=message||(navigator.onLine?((registration&&!navigator.serviceWorker.controller&&!registration.active)?'Preparing offline access…':''):(navigator.serviceWorker?.controller?'Offline — workouts stay on this device.':'Offline in this page only — reopen online to finish offline setup.'));host.append(label);
  if(installedHere&&!storageError&&!storageConflict){
    const notice=document.createElement('strong');
    notice.textContent=translateText(hasUnfinishedWork(state)?'SwellReps installed. Finish and save your workout before closing this tab. Then open the app while online.':'SwellReps installed. Close this browser tab, then open SwellReps from your home screen while online.');
    host.append(notice);
  }
  if(registration?.waiting){
    const active=hasUnfinishedWork(state);
    if(!message)label.textContent=active?'Update available — install after workout':'Update available';
    if(!active){
      const button=document.createElement('button');
      button.type='button';button.className='btn btn-primary btn-sm';
      button.textContent='Install';button.disabled=Boolean(state.updateLocked);
      button.onclick=()=>requestUpdate();host.append(button);
    }
  }else if(installPrompt){const button=document.createElement('button');button.type='button';button.className='btn btn-ghost btn-sm';button.textContent='Install SwellReps';button.onclick=async()=>{await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;showStatus()};host.append(button)}
  if(message&&!registration&&!hasUnfinishedWork(state)&&'serviceWorker' in navigator){
    const retry=document.createElement('button');
    retry.type='button';retry.className='btn btn-secondary btn-sm';retry.textContent='Check again';
    retry.onclick=()=>{if(!hasUnfinishedWork(state)&&saveBeforeUpdate())location.reload()};host.append(retry);
  }
  for(const el of [label,...host.querySelectorAll?.('button')||[]])el.textContent=translateText(el.textContent);
  host.hidden=!host.textContent;
}
export function requestUpdate(){
  if(!registration?.waiting)return;
  if(hasUnfinishedWork(state)){showStatus('Finish and save the current workout before installing an update.');return}
  if(!saveBeforeUpdate()){showStatus('Update paused: export JSON or resolve the storage warning first.');return}
  registration.waiting.postMessage({type:'REQUEST_ACTIVATION'});
}
function releaseLock(){state.updateLocked=false;clearTimeout(lockTimer);showStatus()}
export async function registerPWA(){
  if(!('serviceWorker' in navigator)){showStatus('This browser does not support offline installation.');return}
  let hadController=Boolean(navigator.serviceWorker.controller);
  try{
    registration=await navigator.serviceWorker.register(new URL('../sw.js',import.meta.url),{scope:new URL('../',import.meta.url).href,updateViaCache:'none'});
    hadController=hadController||Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('message',event=>{
      const m=event.data||{};
      if(m.type==='CAN_UPDATE'){
        const allowed=!hasUnfinishedWork(state)&&saveBeforeUpdate();
        if(allowed){state.updateLocked=true;clearTimeout(lockTimer);lockTimer=setTimeout(releaseLock,8000)}
        event.source?.postMessage({type:'UPDATE_VOTE',token:m.token,allowed,release:RELEASE});
      }else if(m.type==='UPDATE_BLOCKED'){releaseLock();showStatus('Update waiting: another SwellReps tab has unfinished work or did not respond.');}
      else if(m.type==='VERSION_QUERY')event.source?.postMessage({type:'VERSION_REPLY',token:m.token,release:RELEASE});
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(!hadController){hadController=true;showStatus('Offline access ready.');navigator.serviceWorker.controller?.postMessage({type:'RELEASE_READY',release:RELEASE});return;}
      // Never reload an active workout, including one opened after the update vote.
      if(hasUnfinishedWork(state)){releaseLock();showStatus('Update ready. Your current workout continues; reopen after saving.');return}
      if(saveBeforeUpdate())location.reload();
      else showStatus('Update installed. Keep this page open and export JSON before reopening.');
    });
    const watch=worker=>worker?.addEventListener('statechange',()=>showStatus(worker.state==='redundant'&&!registration.active?'Offline setup did not finish. Reopen online or check browser storage.':''));
    registration.addEventListener('updatefound',()=>watch(registration.installing));watch(registration.installing);
    navigator.serviceWorker.controller?.postMessage({type:'RELEASE_READY',release:RELEASE});
    window.addEventListener('online',()=>{showStatus();registration.update().catch(()=>{})});
    window.addEventListener('offline',()=>showStatus());
    window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;showStatus()});
    window.addEventListener('appinstalled',()=>{installPrompt=null;installedHere=true;showStatus()});
    document.addEventListener('click',()=>queueMicrotask(()=>showStatus()));
    document.addEventListener('change',()=>queueMicrotask(()=>showStatus()));
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')showStatus()});
    registration.update().catch(()=>{});showStatus();
  }catch(error){showStatus('Offline setup is unavailable. Keep using this page and export JSON as a backup.');}
}
