import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const rows=[];const advance=ms=>{h.clock.now+=ms;s.heartbeat()};
function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
const w=fresh('SG-0038',2);
s.switchBridgeMode('hold');assert.equal(w.exerciseId,'SG-0039');assert(w.targetDurationSec>0);storage.validateImport(storage.snapshot());
s.switchBridgeMode('reps');assert.equal(w.exerciseId,'SG-0038');assert(w.targetReps>0);storage.validateImport(storage.snapshot());
console.log('PASS distinct bridge modes');
const log={completed:true,actualReps:8,setNumber:1,timing:{source:'manual'},performance:{source:'rest_to_log',confidence:'estimated',instanceId:'a',setNumber:1,startMs:0,endMs:20000}};
const sample={timing:{segments:[{kind:'waiting',context:'timer_unverified',fromMs:0,toMs:10000},{kind:'waiting',context:'unclassified',fromMs:10000,toMs:20000}]},blocks:{main:[{instanceId:'a',actualSets:[log,log]}]}};
assert.equal(u.estimatedSetWindows(sample,20),10);
log.performance.instanceId='b';assert.equal(u.estimatedSetWindows(sample,20),0);
console.log('PASS interrupted and duplicate windows');
fresh();c.state.session=null;c.state.route='checkin';Object.assign(c.state.checkinDraft,{zone:'pool',seaState:'calm',poolMode:'aqua',duration:20,restQuality:'poor'});u.render();
await h.click('[data-action="generate-workout"]');await h.click('[data-action="pool-agree"]');
const app=c.state.session;await h.click('[data-action="pool-start"]');
const p=app.poolRun;
assert.equal(p.steps.reduce((n,x)=>n+x.sec,0),1155);assert.equal(app.initialPrediction.totalSec,1155);
const tick=()=>{h.clock.now=p.until;u.poolTick()};
tick();u.poolAction('pool-toggle');u.poolAction('pool-forward');assert.equal(p.at,2);assert.equal(p.steps[1].reported,0);
u.poolAction('pool-toggle');
while(p.at<p.steps.length)tick();
for(const [k,x] of p.steps.entries())if(x.kind==='work')document.getElementById('pool-sec-'+k).value=String(x.reported??x.sec);

await h.click('[data-action="pool-save"]');
assert.equal(document.querySelectorAll('[data-difficulty-slider]').length,1);
document.getElementById('difficulty-percent').value='50';await document.getElementById('difficulty-percent').emit('input');
assert.equal(c.state.checkinDraft.restQuality,'not_reported');assert.equal(c.state.checkinDraft.duration,45);
assert.equal(app.dailyCheckIn.restQuality,'poor');assert.equal(app.feedback.difficulty,'good');
assert.equal(app.blocks.warmup[0].actualSets.length,0);
const totals=s.measuredTotals(app).totals;console.log(totals);
assert.equal(totals.work,510);assert.equal(totals.preparation,60);assert.equal(totals.rest_sets+totals.rest_exercises,495);
storage.validateImport(storage.snapshot());
console.log('PASS pool forecast, skip, timing, feedback and same-day reset');
const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
for(const [languages,second] of [[['uk-UA','uk'],'uk'],[['es','ru-RU'],'ru'],[['en-US'],'ru'],[[],'ru']]){
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{languages}});
 const order=i18n.availableLanguages().map(x=>x.code);
 assert.equal(order[0],'en');assert.equal(order[1],second);assert.equal(order.length,new Set(order).size);
}
if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;
console.log('PASS language preferences');
const prior=fresh('SG-0244',1),base=c.state.session;
function observed(n,day){
 const sample=structuredClone(base),row=sample.blocks.main[0];
 sample.version='0.1.4';sample.id='test-'+day;sample.completed=sample.finished=true;sample.completedAt=sample.endedAt=Date.now()-day*86400000;
 sample.startedAt=sample.endedAt-600000;sample.elapsedSec=600;
 sample.feedback={difficulty:'good',pain:'no',seaChange:'same'};
 row.targetReps=11;row.actualSets=[{setNumber:1,actualReps:n,completed:true,countScope:'total',timestamp:sample.endedAt}];return sample;
}
c.state.history=[observed(22,1),observed(10,2)];
const guarded=e.makeExtraPlan(db.findExercise('SG-0244'),base,1);
assert.equal(guarded.progression.reason,'Unconfirmed single-set increase');assert(guarded.targetReps<=11);
c.state.history=[observed(22,1),observed(20,2)];
assert(e.makeExtraPlan(db.findExercise('SG-0244'),base,1).targetReps>=20);
console.log('PASS isolated spike and comparable baseline');

// Reuse the real saved pool session and imported history fixture above.
const metrics={measurements:[{date:'2020-01-01',kg:80}]};
assert.equal(u.historyEnergy(app,metrics,7),Math.round(80*(450*5.5+60*2.5)/3600));
const swim={date:app.date,elapsedSec:900,dailyCheckIn:{zone:'pool'},blocks:{main:[{exerciseId:'sg19_pool_swim',actualSets:[{completed:true,actualDurationSec:600},{skipped:true,actualDurationSec:60}]}]}};
assert.equal(u.historyEnergy(swim,metrics,1),77);
assert.equal(u.historyEnergy({...swim,elapsedSec:30},metrics,1),null);
assert.equal(u.historyEnergy(swim,null,1),null);
assert.equal(u.historyEnergy({...swim,blocks:{}},metrics,1),null);
console.log('PASS active pool intervals only');
const bridge=fresh('SG-0038',3),today=c.state.session;
function work(day,target,actual=target,poor=false){
 const sample=observed(actual,day);
 sample.dailyCheckIn={...today.dailyCheckIn,restQuality:poor?'poor':'not_reported'};
 sample.blocks.main=[{...bridge,targetReps:target,actualSets:Array.from({length:3},(_,i)=>({completed:true,setNumber:i+1,actualReps:actual,targetReps:target,actualWeightKg:0,countScope:'total',timestamp:sample.endedAt}))}];
 return sample;
}
const manual=()=>e.makeExtraPlan(db.findExercise('SG-0038'),today,3).targetReps;
c.state.history=[work(5,15)];
assert.equal(manual(),16);
c.state.history.unshift(work(3,12,12,true));
assert.equal(manual(),15);
c.state.history.push(work(7,15));
assert.equal(manual(),15);
c.state.history[0]=work(3,12,10,true);
// 0.2.0: repeat the assigned reduced dose, retaining capability separately.
assert.equal(manual(),12);
console.log('PASS recovery hold and missed prescription');
for(const [n,step] of [[2,0],[3,5],[6,10],[9,15]])assert.equal(e.transitionReduction(75,Array(n).fill(55)),step);
assert.equal(e.transitionReduction(75,[70,70,70,70,70,70]),5);
assert.equal(e.transitionReduction(75,[0,60,55]),0);
const rests=end=>[1,2,3,4,5,6].map(()=>({timing:{segments:[{kind:'rest_sets',restId:'x',precision:'measured',restEnd:end,baseRestSec:40,fromMs:0,toMs:60000}]}}));
assert.equal(e.restObservation({},'rest_sets',rests('skipped')).value,1);
assert(e.restObservation({},'rest_sets',rests('completed')).value>1);
console.log('PASS transition steps and skipped rests');
fs.writeFileSync('tests/results/patch15.mjs.json',JSON.stringify({passed:8,total:8}));
