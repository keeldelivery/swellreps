const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(new Map(),{now:Date.parse('2026-12-31T10:00:00Z')}),results=[];
const run=s=>h.run(s);
function test(name,fn){try{fn();results.push({name,passed:true})}catch(e){results.push({name,passed:false,error:e.stack});}}
run(`state.profile={...DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};state.history=[];state.checkinDraft={...state.checkinDraft,zone:'gym',seaState:'calm',energy:'normal',soreness:'none',restQuality:'rested',painToday:false,duration:60,workoutMode:'normal'};
function fixture24(id){const s=state.session=generateWorkout(state.profile,activeGymProfile(),state.checkinDraft,20),ex=findExercise(id),w=makeExtraPlan(ex,s,1);w.targetSets=2;w.targetDurationSec=60;w.targetReps=null;s.blocks={warmup:[],main:[w],core:[],cooldown:[]};s.playerIndex=0;s.clock={elapsedMs:0,runningSince:Date.now()};s.timing=null;initTiming(s);state.route='player';state.playerView='exercise';return w;}`);
for(const id of ['ex_cardio_bike','ex_treadmill_walk'])test(id+': elapsed work passes target in background, pause/resume and schema4',()=>{
 h.context.id24=id;
 run(`fixture24(id24);timerAction(1,'toggle')`);h.advance(90000);
 h.doc.visibilityState='hidden';for(const f of h.doc.events.visibilitychange||[])f();h.advance(330000);
 h.doc.visibilityState='visible';for(const f of h.doc.events.visibilitychange||[])f();
 const before=run(`(()=>{const a=activeTimerInfo();return {elapsed:timerElapsed(a.timer)/1000,running:a.timer.running,interrupted:a.timer.interrupted,kind:state.session.timing.current.kind}})()`);
 assert.equal(before.elapsed,420);assert(before.running);assert(!before.interrupted);assert.equal(before.kind,'work');
 run(`timerAction(1,'toggle')`);h.advance(30000);run(`timerAction(1,'toggle')`);h.advance(15000);
 const saved=run(`(()=>{logSet(1);validateImport(snapshot());const w=state.session?flatSequence(state.session)[0].we:state.history[0].blocks.main[0];return w.actualSets[0]})()`);
 assert.equal(saved.actualDurationSec,435);assert.equal(saved.timing.source,'set_timer');assert.equal(saved.timing.activeSec,435);
});
test('Manual duration overrides running timer and remains separate from elapsed chronology',()=>{
 const x=run(`(()=>{fixture24('ex_cardio_bike');timerAction(1,'toggle');return state.session.id})()`);h.advance(90000);
 const value=run(`(()=>{const w=currentPlayerItem().we,d=rowDraft(w,1);setTimerValue(1,600);logSet(1);validateImport(snapshot());return {log:w.actualSets[0],elapsed:sessionSeconds(state.session),work:measuredTotals(state.session).totals.work}})()`);
 assert.equal(value.log.actualDurationSec,600);assert.equal(value.log.timing.source,'manual');assert.equal(value.log.timing.activeSec,90);assert.equal(value.elapsed,90);assert.equal(value.work,90);assert(x);
});
test('Explicit manual result survives pausing an active cardio timer',()=>{
 run(`fixture24('ex_cardio_bike');timerAction(1,'toggle')`);h.advance(10000);
 run(`const manual24=rowDraft(currentPlayerItem().we,1);manual24.seconds='300';manual24.timeText='05:00';manual24.actualTimeEdited=true;timerAction(1,'toggle');timerAction(1,'toggle');`);h.advance(10000);
 assert.equal(run(`(()=>{const w=currentPlayerItem().we;logSet(1);return w.actualSets[0].actualDurationSec})()`),300);
});
test('A continuous cardio timer survives active-session serialization and recovery',()=>{
 run(`fixture24('ex_treadmill_walk');timerAction(1,'toggle');persistAll()`);h.advance(180000);
 const x=run(`(()=>{const saved=validateImport(snapshot());state.session=saved.session;upgradeActiveTimers();settleTimers();return {seconds:timerElapsed(activeTimerInfo().timer)/1000,kind:state.session.timing.current.kind,running:activeTimerInfo().timer.running}})()`);
 assert.equal(x.seconds,180);assert.equal(x.kind,'work');assert(x.running);
});
test('Non-cardio timer retains interruption classification',()=>{
 run(`fixture24('ex_dead_bug');timerAction(1,'toggle')`);h.advance(3000);
 h.doc.visibilityState='hidden';for(const f of h.doc.events.visibilitychange||[])f();h.advance(10000);
 assert(run(`activeTimerInfo().timer.interrupted`));h.doc.visibilityState='visible';
});
test('Knee clap retains primary legs and exposes assisting core',()=>{
 const x=run(`(()=>{const ex=findExercise('sg16_knee_clap');return {primary:ex.muscleGroup,weights:muscleWeights(ex),rows:exerciseMuscleRows(ex),html:renderExerciseMuscles(ex)}})()`);
 assert.equal(x.primary,'legs');assert(x.weights.core>0);assert(x.rows.some(r=>r.key==='core'&&!r.primary));assert(x.html.includes('<svg'));assert(!x.html.includes('http'));
});
test('Pool actual review has no rating; final saved summary has one optional rating',()=>{
 const x=run(`(()=>{state.session=generateWorkout(state.profile,activeGymProfile(),{...state.checkinDraft,zone:'pool',poolMode:'aqua'},20);state.session.poolRun={steps:[],at:0,paused:true,left:0};const review=poolScreen(state.session);delete state.session.poolRun;finishSession();const summary=renderSummary();return {review,summary}})()`);
 assert(!x.review.includes('data-difficulty-slider'));assert(!x.review.includes('pool-pain'));assert.equal((x.summary.match(/data-difficulty-slider/g)||[]).length,1);
});
test('Difficulty anchors are Easy/Hard while existing category buckets remain stable',()=>{
 run(`setLocale('ru')`);const html=run(`difficultySlider({})`);assert(!html.includes('Слишком'));assert(html.includes('Легко'));assert(html.includes('Тяжело'));assert.equal(run(`difficultyCategory(0)`),'too_easy');assert.equal(run(`difficultyCategory(100)`),'too_hard');run(`setLocale('en')`);
});
test('Pool countdown uses MM:SS on both sides of the minute boundary',()=>{
 const x=run(`(()=>{const s=state.session=generateWorkout(state.profile,activeGymProfile(),{...state.checkinDraft,zone:'pool',poolMode:'aqua'},20);s.poolRun={steps:[{kind:'prep',sec:90}],at:0,paused:true,left:90000};const a=poolScreen(s);s.poolRun.left=55000;return [a,poolScreen(s)]})()`);
 assert(x[0].includes('01:30'));assert(x[1].includes('00:55'));
});
test('Low energy and poor sleep keep a full selected hour where easy work is available',()=>{
 for(const zone of ['cabin','gym','deck'])for(const seaState of ['calm','slight'])for(const restQuality of ['poor','interrupted']){
  Object.assign(h.context,{zone24:zone,sea24:seaState,rest24:restQuality});
  const x=run(`(()=>{state.history=[];const s=generateWorkout(state.profile,activeGymProfile(),{...state.checkinDraft,zone:zone24,seaState:sea24,restQuality:rest24,energy:'low',soreness:'none',painToday:false},60);return {sec:s.prediction.totalSec,met:s.durationFidelity.met,bad:flatSequence(s).some(x=>!exerciseAllowed(x.ex,s.gymProfileSnapshot,s.dailyCheckIn)),cooldown:s.blocks.cooldown.some(x=>x.origin==='duration_balance')}})()`);
  assert(x.met,zone+'/'+seaState+'/'+restQuality+': '+x.sec);assert(x.sec<=3600);assert(!x.bad);assert(!x.cooldown);
 }
});
test('Bodyweight-only gym keeps the hour using allowed easy marching, not invented machines',()=>{
 const x=run(`(()=>{state.history=[];const g=JSON.parse(JSON.stringify(activeGymProfile()));g.zoneEquipment.gym=['bodyweight'];const c={...state.checkinDraft,zone:'gym',seaState:'calm',energy:'low',restQuality:'poor',soreness:'none',painToday:false},s=generateWorkout(state.profile,g,c,60);return {met:s.durationFidelity.met,sec:s.prediction.totalSec,bad:flatSequence(s).some(x=>!exerciseAllowed(x.ex,g,c)),cardio:flatSequence(s).filter(x=>x.we.durationFillCardio).map(x=>x.ex.equipmentRequired)}})()`);
 assert(x.met,JSON.stringify(x));assert(!x.bad);assert(x.cardio.every(x=>x.every(q=>q==='bodyweight')));
});
test('Specific legacy muscle guidance survives the SVG card upgrade',()=>{run(`setLocale('en')`);const book=run(`renderExerciseMuscles(findExercise('SG-0257'))`),dip=run(`renderExerciseMuscles(findExercise('SG-0071'))`);assert(book.includes('Thoracic rotation'));assert(dip.includes('Triceps'));assert(dip.includes('pectoralis major'));});
test('Manual bike time without starting a timer is actual work, not a changed prescription',()=>{const x=run(`(()=>{const w=fixture24('ex_cardio_bike');setTimerValue(1,600);logSet(1);validateImport(snapshot());return {target:w.targetDurationSec,log:w.actualSets[0]}})()`);assert.equal(x.target,60);assert.equal(x.log.targetDurationSec,60);assert.equal(x.log.actualDurationSec,600);assert.equal(x.log.timing.source,'manual');assert.equal(x.log.timing.activeSec,null);});
fs.mkdirSync('tests/results',{recursive:true});const report={version:'0.2.4',environment:'Synthetic timers, lifecycle, schema4 and generation using production modules; no physical Android',passed:results.filter(x=>x.passed).length,total:results.length,results};fs.writeFileSync('tests/results/patch24.json',JSON.stringify(report,null,2)+'\n');console.log(report.passed+'/'+report.total+' patch24 groups');for(const x of results.filter(x=>!x.passed))console.error(x.name+'\n'+x.error);if(report.passed!==report.total)process.exitCode=1;
