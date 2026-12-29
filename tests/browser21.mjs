import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=root+'/tests/results/browser21';fs.mkdirSync(out,{recursive:true});
let server,browser,stage;const results=[];let page;
async function check(name,fn){try{await fn();results.push({name,passed:true})}catch(error){results.push({name,passed:false,error:error.stack});await page?.screenshot({path:out+'/failure-'+results.length+'.png',fullPage:true}).catch(()=>{});}}
try{
 stage=fs.mkdtempSync(path.join(os.tmpdir(),'swellreps21-ui-'));fs.cpSync(root+'/dist',stage,{recursive:true});
 server=spawn(process.execPath,[root+'/scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:'4174',SWELLREPS_PREVIEW_DIR:stage},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{let errors='';server.stderr.on('data',x=>errors+=x);server.stdout.on('data',x=>{if(String(x).includes('Production dist at'))resolve()});server.on('error',reject);server.on('exit',code=>reject(Error(errors+' exit '+code)))});
 const loaded=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright'),pw=loaded.chromium?loaded:loaded.default;
 browser=await pw.chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{})});
 const context=await browser.newContext({viewport:{width:390,height:860},colorScheme:'light'});page=await context.newPage();page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:4174/');
 const info=await(await context.request.get('http://127.0.0.1:4174/build-info.json')).json();
 const urls=Object.fromEntries(['core-index','ui-index','storage-index','engine-index','sessions-index','exercises-index','core-i18n'].map(n=>[n,new URL(info.assets.find(x=>x.includes('/'+n+'.')),'http://127.0.0.1:4174/').href]));
 await page.evaluate(async urls=>{
  const modules=Object.fromEntries(await Promise.all(Object.entries(urls).map(async([name,url])=>[name,await import(url)])));window.test21=modules;
  const c=modules['core-index'];c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'weight_loss'};
  const g=c.activeGymProfile(),ids=modules['exercises-index'].EQUIPMENT_LIST.map(x=>x[0]);g.equipment=ids;for(const z of ['gym','deck','cabin','bridge'])g.zoneEquipment[z]=ids;g.ezBarWeightsKg=[8];g.ezPlates=[{kg:2.5,count:4}];g.machineStepsKg={'SG-0139':4.5};
  window.fresh21=(id,sets=1)=>{const c=modules['core-index'],e=modules['engine-index'],s=modules['sessions-index'],db=modules['exercises-index'];c.state.history=[];c.state.session=null;c.state.replacementDialog=null;c.state.addDialog=null;c.state.profileEdit=false;
   const zone=id.startsWith('deck_')?'deck':'gym',conditions={zone,seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'not_reported',durationMode:'target',selectionSeed:0};
   const session=e.generateWorkout(c.state.profile,c.activeGymProfile(),conditions,20);c.state.session=session;
   const w=e.makeExtraPlan(db.findExercise(id),session,sets);session.blocks={warmup:[],main:[w],core:[],cooldown:[]};session.playerIndex=0;c.state.playerView='exercise';modules['ui-index'].go('player');return w;};
  modules['ui-index'].go('checkin');
 },urls);
 await check('New check-in removes strict and keeps tester export only in profile',async()=>{
  assert.equal(await page.locator('[data-check="durationMode"]').count(),0);assert.equal(await page.locator('#enable-server-export').count(),0);
  await page.evaluate(()=>window.test21['ui-index'].go('profile'));assert.equal(await page.locator('#enable-server-export').count(),1);
 });
 await check('Profile height and weight save on the same row at 320 px',async()=>{
  await page.setViewportSize({width:320,height:860});await page.locator('.body-metrics details').first().locator('summary').click();
  for(const [input,button] of [['#metric-weight','[data-metric-add]'],['#metric-height','[data-metric-height]']]){
   const a=await page.locator(input).boundingBox(),b=await page.locator(button).boundingBox();assert(a&&b);assert(Math.abs(a.y-b.y)<8);assert(a.x+a.width<=b.x+1);
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:out+'/profile-320-light.png',fullPage:true});
 });
 await check('Time rejects Cyrillic and Latin, survives deletion, and commits numeric entry',async()=>{
  await page.evaluate(()=>window.fresh21('SG-0217'));assert(await page.locator('[data-action="adjust-target"]').first().evaluate(el=>getComputedStyle(el).borderTopStyle!=='none'&&parseFloat(getComputedStyle(el).borderTopWidth)>=1));const input=page.locator('#target-1');await input.focus();const before=await input.inputValue();
  await page.keyboard.insertText('дд');assert.equal(await input.inputValue(),before);await page.keyboard.insertText('abc');assert.equal(await input.inputValue(),before);
  await input.fill('00:20');await input.blur();assert.equal(await page.evaluate(()=>window.test21['sessions-index'].currentPlayerItem().we.targetDurationSec),20);
  await input.press('Control+A');await page.keyboard.press('Backspace');assert.equal(await input.inputValue(),'00:00');
  await page.locator('[data-action="log-set"]').click();assert.equal(await page.evaluate(()=>window.test21['sessions-index'].currentPlayerItem().we.actualSets.length),0);
  await input.fill('00:30');await input.blur();assert.equal(await input.getAttribute('inputmode'),'numeric');
 });
 await check('Untouched future weight fields update; explicit future edits remain intact',async()=>{
  await page.evaluate(()=>{const w=window.fresh21('SG-0139',4),s=window.test21['sessions-index'];for(let n=1;n<=4;n++)s.rowDraft(w,n).weight='22.5';window.test21['ui-index'].render()});
  await page.locator('#weight-2').fill('27');assert.equal(await page.locator('#weight-3').inputValue(),'27');assert.equal(await page.locator('#weight-4').inputValue(),'27');
  await page.locator('#weight-4').fill('31.5');await page.locator('#weight-2').fill('36');assert.equal(await page.locator('#weight-3').inputValue(),'36');assert.equal(await page.locator('#weight-4').inputValue(),'31.5');
  await page.locator('#machine-step').fill('4.5');await page.locator('#machine-step').blur();assert.equal(await page.evaluate(()=>window.test21['core-index'].activeGymProfile().machineStepsKg['SG-0139']),4.5);
 });
 await check('Leaving asks confirmation; cancel retains player and accept preserves paused session',async()=>{
  await page.evaluate(()=>window.test21['sessions-index'].startRest(30,null,2));
  page.once('dialog',dialog=>dialog.dismiss());await page.locator('.modal-overlay [data-action="exit-player"]').click();assert.equal(await page.evaluate(()=>window.test21['core-index'].state.route),'player');
  page.once('dialog',dialog=>dialog.accept());await page.locator('.modal-overlay [data-action="exit-player"]').click();assert.equal(await page.evaluate(()=>window.test21['core-index'].state.route),'checkin');assert(await page.evaluate(()=>{const s=window.test21['core-index'].state.session;return !!s&&s.clock.runningSince==null}));
 });
 await check('Deck walking uses the rest-style porthole and an updating work readout',async()=>{
  await page.setViewportSize({width:390,height:860});await page.evaluate(()=>window.fresh21('deck_walk'));assert(await page.locator('.deck-work-timer.porthole').isVisible());
  await page.locator('[data-action="timer-toggle"]').click();await page.waitForFunction(()=>window.test21['sessions-index'].activeTimerInfo()?.timer.stage==='work');
  await page.waitForFunction(()=>document.querySelector('[data-work-clock]')?.textContent==='00:59');await page.screenshot({path:out+'/deck-work-timer.png',fullPage:true});
  await page.locator('[data-action="timer-toggle"]').click();assert.equal(await page.evaluate(()=>window.test21['sessions-index'].activeTimerInfo().timer.running),false);
 });
 await check('Inventory stays readable in system light/dark, including narrow screens and locales',async()=>{
  for(const [scheme,language,width] of [['light','ru',320],['dark','uk',390],['light','en',430]]){
   await page.emulateMedia({colorScheme:scheme});await page.setViewportSize({width,height:860});
   await page.evaluate(({language})=>{const m=window.test21;localStorage.setItem('seagym_theme','system');m['core-i18n'].setLocale(language);m['core-index'].state.session=null;m['ui-index'].go('gymProfile');m['ui-index'].openInventoryEditor('db')},{language});
   const colors=await page.locator('.inventory-modal').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}));assert.notEqual(colors.bg,colors.color);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:out+'/inventory-'+scheme+'-'+language+'-'+width+'.png',fullPage:true});
   await page.locator('.inventory-modal .inv-close').click();
  }
 });
 await check('Browser has no uncaught JavaScript errors',()=>assert.deepEqual(errors,[]));
}catch(error){results.push({name:'Browser21 setup',passed:false,error:error.stack})}
finally{await browser?.close();server?.kill();if(stage)fs.rmSync(stage,{recursive:true,force:true});}
const report={environment:'Real Playwright Chromium; isolated browser and temporary local dist',passed:results.filter(x=>x.passed).length,total:results.length,physicalAndroid:false,results};
fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n');console.log(`${report.passed}/${report.total} browser21 groups`);for(const row of results.filter(x=>!x.passed))console.error(row.name+'\n'+row.error);if(report.passed!==report.total)process.exitCode=1;
