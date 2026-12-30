import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const rows=[];const advance=ms=>{h.clock.now+=ms;s.heartbeat()};
function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
const main=await load('main'),pool=await load('sessions-pool-recovery');
const calf=fresh('deck_calf',1);
calf.targetReps=15;delete calf.drafts;
assert.match(u.nextDose(calf,db.findExercise('deck_calf'),1),/^15 reps$/);
const dumbbell=db.findExercise('SG-0166');
assert.match(u.nextDose({targetReps:7,drafts:{2:{reps:'5',weight:'5'}}},dumbbell,2),/^5 .*× 5 /);
assert.equal((u.renderCheckin().match(/class="chip battery/g)||[]).length,3);
assert(!u.renderPlayer().includes('duration-details'));
assert(!u.renderPlayer().includes('Next Exercise →'));
assert.equal(e.baseTempo(db.findExercise('deck_core')),1.5);
for(const id of ['SG-0112','SG-0072']){
 for(const duration of [20,45,60])for(const base of [45,120]){
 const plan={targetSets:3,restBetweenSetsSec:base,restBetweenExercisesSec:60};
 e.exerciseRestPolicy(plan,db.findExercise(id),{duration},c.state.profile);
 assert.equal(plan.restBetweenSetsSec,Math.max(90,base));
 }
}
const fake={id:'pool-test',clock:{elapsedMs:0,runningSince:1000},poolRun:{steps:[{kind:'prep',sec:30},{kind:'work',sec:90}],at:1,paused:false,until:121000}};
pool.markPoolClock(fake,31000);
const saved=structuredClone(fake);
pool.savePoolCheckpoint(fake,36000);
pool.interruptPool(saved);
assert.equal(saved.clock.elapsedMs,35000);
assert.equal(saved.poolRun.uncertain,true);
assert.equal(saved.clock.runningSince,null);
assert.equal(saved.poolRun.left,85000);
const wrong=structuredClone(fake);wrong.id='different';wrong.clock.elapsedMs=30000;wrong.poolRun.knownLeft=90000;
pool.interruptPool(wrong);assert.equal(wrong.clock.elapsedMs,30000);
pool.clearPoolCheckpoint();
const listeners=[],prior=window.addEventListener;
window.addEventListener=(name,fn)=>{if(name==='pagehide')listeners.push(fn)};
let busy=false;
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(_,opts,fn)=>{
 if(busy)return fn(null);
 busy=true;try{return await fn({})}finally{busy=false}
}}}});
assert(await main.writerAvailable());assert.equal(await main.writerAvailable(),false);
listeners.shift()();await Promise.resolve();assert(await main.writerAvailable());listeners.shift()();
navigator.locks.request=async()=>{throw Error('denied')};await assert.rejects(main.writerAvailable(),/denied/);
window.addEventListener=prior;
console.log('PASS patch13 UI, dose, rest, pool checkpoint and writer lock');
fresh('deck_pushup',1);
const workout=c.state.session;
workout.dailyCheckIn.zone='deck';workout.profileSnapshot.goal='weight_loss';
workout.durationMode='target';workout.recovery.level='standard';
workout.clock={runningSince:h.clock.now,elapsedMs:500000};
const last=s.currentPlayerItem().we;
last.actualSets=[{setNumber:1,completed:true,actualReps:10}];
c.state.playerView='plan';u.render();
assert(u.canExtendWalk(workout));
const original=JSON.stringify(last.actualSets);
await h.click('[data-action="extend-walk"]');
assert.equal(s.currentPlayerItem().we.exerciseId,'deck_walk');
assert.equal(s.currentPlayerItem().we.targetDurationSec,300);
assert.equal(JSON.stringify(last.actualSets),original);
assert.equal(u.canExtendWalk(workout),false);
console.log('PASS optional walk, prior log unchanged');
