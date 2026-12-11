import { timingSafeEqual, createHash } from 'node:crypto';
const MAX_BACKUP_BYTES=4*1024*1024;
function backupResponse(status,value){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
function backupAuth(request,secret){if(typeof secret!=='string'||secret.length<32)return false;const supplied=request.headers.get('authorization')||'';const expected='Bearer '+secret;return timingSafeEqual(createHash('sha256').update(supplied).digest(),createHash('sha256').update(expected).digest());}
function validBackupShape(raw){return raw&&raw.app==='SeaGym'&&raw.schemaVersion===4&&typeof raw.lineageId==='string'&&raw.lineageId.length>0&&raw.lineageId.length<=200&&Number.isSafeInteger(raw.revision)&&raw.revision>=0&&raw.data&&Array.isArray(raw.data.history)&&raw.data.history.length<=10000&&Array.isArray(raw.data.gymProfiles)&&raw.data.gymProfiles.length<=100&&raw.data.history.every(s=>s&&typeof s.id==='string'&&s.id.length<=200&&s.blocks&&typeof s.blocks==='object');}
function createBackupHandler({getStore,env}){
 return async function(request){
  const method=request.method;if(!['POST','GET'].includes(method))return backupResponse(405,{error:'method_not_allowed'});
  const upload=env('SEAGYM_BACKUP_UPLOAD_TOKEN'),read=env('SEAGYM_BACKUP_READ_TOKEN');
  const automatic=env('SEAGYM_BACKUP_UPLOAD_ENABLED')==='true';
  if(!read||read.length<32||(!automatic&&(!upload||upload.length<32||upload===read)))return backupResponse(503,{error:'server_not_configured'});
  if(method==='GET'||!automatic){if(!backupAuth(request,method==='POST'?upload:read))return backupResponse(401,{error:'unauthorized'});}
  const requestURL=new URL(request.url),origin=request.headers.get('origin');
  if(method==='POST'&&origin&&origin!==requestURL.origin)return backupResponse(403,{error:'origin_not_allowed'});
  try{
   const context=env('CONTEXT')||'production',store=getStore({name:context==='production'?'seagym-backup-files-v1':'seagym-backup-files-'+context.replace(/[^a-z0-9-]/gi,'-').slice(0,30),consistency:'strong'});
   if(method==='GET'){
    const key=requestURL.searchParams.get('key');
    if(key){if(!/^[a-f0-9]{64}\.json$/.test(key))return backupResponse(400,{error:'invalid_key'});const value=await store.get(key,{type:'json'});return value?backupResponse(200,value):backupResponse(404,{error:'not_found'});}
    // Bounded pagination avoids downloading every tester backup for a list request.
    const after=requestURL.searchParams.get('after')||'';if(after&&!/^[a-f0-9]{64}\.json$/.test(after))return backupResponse(400,{error:'invalid_cursor'});
    const entries=[];for await(const page of store.list({paginate:true})){for(const blob of page.blobs){if(blob.key>after)entries.push({key:blob.key});if(entries.length>=100)break;}if(entries.length>=100)break;}
    return backupResponse(200,{files:entries,next:entries.length===100?entries.at(-1).key:null});
   }
   if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return backupResponse(415,{error:'json_required'});
   const length=Number(request.headers.get('content-length'));if(Number.isFinite(length)&&length>MAX_BACKUP_BYTES)return backupResponse(413,{error:'backup_too_large'});
   const reader=request.body?.getReader();if(!reader)return backupResponse(400,{error:'empty_backup'});const chunks=[];let bytes=0;
   while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BACKUP_BYTES){await reader.cancel();return backupResponse(413,{error:'backup_too_large'});}chunks.push(Buffer.from(value));}
   const text=Buffer.concat(chunks).toString('utf8');let raw;try{raw=JSON.parse(text);}catch{return backupResponse(400,{error:'invalid_json'});}
   if(!validBackupShape(raw))return backupResponse(400,{error:'invalid_backup'});
   if(automatic&&request.headers.get('x-seagym-participant')!==raw.lineageId)return backupResponse(400,{error:'invalid_participant'});
   const hash=createHash('sha256').update(text).digest('hex'),key=hash+'.json';
   // Immutable file upload, not user-account synchronization or a mutable history database.
   await store.set(key,text,{onlyIfNew:true,metadata:{appVersion:String(raw.appVersion||'').slice(0,40),uploadedAt:new Date().toISOString(),participant:createHash('sha256').update(raw.lineageId).digest('hex'),bytes}});
   return backupResponse(201,{receipt:key,bytes});
  }catch{return backupResponse(503,{error:'storage_unavailable'});}
 };
}
export { createBackupHandler, MAX_BACKUP_BYTES, validBackupShape };
