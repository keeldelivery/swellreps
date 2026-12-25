import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const fromChild=process.argv[2]==='restore';
const prior=fromChild?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):null;
const memory=new Map(prior?.entries||[]);
const h=createHarness(memory,{now:prior?.now||Date.now()}),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const rows=[];const advance=ms=>{h.clock.now+=ms;s.heartbeat()};
function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
if(fromChild){
 const workout=c.state.session;
 assert(workout.poolRun.uncertain&&workout.poolRun.paused);
 assert.equal(workout.clock.elapsedMs,65000);
 assert.equal(workout.clock.runningSince,null);
 s.resumeSession();
 assert.equal(workout.clock.runningSince,null);
 assert(!document.getElementById('pool-fact').value);
 u.poolAction('pool-actual');assert.equal(workout.poolRun.at,1);
 document.getElementById('pool-fact').value='5';
 u.poolAction('pool-actual');
 assert.equal(workout.poolRun.steps[1].reported,5);
 assert.equal(workout.poolRun.at,2);
 assert(s.flatSequence(workout).every(x=>!x.we.actualSets.length));
 storage.validateImport(storage.snapshot());
}else{
fresh();c.state.session=null;c.state.route='checkin';Object.assign(c.state.checkinDraft,{zone:'pool',seaState:'slight',poolMode:'aqua',duration:20});u.render();
await h.click('[data-action="generate-workout"]');assert(c.state.poolIntro&&!c.state.session);
await h.click('[data-action="pool-back"]');assert(!c.state.session);
await h.click('[data-action="generate-workout"]');await h.click('[data-action="pool-agree"]');
const app=c.state.session;assert(app);assert.equal(app.clock.runningSince,null);
await h.click('[data-action="pool-start"]');const p=app.poolRun;assert(p);
 h.clock.now+=60000;u.poolTick();
 h.clock.now+=5000;u.poolTick();
 assert.equal(p.steps[1].sec,90);
 const dir=fs.mkdtempSync('/tmp/sea13-test-');
 try{
  const file=dir+'/state.json';
  fs.writeFileSync(file,JSON.stringify({entries:[...memory],now:p.until+65000}));
  const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'restore',file],{encoding:'utf8',timeout:15000});
  assert.equal(child.status,0,child.stderr||String(child.error));
 }finally{fs.rmSync(dir,{recursive:true});}
 console.log('PASS two-process restart, 65 seconds retained, explicit confirmation');
}
