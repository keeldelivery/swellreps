const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-30T12:00:00Z')}),results=[];
h.run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};state.history=[];state.session=null;`);
function test(name,fn){try{fn();results.push({name,passed:true})}catch(e){results.push({name,passed:false,error:e.stack})}}
for(const zone of ['gym','cabin','deck'])for(const seaState of ['calm','slight'])for(const energy of ['low','normal','high'])for(const restQuality of ['not_reported','rested','interrupted','poor'])for(const duration of [20,45,60]){
 const input={zone,seaState,energy,restQuality,duration};h.context.input22=input;
 test('Duration with combined readiness '+JSON.stringify(input),()=>{
  const x=h.run(`(()=>{const c={...state.checkinDraft,...input22,soreness:'none',painToday:false,workoutMode:'normal',selectionSeed:0};state.history=[];state.session=null;const s=generateWorkout(state.profile,activeGymProfile(),c,c.duration);return {sec:s.prediction.totalSec,met:s.durationFidelity.met,rows:flatSequence(s).length,allowed:flatSequence(s).every(x=>exerciseAllowed(x.ex,activeGymProfile(),c)),rests:flatSequence(s).map(x=>x.we.restBetweenSetsSec)}})()`);
  assert(x.allowed);assert(x.rows>1);assert(x.sec<=duration*60);assert(x.met,JSON.stringify(x));
 });
}
test('A minute of wall push-ups cannot start a full moderate-deck workout',()=>{
 h.run(`state.session=null;state.history=[];state.checkinDraft={...state.checkinDraft,zone:'deck',seaState:'moderate',energy:'low',restQuality:'interrupted',soreness:'none',workoutMode:'normal',duration:60};startWorkout();`);
 assert.equal(h.run('state.session'),null);assert.match(h.run('state.notice'),/not enough suitable movements/);
});
test('A shorter nonempty plan needs explicit consent and cancellation preserves history',()=>{
 h.context.confirm=()=>false;
 const x=h.run(`(()=>{state.session=null;state.history=[];state.checkinDraft={...state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',restQuality:'rested',soreness:'none',workoutMode:'normal',duration:60};const original=generateWorkout;const plan=original(state.profile,activeGymProfile(),state.checkinDraft,45);plan.durationFidelity.met=false;generateWorkout=()=>plan;try{startWorkout();return {session:state.session,notice:state.notice,target:state.checkinDraft.duration,history:state.history.length}}finally{generateWorkout=original}})()`);
 h.context.confirm=()=>true;assert.equal(x.session,null);assert.match(x.notice,/shorter plan was not started/);assert.equal(x.target,60);assert.equal(x.history,0);
});
test('All side-plank variants are automatic only in calm conditions',()=>{
 const x=h.run(`(()=>{const g=activeGymProfile();return ['ex_side_plank','SG-0175','SG-0176','SG-0177'].every(id=>{const ex=findExercise(id);const c={zone:'gym',seaState:'slight',energy:'normal'};return !exerciseAllowed(ex,g,c)&&exerciseAllowed(ex,g,c,true)})})()`);assert(x);
});
test('Jumping Jack uses the owner sea policy in all three zones',()=>{
 assert(h.run(`['gym','cabin','deck'].every(zone=>['SG-0229','deck_jacks'].every(id=>{const ex=findExercise(id),g=activeGymProfile(),c={zone,energy:'normal',seaState:'slight'};return exerciseAllowed(ex,g,c)&&!exerciseAllowed(ex,g,{...c,seaState:'moderate'})&&exerciseAllowed(ex,g,{...c,seaState:'moderate'},true)&&!exerciseAllowed(ex,g,{...c,seaState:'rough'},true)}))`));
});
test('Hip rotations keep one total rep per side turn and are manual in calm',()=>{
 const x=h.run(`(()=>{const ex=findExercise('plank_hip_rotation'),g=activeGymProfile(),c={zone:'gym',seaState:'calm',energy:'normal'};return {perSide:ex.perSide,auto:exerciseAllowed(ex,g,c),manual:exerciseAllowed(ex,g,c,true),count:instructionContent(ex).counting}})()`);
 assert.equal(x.perSide,false);assert.equal(x.auto,false);assert.equal(x.manual,true);assert.match(x.count,/One rotation to one side/);
});
test('One partial replacement does not erase a completed four-set capability',()=>{
 const x=h.run(`(()=>{state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};state.history=[];state.session=null;const c={zone:'gym',seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'rested',selectionSeed:0};const g=activeGymProfile(),ex=findExercise('ex_bw_squat'),s=generateWorkout(state.profile,g,c,20),w=makeExtraPlan(ex,s,4),now=Date.now();w.targetSets=4;w.targetReps=10;w.actualSets=Array.from({length:4},(_,i)=>({setNumber:i+1,completed:true,actualReps:10,actualWeightKg:0,countScope:'total',timestamp:now-48*3600000+500000}));s.blocks={warmup:[],main:[w],core:[],cooldown:[]};s.id='complete-baseline';s.startedAt=now-48*3600000;s.date=new Date(s.startedAt).toISOString();s.completed=true;s.endedAt=s.startedAt+600000;s.elapsedSec=600;s.feedback={difficulty:'good',pain:'no',seaChange:'same'};const partial=JSON.parse(JSON.stringify(s));partial.id='partial';partial.startedAt=now-12*3600000;partial.endedAt=partial.startedAt+600000;partial.date=new Date(partial.startedAt).toISOString();partial.blocks.main[0].actualSets=partial.blocks.main[0].actualSets.slice(0,1).map(a=>({...a,timestamp:partial.endedAt-1000}));partial.blocks.main[0].replacedBy='replacement-instance';state.history=[s,partial];const result=makeExtraPlan(ex,s,3);state.history=[];return {workingSets:result.progression.workingSets,workingReps:result.progression.workingTarget};})()`);
 assert.equal(x.workingSets,4);assert.equal(x.workingReps,10);
});
test('Rest preview includes repetition units',()=>{
 assert.match(h.run(`nextDose({targetReps:12,drafts:{}},findExercise('ex_bw_squat'),1)`),/12 reps/);
});
test('Same bodyweight performance, tempo and rest transfer between dry zones',()=>{
 const x=h.run(`(()=>{state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};state.session=null;state.history=[];const g=activeGymProfile(),ex=findExercise('ex_bw_squat'),now=Date.now();const prior=[];for(let i=0;i<6;i++){const end=now-(i+1)*86400000;const w={instanceId:'squat-'+i,exerciseId:ex.id,targetSets:3,targetReps:10,targetDurationSec:null,perSide:false,suggestedWeightKg:0,baseRestBetweenSetsSec:60,restBetweenSetsSec:60,actualSets:Array.from({length:3},(_,n)=>({setNumber:n+1,completed:true,actualReps:10,actualWeightKg:0,countScope:'total',timestamp:end-1000,timing:{source:'set_timer',precision:'measured',activeSec:40}}))};prior.push({id:'transfer-'+i,startedAt:end-600000,endedAt:end,completed:true,elapsedSec:600,date:new Date(end).toISOString(),gymProfileSnapshot:g,dailyCheckIn:{zone:'cabin',seaState:'calm',energy:'normal',restQuality:'rested',soreness:'none'},feedback:{difficulty:'good',pain:'no',seaChange:'same'},blocks:{warmup:[],main:[w],core:[],cooldown:[]},timing:{segments:[{kind:'rest_sets',exerciseId:ex.id,instanceId:w.instanceId,restId:'rest-'+i,precision:'measured',fromMs:0,toMs:40000,baseRestSec:60,restEnd:'completed'}]}});}state.history=prior;const c={zone:'gym',seaState:'calm',energy:'normal',restQuality:'rested',soreness:'none'};const learning=createTimingContext(c),w=timingForPlan({targetSets:3,targetReps:10,restBetweenSetsSec:60,restBetweenExercisesSec:75,suggestedWeightKg:0,entryWeightKg:0},ex,c,learning);const last=lastActualResult(ex,g,c);const other=lastActualResult(ex,{...g,id:'another-ship'},c);state.history=[];return {last,other,tempo:w.tempoSec,samples:w.timingSamples,rest:w.restBetweenSetsSec,restSamples:w.restLearning?.samples}})()`);
 assert.equal(x.last.actualReps,10);assert.equal(x.other,null);assert(x.tempo>3);assert.equal(x.samples,6);assert(x.rest<60);assert.equal(x.restSamples,6);
});
test('No overrun action or routine offline banner remains',()=>{
 assert(!fs.readFileSync('src/ui/index.js','utf8').includes('confirm-overrun'));
 const pwa=fs.readFileSync('src/pwa/client.js','utf8');assert(!pwa.includes('Offline — workouts'));assert(!pwa.includes('Offline in this page only'));
});
test('Recent-work rest no longer jumps at the old thirty-hour boundary',()=>{
 const x=h.run(`(()=>{const ex=findExercise('ex_bw_squat'),now=Date.now();const prior={id:'prior',date:new Date(now-30*3600000).toISOString(),endedAt:now-30*3600000,completed:true,feedback:{pain:'no'},blocks:{warmup:[],main:[{exerciseId:ex.id,actualSets:Array.from({length:8},()=>({completed:true,actualReps:10}))}],core:[],cooldown:[]}};const output=[];for(const age of [29.99,30,30.01]){prior.endedAt=now-age*3600000;state.history=[prior];output.push(applyRecentWorkDose({targetSets:4,restBetweenSetsSec:45},ex,{}));}state.history=[];return output;})()`);
 assert.equal(x[0].targetSets,x[2].targetSets);assert(Math.abs(x[0].restBetweenSetsSec-x[2].restBetweenSetsSec)<=1);
});
const report={environment:'Synthetic Node VM; full combined no-soreness duration matrix plus semantic regressions. Broader owner-history matrix is local and separate.',passed:results.filter(x=>x.passed).length,total:results.length,results};
fs.mkdirSync('tests/results',{recursive:true});fs.writeFileSync('tests/results/patch22.json',JSON.stringify(report,null,2)+'\n');
console.log(`${report.passed}/${report.total} patch22 groups`);for(const x of results.filter(x=>!x.passed))console.error(x.name+'\n'+x.error);if(report.passed!==report.total)process.exitCode=1;
