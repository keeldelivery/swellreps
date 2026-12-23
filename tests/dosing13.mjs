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
