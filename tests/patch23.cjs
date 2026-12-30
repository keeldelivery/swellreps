const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-30T12:00:00Z')}),results=[],series=[];
function test(name,fn){try{fn();results.push({name,passed:true})}catch(e){results.push({name,passed:false,error:e.stack})}}
const run=s=>h.run(s);
h.context.advanceClock23=()=>{h.clock.now+=48*3600000;};
run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};state.history=[];state.session=null;state.checkinDraft={...state.checkinDraft,zone:'gym',seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'rested',duration:20,workoutMode:'normal'};`);
test('Precise slider values round-trip, old feedback remains unquantified',()=>{
 for(const difficultyPercent of [0,10,30,40,50,60,70,90,100]){
  h.context.percent23=difficultyPercent;
  const value=run(`(()=>{state.session=generateWorkout(state.profile,activeGymProfile(),state.checkinDraft,20);state.session.feedbackDraft={difficulty:difficultyCategory(percent23),difficultyPercent:percent23,pain:null,seaChange:'same',notes:''};return validateImport(snapshot()).session.feedbackDraft;})()`);
  assert.equal(value.difficultyPercent,difficultyPercent);assert.equal(value.difficulty,difficultyPercent<40?'too_easy':difficultyPercent>60?'too_hard':'good');
 }
 const old=run(`(()=>{delete state.session.feedbackDraft.difficultyPercent;return validateImport(snapshot()).session.feedbackDraft})()`);assert.equal(old.difficultyPercent,undefined);
 assert.throws(()=>run(`state.session.feedbackDraft.difficultyPercent=51;validateImport(snapshot())`));run(`delete state.session.feedbackDraft.difficultyPercent`);
});
test('Initial prescription remains immutable while edits have separate snapshots',()=>{
 const x=run(`(()=>{state.history=[];const s=state.session=generateWorkout(state.profile,activeGymProfile(),state.checkinDraft,20);const original=JSON.stringify(s.initialPrescription),w=flatSequence(s).find(x=>x.block==='main').we;w.targetSets=Math.min(20,w.targetSets+1);refreshPrediction(s);const once=s.prescriptionChanges.length;refreshPrediction(s);validateImport(snapshot());return {same:original===JSON.stringify(s.initialPrescription),source:s.initialPrescription.source,once,twice:s.prescriptionChanges.length}})()`);assert(x.same);assert.equal(x.source,'generated');assert.equal(x.once,1);assert.equal(x.twice,1);
});
test('Legacy no-restrictions values do not block movement',()=>{
 for(const value of ['none','нет','немає','нема','без ограничений','без обмежень']){h.context.no23=value;assert.equal(run(`state.profile.healthLimitations=no23;healthRestrictionPresent(null)`),false)}run(`state.profile.healthLimitations='';`);
});
// These fixtures represent only synthetic completed work and known interaction windows.
run(`function evidence23(i,tempo=4,context='library_search',zone='cabin',rest=40){
 const g=activeGymProfile(),ex=findExercise('ex_bw_squat'),at=Date.now()-86400000*(i+1),w={instanceId:'work-'+i,exerciseId:ex.id,targetSets:3,targetReps:10,targetDurationSec:null,perSide:false,suggestedWeightKg:0,baseRestBetweenSetsSec:60,restBetweenSetsSec:60,restBetweenExercisesSec:75,actualSets:Array.from({length:3},(_,n)=>({setNumber:n+1,completed:true,actualReps:10,actualWeightKg:0,countScope:'total',timestamp:at-1000,timing:{source:'set_timer',precision:'measured',activeSec:10*tempo}}))};
 return {id:'sample-'+i,version:'0.2.3',startedAt:at-600000,endedAt:at,completedAt:at,completed:true,finished:true,elapsedSec:600,date:new Date(at).toISOString(),gymProfileSnapshot:g,profileSnapshot:state.profile,dailyCheckIn:{zone,seaState:'calm',energy:'normal',restQuality:'rested',soreness:'none'},feedback:{difficulty:'good',pain:'no',seaChange:'same'},blocks:{warmup:[],main:[w],core:[],cooldown:[]},timing:{contextModel:'ui-context-1',segments:[{kind:'waiting',context,precision:'measured',instanceId:w.instanceId,exerciseId:ex.id,fromMs:0,toMs:45000},{kind:'waiting',context,precision:'measured',instanceId:'other-'+i,exerciseId:'ex_curl',fromMs:45000,toMs:90000},{kind:'rest_sets',exerciseId:ex.id,instanceId:w.instanceId,restId:'rest-'+i,precision:'measured',fromMs:90000,toMs:90000+rest*1000,baseRestSec:60,plannedRestSec:60,restEnd:'completed'}]}};
}`);
test('Observed interaction overhead changes new target forecasts, not muscular tempo',()=>{
 const x=run(`(()=>{const c=state.checkinDraft,ex=findExercise('ex_bw_squat');state.history=[];const cold=timingForPlan({targetSets:3,targetReps:10,restBetweenSetsSec:60,restBetweenExercisesSec:75,suggestedWeightKg:0},ex,c);state.history=Array.from({length:6},(_,i)=>evidence23(i,3));const learned=timingForPlan({targetSets:3,targetReps:10,restBetweenSetsSec:60,restBetweenExercisesSec:75,suggestedWeightKg:0},ex,c),plan=generateWorkout(state.profile,activeGymProfile(),c,20);state.history=[];return {cold:cold.transitionSec,learned:learned.transitionSec,tempo:learned.tempoSec,trend:plan.durationTrend,mode:plan.durationMode}})()`);assert(x.learned>x.cold);assert.equal(x.tempo,3);assert.equal(x.trend.samples,6);assert.equal(x.mode,'target');
});
test('Compatible result, tempo and rest transfer in all nine dry-zone directions',()=>{
 for(const from of ['gym','cabin','deck'])for(const to of ['gym','cabin','deck']){
  h.context.from23=from;h.context.to23=to;
  const x=run(`(()=>{const c={...state.checkinDraft,zone:to23},ex=findExercise('ex_bw_squat');state.history=Array.from({length:6},(_,i)=>evidence23(i,4,'library_search',from23));const last=lastActualResult(ex,activeGymProfile(),c),tempo=tempoObservation(ex,c,tempoHistory(c)),rest=personalRest({targetSets:3,targetReps:10,suggestedWeightKg:0,baseRestBetweenSetsSec:60,restBetweenSetsSec:60},ex,c);state.history=[];return {last:last?.actualReps,tempo:tempo.value,rest:rest?.seconds}})()`);assert.equal(x.last,10);assert(x.tempo>3);assert(x.rest<60);
 }
});
test('Unknown and background intervals cannot train interaction overhead',()=>{
 for(const context of ['unclassified','background','timer_unverified','exercise_screen','transition']){h.context.context23=context;const x=run(`(()=>{state.history=Array.from({length:6},(_,i)=>evidence23(i,4,context23));return interactionCalibration(state.checkinDraft)})()`);assert.equal(x.secondsPerExercise,null)}run(`state.history=[]`);
});
test('Duplicate, other-ship, future and old observations do not create confidence',()=>{
 const x=run(`(()=>{const c=state.checkinDraft;const duplicate=evidence23(0);state.history=Array.from({length:10},()=>duplicate);const a=tempoObservation(findExercise('ex_bw_squat'),c,tempoHistory(c));state.history=Array.from({length:6},(_,i)=>{const s=evidence23(i);s.gymProfileSnapshot={...s.gymProfileSnapshot,id:'other-vessel'};return s});const b=createTimingContext(c);state.history=Array.from({length:6},(_,i)=>{const s=evidence23(i);s.endedAt=Date.now()+86400000;return s});const future=interactionCalibration(c);state.history=Array.from({length:6},(_,i)=>evidence23(i+100));const old=createTimingContext(c);state.history=[];return {duplicates:a.samples,other:b.tempoHistory.length,future:future.samples,old:old.tempoHistory.length}})()`);assert.equal(x.duplicates,1);assert.equal(x.other,0);assert.equal(x.future,0);assert.equal(x.old,0);
});
for(const count of [10,30,100])for(const actualTempo of [1.8,2.4,4,5])test(`Sequential ${count} sessions learn tempo ${actualTempo} across dry zones`,()=>{
 h.context.count23=count;h.context.actual23=actualTempo;
 const x=run(`(()=>{state.history=[];const c=state.checkinDraft,ex=findExercise('ex_bw_squat'),rows=[];for(let i=0;i<count23;i++){advanceClock23();const next=tempoObservation(ex,c,tempoHistory(c));rows.push({session:i+1,predicted:next.value,actual:actual23,error:Math.abs(next.value-actual23),samples:next.samples});const s=evidence23(0,actual23,'library_search',['cabin','deck','gym'][i%3]);s.id='sequence-'+i;s.endedAt=Date.now()-1000;s.completedAt=s.endedAt;s.startedAt=s.endedAt-600000;for(const l of s.blocks.main[0].actualSets)l.timestamp=s.endedAt-1000;state.history.push(s);}const final=tempoObservation(ex,c,tempoHistory(c));state.history=[];return {rows,final:final.value,initial:rows[0].predicted}})()`);
 assert.equal(x.initial,3);assert(Math.abs(x.final-actualTempo)<Math.abs(3-actualTempo));if(count>=30)assert(Math.abs(x.final-actualTempo)<.001);series.push({count,actualTempo,...JSON.parse(JSON.stringify(x))});
});
test('A sustained change relearns while one extreme observation does not dominate',()=>{
 const x=run(`(()=>{state.history=[];const c=state.checkinDraft,ex=findExercise('ex_bw_squat');for(let i=0;i<48;i++){advanceClock23();const s=evidence23(0,i<24?3:4.5,'library_search');s.id='change-'+i;s.endedAt=s.completedAt=Date.now()-1000;s.startedAt=s.endedAt-600000;for(const l of s.blocks.main[0].actualSets)l.timestamp=s.endedAt-1000;state.history.push(s);}const learned=tempoObservation(ex,c,tempoHistory(c));const bad=evidence23(0,12);bad.id='outlier';bad.endedAt=bad.completedAt=Date.now()-1;state.history.push(bad);const outlier=tempoObservation(ex,c,tempoHistory(c));state.history=[];return {learned:learned.value,outlier:outlier.value}})()`);assert.equal(x.learned,4.5);assert.equal(x.outlier,4.5);
});
test('Precise easy feedback changes only the bounded rep step after completed work',()=>{
 const x=run(`(()=>{const c=state.checkinDraft,g=activeGymProfile(),ex=findExercise('ex_bw_squat'),out=[];for(const percent of [0,20,30,50,null]){state.history=Array.from({length:3},(_,i)=>evidence23(i,3));for(const s of state.history)s.feedback={difficulty:percent===50?'good':'too_easy',...(percent!=null?{difficultyPercent:percent}:{}),pain:'no',seaChange:'same'};const p=applyWorkingProgression({targetSets:3,targetReps:10,entryReps:10,suggestedWeightKg:0},ex,g,c);out.push(p.targetReps);}state.history=[];return out})()`);assert.deepEqual(JSON.parse(JSON.stringify(x)),[12,12,11,11,12]);
});
test('Personal rest shortens with retained work, not with failed following sets',()=>{
 const x=run(`(()=>{const c=state.checkinDraft,ex=findExercise('ex_bw_squat'),plan={targetSets:3,targetReps:10,restBetweenSetsSec:60,baseRestBetweenSetsSec:60,suggestedWeightKg:0};state.history=Array.from({length:6},(_,i)=>evidence23(i,3));const good=personalRest(plan,ex,c);for(const s of state.history)s.blocks.main[0].actualSets[1].actualReps=4;const failed=personalRest(plan,ex,c);state.history=[];return {good,failed}})()`);assert(x.good.seconds<60);assert.equal(x.failed,null);
});
test('Timer event budget records omissions instead of creating an unimportable array',()=>{
 const x=run(`(()=>{state.session=generateWorkout(state.profile,activeGymProfile(),state.checkinDraft,20);const s=state.session;s.timing.events=Array.from({length:100000},(_,i)=>({sequence:i+1,action:'pause',elapsedMs:0}));recordTimerEvent(s,'resume');return {length:s.timing.events.length,omitted:s.timing.omittedEvents}})()`);assert.equal(x.length,100000);assert.equal(x.omitted,1);run(`state.session=null`);
});
test('Timeline budget preserves existing evidence and marks the unknown tail',()=>{
 const x=run(`(()=>{const s={clock:{elapsedMs:20000,runningSince:null},timing:{startedElapsedMs:0,pausedWallMs:0,segments:Array.from({length:14998},(_,i)=>({kind:'waiting',fromMs:i,toMs:i+1,context:'unclassified'})),current:{kind:'work',fromMs:14998,precision:'measured'}}};trackPhase(s,'work',{},15000);trackPhase(s,'work',{},16000);trackPhase(s,null,{},20000);return {count:s.timing.segments.length,first:s.timing.segments[0].toMs,last:s.timing.segments.at(-1),limited:s.timing.detailsLimited,excluded:interruptionHeavy(s)}})()`);
 assert.equal(x.count,15000);assert.equal(x.first,1);assert.equal(x.last.fromMs,15000);assert.equal(x.last.toMs,20000);assert.equal(x.last.context,'timing_budget_exceeded');assert(x.limited&&x.excluded);
});
fs.mkdirSync('tests/results',{recursive:true});const report={version:'0.2.3',environment:'Sequential synthetic observations; forecasts evaluated before adding each result, no owner data or physical efficacy claims',passed:results.filter(x=>x.passed).length,total:results.length,results,series};fs.writeFileSync('tests/results/patch23.json',JSON.stringify(report,null,2)+'\n');console.log(`${report.passed}/${report.total} patch23 groups`);for(const x of results.filter(x=>!x.passed))console.error(x.name+'\n'+x.error);if(report.passed!==report.total)process.exitCode=1;
