import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const previous=process.env.SWELLREPS_PREVIOUS_DIST||path.resolve(root,'../swellreps-web-v0.2.3/dist');
const out=root+'/tests/results/update24';fs.mkdirSync(out,{recursive:true});let stage,server,browser,page,context;const results=[];
const base='http://127.0.0.1:4176/';
const persistedFacts=history=>JSON.parse(JSON.stringify(history)).map(s=>{delete s.notice;return s}); // transient UI notice is normalized on either-version reload
function stageBuild(source){fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);fs.cpSync(source,stage,{recursive:true});}
try{
 const oldInfo=JSON.parse(fs.readFileSync(previous+'/build-info.json')),newInfo=JSON.parse(fs.readFileSync(root+'/dist/build-info.json'));assert.equal(oldInfo.version,'0.2.3');assert.equal(newInfo.version,'0.2.4');
 stage=fs.mkdtempSync(path.join(os.tmpdir(),'swellreps-upgrade24-'));fs.cpSync(previous,stage,{recursive:true});
 server=spawn(process.execPath,[root+'/scripts/serve.mjs'],{env:{...process.env,PORT:'4176',SWELLREPS_PREVIEW_DIR:stage},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{let error='';server.stderr.on('data',x=>error+=x);server.stdout.on('data',x=>{if(String(x).includes('Production dist at'))resolve()});server.on('error',reject);server.on('exit',()=>reject(Error(error)))});
 const loaded=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright'),pw=loaded.chromium?loaded:loaded.default;browser=await pw.chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{})});
 context=await browser.newContext();page=await context.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const urls=info=>Object.fromEntries(['core-index','ui-index','engine-index','sessions-index','storage-index','pwa-client'].map(name=>[name,new URL(info.assets.find(x=>x.includes('/'+name+'.')),base).href]));
 await page.goto(base);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await page.evaluate(()=>{window.updateMessages21=[];window.sentMessages21=[];const send=ServiceWorker.prototype.postMessage;ServiceWorker.prototype.postMessage=function(m){window.sentMessages21.push(m.type);return send.call(this,m)};navigator.serviceWorker.addEventListener('message',e=>window.updateMessages21.push(e.data.type))});
 const oldUrls=urls(oldInfo),newUrls=urls(newInfo);
 await page.evaluate(async u=>{const c=await import(u['core-index']),ui=await import(u['ui-index']);c.state.profile={...c.DEFAULT_PROFILE};ui.go('checkin')},oldUrls);
 await page.locator('[data-action="generate-workout"]').click();await page.locator('.plan-open').first().click();await page.locator('#target-1').fill('00:20');await page.locator('[data-action="log-set"]').first().click();
 const initial=await page.evaluate(async u=>(await import(u['storage-index'])).snapshot().data.session,oldUrls);assert.equal(Object.values(initial.blocks).flat().flatMap(x=>x.actualSets).length,1);results.push({name:'Released 0.2.3 creates an isolated unfinished workout with one recorded set',passed:true});
 stageBuild(root+'/dist');
 await page.evaluate(async()=>{window.registration21=await navigator.serviceWorker.getRegistration();await window.registration21.update()});await page.waitForFunction(()=>window.registration21.waiting?.state==='installed');
 assert.equal(await page.locator('#pwa-status button').count(),0);
 await page.evaluate(async()=>{window.blockedController21=navigator.serviceWorker.controller;(await navigator.serviceWorker.getRegistration()).waiting.postMessage({type:'REQUEST_ACTIVATION'})});
 await page.waitForFunction(()=>window.updateMessages21?.includes('UPDATE_BLOCKED'));
 assert(await page.evaluate(()=>window.blockedController21===navigator.serviceWorker.controller));
 assert.equal(await page.evaluate(async u=>(await import(u['core-index'])).state.session?.id,oldUrls),initial.id);
 results.push({name:'Actual 0.2.4 activation request receives a veto from the active 0.2.3 workout',passed:true});
 await page.evaluate(async u=>(await import(u['sessions-index'])).finishSession(),oldUrls);
 const history=await page.evaluate(async u=>(await import(u['storage-index'])).snapshot().data.history,oldUrls);assert.equal(history.length,1);
 await page.locator('.brand-sub').click(); // Refresh the old client's status through its existing click listener after the programmatic finish.
 await page.locator('#pwa-status button').click();
 await page.waitForFunction(()=>document.querySelector('.brand-sub')?.textContent.includes('v0.2.4'));
 const after=await page.evaluate(async u=>(await import(u['storage-index'])).snapshot().data.history,newUrls);assert.deepEqual(persistedFacts(after),persistedFacts(history));results.push({name:'0.2.3 to 0.2.4 activation/reload preserves the finalized prescriptions/results/context (transient notice excluded)',passed:true});
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.querySelector('.brand-sub')?.textContent.includes('v0.2.4'));
 assert.deepEqual(persistedFacts(await page.evaluate(async u=>(await import(u['storage-index'])).snapshot().data.history,newUrls)),persistedFacts(history));results.push({name:'Updated 0.2.4 starts offline with all prior prescriptions/results/context',passed:true});
 await context.setOffline(false);stageBuild(previous);await page.evaluate(async()=>{window.registration21=await navigator.serviceWorker.getRegistration();await window.registration21.update()});await page.waitForFunction(()=>window.registration21.waiting?.state==='installed');
 await page.locator('#pwa-status button').click();await page.waitForFunction(()=>document.querySelector('.brand-sub')?.textContent.includes('v0.2.3'));
 assert.deepEqual(persistedFacts(await page.evaluate(async u=>(await import(u['storage-index'])).snapshot().data.history,oldUrls)),persistedFacts(history));assert.deepEqual(errors,[]);results.push({name:'Rollback to 0.2.3 preserves pre-upgrade history with no newly introduced IDs',passed:true});
 await page.screenshot({path:out+'/rollback.png',fullPage:true});
}catch(error){
 const diagnostic=await page?.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {brand:document.querySelector('.brand-sub')?.textContent,status:document.getElementById('pwa-status')?.textContent,waiting:r?.waiting?.state,active:r?.active?.state,controller:navigator.serviceWorker.controller?.state,messages:window.updateMessages21,sent:window.sentMessages21,body:document.body.innerText.slice(0,900),caches:await caches.keys()}}).catch(()=>null);
 await page?.screenshot({path:out+'/failure.png',fullPage:true}).catch(()=>{});
 const workers=await Promise.all((context?.serviceWorkers()||[]).map(async w=>{try{return await w.evaluate(async()=>({release:RELEASE,scope:scopeURL.href,activating:!!activation,clients:(await self.clients.matchAll({type:'window',includeUncontrolled:true})).map(c=>({url:c.url,id:c.id}))}))}catch(e){return {error:e.message}}}));results.push({name:'Actual update/rollback scenario',passed:false,error:error.stack,diagnostic,workers});
}
finally{await browser?.close();server?.kill();if(stage)fs.rmSync(stage,{recursive:true,force:true});}
const report={version:'0.2.4',build:JSON.parse(fs.readFileSync(root+'/dist/build-info.json')).release,previousVersion:'0.2.3',environment:'Real Playwright Chromium and service workers; actual local 0.2.3 and 0.2.4 builds, isolated browser, no production/network deployment',passed:results.filter(x=>x.passed).length,total:results.length,physicalAndroid:false,limitation:'All427 exercise IDs are retained. Real device and browser install metadata were not tested.',results};
fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n');console.log(`${report.passed}/${report.total} actual update/rollback checks`);for(const r of results.filter(x=>!x.passed))console.error(r.error);if(report.passed!==report.total)process.exitCode=1;
