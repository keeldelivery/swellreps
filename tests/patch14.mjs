import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');

function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
const we=fresh('cabin_march',2);
for(const n of [1,2]){
 we.selectedSet=n;
 const html=u.renderPlayer();
 assert.equal(html.match(/class="set-clock-controls"/g)?.length,1);
 assert(html.includes('data-work-clock="'+n+'"'));
 assert(html.indexOf('set-clock-controls')<html.indexOf('class="set-list '));
 assert(!/exercise-nav|tl-step|Rest: |prev-exercise|next-exercise|meta-row/.test(html));
}
c.state.session.rest={nextSet:2,remainingMs:90000,total:90,running:false};
assert.match(u.renderRestModal(),/next-dose" data-no-translate>Work time · /);
c.state.session.rest=null;
assert(!u.renderProfileReadOnly().includes('Timer help'));
const menu={open:true,contains:t=>t==='inside',querySelector:()=>null};
const old=document.querySelectorAll;
document.querySelectorAll=()=>[menu];
u.closeHistoryMenus({type:'click',target:'inside'});assert(menu.open);
u.closeHistoryMenus({type:'click',target:'outside'});assert(!menu.open);
menu.open=true;u.closeHistoryMenus({type:'keydown',key:'Escape'});assert(!menu.open);
document.querySelectorAll=old;
const session={date:'2026-12-23T12:00:00Z',elapsedSec:1800},metrics={measurements:[{date:'2026-12-22',kg:80},{date:'2026-12-24',kg:90}]};
assert.equal(u.historyEnergy(session,metrics,1),140);
assert.equal(u.historyEnergy(session,undefined,1),null);
assert.equal(u.historyEnergy(session,metrics,0),null);
assert.equal(u.historyEnergy({...session,poolRun:{}},metrics,1),null);
storage.persistAll();
const raw=structuredClone(storage.snapshot());
delete raw.backupGroupId;
raw.lineageId='old-source-id';
const restore=x=>storage.importBackup(x,storage.validateImport(x),localStorage.getItem(storage.CURRENT_KEY));
restore(raw);
const first=storage.snapshot();
assert.equal(first.backupGroupId,raw.lineageId);
assert.notEqual(first.lineageId,raw.lineageId);
restore(first);
const current=storage.snapshot();
assert.notEqual(current.lineageId,first.lineageId);
assert.equal(current.backupGroupId,raw.lineageId);
assert.equal(storage.sameRecoveryScope(first,current),false);
assert(storage.storageContextText().includes(raw.lineageId.slice(-8)));
const {createBackupHandler}=await import('../netlify/lib/backup-api.mjs');
const hashes=[];
const handler=createBackupHandler({getStore:()=>({get:async()=>null,list:async function*(){yield {blobs:[]}},set:async(k,v,o)=>hashes.push(o.metadata.participant)}),env:k=>k==='SEAGYM_BACKUP_UPLOAD_TOKEN'?'u'.repeat(40):k==='SEAGYM_BACKUP_UPLOAD_ENABLED'?'true':k==='SEAGYM_BACKUP_READ_TOKEN'?'r'.repeat(40):''});
const {analyticsExport}=await import('../scripts/analytics-export.mjs');
const participant=item=>analyticsExport({...item,data:{history:[{id:'same-workout'}]}});
assert.deepEqual(participant(raw),participant(current));
for(const version of ['1','2'])for(const item of [raw,first,current]){
 const res=await handler(new Request('https://example.netlify.app/.netlify/functions/workout-backups',{method:'POST',headers:{Authorization:'Bearer '+'u'.repeat(40),'content-type':'application/json','X-SeaGym-Participant':item.lineageId,'X-SeaGym-Backup-Version':version},body:JSON.stringify(item)}));
 assert(res.ok,await res.text());
}
assert.equal(hashes.length,6);assert.equal(new Set(hashes).size,1);
assert(await storage.resetAllData());
assert.notEqual(storage.snapshot().backupGroupId,current.backupGroupId);
assert.equal(storage.snapshot().backupGroupId,storage.snapshot().lineageId);
console.log('PASS patch14 player, menus, history energy, portable backup group and isolated imports');
