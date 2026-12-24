import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const a=await load('engine-adaptive'),rest=await load('engine-personal-rest'),weekly=await load('engine-workload');
const profile=c.state.profile={...c.DEFAULT_PROFILE,goal:'weight_loss',fitnessLevel:'intermediate'};
const g=c.activeGymProfile(),check={...c.state.checkinDraft,energy:'normal',seaState:'calm',zone:'deck',painToday:false,soreness:'none'};
const trial=(work,i)=>({id:'sample'+i,startedAt:Date.now()-i*86400000-100000,endedAt:Date.now()-i*86400000,finished:true,elapsedSec:100,feedback:{difficulty:'good',pain:'no',seaChange:'same'},gymProfileSnapshot:g,dailyCheckIn:check,blocks:{warmup:[],main:[work],cooldown:[],core:[]},timing:{segments:[{exerciseId:'deck_stairs',restId:'r',kind:'rest_sets',precision:'measured',restEnd:'skipped',baseRestSec:45,fromMs:0,toMs:25000}]}});
const stairs={exerciseId:'deck_stairs',targetSets:2,targetReps:12,restBetweenSetsSec:45,actualSets:[1,2].map(setNumber=>({setNumber,completed:true,actualReps:12,countScope:'reps_per_side',timing:{source:'manual'},performance:{confidence:'estimated',source:'rest_to_log',intervalSec:36}}))};
c.state.history=[];
for(let i=1;i<=5;i++){
 c.state.history.push(trial(structuredClone(stairs),i));
 const dose=rest.personalRest(stairs,db.findExercise('deck_stairs'),check);
 assert.equal(dose?.seconds??45,[45,45,40,35,30][i-1]);
}
const tempo=e.tempoObservation(db.findExercise('deck_stairs'),check,c.state.history);
assert.equal(tempo.samples,5);
for(const row of c.state.history)for(const log of row.blocks.main[0].actualSets)log.performance.confidence='interrupted';
assert.equal(e.tempoObservation(db.findExercise('deck_stairs'),check,c.state.history).samples,0);
console.log('PASS gradual stair rest and manual timing exclusion');
for(const sec of [0,1,75]){
 const aqua=trial({exerciseId:'sg19_pool_rail_cycle',targetDurationSec:75,targetSets:16,actualSets:Array.from({length:16},()=>({completed:sec>0,actualDurationSec:sec}))},.75);
 c.state.history=[aqua];
 const plan={targetSets:4,restBetweenSetsSec:45};
 a.applyRecentWorkDose(plan,db.findExercise('ex_rdl'),check);
 assert.deepEqual(plan,{targetSets:4,restBetweenSetsSec:45});
 assert.equal(weekly.rollingWorkload([aqua]).windows[7].patterns.hip_hinge,undefined);
}
c.state.history=[];
const swim={...check,zone:'pool',poolMode:'swim',durationMode:'strict'};
const first=e.generateWorkout(profile,g,swim,60);
assert.equal(first.blocks.main[0].targetSets,5);
const previous=trial(first.blocks.main[0],3);
previous.dailyCheckIn=swim;
previous.blocks.main[0].actualSets=Array.from({length:5},()=>({completed:true,actualDurationSec:120}));
c.state.history=[previous];
assert.equal(e.generateWorkout(profile,g,swim,60).blocks.main[0].targetSets,6);
console.log('PASS aqua dose isolation and confirmed swim progression');

for(const slug of ['flutter','open','curl','ski']){
 const water=trial({exerciseId:'sg19_pool_rail_'+slug,targetDurationSec:75,targetSets:16,actualSets:Array.from({length:16},()=>({completed:true,actualDurationSec:75}))},.75);
 c.state.history=[water];
 const week=weekly.rollingWorkload([water]).windows[7];
 assert.equal(week.cardioMinutes,20);
 assert.deepEqual(Object.keys(week.patterns),['cardio']);
 for(const id of ['ex_rdl','ex_bw_squat']){
  const p={targetSets:4,restBetweenSetsSec:45};
  a.applyRecentWorkDose(p,db.findExercise(id),check);
  assert.deepEqual(p,{targetSets:4,restBetweenSetsSec:45});
 }
}
c.state.history=[trial({exerciseId:'ex_bw_squat',targetSets:5,targetReps:10,actualSets:Array.from({length:5},()=>({completed:true,actualReps:10}))},.75)];
const land={targetSets:4,restBetweenSetsSec:45};
a.applyRecentWorkDose(land,db.findExercise('ex_bw_squat'),check);
assert(land.targetSets<4&&land.restBetweenSetsSec>45);
for(const id of ['SG-0112','SG-0072'])for(const seconds of [45,120]){
 const p={targetSets:4,restLearning:{seconds},restBetweenSetsSec:60,restBetweenExercisesSec:60};
 e.exerciseRestPolicy(p,db.findExercise(id),{...check,duration:45},profile);
 assert.equal(p.restBetweenSetsSec,Math.max(90,seconds));
}
for(const id of ['SG-0071','SG-0166'])for(const [elbow_extension,horizontal_push,expected] of [[10,0,false],[7,6,false],[8,6,true]]){
 assert.equal(e.repeatedArmWork({windows:{7:{patterns:{elbow_extension,horizontal_push}}}},db.findExercise(id)),expected);
}
c.state.history=[];
const rail=db.findExercise('r_lowrow');
for(const available of [false,true]){
 const gym=structuredClone(g);gym.zoneEquipment.deck=available?['low_bar']:[];
 for(const manual of [true,false])assert.equal(e.exerciseAllowed(rail,gym,check,manual),available);
}
for(const sec of [90,120]){
 const prior=structuredClone(previous);prior.blocks.main[0].targetDurationSec=sec;
 prior.blocks.main[0].actualSets.forEach(x=>x.actualDurationSec=sec);
 c.state.history=[prior];
 for(const energy of ['normal','low']){
  const session=e.generateWorkout(profile,g,{...swim,energy},60);
  const work=session.blocks.main[0];
  assert.equal(work.targetSets,energy==='low'?(sec===90?5:6):(sec===90?4:6));
  assert.equal(session.blocks.cooldown[0].targetDurationSec,60);
 }
}
console.log('PASS 0.1.4 water/land controls, rest, arm thresholds, low bar and pool transitions');
const progression=await load('engine-progression');
for(const duration of [65,150]){
 const jog={exerciseId:'deck_jog',targetDurationSec:duration,targetSets:2,actualSets:[1,2].map(setNumber=>({setNumber,completed:true,actualDurationSec:duration}))};
 c.state.history=[trial(jog,2),trial(jog,4)];
 const next=progression.applyProgression({...jog,actualSets:[]},db.findExercise('deck_jog'),g,check);
 assert.equal(next.targetDurationSec,duration===65?75:180);
}
console.log('PASS stable deck jog increments');
c.state.history=[];
for(const duration of [20,45,60])for(const poolMode of ['aqua','swim'])for(const energy of ['normal','low']){
 const plan=e.generateWorkout(profile,g,{...check,duration,zone:'pool',durationMode:'strict',poolMode,energy},duration);
 assert.equal(plan.blocks.cooldown.length,1);
 assert(plan.prediction.totalSec<=duration*60);
 assert(u.poolSchedule(plan).reduce((sum,x)=>sum+x.sec,0)<=duration*60);
}
console.log('PASS 12 pool time budgets with cooldown');
const work=(exerciseId,n)=>({exerciseId,targetSets:n,targetReps:10,actualSets:Array.from({length:n},()=>({completed:true,actualReps:10}))});
for(const days of [6,8]){
 const arm=trial(work('SG-0071',10),days);
 arm.blocks.main.push(work('deck_pushup',6));
 const load7=weekly.rollingWorkload([arm]);
 assert.equal(e.repeatedArmWork(load7,db.findExercise('SG-0166')),days===6);
}
console.log('PASS weekly arm threshold expires');
