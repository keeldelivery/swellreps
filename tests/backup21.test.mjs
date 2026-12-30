import assert from 'node:assert/strict';
import fs from 'node:fs';import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createBackupHandler} from '../netlify/lib/backup-api.mjs';
import {BACKUP_TRANSPORT_BYTES,BACKUP_DECODED_BYTES} from '../src/core/backup-limits.js';
const objects=new Map(),results=[];
const store={get:async k=>objects.get(k)||null,set:async(k,v)=>objects.set(k,v),list:async function*(){yield {blobs:[...objects.keys()].map(key=>({key}))};}};
const env=k=>({SEAGYM_BACKUP_UPLOAD_TOKEN:'u'.repeat(40),SEAGYM_BACKUP_READ_TOKEN:'r'.repeat(40),SEAGYM_BACKUP_UPLOAD_ENABLED:'true',CONTEXT:'test'})[k];
const handler=createBackupHandler({getStore:()=>store,env});
const raw={app:'SeaGym',schemaVersion:4,lineageId:'synthetic-large',revision:1,appVersion:'0.2.1',data:{history:Array.from({length:1001},(_,i)=>({id:'synthetic-'+i,blocks:{},notes:'x'.repeat(5200)})),gymProfiles:[]}};
const text=JSON.stringify(raw),packed=gzipSync(text);
async function check(name,fn){try{await fn();results.push({name,passed:true})}catch(error){results.push({name,passed:false,error:error.stack})}}
await check('Compressed full backup above 4 MiB and 1000 records has an exact stored roundtrip',async()=>{
 assert(Buffer.byteLength(text)>BACKUP_TRANSPORT_BYTES);assert(packed.length<BACKUP_TRANSPORT_BYTES);
 const response=await handler(new Request('https://test.invalid/backup',{method:'POST',headers:{authorization:'Bearer '+'u'.repeat(40),'content-type':'application/gzip','x-seagym-participant':raw.lineageId,'x-seagym-backup-version':'2'},body:packed}));
 assert.equal(response.status,201);const receipt=await response.json();const restored=JSON.parse(gunzipSync(objects.get(receipt.receipt)).toString());assert.deepEqual(restored,raw);assert.equal(restored.data.history.length,1001);
});
await check('Uncompressed transport remains bounded independently of decoded backup size',async()=>{
 const response=await handler(new Request('https://test.invalid/backup',{method:'POST',headers:{authorization:'Bearer '+'u'.repeat(40),'content-type':'application/json'},body:text}));assert.equal(response.status,413);
});
await check('Malformed gzip is rejected without a new stored backup',async()=>{
 const before=objects.size;const response=await handler(new Request('https://test.invalid/backup',{method:'POST',headers:{authorization:'Bearer '+'u'.repeat(40),'content-type':'application/gzip'},body:'not gzip'}));assert.equal(response.status,400);assert.equal(objects.size,before);
});
await check('Local validator accepts more than 1000 complete synthetic records without dropping IDs',()=>{
 const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs'),h=createHarness();
 const fixture=JSON.parse(fs.readFileSync('tests/fixtures/schema4-history-six-sessions.sanitized.json'));
 fixture.data.history=Array.from({length:1001},(_,i)=>({...structuredClone(fixture.data.history[0]),id:'bulk-synthetic-'+i}));fixture.data.session=null;
 h.context.largeBackup=fixture;const value=h.run(`(()=>{const data=validateImport(largeBackup);return {count:data.history.length,first:data.history[0].id,last:data.history.at(-1).id}})()`);
 assert.equal(value.count,1001);assert.equal(value.first,'bulk-synthetic-0');assert.equal(value.last,'bulk-synthetic-1000');
});
await check('Decoded and transport limits are deliberately separate',()=>{assert(BACKUP_DECODED_BYTES>BACKUP_TRANSPORT_BYTES);assert.equal(BACKUP_DECODED_BYTES,64*1024*1024)});
const report={environment:'Node Request/Response and isolated fake Blob store; synthetic 5+ MiB/1001-record backup; no network or owner history',passed:results.filter(x=>x.passed).length,total:results.length,results};
fs.mkdirSync('tests/results',{recursive:true});fs.writeFileSync('tests/results/backup21.json',JSON.stringify(report,null,2)+'\n');console.log(`${report.passed}/${report.total} backup21 groups`);for(const r of results.filter(x=>!x.passed))console.error(r.error);if(report.passed!==report.total)process.exitCode=1;
