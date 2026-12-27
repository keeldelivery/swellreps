const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-26T12:00:00Z')});
h.run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};state.history=[];state.session=null;`);
const rows=[];let fail=0;
for(const history of ['empty','synthetic'])for(const equipment of ['standard','limited'])for(const readiness of ['normal','poor','low','pain','moderate','rough'])for(const durationMode of ['target','strict'])for(const duration of [45,60])for(let selectionSeed=0;selectionSeed<8;selectionSeed++){
 const input={history,equipment,readiness,durationMode,duration,selectionSeed};h.context.case20=input;
 const result=h.run(`(()=>{
 const c={zone:'cabin',duration:case20.duration,durationMode:case20.durationMode,selectionSeed:case20.selectionSeed,seaState:['moderate','rough'].includes(case20.readiness)?case20.readiness:'calm',energy:case20.readiness==='low'?'low':'normal',soreness:'none',painToday:case20.readiness==='pain',restQuality:case20.readiness==='poor'?'poor':'not_reported'};
 state.history=[];state.session=null;const g=JSON.parse(JSON.stringify(activeGymProfile()));if(case20.equipment==='limited')g.zoneEquipment.cabin=['bodyweight'];
 if(case20.history==='synthetic')for(const days of [12,8,4]){
 const prior=generateWorkout(state.profile,g,{...c,energy:'normal',restQuality:'not_reported',painToday:false,seaState:'calm',duration:20},20);
 prior.id='synthetic-'+days;prior.startedAt=Date.now()-days*86400000;prior.endedAt=prior.completedAt=prior.startedAt+1200000;prior.date=new Date(prior.startedAt).toISOString();prior.finished=prior.completed=true;prior.feedback={difficulty:'good',pain:'no',seaChange:'same',notes:''};prior.elapsedSec=1200;
 for(const {we,ex}of flatSequence(prior))we.actualSets=Array.from({length:we.targetSets},(_,i)=>({setNumber:i+1,completed:true,timestamp:prior.endedAt,targetReps:we.targetReps,actualReps:we.targetReps,targetDurationSec:we.targetDurationSec,actualDurationSec:we.targetDurationSec?we.targetDurationSec*(ex.perSide?2:1):null,countScope:ex.perSide?(we.targetDurationSec?'both_sides_total_seconds':'reps_per_side'):'total',perSide:!!ex.perSide,actualWeightKg:we.suggestedWeightKg,timing:{source:'manual',precision:'reported'}}));
 state.history.push(prior);
 }
 const s=generateWorkout(state.profile,g,c,c.duration);
 const available=flatSequence(s).every(({ex})=>exerciseAllowed(ex,g,c));
 return {seconds:s.prediction.totalSec,fit:s.durationFit,fidelity:s.durationFidelity,recovery:s.recovery.level,available,rows:flatSequence(s).map(({we,ex,block})=>({block,id:ex.id,family:selectionFamily(ex),pattern:replacementMeta(ex).pattern,sets:we.targetSets,rest:we.restBetweenExercisesSec,restSets:we.restBetweenSetsSec}))};
 })()`);
 const value=JSON.parse(JSON.stringify(result));const errors=[];
 if(value.fidelity){if(value.fidelity.met!==(value.seconds>=value.fidelity.preferredMinSec&&value.seconds<=value.fidelity.preferredMaxSec))errors.push('stale met');if(!value.fidelity.met&&/balance this duration/.test(value.fidelity.reason))errors.push('false success reason');if(value.seconds<(value.fidelity.targetFillSec??value.fidelity.preferredMinSec)&&/balance this duration/.test(value.fidelity.reason))errors.push('false target-fill success');}
 if(value.fit&&value.fit.fits!==(value.seconds<=value.fit.limitSec))errors.push('stale fits');
 if(durationMode==='strict'&&value.seconds>duration*60)errors.push('strict overflow');
 if(!value.available)errors.push('unavailable exercise');
 if(history==='empty'&&readiness==='normal'&&!value.fidelity?.met)errors.push('standard plan below range');
 if(history==='empty'&&readiness==='normal'&&duration*60-value.seconds>180)errors.push('systematic target underfill exceeds 3 minutes');
 if(value.rows.some(r=>r.sets>4))errors.push('unbounded sets');
 const working=value.rows.filter(r=>['main','core'].includes(r.block));if(new Set(working.map(r=>r.family)).size!==working.length)errors.push('duplicate working family');
 fail+=errors.length>0?1:0;rows.push({input,...value,errors});
}
fs.writeFileSync('tests/results/duration20.json',JSON.stringify({environment:'Node VM, synthetic history; not device',total:rows.length,passed:rows.length-fail,rows},null,2));
console.log(rows.length-fail+'/'+rows.length+' duration scenarios');
for(const r of rows.filter(x=>x.errors.length).slice(0,8))console.log(r.input,r.seconds,r.errors);
assert.equal(fail,0);
