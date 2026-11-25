import { exportBackupToServer } from '../storage/server-export.js';
import { translateText } from '../core/i18n.js';
function serverExportHTML(){return `<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="server-export-title"><section class="modal-card server-export"><header class="inv-modal-head"><h2 id="server-export-title">Export JSON to server</h2><button type="button" class="icon-btn" data-server-close aria-label="Close">×</button></header><p>The backup includes your profile, weight, equipment, saved workouts and the current session. Upload it only if you want to share it with the project owner for testing.</p><label for="server-upload-code">Tester upload code</label><input id="server-upload-code" type="password" autocomplete="off" spellcheck="false" autocapitalize="none"><p class="small">The code is not saved in your backup. Local JSON export remains available.</p><p data-server-status role="status" aria-live="polite"></p><button class="btn btn-primary" data-server-submit>Upload backup</button></section></div>`;}
let serverExportCleanup=null;
function bindServerExport(close){
 if(serverExportCleanup)serverExportCleanup();
 const input=document.getElementById('server-upload-code'),status=document.querySelector('[data-server-status]'),submit=document.querySelector('[data-server-submit]');if(!input||!submit)return;
 const abort=new AbortController();let busy=false;
 const leave=()=>{abort.abort();document.removeEventListener('keydown',keys);close();queueMicrotask(()=>document.querySelector('[data-action=export-server]')?.focus({preventScroll:true}));};
 const keys=event=>{if(event.key==='Escape'){event.preventDefault();leave();}if(event.key==='Tab'){const items=[...document.querySelectorAll('.server-export button,.server-export input')].filter(e=>!e.disabled&&!e.hidden),first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
 document.addEventListener('keydown',keys);serverExportCleanup=()=>document.removeEventListener('keydown',keys);
 document.querySelector('[data-server-close]')?.addEventListener('click',leave);
 submit.addEventListener('click',async()=>{if(busy)return;busy=true;submit.disabled=true;input.disabled=true;status.textContent=translateText('Uploading…');const timeout=setTimeout(()=>abort.abort(),30000);
 try{await exportBackupToServer(input.value,{signal:abort.signal});status.textContent=translateText('Backup received. Thank you for helping test SeaGym.');input.value='';submit.hidden=true;}catch(error){status.textContent=translateText(error.message);submit.disabled=false;input.disabled=false;}finally{busy=false;clearTimeout(timeout);}});
 queueMicrotask(()=>input.focus({preventScroll:true}));
}
export { serverExportHTML, bindServerExport };
