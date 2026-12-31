import { BACKUP_TRANSPORT_BYTES, BACKUP_DECODED_BYTES } from '../core/backup-limits.js';
import { snapshot, persistAll, storageConflict } from './repository.js';
import { settleTimers } from '../sessions/index.js';
import { activeTimerInfo, updateTimerDraft } from '../sessions/timing.js';
let serverExportBusy=false, serverRetryBody=null, serverRetryData=null;
const uploadObservers=new Set();
function subscribeServerExport(fn){uploadObservers.add(fn);return ()=>uploadObservers.delete(fn);}
function notifyServerExport(){for(const fn of uploadObservers){try{fn();}catch{/* A view cannot cancel backup delivery. */}}}
const UPLOAD_STATUS_KEY='seagym_backup_upload_status';
function serverExportStatus(){return serverExportBusy;}
function lastServerExport(){try{return JSON.parse(localStorage.getItem(UPLOAD_STATUS_KEY)||'null');}catch{return null;}}
function recordServerExport(value){try{localStorage.setItem(UPLOAD_STATUS_KEY,JSON.stringify({...lastServerExport(),...value}));}catch{/* Upload receipt still remains visible if local status storage is unavailable. */}notifyServerExport();}
async function exportBackupToServer(token,{fetcher=globalThis.fetch,signal,automatic=false,compress=false}={}){
 if(serverExportBusy)throw Error('An upload is already in progress.');
 if(!automatic&&(!token||token.length<32))throw Error('Server export is not available in this mode.');

 if(storageConflict)throw Error('Resolve the local storage conflict before uploading.');
 serverExportBusy=true;recordServerExport({state:'uploading',attemptAt:Date.now(),message:null});
 try{
  settleTimers();updateTimerDraft(activeTimerInfo());if(!persistAll())throw Error('Local save failed. Your backup was not uploaded.');
  const raw=snapshot(),dataKey=JSON.stringify([raw.lineageId,raw.data]);
  const body=dataKey===serverRetryData&&serverRetryBody?serverRetryBody:JSON.stringify(raw);
  if(new TextEncoder().encode(body).length>BACKUP_DECODED_BYTES)throw Error('Backup exceeds the decoded upload limit. Export a local JSON instead.');
  serverRetryData=dataKey;serverRetryBody=body;
  let uploadBody=body,compressed=false;
  if(compress&&typeof CompressionStream==='function'){
   try{const stream=new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'));uploadBody=await new Response(stream).arrayBuffer();compressed=true;}catch{uploadBody=body;}
  }
  const uploadBytes=typeof uploadBody==='string'?new TextEncoder().encode(uploadBody).length:uploadBody.byteLength;
  if(uploadBytes>BACKUP_TRANSPORT_BYTES)throw Error('Backup exceeds the transport limit. Try compressed upload or export a local JSON.');
  signal?.throwIfAborted();
  const headers={'Content-Type':compressed?'application/gzip':'application/json'};if(compress)headers['X-SeaGym-Backup-Version']='2';
  headers['X-SeaGym-Participant']=raw.lineageId;if(!automatic&&token)headers.Authorization='Bearer '+token;
  recordServerExport({state:'uploading'});
  const response=await fetcher('/.netlify/functions/workout-backups',{method:'POST',headers,body:uploadBody,cache:'no-store',credentials:'omit',signal});
  let result;try{result=await response.json();}catch{throw Error('Server export is not available on this deployment.');}
  if(!response.ok){const messages={json_required:'This deployment needs the updated backup handler before it can accept compressed uploads.',unauthorized:'The server did not accept this upload.',server_not_configured:'Server export has not been configured yet.',storage_unavailable:'Server storage is temporarily unavailable.',backup_too_large:'Backup exceeds the server limit. Export a local JSON instead.',invalid_backup:'The server could not accept this backup.',storage_quota:'Server backup storage is full. Your local history is unchanged.',invalid_compression:'The server could not read the compressed backup.',invalid_participant:'The server could not identify this backup.'};throw Error(messages[result.error]||(response.status===429?'Too many attempts. Please try again later.':'Upload failed. Your local history is unchanged.'));}
  if(typeof result.receipt!=='string'||!/^[a-f0-9]{64}\.json(?:\.gz)?$/.test(result.receipt))throw Error('The server did not confirm receipt. Your local history is unchanged.');
  recordServerExport({state:'received',sentIds:JSON.parse(body).data.history.map(x=>x.id),successAt:Date.now(),receipt:result.receipt,message:null});serverRetryBody=serverRetryData=null;
  return result;
 }catch(error){
  const unknown=error.name==='AbortError'||error instanceof TypeError;
  const message=error.name==='AbortError'?'No confirmation received in time. The server may have received the backup. You can retry.':error instanceof TypeError?'No server confirmation. Check your connection and retry.':error.message;
  recordServerExport({state:unknown?'unconfirmed':'error',message});throw Error(message);
 }finally{serverExportBusy=false;notifyServerExport();}
}
export { subscribeServerExport, exportBackupToServer, serverExportStatus, lastServerExport };
