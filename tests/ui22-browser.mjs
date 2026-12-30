import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),base='http://127.0.0.1:4174/',rows=[];
const pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE));
let server,browser;
try{
 server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:'4174'},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{server.stdout.on('data',x=>{if(String(x).includes('Production dist at'))resolve()});server.on('error',reject);server.on('exit',c=>reject(Error('Preview stopped '+c)));});
 browser=await pw.chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
 const context=await browser.newContext(),page=await context.newPage();await page.goto(base);
 const info=await(await context.request.get(base+'build-info.json')).json();
 const urls=Object.fromEntries(['core-index','engine-index','sessions-index','ui-index','core-i18n','exercises-index'].map(n=>[n,new URL(info.assets.find(p=>p.includes('/'+n+'.')),base).href]));
 await page.evaluate(async u=>{window.qa={};for(const [n,p]of Object.entries(u))window.qa[n]=await import(p);},urls);
 const setup=async(id='ex_curl')=>page.evaluate(id=>{
  const c=qa['core-index'],e=qa['engine-index'],ui=qa['ui-index'],db=qa['exercises-index'];
  c.state.profile={...c.DEFAULT_PROFILE,fitnessLevel:'intermediate',goal:'general_fitness'};c.state.history=[];c.state.session=null;
  c.state.checkinDraft={...c.state.checkinDraft,zone:'gym',seaState:'calm',energy:'normal',soreness:'none',painToday:false,restQuality:'rested',duration:20,workoutMode:'normal'};
  const s=e.generateWorkout(c.state.profile,c.activeGymProfile(),c.state.checkinDraft,20),w=e.makeExtraPlan(db.findExercise(id),s,3);
  s.blocks={warmup:[],main:[w],core:[],cooldown:[]};s.playerIndex=0;c.state.session=s;c.state.playerView='exercise';c.state.route='player';ui.render();
 },id);
 for(const language of ['en','ru','uk'])for(const theme of ['light','dark'])for(const width of [320,360,430]){
  await page.setViewportSize({width,height:860});await page.evaluate(({language,theme})=>{qa['core-i18n'].setLocale(language);localStorage.setItem('seagym_theme',theme);},{language,theme});
  for(const id of ['ex_curl','bike_easy']){
   await setup(id);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),language+'/'+theme+'/'+width+'/'+id+' overflow');
   assert.equal(await page.locator('[data-action="log-set"]').count(),1);
   const input=page.locator(id==='ex_curl'?'[data-draft="reps"]':'[data-extra="resistanceLevel"]').first();await input.fill('12');await input.press('e');assert.equal(await input.inputValue(),'12');
   if(id==='bike_easy'){const time=page.locator('[data-target-time]').first();await time.fill('01:00');await time.press('a');assert.match(await time.inputValue(),/^\d{2,3}:\d{2}$/);assert.equal(await page.locator('[data-action="confirm-overrun"]').count(),0);}
   if(language==='ru'&&width===360)await page.screenshot({path:root+'/tests/results/ui22-'+id+'-'+theme+'.png',fullPage:true});
   rows.push({name:`${language}/${theme}/${width}/${id}: layout, single Log and numeric input`,passed:true});
  }
  if(language==='ru'&&width===360)await page.screenshot({path:root+'/tests/results/ui22-'+theme+'.png',fullPage:true});
 }
 for(const theme of ['light','dark']){
  const contrast=await page.evaluate(theme=>{
   localStorage.setItem('seagym_theme',theme);const c=qa['core-index'];c.state.session=null;c.state.checkinDraft={...c.state.checkinDraft,zone:'deck',seaState:'moderate'};qa['ui-index'].go('checkin');
   const el=document.querySelector('.safety-note'),style=getComputedStyle(el),rgb=v=>v.match(/[\d.]+/g).map(Number),lum=v=>rgb(v).slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0),a=lum(style.color),b=lum(style.backgroundColor);return {theme,color:style.color,background:style.backgroundColor,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  },theme);assert(contrast.ratio>=4.5,JSON.stringify(contrast));rows.push({name:'Safety warning contrast '+theme,passed:true,...contrast});
 }
 await setup('ex_bw_squat');await page.evaluate(()=>{qa['sessions-index'].startRest(90,null,2);qa['ui-index'].render();});
 assert(await page.locator('#rest-time').isVisible());assert.match(await page.locator('.next-dose').innerText(),/10|12|повтор|повторів|reps/);rows.push({name:'Rest modal shows large timer and explicit dose',passed:true});
 await setup();await page.evaluate(()=>{qa['ui-index'].go('checkin')});
 await page.getByRole('button',{name:'Delete',exact:true}).count();
 const discard=page.locator('[data-action="discard-session"]');page.once('dialog',d=>d.dismiss());await discard.click();assert(await page.evaluate(()=>!!qa['core-index'].state.session));
 page.once('dialog',d=>d.accept());await discard.click();assert.equal(await page.evaluate(()=>qa['core-index'].state.session),null);rows.push({name:'Discard cancel retains session; accept deletes only active workout',passed:true});
 await context.setOffline(true);await page.reload();await page.waitForTimeout(300);
 const status=await page.locator('#pwa-status').innerText();assert(!/Offline|Без сети|Автономно/.test(status));rows.push({name:'Offline reload does not show routine network banner',passed:true});
 const report={build:info.release,environment:'Real isolated Chromium / synthetic data',passed:rows.length,total:rows.length,rows,physicalAndroid:false};fs.writeFileSync(root+'/tests/results/ui22-browser.json',JSON.stringify(report,null,2)+'\n');console.log(rows.length+' UI22 checks PASS');
}catch(error){fs.writeFileSync(root+'/tests/results/ui22-browser.json',JSON.stringify({passed:rows.length,total:rows.length+1,rows,error:error.stack},null,2)+'\n');console.error(error.stack);process.exitCode=1;}
finally{await browser?.close();server?.kill();}
