import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const rows=[];const advance=ms=>{h.clock.now+=ms;s.heartbeat()};
function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
async function test(name,fn){try{fresh();c.activeGymProfile().poolStandingFooting=true;await fn();rows.push({name,passed:true});console.log('PASS',name)}catch(error){rows.push({name,passed:false,error:error.stack});console.error('FAIL',name,error.message)}}
const start=async()=>{await h.click('[data-action="timer-toggle"][data-n="1"]');advance(3000)};
let w=fresh('SG-0177',2);assert(w.targetReps&& !w.targetDurationSec&&db.findExercise(w.exerciseId).perSide);
for(const left of [1,3,4,5,6]){
 w=fresh();s.setSetTarget(1,20);await start();advance((20-left)*1000);
 s.adjustSetTarget(1,-5);
 const d=s.rowDraft(w,1);
 if(left<=5){
 assert.equal(w.targetDurationSec,20);assert(!d.timer);advance(8000);assert(!d.timer);await start();assert.equal(d.timer.segmentMs,20000);
 }else assert.equal(d.timer.remainingMs,1000);
}
console.log('PASS plank and timer boundary');
fresh();c.state.session=null;c.state.route='checkin';Object.assign(c.state.checkinDraft,{zone:'pool',seaState:'slight',poolMode:'aqua',duration:20});u.render();
await h.click('[data-action="generate-workout"]');assert(c.state.poolIntro&&!c.state.session);
await h.click('[data-action="pool-back"]');assert(!c.state.session);
await h.click('[data-action="generate-workout"]');await h.click('[data-action="pool-agree"]');
const app=c.state.session;assert(app);assert.equal(app.clock.runningSince,null);
await h.click('[data-action="pool-start"]');const p=app.poolRun;assert(p);
const tick=ms=>{h.clock.now+=ms;u.poolTick()};
tick(30000);assert.equal(p.at,0);tick(30000);assert.equal(p.at,1);tick(1500);await h.click('[data-action="pool-toggle"]');tick(100000);assert.equal(p.at,1);
await h.click('[data-action="pool-toggle"]');
storage.validateImport(storage.snapshot());
const restored=storage.validateImport(storage.snapshot()).session;
assert.equal(restored.poolRun.at,p.at);
const invalid=structuredClone(storage.snapshot());invalid.data.session.poolRun.steps[1].i=999;
assert.throws(()=>storage.validateImport(invalid));
tick(120000);assert(p.paused && p.uncertain);assert(document.getElementById('pool-fact'));await h.click('[data-action="pool-repeat"]');await h.click('[data-action="pool-toggle"]');
for(let count=0;p.at<p.steps.length&&count<100;count++)tick(p.until-Date.now());
assert.equal(p.at,p.steps.length);
assert(s.flatSequence(app).every(x=>!x.we.actualSets.length));
for(const [k,x] of p.steps.entries())if(x.kind==='work')document.getElementById('pool-sec-'+k).value=k===1?'0':String(x.sec);
await h.click('[data-action="pool-save"]');assert(!c.state.session);assert(c.state.history[0].blocks.main[0].actualSets.length);assert(!c.state.history[0].completed);storage.validateImport(storage.snapshot());
console.log('PASS pool playback and review');
