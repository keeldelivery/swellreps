// Standalone CDP acceptance probe. Uses only an isolated test browser profile.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=root+'/tests/results';fs.mkdirSync(out+'/screenshots',{recursive:true});
const target=await fetch('http://127.0.0.1:9228/json/new?http://127.0.0.1:4173/',{method:'PUT'}).then(r=>r.json());
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[],requests=[];let seq=0;
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
ws.onmessage=({data})=>{const r=JSON.parse(data);if(r.id){const p=pending.get(r.id);pending.delete(r.id);if(r.error)p?.reject(Error(JSON.stringify(r.error)));else p?.resolve(r.result)}else if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails);else if(r.method==='Network.requestWillBeSent')requests.push(r.params.request.url)};
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},20000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});ws.send(JSON.stringify({id,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const screenshots=[];async function shot(name){const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(out+'/screenshots/'+name+'.png',Buffer.from(r.data,'base64'));screenshots.push(name+'.png')}
const checks=[];async function check(name,fn){try{await fn();checks.push({name,passed:true});console.log('PASS',name)}catch(e){checks.push({name,passed:false,error:e.stack});console.error('FAIL',name,e.message)}}
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await send('Page.navigate',{url:'http://127.0.0.1:4173/'});
for(let i=0;i<100;i++){try{if(await evaluate("Boolean(document.querySelector('#app')?.children.length)"))break}catch{}await sleep(100)}
await evaluate(`(async()=>{const info=await fetch('/build-info.json').then(r=>r.json()),base='/assets/';window.qa={};for(const [key,name]of Object.entries({core:'core-index',engine:'engine-index',sessions:'sessions-index',ui:'ui-index',storage:'storage-index',exercises:'exercises-index'}))qa[key]=await import(base+name+'.'+info.release+'.js');qa.core.state.profile={...qa.core.DEFAULT_PROFILE,goal:'strength'};qa.core.state.history=[];qa.core.state.checkinDraft={...qa.core.state.checkinDraft,zone:'gym',seaState:'calm',energy:'normal',duration:60};const g=qa.core.activeGymProfile();g.zoneEquipment.gym=[...new Set([...g.zoneEquipment.gym,'stationary_bike'])];qa.core.state.session=qa.engine.generateWorkout(qa.core.state.profile,g,qa.core.state.checkinDraft,60);const s=qa.core.state.session;s.blocks={warmup:[qa.engine.makeExtraPlan(qa.exercises.findExercise('SG-0237'),s,1)],main:[qa.engine.makeExtraPlan(qa.exercises.findExercise('ex_db_bench'),s,4),qa.engine.makeExtraPlan(qa.exercises.findExercise('SG-0041'),s,4)],core:[],cooldown:[]};s.playerIndex=0;qa.core.state.route='player';qa.core.state.playerView='exercise';qa.core.state.planEditing=false;qa.ui.render();await navigator.serviceWorker.ready;})()`);
await check('mobile fields and rest controls fit at 320/360/390px',async()=>{
for(const width of [320,360,390]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
 await evaluate("qa.core.state.session.rest=null;qa.core.state.session.playerIndex=0;qa.ui.render();document.querySelector('.set-row').scrollIntoView()");
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth"));
 const fields=await evaluate("[...document.querySelectorAll('.set-row-fields input')].map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}})");assert(fields.every(r=>r.left>=0&&r.right<=width&&r.width>=44));await shot('fields-'+width);
 await evaluate("qa.core.state.session.playerIndex=1;qa.sessions.startRest(75,null,2);qa.ui.render()");
 const rects=await evaluate("[...document.querySelectorAll('.rest-controls button')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})");assert.equal(rects.length,3);assert(rects.every(r=>r.h>=44&&r.w>=44&&r.x>=0&&r.x+r.w<=width));assert(Math.max(...rects.map(r=>r.y))-Math.min(...rects.map(r=>r.y))<1);assert(await evaluate("document.documentElement.scrollWidth<=innerWidth"));await shot('rest-'+width);
}});
await check('actual visible rest text and plan text both tick after repeated minus presses',async()=>{
await evaluate("qa.sessions.startRest(75,null,2);qa.ui.render();for(let i=0;i<3;i++)qa.sessions.restAction('minus')");
const a=await evaluate("({time:document.getElementById('rest-time').textContent,plan:document.getElementById('rest-plan-time').textContent,ring:document.getElementById('rest-ring').style.strokeDashoffset})");await sleep(2500);
const b=await evaluate("({time:document.getElementById('rest-time').textContent,plan:document.getElementById('rest-plan-time').textContent,ring:document.getElementById('rest-ring').style.strokeDashoffset,ids:[...document.querySelectorAll('[id]')].map(e=>e.id)})");assert.notEqual(a.time,b.time);assert.equal(b.time,b.plan);assert.notEqual(a.ring,b.ring);assert.equal(new Set(b.ids).size,b.ids.length);
await evaluate("document.querySelector('[data-rest=pause]').click()");const p=await evaluate("document.getElementById('rest-time').textContent");await sleep(1300);assert.equal(await evaluate("document.getElementById('rest-time').textContent"),p);await evaluate("document.querySelector('[data-rest=pause]').click()");await sleep(1300);assert.notEqual(await evaluate("document.getElementById('rest-time').textContent"),p);await shot('rest-ticking');
});
await check('rest modal scroll and technique remain readable with short viewport',async()=>{await send('Emulation.setDeviceMetricsOverride',{width:320,height:560,deviceScaleFactor:1,mobile:true});await evaluate("document.querySelector('.rest-preview').open=true;document.querySelector('.modal-card').scrollTop=0");assert(await evaluate("(()=>{const e=document.querySelector('.modal-card'),r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&e.scrollHeight>e.clientHeight})()"));assert.equal(await evaluate("getComputedStyle(document.querySelector('.rest-preview p')).textAlign"),'left');await evaluate("document.querySelector('.modal-card').scrollTop=99999");await shot('rest-scrolled-320');});
await check('one completed disclosure edits once and search aliases find existing exercise',async()=>{
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await evaluate("qa.core.state.session.rest=null;qa.core.state.session.playerIndex=2;qa.ui.render();const input=document.querySelector('#actual-1');input.value='12';input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-action=log-set][data-n=\"1\"]').click();qa.sessions.restAction('skip');document.querySelector('.logged-set > summary').click()");
assert.equal(await evaluate("document.querySelectorAll('.logged-set details.set-row').length"),0);assert(await evaluate("document.querySelector('#actual-1').getClientRects().length>0"));
await evaluate("const e=document.querySelector('#actual-1');e.value='15';e.dispatchEvent(new Event('input',{bubbles:true}));e.blur()");assert((await evaluate("document.querySelector('#logged-summary-1').textContent")).includes('15'));assert.equal(await evaluate("qa.sessions.currentPlayerItem().we.actualSets.length"),1);await shot('completed-edit');
await evaluate("qa.sessions.openAddExercise();qa.core.state.addDialog.search='knee-to-elbow';qa.ui.render()");assert(await evaluate("Boolean(document.querySelector('[data-exercise=deck_core]'))"));await shot('search-knee-elbow');
await evaluate("qa.core.state.addDialog.search='';qa.ui.render()");assert(await evaluate("Boolean(document.querySelector('[data-action=library-context]'))"));await shot('picker-context');
});
await check('actual offline reload retains exact session and edited log',async()=>{
await evaluate("qa.sessions.closeAddExercise();qa.storage.persistAll()");const before=await evaluate("({id:qa.core.state.session.id,log:JSON.stringify(qa.core.state.session.blocks.main[1].actualSets)})");
await sleep(500);await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await send('Page.reload');
for(let i=0;i<100;i++){try{if(await evaluate("Boolean(document.querySelector('[data-action=resume-session]'))"))break}catch{}await sleep(100)}
const after=await evaluate(`(async()=>{const info=await fetch('/build-info.json').then(r=>r.json()),m=await import('/assets/core-index.'+info.release+'.js');return {id:m.state.session.id,log:JSON.stringify(m.state.session.blocks.main[1].actualSets)}})()`);assert.deepEqual(after,before);await shot('offline-resume');
await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
});
assert.equal(errors.length,0,JSON.stringify(errors));
const report={version:'0.0.13.1',environment:'Actual desktop Chromium engine packaged with Vivaldi, headless with Vivaldi UI disabled, isolated profile, mobile viewport emulation',physicalAndroid:false,passed:checks.filter(x=>x.passed).length,total:checks.length,checks,screenshots,errors,externalAppRequests:requests.filter(u=>/^https?:/.test(u)&&!u.startsWith('http://127.0.0.1:4173/'))};
fs.writeFileSync(out+'/real-browser-v13-1.json',JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,total:report.total,externalAppRequests:report.externalAppRequests}));
await send('Page.close');ws.close();if(report.passed!==report.total)process.exitCode=1;
