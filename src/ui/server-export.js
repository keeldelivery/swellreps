import { subscribeServerExport, exportBackupToServer, lastServerExport, serverExportStatus } from '../storage/server-export.js';
import { state } from '../core/model.js';
import { locale, translateText } from '../core/i18n.js';
function serverExportHTML(){return `<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="server-export-title"><section class="modal-card server-export"><header class="inv-modal-head"><h2 id="server-export-title">Export JSON to server</h2><button type="button" class="icon-btn" data-server-close aria-label="Close">×</button></header><p>The backup includes your profile, weight, equipment, saved workouts and the current session. Upload it only if you want to share it with the project owner for testing.</p><p class="small">Kept until the project owner deletes it. Testing only; no shared model training.</p><label for="server-upload-code" data-no-translate>${locale()==='ru'?'Код доступа':locale()==='uk'?'Код доступу':'Access code'}</label><input id="server-upload-code" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" data-no-translate><p data-server-status role="status" aria-live="polite" tabindex="-1"></p><button class="btn btn-primary" data-server-submit>Upload backup</button></section></div>`;}
let serverExportCleanup=null;
function bindServerExport(close){
 serverExportCleanup?.();
 const status=document.querySelector('[data-server-status]'),submit=document.querySelector('[data-server-submit]');if(!status||!submit)return;
 let disposed=false,abort=null,timeout=null;
 const show=value=>{if(!disposed){
  const last=lastServerExport();
  const fresh=last?.state==='received'&&state.history.some(x=>!last.sentIds?.includes(x.id));
  status.textContent=fresh?({ru:'Готово к отправке',uk:'Готово до надсилання'}[locale()]||'Ready to send'):translateText(value);
 }};
 const previous=lastServerExport();
 show(previous?.state==='received'?'Backup received. Thank you for helping test SwellReps.':previous?.state==='uploading'?'The last upload has no confirmed result. You can retry.':previous?.message||'Ready to upload.');
 const leave=()=>{unsubscribe();disposed=true;abort?.abort();clearTimeout(timeout);document.removeEventListener('keydown',keys);close();queueMicrotask(()=>document.querySelector('[data-action=export-server]')?.focus({preventScroll:true}));};
 const keys=event=>{if(event.key==='Escape'){event.preventDefault();leave();}if(event.key==='Tab'){const items=[...document.querySelectorAll('.server-export button,.server-export input')].filter(e=>!e.disabled&&!e.hidden),first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
 const unsubscribe=subscribeServerExport(()=>{if(disposed)return;const current=lastServerExport();submit.disabled=serverExportStatus();show(current?.state==='received'?'Backup received. Thank you for helping test SwellReps.':current?.state==='uploading'?'Uploading…':current?.message||'Ready to upload.');});
 submit.disabled=serverExportStatus();
 document.addEventListener('keydown',keys);serverExportCleanup=()=>{disposed=true;abort?.abort();clearTimeout(timeout);unsubscribe();document.removeEventListener('keydown',keys);};
 document.querySelector('[data-server-close]')?.addEventListener('click',leave);
 submit.addEventListener('click',async()=>{
  if(serverExportStatus())return;
  abort=new AbortController();submit.disabled=true;show('Uploading…');status.focus({preventScroll:true});timeout=setTimeout(()=>abort.abort(),30000);
  try{await exportBackupToServer(document.getElementById('server-upload-code')?.value,{compress:true,signal:abort.signal});show('Backup received. Thank you for helping test SwellReps.');if(!disposed){submit.hidden=true;document.getElementById('server-upload-code').value='';}}
  catch(error){show(error.message);if(!disposed){submit.disabled=false;submit.textContent=translateText('Retry upload');}}
  finally{clearTimeout(timeout);}
 });
 queueMicrotask(()=>submit.focus({preventScroll:true}));
}
export { serverExportHTML, bindServerExport };
