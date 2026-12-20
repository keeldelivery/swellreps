import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs'),h=createHarness();
Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,Date:h.context.Date,confirm:()=>true});
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json')),load=n=>import(new URL('../dist/'+info.assets.find(x=>x.includes('/'+n+'.')),import.meta.url));
await load('main');
const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),st=await load('storage-index'),db=await load('exercises-index'),pr=await load('engine-personal-rest'),ret=await load('engine-return'),work=await load('engine-workload'),durable=await load('storage-database'),ui=await load('ui-index');
const results=[];async function test(name,fn){try{await fn();results.push({name,passed:true});console.log('PASS',name);}catch(error){results.push({name,passed:false,error:error.stack});console.error('FAIL',name,error.message);}}
const fixture=JSON.parse(fs.readFileSync('tests/fixtures/v23-history-anonymized.json'));
const original=JSON.stringify(fixture);
function setup(){Object.assign(c.state,structuredClone(fixture.data));c.state.session=null;c.state.replacementDialog=null;c.state.addDialog=null;c.state.history=[];c.state.profile.fitnessLevel='intermediate';c.state.checkinDraft={zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',restQuality:'rested',duration:20,painToday:false,selectionSeed:123};return c.activeGymProfile();}
function history(days=1,id='SG-0059',reps=12,weight=0){const g=c.activeGymProfile(),at=Date.now()-days*86400000;return {id:'synthetic-'+days+'-'+id,finished:true,completed:true,startedAt:at-1200000,endedAt:at,completedAt:at,date:new Date(at).toISOString(),elapsedSec:1200,gymProfileSnapshot:{id:g.id},dailyCheckIn:{...c.state.checkinDraft},feedback:{difficulty:'good',pain:'no',seaChange:'same'},blocks:{main:[{exerciseId:id,targetSets:3,targetReps:reps,perSide:false,actualSets:[1,2,3].map(n=>({setNumber:n,completed:true,actualReps:reps,targetReps:reps,actualWeightKg:weight,countScope:'total',timestamp:at}))}]}};}
function extra(id='SG-0059'){return e.makeExtraPlan(db.findExercise(id),{gymProfileSnapshot:c.activeGymProfile(),dailyCheckIn:c.state.checkinDraft,profileSnapshot:c.state.profile},3);}
await test('UI-visible Cabin Core options and legacy Core durations roundtrip',()=>{setup();c.state.route='checkin';c.state.checkinDraft.workoutMode='cabin_core';ui.render();assert.equal(c.state.checkinDraft.duration,10);for(const duration of [5,10,15,20,45,60]){c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),{...c.state.checkinDraft,duration},duration);assert(st.validateImport(st.snapshot()).session);assert(st.persistAll());assert(st.recoverStorage());assert.equal(c.state.session.durationTargetMin,duration);}});
await test('Atomic finish failure cannot commit a different result on reload',()=>{const g=setup();h.stored.clear();st.recoverStorage();c.state.session=e.generateWorkout(c.state.profile,g,c.state.checkinDraft,20);assert(st.persistAll());const id=c.state.session.id,set=localStorage.setItem.bind(localStorage);localStorage.setItem=(key,value)=>{if(key==='seagym_current_snapshot')throw Error('quota');set(key,value);};try{s.finishSession();assert.equal(c.state.session.id,id);}finally{localStorage.setItem=set;}assert(st.recoverStorage());assert.equal(c.state.session.id,id);assert(!c.state.history.some(x=>x.id===id));});
await test('History is stored once with a compact atomic manifest in fallback journal',()=>{setup();h.stored.clear();st.recoverStorage();Object.assign(c.state,structuredClone(fixture.data));c.state.session=null;assert(st.persistAll());assert(st.persistAll());const head=JSON.parse(localStorage.getItem('seagym_current_snapshot'));assert.equal(head.storageFormat,'seagym-objects-1');assert.equal(head.data.history.length,0);assert.equal(head.historyRefs.length,c.state.history.length);assert.equal([...h.stored.keys()].filter(k=>k.startsWith('seagym_object_')).length,c.state.history.length);const before=JSON.stringify(c.state.history);assert(st.recoverStorage());assert.deepEqual(c.state.history,JSON.parse(before));});
await test('History target does not override final or manually selected reps',()=>{setup();c.state.history=[history()];const w=extra();w.targetReps=5;w.entryReps=16;assert.equal(s.rowDraft(w,1).reps,'5');s.rowDraft(w,1).reps='9';s.rowDraft(w,1).edited.reps=true;assert.equal(s.rowDraft(w,1).reps,'9');});
await test('Manual addition persists five rather than historical sixteen',()=>{const g=setup();c.state.history=[history(1,'SG-0059',16)];c.state.session=e.generateWorkout(c.state.profile,g,c.state.checkinDraft,20);s.openAddExercise();s.selectLibraryExercise('add','SG-0059');Object.assign(c.state.addDialog,{sets:'2',reps:'5',weight:'0'});s.appendManual();const w=s.flatSequence(c.state.session).find(x=>x.we.origin==='manual_addition').we;assert.equal(w.targetReps,5);assert.equal(+s.rowDraft(w,1).reps,5);});
await test('Poor rest cannot turn a temporary reduction into a new weight record',()=>{const g=setup();g.dumbbellWeightsKg=[10,12.5,14];c.state.history=[history(1,'ex_db_bench',10,12.5),history(2,'ex_db_bench',10,12.5)];c.state.checkinDraft.restQuality='poor';const w=extra('ex_db_bench');assert(w.suggestedWeightKg<=12.5);assert(w.targetReps<=10);});
await test('Return boundaries retain capability and suppress new records',()=>{setup();for(const [days,target]of [[1,13],[13,13],[14,12],[27,12],[28,10],[90,8]]){c.state.history=[history(days)];const w=extra();assert.equal(w.targetReps,target,'gap '+days);assert.equal(w.progression.workingTarget,12);}});
await test('Pattern-specific strength return survives recent cardio',()=>{setup();const old=history(30),recent=history(1,'bike_easy');recent.blocks.main[0].targetDurationSec=120;recent.blocks.main[0].actualSets=[{completed:true,actualDurationSec:120}];c.state.history=[recent,old];assert.equal(extra().targetReps,10);});
await test('Return phase persists and advances on independent completed sessions',()=>{setup();const old=history(30);c.state.history=[old];const first=ret.returnAssessment();assert.equal(first.factor,.85);const back=history(1);back.returnContext=first;back.blocks.main[0].returnDose=first;back.blocks.main[0].targetReps=10;back.blocks.main[0].actualSets.forEach(a=>{a.actualReps=10;a.targetReps=10;});c.state.history=[back,old];assert.equal(ret.returnAssessment().stage,1);const bad=structuredClone(back);bad.id='bad';bad.feedback.difficulty='too_hard';c.state.history=[bad,back,old];assert.equal(ret.returnAssessment().stage,1);});
await test('Incomplete side holds cannot teach shorter rest',()=>{setup();const check=c.state.checkinDraft,g=c.activeGymProfile(),side=db.findExercise('ex_side_plank');c.state.history=Array.from({length:3},(_,i)=>{const x=history(i+1);x.gymProfileSnapshot={id:g.id};x.blocks.main=[{exerciseId:side.id,perSide:true,targetSets:2,targetDurationSec:30,actualSets:[1,2].map(n=>({completed:true,setNumber:n,actualDurationSec:30,actualWeightKg:0,countScope:'both_sides_total_seconds',sidesCompleted:1}))}];x.timing={segments:[{kind:'rest_sets',exerciseId:side.id,restId:'r',baseRestSec:75,fromMs:0,toMs:45000,precision:'measured',restEnd:'skipped'}]};return x;});assert.equal(pr.personalRest({targetDurationSec:30,restBetweenSetsSec:75,entryWeightKg:0},side,check),null);});
await test('Cardio role cannot erase actual core muscle targets',()=>{setup();const weights=e.muscleWeights(db.findExercise('sg16_standing_side_crunch'));assert(weights.core>0&&weights.legs>0);});
await test('All owner-approved sea boundaries pass auto/manual independently',()=>{const g=setup();g.zoneEquipment.gym=db.EQUIPMENT_LIST.map(x=>x[0]);g.zoneEquipment.deck=[...g.zoneEquipment.gym];g.dumbbellWeightsKg=[5,10,12.5];g.barbellWeightsKg=[15];const sea=JSON.parse(fs.readFileSync('tests/fixtures/owner-sea-policy.json','utf8'));for(const [id,row]of Object.entries(sea))for(const state of ['calm','slight','moderate','rough'])for(const manual of [false,true]){const zone=['deck_jog','deck_run','deck_jump','deck_burpee','deck_jacks','SG-0218'].includes(id)?'deck':'gym';const allowed=e.exerciseAllowed(db.findExercise(id),g,{...c.state.checkinDraft,zone,seaState:state},manual);assert.equal(allowed,row[manual?'manual':'automatic'].includes(state),id+' '+state+' '+manual);}});
await test('Strict swimming fits its real time budget and low energy changes dose',()=>{const g=setup();for(const duration of [20,45,60]){const cc={...c.state.checkinDraft,zone:'pool',poolMode:'swim',duration,durationMode:'strict'};const normal=e.generateWorkout(c.state.profile,g,cc,duration),low=e.generateWorkout(c.state.profile,g,{...cc,energy:'low'},duration);assert(normal.durationFit.fits);assert(low.durationFit.fits);assert.notDeepEqual(normal.blocks.main.map(w=>[w.targetSets,w.targetDurationSec]),low.blocks.main.map(w=>[w.targetSets,w.targetDurationSec]));}});
await test('Rolling seven/fourteen-day work distinguishes windows and partial volume',()=>{setup();c.state.history=[history(2),history(10)];const windows=work.rollingWorkload(c.state.history).windows;assert.equal(windows[7].sessions,1);assert.equal(windows[14].sessions,2);assert(windows[14].patterns.horizontal_push>windows[7].patterns.horizontal_push);});
await test('Support dips require no bench and normal planks have a single visible family',()=>{setup();assert.deepEqual(db.findExercise('SG-0071').equipmentRequired,['bodyweight']);c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,20);s.openAddExercise();c.state.addDialog.search='plank';const rows=s.libraryVisible('add');assert.equal(rows.filter(x=>['ex_plank','SG-0172','r_plank'].includes(x.ex.id)).length,1);});
await test('Reload after exercise rest advances without duplicating earlier logs',()=>{
 const g=setup();h.stored.clear();st.recoverStorage();c.state.session=e.generateWorkout(c.state.profile,g,c.state.checkinDraft,20);
 const session=c.state.session;session.blocks={warmup:[],main:['ex_bw_squat','ex_glute_bridge'].map(id=>e.makeExtraPlan(db.findExercise(id),session,2)),core:[],cooldown:[]};session.playerIndex=0;c.state.route='player';
 s.logSet(1);if(session.rest)s.restAction('skip');s.logSet(2);assert(session.rest);const first=session.blocks.main[0].instanceId;assert(st.persistAll());h.clock.now+=600000;assert(st.recoverStorage());s.settleTimers();assert.equal(c.state.session.blocks.main[0].actualSets.length,2);assert.notEqual(s.currentPlayerItem().we.instanceId,first);assert.equal(s.currentSet(s.currentPlayerItem().we),1);
});
await test('216 final generated plans preserve prescription and original fixture',()=>{const g=setup();for(const duration of [20,45,60])for(const zone of ['cabin','gym','deck'])for(const seaState of ['calm','slight','moderate','rough'])for(const energy of ['normal','low'])for(const goal of ['strength','weight_loss','general_fitness']){c.state.profile.goal=goal;const plan=e.generateWorkout(c.state.profile,g,{...c.state.checkinDraft,zone,seaState,energy,duration},duration);c.state.session=plan;for(const {we}of s.flatSequence(plan))if(we.targetReps)assert.equal(+s.rowDraft(we,1).reps,we.targetReps);st.validateImport(st.snapshot());}assert.equal(JSON.stringify(fixture),original);});
await test('Uncached foreign refs block writes with or without a storage event', async () => {
  const shared = new Map(), a = createHarness(shared);
  const key = 'seagym_current_snapshot', foreign = JSON.parse(shared.get(key));
  foreign.writerId = 'other';
  foreign.revision++;
  foreign.historyRefs = [{id:'other-workout',key:'already-flushed'}];
  const bytes = JSON.stringify(foreign);
  a.context.capture = {};
  a.run('window.addEventListener=(name,fn)=>capture[name]=fn;_initializeStorage70()');
  shared.set(key, bytes);
  assert(a.run('load(CURRENT_KEY,null)===null'));
  assert.equal(a.run('persistAll()'),false);
  a.run('storageConflict=false;capture.storage({key:CURRENT_KEY})');
  assert(a.run('storageConflict'));
  assert.equal(shared.get(key),bytes);
});
await test('Reset removes journal, recovery, Undo and blocks a stale tab after reopen', async () => {
  const shared = new Map(), a = createHarness(shared), b = createHarness(shared);
  b.context.fixture = structuredClone(fixture);
  b.run('Object.assign(state,fixture.data);state.session=null;state.history=state.history.slice(0,1)');
  assert(b.run('persistAll() && deleteSavedWorkout(state.history[0].id) && hasWorkoutUndo()'));
  shared.set('unrelated','keep');
  shared.set('seagym_recovery_invalid_head_x','old');
  await b.run('resetAllData()');
  assert(!b.run('hasWorkoutUndo()'));
  assert.equal(a.run('persistAll()'),false);
  assert(![...shared.keys()].some(k=>/^seagym_(object|branch|recovery)_/.test(k)));
  assert.equal(shared.get('unrelated'),'keep');
  assert.equal(createHarness(shared).run('state.history.length'),0);
});
await test('Read failure and external removal never recreate a missing head', () => {
  const shared = new Map(), a = createHarness(shared);
  shared.clear();
  assert.equal(a.run('persistAll()'),false);
  assert(!shared.has('seagym_current_snapshot'));
  a.run('localStorage.getItem=()=>{throw Error("denied")}');
  assert.equal(a.run('persistAll()'),false);
});
const report={version:info.version,date:new Date().toISOString(),environment:'Production native modules with simulated DOM/time/localStorage; IndexedDB/browser evidence separate',passed:results.filter(x=>x.passed).length,total:results.length,results};fs.writeFileSync('tests/results/v1-native-results.json',JSON.stringify(report,null,2));console.log(report.passed+'/'+report.total);if(report.passed!==report.total)process.exitCode=1;
