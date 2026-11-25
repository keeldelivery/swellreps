import { snapshot, persistAll, storageConflict } from './index.js';
import { settleTimers, activeTimerInfo, updateTimerDraft } from '../sessions/index.js';
let serverExportBusy=false;
function serverExportStatus(){return serverExportBusy;}
async function exportBackupToServer(token,{fetcher=globalThis.fetch,signal}={}){
 if(serverExportBusy)throw Error('An upload is already in progress.');
 if(!token||token.length<32)throw Error('Enter the tester upload code.');
 if(storageConflict)throw Error('Resolve the local storage conflict before uploading.');
 serverExportBusy=true;
 try{
  settleTimers();updateTimerDraft(activeTimerInfo());if(!persistAll())throw Error('Local save failed. Your backup was not uploaded.');
  const body=JSON.stringify(snapshot());if(new TextEncoder().encode(body).length>4*1024*1024)throw Error('Backup exceeds the server limit. Export a local JSON instead.');
  const response=await fetcher('/.netlify/functions/workout-backups',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body,cache:'no-store',credentials:'omit',signal});
  let result;try{result=await response.json();}catch{throw Error('Server export is not available on this deployment.');}
  if(!response.ok){const messages={unauthorized:'The upload code was not accepted.',server_not_configured:'Server export has not been configured yet.',storage_unavailable:'Server storage is temporarily unavailable.',backup_too_large:'Backup exceeds the server limit. Export a local JSON instead.',invalid_backup:'The server could not accept this backup.'};throw Error(messages[result.error]||'Upload failed. Your local history is unchanged.');}
  if(typeof result.receipt!=='string'||!/^[a-f0-9]{64}\.json$/.test(result.receipt))throw Error('The server did not confirm receipt. Your local history is unchanged.');
  return result;
 }catch(error){if(error.name==='AbortError')throw Error('Upload timed out. Your local history is unchanged.');if(error instanceof TypeError)throw Error('No server connection. Your local history is unchanged.');throw error;}finally{serverExportBusy=false;}
}
export { exportBackupToServer, serverExportStatus };
