const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const previous=path.resolve(process.argv[2]||'../seagym-web-v0.1.6');
assert(fs.existsSync(previous+'/.qa/runtime.html'),'Build the previous version first; pass its root as argument');
const current=require('./legacy/dom-harness.cjs').createHarness(new Map(),{now:Date.parse('2026-12-27T12:00:00Z')});
const old=require(previous+'/tests/legacy/dom-harness.cjs').createHarness(new Map(),{now:Date.parse('2026-12-27T12:00:00Z')});
const results=[];const oldVersion=JSON.parse(fs.readFileSync(previous+'/package.json')).version,currentVersion=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../package.json'))).version;
for(const [name,source,target] of [[oldVersion+' → '+currentVersion,old,current],[currentVersion+' → '+oldVersion+' rollback',current,old]]){
 source.run(`state.profile={...DEFAULT_PROFILE};state.history=[];state.session=generateWorkout(state.profile,activeGymProfile(),{...state.checkinDraft,zone:'cabin',duration:20,selectionSeed:3},20);state.session.playerIndex=0;state.route='player';const first20=flatSequence(state.session)[0].we;rowDraft(first20,1).seconds='20';logSet(1);`);
 const raw=JSON.parse(source.run('JSON.stringify(snapshot())'));assert.equal(raw.app,'SeaGym');assert.equal(raw.schemaVersion,4);target.context.import20=raw;
 const data=JSON.parse(target.run('JSON.stringify(validateImport(import20))'));
 assert.equal(data.session.id,raw.data.session.id);assert.deepEqual(data.session.blocks,raw.data.session.blocks);assert.deepEqual(data.gymProfiles,raw.data.gymProfiles);
 target.run('importBackup(import20,validateImport(import20),localStorage.getItem(CURRENT_KEY))');assert.equal(target.run('state.session.id'),raw.data.session.id);assert(target.run('persistAll()'));const reload=target.reload();assert.equal(reload.run('state.session.id'),raw.data.session.id);
 assert.deepEqual(JSON.parse(reload.run('JSON.stringify(flatSequence(state.session).flatMap(x=>x.we.actualSets))')),Object.values(raw.data.session.blocks).flat().flatMap(w=>w.actualSets));results.push({name,passed:true});
}
fs.writeFileSync('tests/results/compatibility20.json',JSON.stringify({environment:'Two real version VM builds, synthetic session, schema4 import/export and reload',passed:results.length,total:results.length,results},null,2));console.log(results.length+'/2 cross-version directions PASS');
