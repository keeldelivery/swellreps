import { locale } from '../core/i18n.js';
import { flatSequence } from '../sessions/model.js';
import { startWorkout, unlockAudio, resumeClock, finishSession, countdownBeep } from '../sessions/index.js';
import { syncTiming, pauseClock } from '../sessions/timing.js';
import { esc, formatTime } from './format.js';
import { exerciseDisplayName } from './presentation.js';
import { requestRender } from './refresh.js';
import { state } from '../core/model.js';
import { clearPoolCheckpoint, markPoolClock, interruptPool, savePoolCheckpoint } from '../sessions/pool-recovery.js';
import { persistAll, storageConflict } from '../storage/repository.js';

function poolCopy(en,uk,ru){return locale()==='uk'?uk:locale()==='ru'?ru:en;}
function poolRead(key){try{return localStorage.getItem('seagym_'+key)}catch{return null}}
function poolWrite(key,value){try{localStorage.setItem('seagym_'+key,value)}catch{}}
function themeOptions(){
 const current=poolRead('theme')||'system';
 const effective=window.matchMedia?.('(prefers-color-scheme: light)')?.matches?'light':'dark';
 return '<div class="field-label">'+poolCopy('Theme','Тема','Тема')+'</div><div class="chip-group theme-options">'+['system','light','dark'].map((v,i)=>'<button class="chip" aria-pressed="'+(v===current)+'" data-action="theme-'+v+'">'+poolCopy(['System','Light','Dark'][i],['Системна','Світла','Темна'][i],['Системная','Светлая','Тёмная'][i])+'</button>').join('')+'</div>'+(current==='system'?'<p class="small">'+poolCopy('Current theme: ','Поточна тема: ','Текущая тема: ')+(effective==='light'?poolCopy('Light','Світла','Светлая'):poolCopy('Dark','Темна','Тёмная'))+'</p>':'');
}
function poolSchedule(s){
 const phases=[{kind:'prep',sec:60}];
 flatSequence(s).forEach(({we},i)=>{
  if(we.skipped||we.replacedBy)return;
  for(let n=1;n<=we.targetSets;n++){
   if(we.actualSets.some(l=>l.setNumber===n))continue;
   const prev=phases.at(-1);
   if(prev.kind==='work'){
    const row=flatSequence(s)[prev.i].we;
    const sec=prev.i===i?row.restBetweenSetsSec:row.restBetweenExercisesSec;
    if(sec>0)phases.push({kind:'rest',sec});
   }
   phases.push({kind:'work',sec:we.targetDurationSec,i,n});
  }
 });
 return phases;
}
function poolButton(action,label){return '<button class="btn btn-primary" data-action="pool-'+action+'">'+esc(label)+'</button>';}
function poolIntro(){
 return '<section class="card"><h2>Pool Mode</h2><p>'+poolCopy('Intervals change automatically. Review the plan and place your phone where you can see it before starting.','Вправи й відпочинок змінюються автоматично. Перегляньте план і встановіть телефон так, щоб бачити екран.','Упражнения и отдых переключаются автоматически. Изучи план и установи телефон так, чтобы видеть экран.')+'</p>'+poolButton('agree',poolCopy('Agree','Згоден','Согласен'))+poolButton('back',poolCopy('Back','Назад','Назад'))+'</section>';
}
function poolLeft(p){return Math.max(0,Math.ceil((p.paused?p.left:p.until-Date.now())/1000));}
function poolScreen(s){
 const p=s.poolRun,seq=flatSequence(s),item=p.steps[p.at];
 const name=x=>x.kind==='work'?((s.blocks.cooldown?.includes(seq[x.i].we)?poolCopy('Cool down · easy pace','Заминка · повільно','Заминка · лёгкий темп')+' · ':'')+exerciseDisplayName(seq[x.i].ex)):x.kind==='rest'?poolCopy('Rest','Відпочинок','Отдых'):poolCopy('Ready','Підготовка','Подготовка');
 if(item&&p.uncertain)return `<section class="card"><h2>${esc(name(item))}</h2>
 <p>${poolCopy('Interrupted interval. Enter only completed seconds.','Інтервал перервано. Вкажіть фактичні секунди.','Интервал прерван. Укажи фактически выполненные секунды.')}</p>
 <label>${poolCopy('Seconds','Секунди','Секунды')}<input type="number" id="pool-fact" min="1" max="3600" inputmode="numeric" required></label>
 ${poolButton('actual',poolCopy('Use actual time','Врахувати час','Учесть время'))}
 ${poolButton('repeat',poolCopy('Repeat interval','Повторити інтервал','Повторить интервал'))}
 ${poolButton('skip',poolCopy('Skip','Пропустити','Пропустить'))}</section>`;
 const copy=poolCopy;
 if(!item){
  const groups=new Map();
  p.steps.slice(0,p.at).forEach((x,k)=>{
   if(x.kind!=='work')return;
   if(!groups.has(x.i))groups.set(x.i,[]);
   groups.get(x.i).push(`<label>${copy('Set','Підхід','Подход')} ${x.n}<input inputmode="numeric" type="number" min="0" max="3600" id="pool-sec-${k}" value="${x.reported??x.sec}">${copy('s','с','с')}</label>`);
  });
  return `<section class="pool-review"><h2>${copy('Review workout','Перевір тренування','Проверь тренировку')}</h2>
  <p>${copy('Edit seconds if needed. Enter 0 to skip.','Зміни секунди за потреби. 0 — пропуск.','При необходимости измени время в секундах. 0 — пропуск.')}</p>
  ${[...groups].map(([i,rows])=>`<article class="card"><h3>${esc(name({kind:'work',i}))}</h3>${rows.join('')}</article>`).join('')}
  <div class="card"><label>${copy("How did it feel?","Як відчуття?","Как нагрузка?")}<select id="pool-difficulty"><option value="">—</option><option value="too_easy">Too Easy</option><option value="good">Just Right</option><option value="too_hard">Too Hard</option></select></label>
  <label>${copy("Any pain?","Був біль?","Была боль?")}<select id="pool-pain"><option value="">—</option><option value="no">No</option><option value="yes">Yes</option></select></label></div>
  ${poolButton('save',copy('Finish workout','Завершити тренування','Закончить тренировку'))}</section>`;
 }
 const next=p.steps[p.at+1],left=poolLeft(p);
 const action=(id,label,icon,disabled=false)=>`<button class="btn" data-action="pool-${id}" aria-label="${label}" ${disabled?'disabled':''}><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="${icon}"/></svg>${label}</button>`;
 return `<section id="pool-display" data-no-translate class="${left<=5?'soon':item.kind}">
 <output id="pool-clock" class="${left>=60?'long':''}">${left<60?left:formatTime(left).replace(/^0/,'')}</output>
 <strong>${esc(name(item))}</strong>
 <div>${next?copy('Next','Далі','Далее')+' · '+esc(name(next))+' · '+next.sec+copy(' s',' с',' с'):copy('Final interval','Останній інтервал','Последний интервал')}</div>
 <small>${p.at+1} / ${p.steps.length}</small><small id="pool-power"></small>
 <div class="pool-actions">
 ${action('toggle',p.paused?copy('Resume','Продовжити','Продолжить'):copy('Pause','Пауза','Пауза'),p.paused?'M6 3v18l15-9z':'M5 4h5v16H5zM14 4h5v16h-5z')}
 ${action('forward',copy('Skip','Пропустити','Пропустить'),'M4 4v16l12-8zM17 4h3v16h-3z',!p.paused)}</div>
 ${p.paused?poolButton('end',copy('End workout','Завершити тренування','Закончить тренировку')):''}</section>`;

}
function poolAction(a){
 if(a.startsWith('theme-')){poolWrite('theme',a.slice(6));requestRender();return true;}
 if(!a.startsWith('pool-'))return false;
 if(a==='pool-back'||a==='pool-agree'){
  state.poolIntro=false;
  if(a==='pool-agree'){poolWrite('pool_intro','1');startWorkout();}else requestRender();
  return true;
 }
 const s=state.session,p=s.poolRun;
 if(a==='pool-start'&&!p&&s.dailyCheckIn.zone==='pool'&&!s.activeTimer&&!s.rest){
  const steps=poolSchedule(s);
  if(steps.length<2||steps.some(x=>!x.sec))return true;
  clearPoolCheckpoint();unlockAudio();
  s.poolRun={steps,at:0,until:Date.now()+steps[0].sec*1000,knownLeft:steps[0].sec*1000,paused:false};
  if(!s.clock.elapsedMs)s.startedAt=Date.now();resumeClock();syncTiming(s);
 }else if(p?.uncertain){
  if(a==='pool-repeat'){
   p.left=p.steps[p.at].sec*1000;
  }else if(a==='pool-skip'||a==='pool-actual'){
   const input=document.getElementById('pool-fact');
   const sec=a==='pool-skip'?0:Number(input?.value);
   if(a==='pool-actual'&&(!Number.isInteger(sec)||sec<1||sec>3600)){input?.focus();return true;}
   p.steps[p.at].reported=sec;
   p.at++;
   p.left=(p.steps[p.at]?.sec||0)*1000;
  }else return true;
  p.uncertain=false;
  clearPoolCheckpoint();
 }else if(a==='pool-toggle'&&p){
  if(p.paused){p.until=Date.now()+p.left;p.knownLeft=p.left;resumeClock();}
  else{p.left=Math.max(0,p.until-Date.now());pauseClock();}
  p.paused=!p.paused;syncTiming(s);
 }else if(a==='pool-forward'&&p?.paused&&p.steps[p.at]){
  const current=p.steps[p.at];
  if(current.kind==='work')current.reported=0;
  p.at++;
  p.left=(p.steps[p.at]?.sec||0)*1000;
  p.knownLeft=p.left;
  syncTiming(s);
 }else if(a==='pool-end'&&p?.paused){p.steps.length=p.at;}
 else if(a==='pool-save'&&p&&!p.steps[p.at]){
  const seq=flatSequence(s),entries=[];
  for(const [k,x] of p.steps.entries()){
   if(x.kind!=='work')continue;
   const v=document.getElementById('pool-sec-'+k);
   if(!v?.value||!Number.isInteger(+v.value)||+v.value<0||+v.value>3600){v?.focus();return true;}
   if(+v.value)entries.push([seq[x.i].we,x,+v.value]);
  }
  for(const [w,x,sec] of entries)w.actualSets.push({setNumber:x.n,completed:true,timestamp:Date.now(),targetDurationSec:x.sec,actualDurationSec:sec,countScope:'total',perSide:false,actualWeightKg:null,timing:{precision:'reported',source:'manual',activeSec:null}});
  for(const key of ['difficulty','pain']){
   const value=document.getElementById('pool-'+key)?.value;
   if(value)s.feedbackDraft[key]=value;
  }
  const savedRun=s.poolRun;
  delete s.poolRun;finishSession();
  if(state.session){state.session.poolRun=savedRun;for(const [w] of entries){const row=flatSequence(state.session).find(x=>x.we.instanceId===w.instanceId);row.we.actualSets.pop();}}
  else clearPoolCheckpoint();
  return true;
 }
 persistAll();requestRender();return true;
}
let screenLock=null,lockPending=false,lockFailed=false;
function updateScreenLock(){
 const wanted=state.route==='player'&&state.session&&!state.session.endedAt&&!document.hidden&&!storageConflict&&(!state.session.poolRun||!!state.session.poolRun.steps[state.session.poolRun.at]);
 if(!wanted){screenLock?.release?.().catch(()=>{});screenLock=null;lockFailed=false;return;}
 if(!screenLock&&!lockPending&&!lockFailed){
  lockPending=true;
  Promise.resolve().then(()=>navigator.wakeLock.request('screen')).then(lock=>{
   screenLock=lock;
   lock.addEventListener('release',()=>{if(screenLock===lock){screenLock=null;lockFailed=!document.hidden;}});
  }).catch(()=>{lockFailed=true;}).finally(()=>{lockPending=false;});
 }
 const warning=document.getElementById('pool-power');
 if(warning)warning.textContent=lockFailed?poolCopy('Screen may sleep','Екран може згаснути','Экран может погаснуть'):'';
}
function poolTick(){
 updateScreenLock();
 const s=state.session,p=s?.poolRun;
 if(!p||p.paused||state.route!=='player'||!p.steps[p.at]||storageConflict)return;
 if(document.hidden||document.visibilityState==='hidden'||Date.now()-p.until>15000){
  if(Date.now()<p.until)markPoolClock(s);
  interruptPool(s);persistAll();requestRender();return;
 }
 if(Date.now()>=p.until){
  const step=p.steps[++p.at];
  if(step){p.until+=step.sec*1000;markPoolClock(s);syncTiming(s);}

  else pauseClock();
  persistAll();requestRender();return;
 }
 savePoolCheckpoint(s);
 const left=poolLeft(p),clock=document.getElementById('pool-clock');
 if(left<=3&&clock&&clock.textContent!==String(left))countdownBeep(false);
 if(clock)clock.classList?.toggle?.('long',left>=60);if(clock)clock.textContent=left<60?String(left):formatTime(left).replace(/^0/,'');
 if(left<=5)document.getElementById('pool-display')?.classList?.add('soon');
}

export { poolCopy, poolRead, poolWrite, themeOptions, poolSchedule, poolButton, poolIntro, poolLeft, poolScreen, poolAction, screenLock, lockPending, lockFailed, updateScreenLock, poolTick };
