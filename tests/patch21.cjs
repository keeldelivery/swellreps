const assert=require('node:assert/strict'),fs=require('node:fs');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-29T12:00:00Z')});
const results=[];
async function check(name,fn){try{await fn();results.push({name,passed:true});}catch(error){results.push({name,passed:false,error:error.stack});}}
(async()=>{
h.run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};state.history=[];state.session=null;`);
await check('Energy is not a duration override: 81 ordinary plans, no inflated rest',()=>{
 const errors=h.run(`(()=>{const errors=[];for(const zone of ['cabin','gym','deck'])for(const energy of ['low','normal','high'])for(const goal of ['weight_loss','general_fitness','strength'])for(const duration of [20,45,60]){
  state.profile.goal=goal;state.session=null;const c={zone,energy,seaState:'calm',soreness:'none',painToday:false,durationMode:'strict',restQuality:'not_reported',selectionSeed:0};
  const s=generateWorkout(state.profile,activeGymProfile(),c,duration);
  if(s.durationMode!=='target'||s.prediction.totalSec<duration*60*.83||s.prediction.totalSec>duration*60||flatSequence(s).some(x=>x.we.restBetweenSetsSec>180))errors.push({zone,energy,goal,duration,seconds:s.prediction.totalSec});
 }return errors})()`);assert.deepEqual(JSON.parse(JSON.stringify(errors)),[]);
});
await check('Low-only Cabin Core and aqua retain their selected time without extending initial swimming dose',()=>{
 const cases=h.run(`(()=>{state.history=[];state.profile.goal='general_fitness';const cases=[];for(const duration of [5,10,15]){state.session=null;const s=generateWorkout(state.profile,activeGymProfile(),{zone:'cabin',workoutMode:'cabin_core',energy:'low',seaState:'calm',soreness:'none',painToday:false},duration);cases.push({mode:'core',duration,seconds:s.prediction.totalSec});}for(const duration of [20,45,60]){state.session=null;const s=generateWorkout(state.profile,activeGymProfile(),{zone:'pool',poolMode:'aqua',energy:'low',seaState:'calm',soreness:'none',painToday:false},duration);cases.push({mode:'aqua',duration,seconds:s.prediction.totalSec});}return cases})()`);
 for(const c of cases)assert(c.seconds>=c.duration*60*.83&&c.seconds<=c.duration*60,JSON.stringify(c));
});
await check('Side plank automatic calm; explicit manual slight/moderate',()=>{
 for(const sea of ['calm','slight','moderate','rough']){
  h.context.testSea=sea;const x=h.run(`(()=>{const ex=findExercise('ex_side_plank'),g=activeGymProfile(),c={zone:'gym',seaState:testSea,energy:'normal',setup:{}};return {auto:exerciseAllowed(ex,g,c),manual:exerciseAllowed(ex,g,c,true)}})()`);
  assert.equal(x.auto,sea==='calm');assert.equal(x.manual,sea!=='rough');
 }
});
await check('Saved headroom is used, missing sea-state metadata fails closed',()=>{
 const x=h.run(`(()=>{const g=activeGymProfile(),ex={...findExercise('SG-0093'),position:'standing'},c={zone:'gym',seaState:'calm',energy:'normal'};return {low:lowStandingHeadroom(ex,{...g,zoneCeilingHeightM:{gym:2}},c),high:lowStandingHeadroom(ex,{...g,zoneCeilingHeightM:{gym:3.5}},c),missing:movementAllowed({...ex,seaStateAllowed:undefined},g,c)}})()`);
 assert.equal(x.low,true);assert.equal(x.high,false);assert.equal(x.missing,false);
});
await check('New ladder is manual, needs its own equipment, never a generic step',()=>{
 const x=h.run(`(()=>{const ex=findExercise('deck_ladder_climb'),g=activeGymProfile(),c={zone:'deck',seaState:'calm',energy:'normal'};const equipped={...g,zoneEquipment:{...g.zoneEquipment,deck:['bodyweight','fixed_vertical_ladder']}};return {exists:!!ex,manual:exerciseAllowed(ex,equipped,c,true),auto:exerciseAllowed(ex,equipped,c),without:exerciseAllowed(ex,g,c,true),rough:exerciseAllowed(ex,equipped,{...c,seaState:'rough'},true),cabin:exerciseAllowed(ex,equipped,{...c,zone:'cabin'},true)}})()`);
 assert.equal(x.exists,true);assert.equal(x.manual,true);for(const key of ['auto','without','rough','cabin'])assert.equal(x[key],false,key);
});
await check('Triceps sided variant does not reinterpret the legacy exercise',()=>{
 const x=h.run(`(()=>{const old=findExercise('SG-0165'),next=findExercise('sr21_band_triceps_one_arm');return {old:old.perSide,manual:old.manualOnly,next:next.perSide,distinct:replacementMeta(old).variant!==replacementMeta(next).variant,mobility:replacementMeta(findExercise('SG-0264')).pattern,bike:visibleExtras(findExercise('bike_easy')).map(x=>x.key)}})()`);
 assert.equal(x.old,false);assert.equal(x.manual,true);assert.equal(x.next,true);assert.equal(x.distinct,true);assert.equal(x.mobility,'mobility');assert.deepEqual([...x.bike],['resistanceLevel','distanceKm']);
});
await check('Time mask preserves separator and rejects letters, including paste payloads',()=>{
 assert.equal(h.run(`maskedTime('01:дд')`),null);assert.equal(h.run(`maskedTime('')`),'00:00');assert.equal(h.run(`maskedTime('15')`),'00:15');assert.equal(h.run(`maskedTime('01:2')`),'01:20');
});
await check('Restart/reset retain previous timer attempts and command context; log stays one result',async()=>{
 h.run(`state.profile.goal='weight_loss';const c={zone:'gym',seaState:'calm',energy:'normal',soreness:'none',painToday:false,durationMode:'target'};const s=generateWorkout(state.profile,activeGymProfile(),c,20);state.session=s;const w=makeExtraPlan(findExercise('SG-0217'),s,1);w.targetDurationSec=30;w.targetReps=null;s.blocks={warmup:[],main:[w],core:[],cooldown:[]};s.playerIndex=0;go('player');timerAction(1,'toggle');`);
 h.advance(33000);h.run(`timerAction(1,'toggle')`);h.advance(5000);h.run(`timerAction(1,'reset');timerAction(1,'toggle')`);h.advance(33000);h.run(`logSet(1)`);
 const x=h.run(`(()=>{const s=state.session,w=flatSequence(s)[0].we;return {attempts:w.timerAttempts,events:s.timing.events,logs:w.actualSets,validation:!!validateImport(snapshot())}})()`);
 assert.equal(x.attempts.length,2);assert.equal(x.attempts[0].measuredSec,30);assert.equal(x.attempts[1].measuredSec,2);assert.equal(x.logs.length,1);assert.equal(x.logs[0].actualDurationSec,30);
 for(const action of ['start','restart','reset','complete','log'])assert(x.events.some(e=>e.action===action),action);
 assert.equal(x.validation,true);
});
await check('Rest calibration compares observations with the prescribed interval',()=>{
 const x=h.run(`(()=>{const history=[{timing:{segments:[{kind:'rest_exercises',restId:'x',precision:'measured',fromMs:0,toMs:105000,baseRestSec:45,plannedRestSec:105,restEnd:'completed'}]}}];return restObservation({},'rest_exercises',history)})()`);
 assert.equal(x.samples,1);assert.equal(x.value,1);
});
await check('Reduction clears both entry and suggestion for an unknown stack; known steps stay available',()=>{
 const x=h.run(`(()=>{const ex=findExercise('SG-0139'),g=activeGymProfile(),a={suggestedWeightKg:22.5,entryWeightKg:22.5},b={...a};reducedLoad(ex,a,g);reducedLoad(ex,b,{...g,machineStepsKg:{[ex.id]:4.5}});return {a,b}})()`);
 assert.equal(x.a.entryWeightKg,null);assert.equal(x.a.suggestedWeightKg,null);assert.equal(x.b.entryWeightKg,18);
});
const report={environment:'Node VM / synthetic profiles, DOM, storage and clock; 81 duration combinations within one semantic group',passed:results.filter(x=>x.passed).length,total:results.length,results};
fs.mkdirSync('tests/results',{recursive:true});fs.writeFileSync('tests/results/patch21.json',JSON.stringify(report,null,2)+'\n');
console.log(`${report.passed}/${report.total} patch21 groups`);for(const r of results.filter(x=>!x.passed))console.error(r.name+'\n'+r.error);if(report.passed!==report.total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
