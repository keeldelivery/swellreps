import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const raw=JSON.parse(fs.readFileSync(process.argv[2]));
const data=storage.validateImport(raw);
const sets=x=>Object.values(x.blocks).flat().flatMap(w=>w.actualSets);
assert.equal(data.history.length,raw.data.history.length);
for(const session of data.history)assert.deepEqual(sets(session),sets(raw.data.history.find(x=>x.id===session.id)));
console.log('Import verified',data.history.length,data.history.flatMap(sets).length);
const rows=[...data.history].sort((a,b)=>b.startedAt-a.startedAt);
for(const last of rows.slice(0,2)){
 Object.assign(c.state,data,{session:null,history:rows.filter(x=>x.startedAt<last.startedAt)});
 h.clock.now=last.startedAt;
 const check={...last.dailyCheckIn,selectionSeed:last.composition.selectionSeed};
 const plan=e.generateWorkout(last.profileSnapshot,last.gymProfileSnapshot,check,last.durationTargetMin);
 console.log(last.durationTargetMin,plan.initialPrediction.totalSec,s.flatSequence(plan).map(({we})=>[we.exerciseId,we.targetSets,we.targetReps||we.targetDurationSec,we.restBetweenExercisesSec]));
 c.state.session=plan;
 storage.validateImport(storage.snapshot());
}
