const fs=require('node:fs'),assert=require('node:assert/strict');const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-26T12:00:00Z')});
h.run(`
state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};state.history=[];state.session=null;
const check20={zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'not_reported',duration:45,durationMode:'target',selectionSeed:0};
const gym20=activeGymProfile(),session20=generateWorkout(state.profile,gym20,check20,45),ex20=findExercise('SG-0060');
function history20(days,target,values,options={}){
 const x=JSON.parse(JSON.stringify(session20));x.id='synthetic-'+days;x.startedAt=Date.now()-days*86400000-1200000;x.endedAt=x.completedAt=x.startedAt+1200000;x.elapsedSec=1200;x.finished=x.completed=true;x.date=new Date(x.startedAt).toISOString();
 x.dailyCheckIn={...check20,restQuality:options.poor?'poor':'not_reported',seaState:options.sea||'calm'};x.feedback={difficulty:options.difficulty||'good',pain:options.pain||'no',seaChange:'same'};
 const w=makeExtraPlan(ex20,session20,2);w.targetReps=target;w.targetDurationSec=null;w.actualSets=values.map((v,i)=>({setNumber:i+1,completed:true,targetReps:target,actualReps:v,countScope:'total',actualWeightKg:options.weight||0,timestamp:x.endedAt}));x.blocks={warmup:[],main:[w],core:[],cooldown:[]};return x;
}
function next20(c={}){return makeExtraPlan(ex20,{...session20,dailyCheckIn:{...check20,...c},recovery:recoveryAssessment({...check20,...c})},2);}
`);
const tests=[];function test(name,code,check){const value=JSON.parse(h.run('JSON.stringify('+code+')'));check(value);tests.push({name,passed:true});}
const reset=code=>h.run('state.history=[];'+code);
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[9,9],{poor:true})]");
test('full poor repeats capability without increment','next20()',w=>assert.equal(w.targetReps,12));
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[8],{poor:true})]");
test('partial poor repeats assignment while retaining capability','next20()',w=>{assert.equal(w.targetReps,9);assert.equal(w.progression.workingTarget,12);assert.equal(w.progression.retainedWorkingLevel.target,12);assert.equal(w.progression.fullPrescription,false)});
test('pain never restores full dose','next20({painToday:true})',w=>assert(w.targetReps<=9));
test('low energy never restores full dose','next20({energy:"low"})',w=>assert(w.targetReps<=9));
h.run("const recovered20=history20(1,9,[9,9]);recovered20.blocks.main[0].progression=next20().progression;state.history.push(recovered20)");
test('confirmed reduced normal day restores capability without increment','next20()',w=>assert.equal(w.targetReps,12));
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[8],{difficulty:'too_hard'})]");
test('ordinary too hard respects actual result','next20()',w=>assert(w.targetReps<=8));
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[8],{poor:true,weight:5})]");
test('changed weight does not restore old capability','next20()',w=>assert(!w.progression.retainedWorkingLevel));
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[8],{poor:true,sea:'slight'})]");
test('different sea conditions do not restore old capability','next20()',w=>assert(!w.progression.retainedWorkingLevel));
reset("state.history=[history20(100,12,[12,12]),history20(2,9,[8],{poor:true})]");
test('old capability is not silently restored','next20()',w=>assert(!w.progression.retainedWorkingLevel));
reset("state.history=[history20(6,12,[12,12]),history20(4,9,[8],{poor:true}),history20(2,9,[7],{poor:true})]");
test('repeated reduced results require fresh evidence','next20()',w=>{assert(!w.progression.retainedWorkingLevel);assert(w.targetReps<=7)});
reset("state.history=[history20(4,12,[12,12]),history20(2,9,[8],{poor:true})];state.history[0].blocks.main[0].exerciseId='SG-0059'");
test('different variant is not merged into retained level','next20()',w=>assert(!w.progression.retainedWorkingLevel));
for(const days of [7,14,21]){reset(`state.history=[history20(${days},12,[12,12])]`);test('return after '+days+' days','next20()',w=>assert.equal(w.targetReps,days<14?13:12));}
fs.writeFileSync('tests/results/progression20.json',JSON.stringify({environment:'Node VM, synthetic history',total:tests.length,passed:tests.length,tests},null,2));console.log(tests.length+'/'+tests.length+' progression scenarios PASS');
