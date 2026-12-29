import { BACKUP_TRANSPORT_BYTES, BACKUP_DECODED_BYTES, BACKUP_HISTORY_LIMIT } from '../../src/core/backup-limits.js';
import { gzipSync, gunzipSync } from 'node:zlib';
import { timingSafeEqual, createHash } from 'node:crypto';
const MAX_BACKUP_BYTES=BACKUP_TRANSPORT_BYTES;
function canonicalBackup(value){
 if(Array.isArray(value))return '['+value.map(canonicalBackup).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalBackup(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
function backupDataIdentity(raw){return canonicalBackup({identityVersion:1,app:raw.app,schemaVersion:raw.schemaVersion,lineageId:raw.lineageId,data:raw.data});}

function backupResponse(status,value){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
function backupAuth(request,secret){if(typeof secret!=='string'||secret.length<32)return false;const supplied=request.headers.get('authorization')||'';const expected='Bearer '+secret;return timingSafeEqual(createHash('sha256').update(supplied).digest(),createHash('sha256').update(expected).digest());}
// The portable group is metadata only. Keep upload checks and deduplication scoped to the local lineage.
function participantHash(raw){
 const group=typeof raw.backupGroupId==='string'&&/^[a-zA-Z0-9_-]{1,200}$/.test(raw.backupGroupId)?raw.backupGroupId:raw.lineageId;
 return createHash('sha256').update(group).digest('hex');
}
function validBackupShape(raw){return raw&&raw.app==='SeaGym'&&raw.schemaVersion===4&&typeof raw.lineageId==='string'&&raw.lineageId.length>0&&raw.lineageId.length<=200&&Number.isSafeInteger(raw.revision)&&raw.revision>=0&&raw.data&&Array.isArray(raw.data.history)&&raw.data.history.length<=BACKUP_HISTORY_LIMIT&&Array.isArray(raw.data.gymProfiles)&&raw.data.gymProfiles.length<=100&&raw.data.history.every(s=>s&&typeof s.id==='string'&&s.id.length<=200&&s.blocks&&typeof s.blocks==='object');}
function createBackupHandler({getStore,env}){
 return async function(request){
  const method=request.method;if(!['POST','GET','DELETE'].includes(method))return backupResponse(405,{error:'method_not_allowed'});
  const upload=env('SEAGYM_BACKUP_UPLOAD_TOKEN'),read=env('SEAGYM_BACKUP_READ_TOKEN');
  const automatic=env('SEAGYM_BACKUP_UPLOAD_ENABLED')==='true';
  if(method==='DELETE'){const secret=env('SEAGYM_BACKUP_DELETE_TOKEN');if(!secret||secret.length<32||secret===read||secret===upload)return backupResponse(503,{error:'delete_not_configured'});}
  if(!read||read.length<32||(!automatic&&(!upload||upload.length<32||upload===read)))return backupResponse(503,{error:'server_not_configured'});
  if(method!=='POST'||!automatic){if(!backupAuth(request,method==='POST'?upload:method==='DELETE'?env('SEAGYM_BACKUP_DELETE_TOKEN'):read))return backupResponse(401,{error:'unauthorized'});}
  const requestURL=new URL(request.url),origin=request.headers.get('origin');
  if(method!=='GET'&&origin&&origin!==requestURL.origin)return backupResponse(403,{error:'origin_not_allowed'});
  try{
   const context=env('CONTEXT')||'production',store=getStore({name:context==='production'?'seagym-backup-files-v1':'seagym-backup-files-'+context.replace(/[^a-z0-9-]/gi,'-').slice(0,30),consistency:'strong'});
   if(method==='DELETE'){
    const key=requestURL.searchParams.get('key');
    if(!/^[a-f0-9]{64}\.json(?:\.gz)?$/.test(key||''))return backupResponse(400,{error:'invalid_key'});
    await store.delete(key);return backupResponse(200,{deleted:key});
   }
   if(method==='GET'){
    const key=requestURL.searchParams.get('key');
    if(key){if(!/^[a-f0-9]{64}\.json(?:\.gz)?$/.test(key))return backupResponse(400,{error:'invalid_key'});const value=await store.get(key,{type:key.endsWith('.gz')?'arrayBuffer':'json'});if(!value)return backupResponse(404,{error:'not_found'});return backupResponse(200,key.endsWith('.gz')?JSON.parse(gunzipSync(Buffer.from(value),{maxOutputLength:BACKUP_DECODED_BYTES}).toString('utf8')):value);}
    // Bounded pagination avoids downloading every tester backup for a list request.
    const after=requestURL.searchParams.get('after')||'';if(after&&!/^[a-f0-9]{64}\.json(?:\.gz)?$/.test(after))return backupResponse(400,{error:'invalid_cursor'});
    const entries=[];for await(const page of store.list({paginate:true})){for(const blob of page.blobs){if(blob.key>after)entries.push({key:blob.key});if(entries.length>=100)break;}if(entries.length>=100)break;}
    return backupResponse(200,{files:entries,next:entries.length===100?entries.at(-1).key:null});
   }
   if(!/^application\/(?:json|gzip)(?:;|$)/i.test(request.headers.get('content-type')||''))return backupResponse(415,{error:'json_required'});
   const length=Number(request.headers.get('content-length'));if(Number.isFinite(length)&&length>MAX_BACKUP_BYTES)return backupResponse(413,{error:'backup_too_large'});
   const reader=request.body?.getReader();if(!reader)return backupResponse(400,{error:'empty_backup'});const chunks=[];let bytes=0;
   while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BACKUP_BYTES){await reader.cancel();return backupResponse(413,{error:'backup_too_large'});}chunks.push(Buffer.from(value));}
   let text;try{const input=Buffer.concat(chunks);text=(/^application\/gzip/i.test(request.headers.get('content-type')||'')?gunzipSync(input,{maxOutputLength:BACKUP_DECODED_BYTES}):input).toString('utf8');}catch{return backupResponse(400,{error:'invalid_compression'});}
   if(Buffer.byteLength(text)>BACKUP_DECODED_BYTES)return backupResponse(413,{error:'backup_too_large'});
   let raw;try{raw=JSON.parse(text);}catch{return backupResponse(400,{error:'invalid_json'});}
   if(!validBackupShape(raw))return backupResponse(400,{error:'invalid_backup'});
   if(automatic&&request.headers.get('x-seagym-participant')!==raw.lineageId)return backupResponse(400,{error:'invalid_participant'});
   if(request.headers.get('x-seagym-backup-version')!=='2'){
    const key=createHash('sha256').update(text).digest('hex')+'.json';
    if(store.list&&(!store.get||!await store.get(key,{type:'arrayBuffer'}))){let count=0;const max=Math.max(1,Math.min(10000,Number(env('SEAGYM_BACKUP_MAX_FILES'))||1000));for await(const page of store.list({paginate:true})){count+=page.blobs.length;if(count>=max)return backupResponse(507,{error:'storage_quota'});}}
    await store.set(key,text,{onlyIfNew:true,metadata:{appVersion:String(raw.appVersion||'').slice(0,40),uploadedAt:new Date().toISOString(),participant:participantHash(raw),bytes}});
    return backupResponse(201,{receipt:key,bytes});
   }
   const hash=createHash('sha256').update(backupDataIdentity(raw)).digest('hex'),key=hash+'.json.gz';
   const existing=await store.get(key,{type:'arrayBuffer'});
   if(existing)return backupResponse(200,{receipt:key,bytes,duplicate:true});
   // Bounded global quota, with platform rate limiting. This is not an atomic account counter.
   const maxFiles=Math.max(1,Math.min(10000,Number(env('SEAGYM_BACKUP_MAX_FILES'))||1000));let count=0;
   for await(const page of store.list({paginate:true})){count+=page.blobs.length;if(count>=maxFiles)return backupResponse(507,{error:'storage_quota'});}
   const packed=gzipSync(Buffer.from(text));
   await store.set(key,packed,{onlyIfNew:true,metadata:{identityVersion:1,encoding:'gzip',appVersion:String(raw.appVersion||'').slice(0,40),uploadedAt:new Date().toISOString(),participant:participantHash(raw),bytes:Buffer.byteLength(text),storedBytes:packed.length}});
   return backupResponse(201,{receipt:key,bytes,storedBytes:packed.length,duplicate:false});
  }catch{return backupResponse(503,{error:'storage_unavailable'});}
 };
}
export { createBackupHandler, MAX_BACKUP_BYTES, validBackupShape, backupDataIdentity };
