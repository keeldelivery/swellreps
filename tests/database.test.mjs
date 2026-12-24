import assert from 'node:assert/strict';import fs from 'node:fs';
const memory=new Map(),disk=new Map();let failTransaction=false,failHead=false;
globalThis.localStorage={get length(){return memory.size},key:i=>[...memory.keys()][i]??null,getItem:key=>memory.get(key)??null,setItem(key,value){if(failHead&&key==='seagym_current_snapshot')throw Error('QuotaExceeded');memory.set(key,String(value));},removeItem:key=>memory.delete(key)};
// Transactional asynchronous test double; browser exercises real IndexedDB separately.
globalThis.indexedDB={open(){const request={};queueMicrotask(()=>{request.result={createObjectStore(){},transaction(store,mode){const pending=new Map(disk),tx={error:null,objectStore(){return {get(key){const req={};queueMicrotask(()=>{req.result=structuredClone(pending.get(key));req.onsuccess?.();});return req;},clear(){pending.clear();},put(value,key){pending.set(key,structuredClone(value));}}}};setTimeout(()=>{if(failTransaction&&mode==='readwrite'){tx.error=Error('aborted');tx.onabort?.();}else{disk.clear();for(const entry of pending)disk.set(...entry);tx.oncomplete?.();}},5);return tx;}};request.onsuccess?.();});return request;}};
const load=async()=>import(new URL('../src/storage/database.js?case='+Math.random(),import.meta.url));
const envelope=(revision=1)=>({app:'SeaGym',schemaVersion:4,lineageId:'test-lineage',writerId:'test-tab',revision,data:{history:[{id:'workout',actual:[1,2,3]}],session:null,profile:{role:'master'}}});
const tests=[];async function test(name,fn){try{await fn();tests.push({name,passed:true});console.log('PASS',name);}catch(error){tests.push({name,passed:false,error:error.stack});console.error('FAIL',name,error.message);}finally{failHead=false;failTransaction=false;}}
await test('Verified migration archives legacy copies before freeing their quota',async()=>{memory.clear();disk.clear();const raw=envelope();localStorage.setItem('seagym_current_snapshot',JSON.stringify(raw));localStorage.setItem('legacy-journal',JSON.stringify({...raw,revision:0}));const db=await load();await db.initializeDurableStorage();assert(await db.migrateDurableStorage(raw,['seagym_current_snapshot','legacy-journal']));assert(!memory.has('legacy-journal'));assert(disk.has('legacy:legacy-journal'));assert.deepEqual(db.expandStoredHead(JSON.parse(localStorage.getItem('seagym_current_snapshot'))).data.history,raw.data.history);});
await test('200 fresh module loads retain history in simulated IndexedDB',async()=>{for(let i=0;i<200;i++){const db=await load();await db.initializeDurableStorage();assert.deepEqual(db.expandStoredHead(JSON.parse(localStorage.getItem('seagym_current_snapshot'))).data.history,envelope().data.history);}});
await test('Failed manifest leaves the previous committed history authoritative',async()=>{const db=await load();await db.initializeDurableStorage();const raw=envelope(2);raw.data.history[0].actual.push(4);const before=localStorage.getItem('seagym_current_snapshot');failHead=true;assert.throws(()=>db.commitDurableSnapshot(raw));assert.equal(localStorage.getItem('seagym_current_snapshot'),before);failHead=false;const fresh=await load();await fresh.initializeDurableStorage();assert.deepEqual(fresh.expandStoredHead(JSON.parse(before)).data.history,envelope().data.history);});
await test('Aborted IndexedDB flush retains pending work across a reload',async()=>{const db=await load();await db.initializeDurableStorage();failTransaction=true;const raw=envelope(3);raw.data.history[0].actual.push(5);db.commitDurableSnapshot(raw);await assert.rejects(()=>db.flushDurableStorage());assert([...memory.keys()].some(k=>k.startsWith('seagym_object_')));const fresh=await load();await fresh.initializeDurableStorage();assert.deepEqual(fresh.expandStoredHead(JSON.parse(localStorage.getItem('seagym_current_snapshot'))).data.history,raw.data.history);failTransaction=false;await fresh.flushDurableStorage();});
await test('Failed migration never deletes the legacy source',async()=>{memory.clear();disk.clear();const raw=envelope();localStorage.setItem('seagym_current_snapshot',JSON.stringify(raw));const db=await load();await db.initializeDurableStorage();failTransaction=true;await assert.rejects(()=>db.migrateDurableStorage(raw,['seagym_current_snapshot']));assert.equal(localStorage.getItem('seagym_current_snapshot'),JSON.stringify(raw));});
await test('Missing referenced workout blocks writes rather than replacing history with empty data',async()=>{memory.clear();disk.clear();localStorage.setItem('seagym_current_snapshot',JSON.stringify({...envelope(),storageFormat:'seagym-objects-1',historyRefs:[{id:'missing',key:'missing'}],data:{history:[]}}));const db=await load();await assert.rejects(()=>db.initializeDurableStorage());assert.throws(()=>db.commitDurableSnapshot(envelope()));});
await test('Malformed manifest blocks automatic writes and explicit import preserves original bytes',async()=>{memory.clear();disk.clear();const corrupt='{broken JSON';localStorage.setItem('seagym_current_snapshot',corrupt);const db=await load();await assert.rejects(()=>db.initializeDurableStorage());assert.throws(()=>db.commitDurableSnapshot(envelope()));assert.equal(localStorage.getItem('seagym_current_snapshot'),corrupt);failHead=true;assert.throws(()=>db.commitDurableSnapshot(envelope(),{replaceBlocked:true}));assert.throws(()=>db.commitDurableSnapshot(envelope()));assert.equal(localStorage.getItem('seagym_current_snapshot'),corrupt);failHead=false;db.commitDurableSnapshot(envelope(),{replaceBlocked:true});assert([...memory.entries()].some(([key,value])=>key.startsWith('seagym_recovery_invalid_head_')&&value===corrupt));assert.deepEqual(db.expandStoredHead(JSON.parse(localStorage.getItem('seagym_current_snapshot'))).data.history,envelope().data.history);await db.flushDurableStorage();});
await test('Explicit reset clears a failed recovery state',async()=>{memory.clear();disk.clear();localStorage.setItem('seagym_current_snapshot','broken');const db=await load();await assert.rejects(()=>db.initializeDurableStorage());localStorage.removeItem('seagym_current_snapshot');db.resetDurableRecovery();db.commitDurableSnapshot(envelope());await db.flushDurableStorage();});
await test('Reset waits for an active flush and clears archives and cache', async () => {
  memory.clear(); disk.clear();
  const db = await load();
  await db.initializeDurableStorage();
  disk.set('migration-backup', envelope());
  disk.set('legacy:old', 'backup');
  db.commitDurableSnapshot(envelope());
  const prior = JSON.parse(memory.get('seagym_current_snapshot'));
  await db.eraseWorkoutDatabase();
  assert.equal(disk.size, 0);
  assert.throws(() => db.expandStoredHead(prior));
});
await test('Aborted reset is reported and can be retried', async () => {
  const db = await load();
  memory.clear(); disk.set('legacy:old', 'backup');
  await db.initializeDurableStorage();
  failTransaction = true;
  await assert.rejects(db.eraseWorkoutDatabase());
  assert.equal(disk.size, 1);
  failTransaction = false;
  await db.eraseWorkoutDatabase();
  assert.equal(disk.size, 0);
});
await test('Migration refuses to overwrite a newer manifest', async () => {
  memory.clear(); disk.clear();
  const db = await load();
  await db.initializeDurableStorage();
  const migration = db.migrateDurableStorage(envelope(), []);
  memory.set('seagym_current_snapshot', 'newer');
  await assert.rejects(migration, /Another tab/);
  assert.equal(memory.get('seagym_current_snapshot'), 'newer');
});
await test('Head replacement during staging preserves the new head', async () => {
  memory.clear(); disk.clear();
  const db = await load();
  await db.initializeDurableStorage();
  memory.set('seagym_current_snapshot', 'other');
  assert.throws(() => db.commitDurableSnapshot(envelope(), {expectedHead:null}), /Another tab/);
  assert.deepEqual([...memory.values()], ['other']);
});
const report={version:JSON.parse(fs.readFileSync('package.json')).version,date:new Date().toISOString(),environment:'Asynchronous transaction/failure double; not real browser IndexedDB',passed:tests.filter(x=>x.passed).length,total:tests.length,results:tests};fs.writeFileSync('tests/results/database-results.json',JSON.stringify(report,null,2));console.log(report.passed+'/'+report.total);if(report.passed!==report.total)process.exitCode=1;
