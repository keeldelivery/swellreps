const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-26T12:00:00Z')});
h.run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};state.history=[];state.session=null;`);
const plans=[];
for(const zone of ['cabin','deck','gym'])for(const duration of [20,45,60])for(const durationMode of ['target','strict'])for(let selectionSeed=0;selectionSeed<8;selectionSeed++){
 const input={zone,duration,durationMode,selectionSeed,seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'not_reported'};
 h.context.baselineInput=input;
 const result=h.run(`(()=>{const s=generateWorkout(state.profile,activeGymProfile(),baselineInput,baselineInput.duration);return {prediction:s.prediction,durationFit:s.durationFit,durationFidelity:s.durationFidelity,recovery:s.recovery,rows:flatSequence(s).map(({we,block})=>({block,exerciseId:we.exerciseId,targetSets:we.targetSets,targetReps:we.targetReps,targetDurationSec:we.targetDurationSec,restBetweenSetsSec:we.restBetweenSetsSec,restBetweenExercisesSec:we.restBetweenExercisesSec,suggestedWeightKg:we.suggestedWeightKg,transitionDecision:we.transitionDecision}))}})()`);
 plans.push({input,result:JSON.parse(JSON.stringify(result))});
}
const file='tests/fixtures/architecture-0.1.6-baseline.json';
if(process.argv.includes('--capture')){assert(!fs.existsSync(file),'Do not overwrite baseline');fs.writeFileSync(file,JSON.stringify(plans,null,2)+'\n');}
else if(process.argv.includes('--report')){const baseline=JSON.parse(fs.readFileSync(file));const rows=plans.map((p,i)=>({input:p.input,secondsBefore:baseline[i].result.prediction.totalSec,secondsAfter:p.result.prediction.totalSec,changedFields:Object.keys(p.result).filter(k=>JSON.stringify(p.result[k])!==JSON.stringify(baseline[i].result[k]))}));fs.writeFileSync('docs/development/0.2.0/baseline-differences.json',JSON.stringify({reason:'SR-019 final transition budgeting and refreshed duration status; the immutable 0.1.6 fixture is not rewritten',rows},null,2));console.log('REPORT',rows.filter(x=>x.changedFields.length).length,'changed plans');process.exit(0)}
else assert.deepEqual(plans,JSON.parse(fs.readFileSync(file)), 'Mechanical refactor changed generated plans');
console.log('PASS',plans.length,'fixed-seed complete prescription comparisons');
