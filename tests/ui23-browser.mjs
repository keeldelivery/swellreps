import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),base='http://127.0.0.1:4175/',rows=[],errors=[];
const pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE||path.resolve(root,'../swellreps-web-v0.2.0/node_modules/playwright/index.mjs')));
let server,browser;
try{
 server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:'4175'},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{server.stdout.on('data',x=>{if(String(x).includes('Production dist at'))resolve()});server.on('error',reject);server.on('exit',c=>reject(Error('Preview stopped '+c)));});
 browser=await pw.chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE||'/home/tj/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell'});
 const context=await browser.newContext(),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
 const info=await(await context.request.get(base+'build-info.json')).json();
 const urls=Object.fromEntries(['core-index','engine-index','sessions-index','ui-index','core-i18n','exercises-index','storage-repository','storage-validation','sessions-timing'].map(n=>[n,new URL(info.assets.find(p=>p.includes('/'+n+'.')),base).href]));
 await page.evaluate(async u=>{window.qa={};for(const [n,p]of Object.entries(u))window.qa[n]=await import(p);},urls);
 const setup=async(zone='gym')=>page.evaluate(zone=>{
  const c=qa['core-index'],e=qa['engine-index'];c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};c.state.history=[];c.state.session=null;c.state.addDialog=null;c.state.replacementDialog=null;
  c.state.checkinDraft={...c.state.checkinDraft,zone,seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'rested',duration:20,workoutMode:'normal',selectionSeed:0};
  const s=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,20);c.state.session=s;c.state.playerView='plan';return s.id;
 },zone);
 const fit=async(name)=>{
  const bad=await page.evaluate(()=>({page:document.documentElement.scrollWidth>innerWidth,overlaps:[...document.querySelectorAll('.metric-record,.ci-session,.summary-grid,.metric-entry-grid,.difficulty-feedback')].flatMap(group=>{const items=[...group.children].filter(el=>el.getBoundingClientRect().height>0);const bad=[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i].getBoundingClientRect(),b=items[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push([items[i].tagName,items[j].tagName]);}return bad;})}));
  assert.equal(bad.page,false,name+' horizontal overflow');assert.equal(bad.overlaps.length,0,name+' overlap '+JSON.stringify(bad));rows.push({name,passed:true});
 };
 const aligned=async(selector)=>{const boxes=await page.locator(selector).evaluateAll(xs=>xs.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};}));assert.equal(boxes.length,2);assert(Math.abs(boxes[0].top-boxes[1].top)<1,selector+' top');assert(Math.abs(boxes[0].bottom-boxes[1].bottom)<1,selector+' bottom');assert(Math.abs(boxes[0].width-boxes[1].width)<1,selector+' 50/50');};
 for(const language of ['ru','uk','en'])for(const theme of ['light','dark'])for(const width of [320,393,430])for(const scale of [1,1.3]){
  await page.setViewportSize({width,height:852});await page.evaluate(({language,theme,scale})=>{qa['core-i18n'].setLocale(language);localStorage.setItem('seagym_theme',theme);document.documentElement.style.fontSize=16*scale+'px';},{language,theme,scale});
  await setup();await page.evaluate(()=>qa['ui-index'].go('checkin'));await aligned('.ci-session>.btn');await fit(`continue/delete ${language}/${theme}/${width}/${scale}`);
  await page.evaluate(()=>{const c=qa['core-index'];c.state.session=null;c.state.profile.bodyMetrics={...(c.state.profile.bodyMetrics||{}),version:1,heightCm:177,measurements:[{id:'weight-1',date:'2026-12-29',kg:87}],reminderEnabled:false};qa['ui-index'].go('profile');document.querySelector('.body-metrics details:last-child').open=true;});
  // Use the real body-metrics form and its saved data shape.
  const recordCount=await page.locator('.metric-record').count();assert.equal(recordCount,1);await aligned('.metric-record>.btn');
  const fields=await page.locator('.metric-entry-grid>div').evaluateAll(xs=>xs.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,width:r.width,bottom:r.bottom};}));assert.equal(fields.length,2);assert(Math.abs(fields[0].width-fields[1].width)<1);assert(Math.abs(fields[0].bottom-fields[1].bottom)<1);
  const save=await page.locator('[data-metric-add]').boundingBox();assert(save.y>=fields[0].bottom);await fit(`weight ${language}/${theme}/${width}/${scale}`);
  await setup('pool');await page.evaluate(()=>{const c=qa['core-index'];c.state.poolIntro=true;qa['ui-index'].go('checkin');});assert(!/Mode/.test(await page.locator('main').innerText()));await fit(`pool intro ${language}/${theme}/${width}/${scale}`);
  await page.evaluate(()=>{qa['core-index'].state.poolIntro=false;qa['ui-index'].go('player');});assert.equal(await page.locator('[data-action="plan-return"]').count(),0);await page.locator('[data-action="pool-start"]').click();
  assert(await page.locator('#pool-display').isVisible());assert.equal(await page.locator('#rest-time').count(),0);const colors=await page.locator('#pool-display').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color}));assert.equal(colors.bg,'rgb(7, 56, 117)');assert.equal(colors.fg,'rgb(255, 255, 255)');
  await page.evaluate(()=>{const c=qa['core-index'];delete c.state.session.poolRun;qa['ui-index'].go('summary');});await fit(`summary/slider ${language}/${theme}/${width}/${scale}`);
  assert.equal(await page.evaluate(()=>qa['core-index'].state.session.feedbackDraft?.difficultyPercent),undefined);
  const slider=page.locator('[data-difficulty-slider]');await slider.focus();await slider.press('ArrowRight');assert.equal(await page.evaluate(()=>qa['core-index'].state.session.feedbackDraft.difficultyPercent),60);await page.locator('[data-feedback-clear]').click();assert.equal(await page.evaluate(()=>qa['core-index'].state.session.feedbackDraft.difficultyPercent),undefined);
  if(language==='ru'&&theme==='light'&&width===393&&scale===1){await page.screenshot({path:root+'/tests/results/ui23-summary.png',fullPage:true});}
 }
 await page.evaluate(()=>{document.documentElement.style.fontSize='16px';qa['core-i18n'].setLocale('ru');});await setup();await page.evaluate(()=>qa['ui-index'].go('checkin'));await page.locator('[data-check="energy"] [data-chip-value="low"]').click();assert.equal(await page.evaluate(()=>document.activeElement.dataset.chipValue),'low');rows.push({name:'Checkin chip keeps focus and has no scope exception',passed:true});
 await page.evaluate(()=>{const c=qa['core-index'];c.state.playerView='exercise';qa['ui-index'].go('player');});await page.locator('[data-action="replace-exercise"]').click();assert.equal(await page.locator('[data-action="replacement-rest"]').count(),0);assert.equal(await page.locator('[data-action="replacement-skip"]').count(),0);
 const focusables=page.locator('[role="dialog"] button:visible');await focusables.last().focus();await page.keyboard.press('Tab');assert(await focusables.first().evaluate(el=>el===document.activeElement));await page.keyboard.press('Shift+Tab');assert(await focusables.last().evaluate(el=>el===document.activeElement));await page.screenshot({path:root+'/tests/results/ui23-replacement.png',fullPage:true});rows.push({name:'Replacement only, modal traps forward/backward keyboard focus',passed:true});
 await page.locator('[data-action="replacement-close"]').click();await setup('pool');await page.evaluate(()=>{qa['sessions-index'].startRest(45,null,2);qa['core-index'].state.playerView='exercise';qa['ui-index'].go('player');});assert.equal(await page.locator('#rest-time').count(),0);await page.locator('[data-action="pool-start"]').click();assert(await page.locator('#pool-display').isVisible());rows.push({name:'Legacy pool rest can enter the contrast player without losing logged work',passed:true});
 await setup();await page.evaluate(()=>{qa['core-index'].state.playerView='exercise';qa['ui-index'].go('player');});await page.locator('[data-action="replace-exercise"]').click();
 await page.evaluate(()=>{const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;bottom:0;right:0;width:216px;height:92px;z-index:2147483645';document.body.append(f);});
 const modal=await page.locator('.modal-card').boundingBox();assert(modal.y+modal.height<=852-92);rows.push({name:'Netlify public badge has reserved space below the modal',passed:true});
 await page.locator('[data-action="replacement-close"]').click();await page.evaluate(()=>{const c=qa['core-index'];c.state.session=null;qa['ui-index'].go('checkin');});const nav=await page.locator('.bottomnav').boundingBox();assert(nav.y+nav.height<=852-92);rows.push({name:'Navigation stays above the actual public badge iframe',passed:true});
 await page.evaluate(()=>{document.getElementById('nl-badge-frame').remove();localStorage.setItem('seagym_server_export_enabled','true');qa['ui-index'].go('profile');});
 const code='synthetic-browser-access-code-23-0000000';let sent;
 await page.route('**/.netlify/functions/workout-backups',async route=>{sent=route.request();await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({receipt:'a'.repeat(64)+'.json.gz'})});});
 await page.locator('[data-action="export-server"]').click();await page.locator('#server-upload-code').fill(code);await page.locator('[data-server-submit]').click();await page.waitForFunction(()=>document.querySelector('[data-server-submit]').hidden);
 assert.equal(sent.headers()['authorization'],'Bearer '+code);assert.equal(await page.locator('#server-upload-code').inputValue(),'');assert.equal(await page.evaluate(code=>Object.values(localStorage).some(s=>s.includes(code)),code),false);rows.push({name:'Server upload authenticates once and never persists the access code',passed:true});
 assert.deepEqual(errors,[],'browser exceptions');
 const report={version:'0.2.3',build:info.release,environment:'Isolated real Chromium, synthetic profile; no physical Android',passed:rows.length,total:rows.length,rows,errors};fs.writeFileSync(root+'/tests/results/ui23-browser.json',JSON.stringify(report,null,2)+'\n');console.log(rows.length+' UI23 groups PASS');
}catch(error){fs.writeFileSync(root+'/tests/results/ui23-browser.json',JSON.stringify({passed:rows.length,total:rows.length+1,rows,error:error.stack,errors},null,2)+'\n');console.error(error.stack);process.exitCode=1;}
finally{await browser?.close();server?.kill();}
