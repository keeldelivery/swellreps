import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createHarness}=require('./legacy/dom-harness.cjs');
const h=createHarness(),originalDate=globalThis.Date;Object.assign(globalThis,{document:h.doc,window:h.context.window,localStorage:h.context.localStorage,confirm:()=>true,Date:h.context.Date});Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});const interval=globalThis.setInterval;globalThis.setInterval=()=>0;
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));const load=n=>import(new URL('../dist/'+info.assets.find(x=>new RegExp('/'+n+'\\.[a-f0-9]{16}\\.js$').test(x)),import.meta.url));
await load('main');const c=await load('core-index'),e=await load('engine-index'),s=await load('sessions-index'),u=await load('ui-index'),db=await load('exercises-index'),storage=await load('storage-index'),i18n=await load('core-i18n');
const rows=[];const advance=ms=>{h.clock.now+=ms;s.heartbeat()};
function fresh(id='SG-0174',sets=3){c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',preferredDuration:45};c.state.history=[];c.state.replacementDialog=null;c.state.addDialog=null;c.state.planEditing=false;c.state.playerView='exercise';c.state.checkinDraft={...c.state.checkinDraft,zone:'cabin',seaState:'calm',energy:'normal',soreness:'none',painToday:false,duration:45,checkinDay:c.localDayKey()};c.state.session=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,45);c.state.session.blocks={warmup:[],main:[e.makeExtraPlan(db.findExercise(id),c.state.session,sets)],core:[],cooldown:[]};c.state.session.playerIndex=0;c.state.route='player';u.render();return s.currentPlayerItem().we;}
for(const complete of [false,true]){
 const w=fresh('SG-0244',1),app=c.state.session;
 if(complete)w.actualSets.push({completed:true,setNumber:1,actualReps:10,countScope:'total',timestamp:Date.now()});
 c.state.addDialog={exerciseId:'SG-0190',sets:2,reps:6,weight:'',atEnd:true};
 s.appendManual();assert.equal(c.state.addDialog,null);
 assert.equal(app.prediction.components.restExercises,complete?0:w.restBetweenExercisesSec);
}
console.log('PASS transition before and after final set');
const api=await load('storage-server-export');
const result=await api.exportBackupToServer(null,{automatic:true,fetcher:async(url,opts)=>{
 const sent=JSON.parse(opts.body);assert.equal(sent.data.history.length,0);
 c.state.history.push({id:'later'});
 return {ok:true,json:async()=>({receipt:'a'.repeat(64)+'.json.gz'})};
}});
assert.deepEqual(api.lastServerExport().sentIds,[]);
console.log('PASS late receipt tracks only submitted history');
const view=await load('ui-server-export');
i18n.setLocale('ru');
document.getElementById('app').innerHTML=view.serverExportHTML();
view.bindServerExport(()=>{});
assert.equal(document.querySelector('[data-server-status]').textContent,'Готово к отправке');
console.log('PASS receipt display for later workout');
fresh();
let count=0;
for(const poolMode of ['swim','aqua'])for(const seaState of ['calm','slight'])for(const duration of [20,45,60])for(const durationMode of ['strict','target'])for(const restQuality of ['poor','not_reported']){
 const plan=e.generateWorkout(c.state.profile,c.activeGymProfile(),{...c.state.checkinDraft,zone:'pool',poolMode,seaState,duration,durationMode,restQuality},duration);
 const sec=u.poolSchedule(plan).reduce((n,x)=>n+x.sec,0);
 assert.equal(plan.initialPrediction.totalSec,sec);assert(durationMode!=='strict'||sec<=duration*60||!plan.durationFit.fits);
 c.state.session=plan;storage.validateImport(storage.snapshot());count++;
}
console.log('PASS pool schedules and import',count);
