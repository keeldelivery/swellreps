import { weightSeries } from '../core/body-metrics.js';
import { localDayKey } from '../core/index.js';
import { markPoolClock, savePoolCheckpoint, clearPoolCheckpoint, interruptPool } from '../sessions/pool-recovery.js';
function imperialUnits(){return state.profile?.units==='lb';}
function unitOut(value,kind='weight'){return displayUnitValue(value,kind,imperialUnits());}
function unitIn(value,kind='weight'){return canonicalUnitValue(value,kind,imperialUnits());}
function catalogueWeightIn(value,known=[]){const n=Number(value);return known.find(kg=>Number(unitOut(kg))===n)??unitIn(value);}
function inventoryDraftValues(d,kind){
 const g=activeGymProfile();
 if(kind==='plates')return d.plates.split('\n').flatMap(line=>{const m=line.trim().match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+)$/i);if(!m)return [];const kg=catalogueWeightIn(m[1],g.plates.map(x=>x.kg));return kg>0&&kg<=100&&+m[2]>=1&&+m[2]<=100?[{kg,count:+m[2]}]:[];});
 const known=kind==='db'?g.dumbbellWeightsKg:g.barbellWeightsKg;
 return [...new Set(String(kind==='db'?d.db:d.bars).split(/[,;\n]+/).map(v=>catalogueWeightIn(v.trim(),known)).filter(n=>Number.isFinite(n)&&n>0&&n<=500))].sort((a,b)=>a-b);
}
function applyUnitLabels(root){if(!imperialUnits()||!root?.querySelectorAll)return;for(const el of root.querySelectorAll('*')){if(el.closest?.('[data-no-translate],textarea,input'))continue;for(const n of el.childNodes||[])if(n.nodeType===3)n.nodeValue=unitDisplayText(n.nodeValue,true);}}
import { displayUnitValue, canonicalUnitValue, unitDisplayText } from '../core/units.js';
const PROFILE_ROLES=[['Master','Master'],['ChiefOfficer','Chief Officer / Chief Engineer'],['DeckOfficer','Deck / Engine Officer'],['DeckRating','Deck / Engine Rating'],['Catering','Galley'],['Cadet','Cadet']];
function roleOptions(value){const list=[...PROFILE_ROLES];if(!list.some(([id])=>id===value)&&LABELS.role[value])list.push([value,LABELS.role[value]]);return list;}
function exerciseInfoHTML(ex){return `<div class="exercise-info-actions rest-info-actions">${[['how','How to',instructionHTML(ex)],['muscles','Target muscles',targetMusclesHTML(ex)]].map(([id,label,content])=>`<details data-info-exercise="${esc(ex.id)}" data-info-kind="${id}" class="exercise-info ${id==='how'?'rest-preview':'rest-muscles'}"><summary>${esc(translateText(label))}</summary><div class="exercise-info-panel" role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(translateText(label))}"><header><h3>${esc(translateText(label))}</h3><button type="button" class="icon-btn" data-info-close aria-label="Close">×</button></header>${content}</div></details>`).join('')}</div>`;}
import { interruptPerformanceWindow } from '../sessions/performance-observation.js';
import { serverExportHTML, bindServerExport } from './server-export.js';
let serverExportOpen=false;
import { deleteSavedWorkout, undoWorkoutDeletion, hasWorkoutUndo } from '../storage/history.js';
import { renderMuscleMap } from './muscle-map.js';
import { WATCH_PRESETS, parseWatchPeriods, formatWatchPeriods, validateWatchProfile } from '../core/watchkeeping.js';
import { exerciseTimingInsight, performanceSamples, watchTimingInsights } from '../engine/performance.js';
import { switchBridgeMode } from '../sessions/index.js';
import { renderBodyMetrics, bindBodyMetrics, renderWeightReminder } from './body-metrics.js';
import { instructionContent } from '../exercises/instructions.js';
/* SeaGym v__APP_VERSION__ — ui; native ES module. */
import { EQUIPMENT_LIST, EXERCISES, EXTRA_FIELDS, SHORT_LABELS, findExercise } from '../exercises/index.js';
import { DEFAULT_PROFILE, LABELS, ZONES, activeGymProfile, resetDailyCheckin, state, zoneEquipment } from '../core/index.js';
import { availableLanguages, localizedInstruction, t, locale, setLocale, localizeUI, translateText } from '../core/i18n.js';
import { needsRecovery, CURRENT_KEY, load, clearRecoveryChoices, exportJSON, importBackup, importReviewText, persistAll, recoverChoice, recoveryChoices, reloadCurrentData, resetAllData, retainedData, storageConflict, storageContextText, storageError, validateImport } from '../storage/index.js';
import { countdownBeep, unlockAudio, pauseClock, resumeClock, propagateReps, REPLACEMENT_REASONS, REPLACEMENT_SETUP, activeTimerInfo, adjustSetTarget, setTimerValue, setSetTarget, addCoreOption, appendManual, applyReplacement, changeSets, closeAddExercise, closeReplacement, confirmReplacementSetup, currentPlayerItem, currentSet, editWorkoutPlan, finishSession, flatSequence, hydrateLoggedDraft, libraryCandidates, libraryContext, libraryMode, libraryState, libraryMuscleContext, libraryVisible, logSet, manualControls, manualEditable, manualOptions, measuredTotals, moveTo, needsWork, nextTimerSide, openAddExercise, openReplacement, parseActualTime, partialActivity, pauseSession, pauseWork, propagateWeight, remaining, reorderCurrent, replacementConstraints, replacementFallback, replacementGym, replacementPlayerNotice, resolvedSetup, restAction, resumeSession, rowDraft, saveEditedSet, saveReplacementEquipment, selectLibraryExercise, sessionLifecycle, sessionSeconds, settleTimers, skipExercise, soundEnabled, soundToggle, startWorkout, stats, statusOf, syncTiming, timerAction, timerDisplay, timerText, useLibrarySelection, workoutFullyPerformed } from '../sessions/index.js';
import { muscleWeights, effectiveSetup, averageSpeed, coreCovered, coreRepairOptions, exerciseAllowed, finalized, healthRestrictionPresent, makeExtraPlan, refreshPrediction, replacementTarget, roundKg, targetText, usesWeightedEquipment } from '../engine/index.js';

function esc(x) {
  return String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}
function formatTime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  return `${String(Math.floor(sec / 60)).padStart(2,'0')}:${String(sec % 60).padStart(2, '0')}`;
}
function shortLabel(ex) {
  return ex ? SHORT_LABELS[ex.id] || ex.name : 'Unknown';
}
function topbar() {
  return `
  <div class="topbar">
    <div class="brand">
      <div class="brand-mark"></div>
      <div>
        <div class="brand-name">SeaGym</div>
        <div class="brand-sub">v__APP_VERSION__ · ${esc(t('app.tagline'))}</div>
      </div>
    </div>
    <button type="button" class="icon-btn" data-action="go-profile" aria-label="Open profile and settings">⚙</button>
  </div>`;
}
function bottomNav() {
  const items = [['checkin', '◎', t('nav.checkin')], ['history', '☰', t('nav.history')], ['profile', '◈', t('nav.profile')]];
  return `<div class="bottomnav">
    ${items.map(([r, icon, label]) => `
      <button type="button" class="nav-item ${state.route === r ? 'active' : ''}" data-action="nav" data-route="${r}" aria-label="${label}">
        <div class="nav-icon">${icon}</div>${label}
      </button>`).join('')}
  </div>`;
}
function renderOnboarding() {
  const d = state.onboardDraft;
  return `
  <div style="max-width:480px;margin:0 auto;padding:0 20px 40px;">
    <div class="hero-wrap">
      <div class="compass"></div>
      <h1>Set your baseline</h1>${languageControl()}
      <p>A safe, effective workout for today — built around your vessel, your equipment, and today's sea state.</p>
    </div>

    <div class="card">
      <div class="section-title">Role</div>
      <select id="onboard-role">${roleOptions(d.role).map(([v,l])=>`<option value="${v}" ${v===d.role?'selected':''}>${esc(translateText(l))}</option>`).join('')}</select>

      <div class="section-title">Activity level</div>
      <div class="chip-group" data-group="activityLevel">
        ${chip('mostly_sitting', 'Mostly sitting', d.activityLevel === 'mostly_sitting')}
        ${chip('mostly_standing', 'Mostly standing / active', d.activityLevel === 'mostly_standing')}
      </div>

      <div class="section-title">Fitness level</div>
      <div class="chip-group" data-group="fitnessLevel">
        ${['beginner', 'intermediate', 'advanced'].map(f => chip(f, LABELS.fitnessLevel[f], d.fitnessLevel === f)).join('')}
      </div>

      <div class="section-title">Goal</div>
      <div class="chip-group" data-group="goal">
        ${['weight_loss', 'general_fitness', 'strength'].map(g => chip(g, LABELS.goal[g], d.goal === g)).join('')}
      </div>

      <div class="section-title">Preferred duration</div>
      <div class="chip-group" data-group="preferredDuration">
        ${[20, 45, 60].map(m => chip(String(m), m + ' min', normalDuration(d.preferredDuration) === m)).join('')}
      </div>

      <div class="section-title">Units</div>
      <div class="chip-group" data-group="units">
        ${chip('kg', 'kg / km / cm', d.units!=='lb')}${chip('lb','lb / mi / ft',d.units==='lb')}
        
      </div>
    </div>

    <button class="btn btn-primary" data-action="finish-onboarding">Continue to Gym Profile →</button>
  </div>`;
}
function chip(value, label, active) {
  return `<button type="button" class="chip ${active ? 'active' : ''}" data-chip-value="${esc(value)}"  aria-pressed="${active ? 'true' : 'false'}">${label}</button>`;
}
function bindOnboarding() {
 document.getElementById('onboard-role')?.addEventListener('change',e=>{state.onboardDraft.role=e.target.value;});
  document.querySelectorAll('[data-group]').forEach(group => {
    const key = group.getAttribute('data-group');
    group.querySelectorAll('.chip').forEach(c => {
      c.addEventListener('click', () => {
        let val = c.getAttribute('data-chip-value');
        if (key === 'preferredDuration') val = parseInt(val, 10);
        state.onboardDraft[key] = val;
        render();
      });
    });
  });
  const btn = document.querySelector('[data-action="finish-onboarding"]');
  if (btn) btn.addEventListener('click', () => {
    state.profile = {
      ...DEFAULT_PROFILE,
      ...state.onboardDraft,
      unitStorage:'si-1',
      activeGymProfileId: 'standard_ship_gym'
    };
    state.checkinDraft.duration = state.profile.preferredDuration;
    persistAll();
    go('gymProfile');
  });
}
function go(route) {
  if (route === 'player' && state.session?.endedAt) state.route = 'summary';else state.route = route;
  render();
  window.scrollTo(0, 0);
}
function render() {
  if(document.documentElement?.dataset)document.documentElement.dataset.theme=(poolRead('theme')||'system')==='system'?(window.matchMedia?.('(prefers-color-scheme: light)').matches?'light':'dark'):poolRead('theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',document.documentElement?.dataset?.theme==='light'?'#eff5f7':'#080c11');
  if(poolRead('reset_epoch')?.startsWith('pending:')){
   const root=document.getElementById('app');
   root.innerHTML='<main><h2>'+poolCopy('Reset interrupted','Скидання перервано','Сброс прерван')+'</h2><button id="retry-reset" class="btn btn-primary">'+poolCopy('Retry erasing local data','Повторити видалення локальних даних','Повторить удаление локальных данных')+'</button></main>';
   document.getElementById('retry-reset').onclick=async()=>{if(confirm(poolCopy('Erase all remaining local data?','Видалити решту даних?','Удалить все оставшиеся данные?'))&&await resetAllData())location.reload();};
   return;
  }
  if (needsRecovery()) {
    const title = poolCopy('Saved data could not be loaded','Не вдалося завантажити збережені дані','Не удалось загрузить сохранённые данные');
    const hint = poolCopy('Keep site data. Retry first. Importing a backup replaces the current data.', 'Не очищайте дані сайту. Спочатку повторіть спробу. Імпорт замінить поточні дані.', 'Не очищай данные сайта. Сначала повтори попытку. Импорт заменит текущие данные резервной копией.');
    document.getElementById('app').innerHTML = `<main><section class="card" role="alert"><h2>${title}</h2>
      <p>${hint}</p><p>${state.missingWorkouts?poolCopy('Unavailable workouts','Недоступні тренування','Недоступно тренировок')+' · '+state.missingWorkouts:esc(state.notice||'')}</p>
      <button class="btn btn-primary" id="retry-read">${poolCopy('Retry','Спробувати знову','Повторить загрузку')}</button>
      <button class="btn btn-secondary" data-action="import-json">${poolCopy('Import JSON','Імпортувати JSON','Импорт JSON')}</button>
      <input type="file" id="import-file" accept="application/json,.json" class="hidden" aria-label="Import JSON"></section></main>`;
    document.getElementById('retry-read').onclick = () => window.location.reload();
    bindData();
    return;
  }
  if(state.notice?.startsWith('Unfinished workout discarded.'))state.notice='';
  const scrollY=window.scrollY||0,modalScroll=document.querySelector('.modal-card')?.scrollTop||0,detailsOpen=[...document.querySelectorAll('details[id]')].filter(d=>!d.getAttribute('id').startsWith('set-')).map(d=>[d.getAttribute('id'),d.open]);
  if(state.route==='checkin')resetDailyCheckin();
  const infoOpen=document.querySelector('details.exercise-info[open]'),infoView=infoOpen?{exercise:infoOpen.dataset.infoExercise,kind:infoOpen.dataset.infoKind,scroll:infoOpen.querySelector('.exercise-info-panel')?.scrollTop||0}:null;
  const focusedId=document.activeElement?.id;
  const readiness=document.getElementById('readiness-options');
  if(readiness)state.readinessOpen=readiness.open;
  syncTiming();
  const app = document.getElementById('app');
  if (!state.profile) {
    app.innerHTML = (state.notice ? `<div class="notice" role="status">${esc(state.notice)}</div>` : '') + renderOnboarding() + `<div style="max-width:440px;margin:auto;padding:0 20px 30px">${dataControls()}</div>`;
    bindOnboarding();
    bindData();
    bindLanguage();localizeUI(document.getElementById('app'));applyUnitLabels(document.getElementById('app'));
    return;
  }
  const routes = {
    checkin: renderCheckin,
    gymProfile: renderGymProfile,
    player: renderPlayer,
    exerciseDetail: renderExerciseDetail,
    summary: renderSummary,
    history: renderHistory,
    profile: renderProfile
  };
  const body = (routes[state.route] || renderCheckin)();
  app.innerHTML = topbar() + `<main>${storageError ? `<div class="notice error" role="alert">${esc(storageError)}<button class="btn btn-secondary btn-sm" data-action="export-json">Export JSON now</button></div>` : ''}${state.notice ? `<div class="notice" role="status">${esc(state.notice)}</div>` : ''}${body}</main>` + (!['player', 'exerciseDetail', 'summary', 'gymProfile'].includes(state.route) ? bottomNav() : '') + (storageConflict ? renderStorageConflict() : state.addDialog ? renderAddExercise() : state.replacementDialog ? renderReplacementSheet() : state.session?.rest && state.route === 'player' && !state.planEditing ? renderRestModal() : '') + (state.route === 'gymProfile' && state.inventoryEditor ? renderInventoryEditor() : '') + (serverExportOpen?serverExportHTML():'');
  const modalActive = serverExportOpen || storageConflict || !!state.addDialog || !!state.replacementDialog || !!state.session?.rest && state.route === 'player' && !state.planEditing || state.route === 'gymProfile' && !!state.inventoryEditor;
  document.querySelector('main').inert = modalActive;
  document.querySelector('.topbar').inert = modalActive;
  const nav=document.querySelector('.bottomnav');if(nav)nav.inert=!!serverExportOpen;
  bindEvents();
  bindPlanDrag();
  if(serverExportOpen)bindServerExport(()=>{serverExportOpen=false;render();});
  bindLanguage();localizeUI(document.getElementById('app'));applyUnitLabels(document.getElementById('app'));
  const modal=document.querySelector('.modal-card');if(modal)modal.scrollTop=modalScroll;
  for(const [key,open] of detailsOpen){const el=document.getElementById(key);if(el)el.open=open;}
  if(focusedId)document.getElementById(focusedId)?.focus?.({preventScroll:true});
  if(infoView){const detail=[...document.querySelectorAll('details.exercise-info')].find(el=>el.dataset.infoExercise===infoView.exercise&&el.dataset.infoKind===infoView.kind);if(detail){detail.open=true;const panel=detail.querySelector('.exercise-info-panel');if(panel)panel.scrollTop=infoView.scroll;detail.querySelector('[data-info-close]')?.focus({preventScroll:true});}}
  window.scrollTo(0,scrollY);
  if(state.route==='player'&&!modalActive){
   if(state.pendingSetAnchor){const anchor=state.pendingSetAnchor;delete state.pendingSetAnchor;queueMicrotask(()=>(document.querySelector('.player-exercise>.set-clock-controls')||document.getElementById(anchor))?.scrollIntoView?.({block:'center',behavior:'auto'}));}
  }
}
function choiceField(label, key, values, current) {
  return `<div class="section-title">${label}</div><div class="chip-group" data-check="${key}">${values.map(([v, l]) => key==='energy'?energyChip(v,v===current):chip(String(v), l, String(current) === String(v))).join('')}</div>`;
}
function energyChip(value,selected){
 const count={low:1,normal:2,high:3}[value];
 const label=poolCopy(LABELS.energy[value],{low:'Низька',normal:'Звичайна',high:'Висока'}[value],{low:'Низкая',normal:'Обычная',high:'Высокая'}[value]);
 const bars=Array.from({length:count},(_,i)=>'<rect x="'+(4+8*i)+'" y="5" width="6" height="10" rx="1"/>').join('');
 return `<button type="button" data-no-translate class="chip battery ${selected?'active':''}" data-chip-value="${value}" aria-label="${label}" title="${label}" aria-pressed="${selected}"><svg aria-hidden="true" width="36" height="22" viewBox="0 0 34 20" fill="currentColor"><rect x="1" y="2" width="28" height="16" rx="3" stroke="currentColor" stroke-width="2" fill="none"/><path d="M31 7h2v6h-2z"/>${bars}</svg></button>`;
}
function checkinCompactField(label, key, values, current) {
  return `<div class="ci-field"><div class="section-title">${label}</div><div class="chip-group" data-check="${key}">${values.map(([v, l]) => key==='energy'?energyChip(v,v===current):chip(String(v), l, String(current) === String(v))).join('')}</div></div>`;
}
function normalDuration(value){return [20,45,60].reduce((best,n)=>Math.abs(n-value)<Math.abs(best-value)?n:best,20)}
function renderCheckin(){if(state.poolIntro)return poolIntro();const c=state.checkinDraft;if(c.zone==='pool')c.workoutMode='normal';c.duration=c.workoutMode==='cabin_core'?([5,10,15].includes(c.duration)?c.duration:10):normalDuration(c.duration??state.profile.preferredDuration);const g=activeGymProfile(),s=state.session;return `${storageRecoveryHTML()}${renderWeightReminder()}<div class="ci-head"><h2>${esc(t('home.title'))}</h2><p>${esc(t('home.ready'))}</p></div>${s?'<div class="ci-session"><div><b>'+ (s.endedAt?'Workout ready to save':'Workout in progress')+'</b><p>'+esc(s.title)+' · '+stats(s).sets+' sets logged</p></div><button class="btn btn-primary btn-sm" data-action="resume-session">'+(s.endedAt?'Review & Save':'Resume Workout')+'</button><details class="saved-options"><summary>Workout options</summary><button class="btn btn-ghost btn-sm" data-action="discard-session">Discard unfinished workout</button></details></div>':''}<div class="card checkin-form">${checkinCompactField(t('field.zone'),'zone',c.workoutMode==='cabin_core'?[['cabin',ZONES.cabin]]:[['gym','Ship Gym'],['cabin','Cabin/Bridge'],['deck','Deck'],['pool','Pool']],c.zone==='bridge'?'cabin':c.zone)}${checkinCompactField(t('field.sea'),'seaState',Object.entries(LABELS.seaState),c.seaState)}${checkinCompactField(t('field.energy'),'energy',Object.entries(LABELS.energy),c.energy)}${checkinCompactField(t('field.duration'),'duration',(c.workoutMode==='cabin_core'?[[5,'5 min'],[10,'10 min'],[15,'15 min']]:[[20,'20 min'],[45,'45 min'],[60,'60 min']]),c.duration)}<details id="readiness-options" class="duration-details" ${state.readinessOpen?'open':''}><summary>Workout options & readiness</summary>${c.zone!=='pool'?checkinCompactField('Session type','workoutMode',[['normal','Full workout'],['cabin_core','Cabin Core']],c.workoutMode||'normal'):''}${checkinCompactField('Soreness','soreness',Object.entries(LABELS.soreness),c.soreness)}${c.painToday?checkinCompactField('Pain today','painToday',[['false','No'],['true','Yes']],c.painToday):''}${checkinCompactField('Duration preference','durationMode',[['target','Target (approx.)'],['strict','Strict limit']],c.durationMode||state.profile.durationMode||'target')}${checkinCompactField('Recent rest','restQuality',[['not_reported','Not reported'],['rested','Rested'],['interrupted','Interrupted'],['poor','Poor']],c.restQuality||'not_reported')}</details></div>${c.painToday?'<p class="safety-note">Pain reported. Rest or gentle movement; do not work through pain.</p>':''}${c.zone==='pool'?poolOptionsHTML(c):environmentNote(c)}<button class="btn btn-primary" data-action="generate-workout" ${s||c.zone==='pool'&&!['calm','slight'].includes(c.seaState)?'disabled':''}>${esc(t('action.generate'))}</button>${dataControls()}`}
function renderGymProfile() {
  const g = activeGymProfile(),
    z = state.inventoryZone==='bridge'?'cabin':state.inventoryZone,
    d = ensureWeightDraft();
  return `<h2 style="margin:8px 0 6px">Equipment by zone</h2><p class="instruction">Only equipment confirmed for the selected zone is used when workouts are generated. Cabin starts from a conservative base.</p>
 <div class="inventory-shell">
   <div class="inventory-hero">
     <div class="field"><label>Vessel profile</label><div class="chip-group" data-gym-profiles>${state.gymProfiles.map(g => chip(g.id, esc(g.name), g.id === state.activeGymId)).join('')}</div></div>
     <div class="section-title" style="margin-top:12px">Training zone</div>
     <div class="inventory-tabs" data-inventory-zone>${[['gym','Ship Gym'],['cabin','Cabin/Bridge'],['deck','Deck (at sea)']].map(([v, l]) => `<button type="button" class="inventory-tab ${z === v ? 'active' : ''} chip" data-chip-value="${v}">${esc(l)}</button>`).join('')}</div>
     <p class="inventory-note">Zone active now: <strong>${esc(z==='cabin'?'Cabin/Bridge':ZONES[z])}</strong>. Equipment marked here becomes eligible for workout generation in this zone only.</p>
   </div>
   ${[...INVENTORY_GROUPS,{title:'Additional library equipment',items:EQUIPMENT_LIST.map(x=>x[0]).filter(id=>!['bike_or_elliptical','band_anchor'].includes(id)&&!INVENTORY_GROUPS.some(g=>g.items.includes(id)))}].filter(g=>g.items.length).map(group => `<div class="inventory-card"><h3>${esc(group.title)}</h3><div class="inventory-group">${group.items.map(id => {
    const label = EQUIPMENT_LIST.find(e => e[0] === id)?.[1] || id;
    return equipmentCard(id, label, zoneEquipment(g, z).includes(id), id === 'bodyweight');
  }).join('')}</div></div>`).join('')}
<div class="inventory-card"><h3>Known weights · kg</h3><p class="small">Shared catalogue for this vessel. Use actual measured sizes only, so suggested loads match the ship gym.</p>
     <div class="catalog-list">
       <div class="catalog-row"><div class="catalog-icon" aria-hidden="true">◉</div><div class="catalog-copy"><b>Fixed Dumbbells</b><span>${esc(compactList(inventoryDraftValues(d,'db')))}</span></div><button class="catalog-edit" data-action="open-editor" data-editor="db">Edit</button></div>
       <div class="catalog-row"><div class="catalog-icon" aria-hidden="true">━</div><div class="catalog-copy"><b>Bars</b><span>${esc(compactList(inventoryDraftValues(d,'bars'), 'Enter actual empty-bar weights'))}</span></div><button class="catalog-edit" data-action="open-editor" data-editor="bars">Edit</button></div>
       <div class="catalog-row"><div class="catalog-icon" aria-hidden="true">◌</div><div class="catalog-copy"><b>Weight Plates</b><span>${esc(compactPlates(inventoryDraftValues(d,'plates')))}</span></div><button class="catalog-edit" data-action="open-editor" data-editor="plates">Edit</button></div>
     </div>
     <div class="hidden-inputs"><input id="db-weights" value="${esc(d.db)}"><input id="bar-weights" value="${esc(d.bars)}"><textarea id="plates">${esc(d.plates)}</textarea></div>
     <p class="inventory-note">Barbell totals always mean: <strong>selected empty bar + equal plates on both sides</strong>. Unknown bar weights are never assumed automatically.</p>
     <button class="btn btn-secondary" data-action="save-weights">Save weight catalogue</button>
   </div>
 </div>
 ${(g.customEquipment || []).filter(e => e.zone === z).map(e => `<p class="small">${esc(e.name)} · recorded for review; no automatic exercise assigned.</p>`).join('')}
${ezInventoryHTML(g)}<button class="btn btn-primary" style="margin-top:14px" data-action="confirm-gym">Save & Continue →</button>`;
}
function renderPlayer() {
  const s = state.session;
  if (!s) return renderCheckin();
  if(!flatSequence(s).length)return '<div class="notice">No suitable exercises for these conditions.</div><button class="btn btn-secondary" data-action="go-checkin">Back</button>';
  refreshPrediction(s);
  if(s.poolRun&&!storageConflict)return poolScreen(s);
  if(state.playerView==='plan')return renderWorkoutOverview(s);
  const {we, ex} = currentPlayerItem();
  const paused = s.clock.runningSince == null;
  return `<div class="session-bar"><div><span class="mono" id="session-time">${formatTime(sessionSeconds(s))}</span> · ${paused ? 'Paused' : 'Session time'}<div class="small" id="plan-estimate">${planEstimateText(s)}</div></div><button class="btn btn-ghost btn-sm" data-action="pause-session">${paused ? 'Resume' : 'Pause'}</button><button class="icon-btn" data-action="exit-player" aria-label="Save and leave workout">✕</button></div>
 <button class="btn btn-secondary btn-sm" data-action="plan-overview">← Workout Plan</button>${coreCoverageHTML(s)}
 
 ${s.notice&&!/^(Rest complete|Tempo target reached)/.test(s.notice)?`<div class="notice" role="status">${esc(s.notice)}</div>`:''}
 <div class="card player-exercise">
 <h2 class="ex-name">${esc(exerciseDisplayName(ex))}</h2>${usesWeightedEquipment(ex)?'<p class="load-summary">'+esc(loadSummary(we,ex))+'</p>':''}<p class="small">${ex.equipmentRequired.filter(id=>id!=="bodyweight").map(id => EQUIPMENT_LIST.find(e => e[0] === id)?.[1] || id).map(esc).join(' · ')}</p>
 ${(ex.supportsTimedMovement||ex.id==="SG-0039")&&!we.actualSets.length&&!Object.values(we.drafts||{}).some(d=>d.timer)?`<div class="btn-row"><button class="btn btn-secondary btn-sm" data-bridge-mode="reps" ${!we.targetDurationSec?'aria-pressed="true"':''}>${poolCopy('Reps','Повтори','Повторения')}</button><button class="btn btn-secondary btn-sm" data-bridge-mode="hold" ${ex.id==="SG-0039"?'aria-pressed="true"':''}>${poolCopy('Hold','Утримання','Удержание')}</button></div>`:''}<div class="set-tracker"><div><div class="big">${we.targetSets} ${we.targetSets === 1 ? 'set' : 'sets'}</div><div class="target-line">${targetText(we, ex)}</div></div></div>
 ${exerciseInfoHTML(ex)}
 ${usesWeightedEquipment(ex) ? `<div class="safety-note">${esc(we.suggestedWeightText)}</div>` : ''}
 
 ${we.skipped ? '<div class="notice error">Skipped. Existing logged sets are retained; this exercise is not counted as completed. Log a set to reopen it.</div>' : ''}
 ${exerciseClock(we,ex)}
 <div class="set-list">${we.replacedBy ? retiredSetHTML(we, ex) : Array.from({
    length: we.targetSets
  }, (_, i) => renderSet(we, ex, i + 1)).join('')}</div>
 ${!we.replacedBy ? `<button class="add-set-btn" data-action="add-set" ${we.targetSets >= 20 ? 'disabled' : ''}>＋ Add Set</button>` : ''}
 ${!we.replacedBy&&needsWork(we)?`<button class="set-log-btn" data-action="log-set" data-n="${currentSet(we)}">Log set ${currentSet(we)}</button>`:''}
 ${!we.replacedBy ? `<div class="btn-row exercise-actions"><button class="btn btn-secondary" data-action="replace-exercise" ${we.targetSets - we.actualSets.length <= 0 ? 'disabled' : ''} aria-label="Replace Exercise" title="Replace Exercise">⇄</button><button class="btn btn-ghost" data-action="skip-exercise" aria-label="Skip Exercise" title="Skip Exercise"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M6 5v14l10-7z"/><path stroke="currentColor" stroke-width="2" d="M19 5v14"/></svg></button></div>` : ''}</div>
 <div class="workout-end">${manualControls(we)}<button class="btn btn-secondary" data-action="finish-session">Finish workout</button></div>`;
}
function renderExerciseDetail() {
  const {
    ex,
    we
  } = currentPlayerItem();
  return `<button class="btn btn-ghost btn-sm" data-action="back-to-player">← Back to Workout</button><h2>${esc(exerciseDisplayName(ex))}</h2><div class="card"><div class="detail-box"><b>Target</b><br>${targetText(we, ex)}. ${we.targetSets} sets.</div><div class="detail-box"><b>How to do it</b>${lastResultHTML(we, ex)}${we.lastResult ? '<p class="small">Actual fields are editable prefills from the last performed result. Today’s recommended target is shown above; Log only what you perform.</p>' : ''}${instructionHTML(ex)}</div><div class="detail-box"><b>Breathing</b><p class="instruction">${esc(ex.breathing)}</p></div>${ex.mistakes ? `<div class="detail-box"><b>Avoid</b><p class="instruction">${esc(ex.mistakes)}</p></div>` : ''}<div class="detail-box">${we.targetDurationSec ? 'The timer gives 3 seconds to get into position. The countdown stops at zero. Log confirms actual work; edit Actual Time if needed. Use Next side for a two-sided hold.' : 'Count one complete movement out and back as one rep.'} ${ex.perSide ? 'Complete the stated target on each side; both sides make one set.' : ''}</div></div>`;
}
function renderSummary() {
  const s = state.session || state.history.find(x=>x.id===state.lastFinishedId);
  if (!s) return renderCheckin();
  const a = stats(s),
    f = s.feedbackDraft || {};
  return `<div class="workout-complete-hero"><div class="complete-check">${workoutFullyPerformed(s) ? '✓' : '⚓'}</div><h2>Workout ${workoutFullyPerformed(s) ? 'Complete' : 'Review'}</h2><p class="instruction">${esc(s.title)}</p></div>
 <div class="summary-grid"><div class="summary-stat"><b>${formatTime(s.elapsedSec ?? sessionSeconds(s))}</b><span>Actual session</span></div><div class="summary-stat"><b>${a.sets}</b><span>Logged sets</span></div><div class="summary-stat"><b>${a.completed}/${a.total}</b><span>Completed exercises</span></div></div>
 <div class="card"><details><summary>Exercise-by-exercise results</summary>${historyRows(s)}</details></div>
 ${durationFeedbackHTML(s)}
 <div class="card">${choiceField('How did it feel?', 'difficulty', [['too_easy', 'Too Easy'], ['good', 'Just Right'], ['too_hard', 'Too Hard']], f.difficulty)}${choiceField('Any pain?', 'pain', [['no', 'No'], ['yes', 'Yes']], f.pain)}<label class="section-title" for="feedback-notes">Notes</label><textarea class="notes" id="feedback-notes" placeholder="What worked? What should change?">${esc(f.notes)}</textarea></div>
 <p class="notice">Saved to History. Feedback is optional.</p><button class="btn btn-primary" data-action="nav" data-route="history">History</button><button class="btn btn-secondary" data-action="nav" data-route="checkin">Done</button>${dataControls()}`;
}
// Gross session estimate, general conditioning at 3.5 MET (2024 Adult Compendium, 02030).
// Never assume a body mass or use a later weigh-in for an earlier session.
export function historyEnergy(s,metrics,sets){
 const date=new Date(s.date),seconds=Number(s.elapsedSec??sessionSeconds(s));
 if(!sets||s.poolRun||!Number.isFinite(date.getTime())||!Number.isFinite(seconds)||seconds<=0)return null;
 const day=localDayKey(date);
 const kg=weightSeries(metrics).filter(m=>m.date<=day).at(-1)?.kg;
 if(!(kg>0))return null;
 if(s.dailyCheckIn?.zone!=='pool')return Math.round(3.5*kg*seconds/3600);
 // Gross energy during recorded work only. 2024 Adult Compendium, water activities.
 let active=0,metSeconds=0;
 for(const w of Object.values(s.blocks||{}).flat()){
  const met=w.exerciseId==='sg19_pool_swim'?5.8:w.exerciseId==='sg19_pool_rail_march'?2.5:
   w.exerciseId?.startsWith('sg19_pool_rail_')?5.5:null;
  for(const a of w.actualSets||[]){
   if(!a.completed||a.skipped)continue;
   if(!met||!Number.isFinite(a.actualDurationSec)||a.actualDurationSec<=0)return null;
   active+=a.actualDurationSec;
   metSeconds+=met*a.actualDurationSec;
  }
 }
 return active>0&&active<=seconds?Math.round(kg*metSeconds/3600):null;
}
export function closeHistoryMenus(event){
 if(event.type==='keydown'&&event.key!=='Escape')return;
 for(const menu of document.querySelectorAll('.history-menu[open]')){
  if(event.type==='click'&&menu.contains(event.target))continue;
  menu.open=false;
  if(event.key==='Escape')menu.querySelector('summary')?.focus?.();
 }
}
document.addEventListener('click',closeHistoryMenus,true);
document.addEventListener('keydown',closeHistoryMenus,true);
let historyLimit=5;
function renderHistory() {
 return `<h2>History</h2>${dataControls()}${hasWorkoutUndo()?'<button class="btn btn-ghost" data-action="undo-workout-delete">Undo deletion</button>':''}<div class="history-timeline">${state.history.length?state.history.slice(0,historyLimit).map(s=>{
 const a=stats(s),rows=flatSequence(s).filter(x=>x.we.actualSets.some(a=>a.completed!==false)),groups=[...new Set(rows.map(x=>x.ex.muscleGroup))],date=new Date(s.date).toLocaleDateString(locale()==='ru'?'ru-RU':'en-GB');
 const kcal=historyEnergy(s,state.profile?.bodyMetrics,a.sets);
 return `<article class="card history-card"><header class="history-heading"><div><span class="small">${esc(date)} · ${esc(ZONES[s.dailyCheckIn.zone]||'Workout')}</span><h3>${groups.length?groups.map(x=>esc(translateText(x))).join(' · '):'Workout'}</h3></div><details class="history-menu"><summary aria-label="Workout actions">⋮</summary><button class="btn btn-danger btn-sm" data-action="delete-workout" data-id="${esc(s.id)}">Delete workout</button></details></header><div class="history-metrics"><span><b>${formatTime(s.elapsedSec??sessionSeconds(s))}</b><small>Duration</small></span><span><b>${a.completed}/${a.total}</b><small>Exercises</small></span><span data-no-translate><b>${kcal==null?'—':'≈'+kcal}</b><small>${poolCopy('kcal','ккал','ккал')}</small></span></div><p class="history-exercises">${rows.slice(0,3).map(x=>esc(exerciseDisplayName(x.ex))).join(' · ')}${rows.length>3?' · +'+(rows.length-3):''}</p>${s.feedback?.notes?'<p class="instruction">'+esc(s.feedback.notes)+'</p>':''}<details><summary>View logged results</summary><p class="small" data-no-translate>${kcal==null?poolCopy('No calorie estimate. A recorded weight on or before the workout and a timed session with logged sets are required. Pool sessions are excluded.','Для оцінки потрібні вага на дату тренування або раніше, тривалість і записані підходи. Басейн не враховується.','Для оценки нужны вес на дату тренировки или раньше, длительность и записанные подходы. Для бассейна оценки нет.'):poolCopy('Estimated total energy including rest, assuming 3.5 MET throughout.','Приблизні загальні витрати з відпочинком за середнього навантаження 3,5 MET.','Примерный общий расход с учётом отдыха при средней нагрузке 3,5 MET.')}</p>${historyRows(s)}<details><summary>Duration comparison</summary>${durationFeedbackHTML(s)}</details>${performanceHistoryHTML(s)}</details></article>`;
 }).join(''):'<div class="empty-state">No history yet. Finish and save a workout to see it here.</div>'}</div>${state.history.length>historyLimit?'<button class="btn btn-secondary" data-history-more>More workouts</button>':''}`;
}
function poolOptionsHTML(c){
 const blocked=!['calm','slight'].includes(c.seaState);
 return '<section class="pool-options">'+checkinCompactField('Activity','poolMode',[['aqua','Aqua fitness'],['swim','Swim intervals']],c.poolMode||'aqua')+
 '<p class="'+(blocked?'notice':'small')+'">'+(blocked?poolCopy('Pool requires calm or slight seas.','Басейн доступний за штилю або незначного хвилювання.','Бассейн доступен при штиле или небольшом волнении.'):poolCopy('Open supervised pool only. Rail and flotation belt for deep aqua.','Лише відкритий басейн під наглядом. На глибині для вправ потрібні поручень і пояс плавучості.','Только открытый бассейн под наблюдением. Для аквафитнеса на глубине нужны поручень и пояс плавучести.'))+'</p></section>';
}

function dataControls() {
  return `${state.route==='history'?'':'<div class="section-title">Portable workout data</div>'}<div class="card data-controls">${state.route==='history'?'':'<p class="small">JSON includes profile, equipment, History and the current session with unsaved entries and timers. '+esc(storageContextText())+'</p>'}<div class="btn-row"><button class="btn btn-secondary btn-sm" data-action="export-json">Export JSON</button><button class="btn btn-ghost btn-sm" data-action="import-json">Import JSON</button></div>${state.profile&&load('seagym_server_export_enabled',false)?'<button class="btn btn-ghost server-export-open" data-action="export-server">Export JSON to server</button>':''}<input type="file" id="import-file" accept="application/json,.json" class="hidden" aria-label="Import SeaGym JSON"></div>`;
}
let EQUIPMENT_UI;
function _initializeUi45() {
  EQUIPMENT_UI = {
    bodyweight: ['◯', 'Always available for bodyweight training'],
    exercise_mat: ['▤', 'Floor training and mobility'],
    fixed_rail: ['≡', 'Fixed steel handrail'],
    low_bar: ['↧', 'Low fixed bar for inclined rows'],
    homemade_equipment: ['⚒', 'Verified welded onboard equipment'],
    resistance_bands: ['≈', 'Optional elastic resistance'],
    pull_up_bar: ['⊓', 'Fixed pull-up bar'],
    dip_bars: ['∩', 'Fixed dip station'],
    fixed_dumbbells: ['◆', 'Measured fixed dumbbells'],
    adjustable_dumbbells: ['◈', 'Adjustable dumbbells'],
    homemade_dumbbells: ['⬡', 'Measured welded dumbbells'],
    barbell: ['━', 'Measured empty bar'],
    weight_plates: ['◎', 'Known plates and quantities'],
    bench: ['▰', 'Flat bench'],
    adjustable_bench: ['▱', 'Adjustable bench'],
    multigym: ['▣', 'Fixed-path strength station'],
    cable_machine: ['⋮', 'Cable resistance station'],
    smith_machine: ['╫', 'Guided barbell machine'],
    treadmill: ['⇄', 'Walking / running station'],
    bike_or_elliptical: ['◍', 'Seated / supported cardio'],
    rowing_machine: ['≋', 'Cardio rowing machine'],
    fixed_step: ['▇', 'Fixed low step'],
    suspension_trainer: ['⌁', 'TRX / Suspension trainer']
  };
}
let INVENTORY_GROUPS;
function _initializeUi46() {
  INVENTORY_GROUPS = [{
    title: 'Bodyweight & support',
    items: ['bodyweight', 'exercise_mat', 'fixed_rail', 'low_bar', 'fixed_step', 'pull_up_bar', 'dip_bars', 'resistance_bands', 'suspension_trainer']
  }, {
    title: 'Free weights',
    items: ['fixed_dumbbells', 'adjustable_dumbbells', 'homemade_dumbbells', 'barbell', 'weight_plates', 'bench', 'adjustable_bench', 'homemade_equipment']
  }, {
    title: 'Machines & cardio',
    items: ['multigym', 'cable_machine', 'smith_machine', 'treadmill', 'stationary_bike', 'elliptical_trainer', 'rowing_machine']
  }];
}
let INVENTORY_PRESETS;
function _initializeUi47() {
  INVENTORY_PRESETS = {
    db: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 7.5, 8, 9, 10, 12, 15, 18, 20, 22, 24, 26, 30],
    bars: [5, 7.5, 10, 12, 15, 18, 20, 24, 25, 30],
    plates: [0.5, 1, 1.25, 2, 2.5, 3, 3.5, 4, 5, 10, 15, 20, 25]
  };
}


function serializePlateText(a) {
  return a.filter(x => x.count > 0).sort((a, b) => a.kg - b.kg).map(x => `${x.kg} x ${x.count}`).join('\n');
}
function compactList(a, empty = 'Not set yet') {
  return a.length ? a.map(x => `${x} kg`).join(' · ') : empty;
}
function compactPlates(a) {
  return a.length ? a.map(x => `${x.kg} kg × ${x.count}`).join(' · ') : 'Not set yet';
}
function ensureWeightDraft() {
  const g = activeGymProfile();
  state.weightDraft ||= {};
  if (!state.weightDraft[g.id]) state.weightDraft[g.id] = {
    db: g.dumbbellWeightsKg.map(n=>unitOut(n)).join(', '),
    bars: g.barbellWeightsKg.map(n=>unitOut(n)).join(', '),
    plates: g.plates.map(p => unitOut(p.kg) + ' x ' + p.count).join('\n')
  };
  return state.weightDraft[g.id];
}
function editorTitle(kind) {
  return {
    db: 'Select Dumbbells',
    bars: 'Select Bars',
    plates: 'Select Weight Plates'
  }[kind] || 'Edit Equipment';
}
function openInventoryEditor(kind) {
  if (!['db', 'bars', 'plates'].includes(kind)) return;
  const d = ensureWeightDraft();
  state.inventoryEditor = kind;
  state.inventoryEditorDraft = {
    type: kind,
    values: inventoryDraftValues(d,kind)
  };
  render();
}
function closeInventoryEditor() {
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  render();
}
function toggleInventoryChoice(n) {
  const sc = document.querySelector('.inventory-modal')?.scrollTop || 0;
  const e = state.inventoryEditorDraft;
  if (!e || !Number.isFinite(n) || n <= 0) return;
  e.values = e.values.includes(n) ? e.values.filter(x => x !== n) : [...e.values, n].sort((a, b) => a - b);
  render();
  const modal = document.querySelector('.inventory-modal');
  if (modal) modal.scrollTop = sc;
}
function stepPlate(kg, delta) {
  const sc = document.querySelector('.inventory-modal')?.scrollTop || 0;
  const e = state.inventoryEditorDraft;
  if (!e || e.type !== 'plates' || !Number.isFinite(kg)) return;
  const a = e.values;
  let entry = a.find(x => x.kg === kg);
  if (!entry && delta > 0) a.push({
    kg,
    count: 1
  });else if (entry) entry.count = Math.min(100, Math.max(0, entry.count + delta));
  e.values = a.filter(x => x.count > 0).sort((a, b) => a.kg - b.kg);
  render();
  const modal = document.querySelector('.inventory-modal');
  if (modal) modal.scrollTop = sc;
}
function addCustomInventoryWeight() {
  const e = state.inventoryEditorDraft;
  if (!e) return;
  const input = document.getElementById('custom-weight'),
    n = unitIn(input?.value);
  if (!Number.isFinite(n) || n <= 0 || n > (e.type === 'plates' ? 100 : 500) || !imperialUnits()&&Math.round(n * 100) !== n * 100) {
    const message = document.getElementById('custom-weight-feedback');
    if (message) message.textContent = 'Enter a valid weight in kg (maximum two decimals).';
    return;
  }
  if (e.type === 'plates') stepPlate(n, 1);else toggleInventoryChoice(n);
}
function applyInventoryEditor() {
  const e = state.inventoryEditorDraft;
  if (!e) return;
  const d = ensureWeightDraft();
  if (e.type === 'db') d.db = e.values.map(n=>unitOut(n)).join(', ');else if (e.type === 'bars') d.bars = e.values.map(n=>unitOut(n)).join(', ');else d.plates = serializePlateText(e.values.map(p=>({...p,kg:unitOut(p.kg)})));
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  render();
}
function equipmentCard(id, label, enabled, locked) {
  const [symbol, desc] = EQUIPMENT_UI[id] || ['◦', 'Equipment'];
  return `<div class="inventory-eq ${locked ? 'locked' : ''}" title="${esc(desc)}">
  <div class="eq-top"><div class="eq-icon" aria-hidden="true">${symbol}</div><div class="eq-name">${esc(label)}</div></div>
  <button type="button" class="eq-toggle ${enabled ? 'active' : ''}" data-eq="${esc(id)}" aria-pressed="${enabled}" aria-label="${enabled ? 'Disable' : 'Enable'} ${esc(label)}" ${locked ? 'disabled' : ''}>${locked ? 'Always' : enabled ? 'Enabled' : 'Off'}</button>
 </div>`;
}
function renderInventoryEditor() {
  const e = state.inventoryEditorDraft;
  if (!e) return '';
  const presets = INVENTORY_PRESETS[e.type];
  let body = '';
  if (e.type === 'plates') {
    const sizes = [...new Set([...presets, ...e.values.map(x => x.kg)])].sort((a, b) => a - b);
    body = `<div class="plate-editor">${sizes.map(kg => {
      const n = e.values.find(x => x.kg === kg)?.count || 0;
      return `<div class="plate-row"><div class="plate-label">${kg} kg<span>individual plates</span></div><button class="stepper" data-action="plate-step" data-kg="${kg}" data-delta="-1" aria-label="Remove one ${kg} kg plate">−</button><div class="plate-count">${n}</div><button class="stepper" data-action="plate-step" data-kg="${kg}" data-delta="1" aria-label="Add one ${kg} kg plate">+</button></div>`;
    }).join('')}</div><div class="inv-selected">${esc(compactPlates(e.values))}</div>`;
  } else {
    const sizes = [...new Set([...presets, ...e.values])].sort((a, b) => a - b);
    body = `<div class="option-grid">${sizes.map(n => `<button class="option-pill ${e.values.includes(n) ? 'active' : ''}" data-action="inventory-toggle" data-value="${n}" aria-pressed="${e.values.includes(n)}">${n} kg ${e.values.includes(n) ? '✓' : ''}</button>`).join('')}</div><div class="inv-selected">${esc(compactList(e.values))}</div>`;
  }
  return `<div class="inventory-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="inventory-title"><div class="inventory-modal">
  <div class="inv-modal-head"><div><div class="section-title" style="margin:0 0 4px">Vessel weight catalogue</div><h3 id="inventory-title">${editorTitle(e.type)}</h3><p class="small">${e.type === 'db' ? 'Weight of ONE dumbbell, not a pair.' : e.type === 'bars' ? 'Only measured empty-bar weights.' : 'Count individual weight plates, not pairs.'}</p></div><button class="inv-close" data-action="close-editor" aria-label="Close selector">×</button></div>
  ${body}
  <div class="inventory-custom"><label for="custom-weight" class="small">Add custom weight (kg)</label><div class="btn-row"><input id="custom-weight" type="number" inputmode="decimal" step="0.25" min="0.25" placeholder="e.g. 17.5" aria-label="Custom weight in kilograms"><button class="btn btn-secondary btn-sm" data-action="custom-weight">＋ Add</button></div><div id="custom-weight-feedback" class="small" role="status"></div></div>
  <div class="inv-actions"><button class="btn btn-ghost" data-action="close-editor">Cancel</button><button class="btn btn-primary" data-action="apply-editor">Apply</button></div>
 </div></div>`;
}
function equipmentName(id) {
  return EQUIPMENT_LIST.find(e => e[0] === id)?.[1] || id;
}
function retiredSetHTML(we, ex) {
  return `<div class="notice">Replaced after ${we.actualSets.length} of ${we.targetSets} planned sets. These original results are retained.</div>` + we.actualSets.map(x => `<div class="set-row done"><b>Set ${x.setNumber} · Recorded</b><p class="small">${x.actualDurationSec != null ? formatTime(x.actualDurationSec) + ' actual time' : x.actualReps + ' reps' + (x.countScope === 'reps_per_side' ? ' per side' : ' total')}${x.actualWeightKg != null ? ' · ' + roundKg(x.actualWeightKg) + ' kg' : ''}</p></div>`).join('');
}
function bindReplacementEvents() {
  const d = state.replacementDialog;
  if (!d) return;
  const update = fn => {
    const sheet = document.querySelector('.replacement-sheet'),
      top = sheet?.scrollTop || 0;
    fn();
    d.error = '';
    render();
    const next = document.querySelector('.replacement-sheet');
    if (next) next.scrollTop = top;
  };
  document.querySelectorAll('[data-replacement-reason]').forEach(el => el.addEventListener('click', () => update(() => {
    d.reason = el.dataset.replacementReason;
    if (d.reason === 'equipment' && !d.unavailableEquipment.length) {
      const item = replacementTarget(d),
        missing = item.ex.equipmentRequired.find(q => q !== 'bodyweight');
      if (missing) d.unavailableEquipment = [missing];
    }
  })));
  document.querySelectorAll('[data-replacement-sea]').forEach(el => el.addEventListener('click', () => update(() => {
    d.seaState = el.dataset.replacementSea;
  })));
  document.querySelectorAll('[data-replacement-setup]').forEach(el => el.addEventListener('change', () => update(() => {
    d.setup[el.dataset.replacementSetup] = el.checked;
  })));
  document.querySelectorAll('[data-replacement-equipment]').forEach(el => el.addEventListener('change', () => update(() => {
    const q = el.dataset.replacementEquipment;
    d.unavailableEquipment = el.checked ? [...new Set([...d.unavailableEquipment, q])] : d.unavailableEquipment.filter(x => x !== q);
  })));
  document.getElementById('replacement-notes')?.addEventListener('input', e => {
    d.notes = e.target.value;
  });
}
function weightsDraft(g) {
  state.weightDraft ||= {};
  return state.weightDraft[g.id] || {
    db: g.dumbbellWeightsKg.map(n=>unitOut(n)).join(', '),
    bars: g.barbellWeightsKg.map(n=>unitOut(n)).join(', '),
    plates: g.plates.map(p => unitOut(p.kg) + ' x ' + p.count).join('\n')
  };
}
function captureWeights() {
  const g = activeGymProfile();
  if (!document.getElementById('db-weights')) return;
  state.weightDraft ||= {};
  state.weightDraft[g.id] = {
    db: document.getElementById('db-weights').value,
    bars: document.getElementById('bar-weights').value,
    plates: document.getElementById('plates').value
  };
}
function saveWeights() {
  captureWeights();
  const g = activeGymProfile(),
    d = weightsDraft(g);
  try {
    function sizes(s,known) {
      if (!s.trim()) return [];
      const a = s.split(/[,;\n]+/).map(x => {
        if (!/^\s*\d+(\.\d{1,2})?\s*$/.test(x)) throw Error('Use comma-separated sizes and a dot for decimals.');
        return catalogueWeightIn(x,known);
      });
      if (a.length > 40 || a.some(n => n <= 0 || n > 500)) throw Error('Weights must be between 0.01 and 500 kg, with at most 2 decimal places.');
      return [...new Set(a)].sort((a, b) => a - b);
    }
    const db = sizes(d.db,g.dumbbellWeightsKg),
      bars = sizes(d.bars,g.barbellWeightsKg),
      plates = [];
    for (const line of d.plates.split('\n').filter(x => x.trim())) {
      const m = line.trim().match(/^(\d+(?:\.\d{1,2})?)\s*[x×]\s*(\d+)$/i);
      if (!m || +m[1] <= 0 || unitIn(m[1]) > 100 || +m[2] > 100 || +m[2] < 1) throw Error('Plates: enter one size per line, e.g. 2.5 x 4. Count individual plates (1–100).');
      if (plates.some(p => p.kg === catalogueWeightIn(m[1],g.plates.map(x=>x.kg)))) throw Error('Combine duplicate plate sizes into one line.');
      plates.push({
        kg: catalogueWeightIn(m[1],g.plates.map(x=>x.kg)),
        count: +m[2]
      });
    }
    if (plates.length > 30) throw Error('Use at most 30 plate sizes.');
    g.dumbbellWeightsKg = db;
    g.barbellWeightsKg = bars;
    g.plates = plates;
    persistAll();
    state.notice = 'Weight catalogue saved.';
    return true;
  } catch (e) {
    state.notice = e.message;
    render();
    return false;
  }
}
function bindEvents() {
  document.querySelectorAll('[data-bridge-mode]').forEach(el=>el.addEventListener('click',()=>switchBridgeMode(el.dataset.bridgeMode))); 
  bindBodyMetrics();

  bindReplacementEvents();
  const t = state.session?.rest;
  if (t && !state.replacementDialog && state.route === 'player') queueMicrotask(() => document.querySelector('[data-rest="pause"]')?.focus({
    preventScroll: true
  }));
  document.querySelectorAll('[data-action]').forEach(el => el.addEventListener('click', () => {
    const a = el.dataset.action,
      n = Number(el.dataset.n);
    if (storageConflict && !['reload-current', 'recover-copy', 'export-json', 'import-json', 'export-recovery'].includes(a)) {
      state.notice = 'This tab has a recovery copy. Export it or reload saved data.';
      render();
      return;
    }
    state.notice = '';
    if(a==='confirm-overrun'){
      const t=rowDraft(currentPlayerItem().we,n).timer;
      if(t?.stage==='ready')setTimerValue(n,Math.min(3600,Math.round((t.completedMs+Math.max(0,Date.now()-t.deadline))/1000)));
      return;
    }
    if(poolAction(a))return;
    if(a==='extend-walk'&&canExtendWalk(state.session)){
      state.addDialog={exerciseId:'deck_walk',sets:1,seconds:'05:00',weight:'',atEnd:true};
      state.playerView='exercise';
      appendManual();
      return;
    }
    if(a==='generate-workout'&&state.checkinDraft.zone==='pool'&&['calm','slight'].includes(state.checkinDraft.seaState)&&!state.checkinDraft.painToday&&!poolRead('pool_intro')){state.poolIntro=true;render();window.scrollTo(0,0);return;}
    if (handlePlanAction(a, el) || handleV7Action(a, el, n) || handleV6Action(a, el, n) || handleV5Action(a, el, n)) return;
    if(a==='export-server'){interruptPerformanceWindow(state.session);serverExportOpen=true;render();return;}
    if(a==='delete-workout'){if(deleteSavedWorkout(el.dataset.id))state.notice='Workout deleted.';render();return;}
    if(a==='undo-workout-delete'){if(undoWorkoutDeletion())state.notice='';render();return;}
    if (a === 'nav') go(el.dataset.route);else if (a === 'go-profile') go('profile');else if (a === 'zone-inventory') {
      state.inventoryZone = state.checkinDraft.zone==='bridge'?'cabin':state.checkinDraft.zone;
      go('gymProfile');
    } else if (a === 'generate-workout') startWorkout();else if (a === 'resume-session') {
      if (state.session.endedAt) go('summary');else resumeSession();
    } else if (a === 'discard-session' && state.session && confirm(translateText('Discard ONLY the current workout? Logged sets in this unfinished session will be lost. Your profile, equipment and saved history stay.'))) {
      retainedData.discardedSessionIds = [...new Set([...(retainedData.discardedSessionIds || []), state.session.id])].slice(-1000);
      pauseWork();
      state.session.rest = null;
      state.session.activeTimer = null;
      state.session = null;
      clearRecoveryChoices();
      state.notice = '';
      state.route = 'checkin';
      persistAll();
      render();
      window.scrollTo(0, 0);
    } else if (a === 'confirm-gym') {
      if (saveWeights()) go('checkin');
    } else if (a === 'save-weights') {
      if (saveWeights()) render();
    } else if (a === 'open-editor') {
      openInventoryEditor(el.dataset.editor);
    } else if (a === 'close-editor') {
      closeInventoryEditor();
    } else if (a === 'apply-editor') {
      applyInventoryEditor();
    } else if (a === 'inventory-toggle') {
      toggleInventoryChoice(Number(el.dataset.value));
    } else if (a === 'plate-step') {
      stepPlate(Number(el.dataset.kg), Number(el.dataset.delta));
    } else if (a === 'custom-weight') {
      addCustomInventoryWeight();
    } else if (a === 'replace-exercise') {
      openReplacement();
    } else if (a === 'replacement-close') {
      closeReplacement();
    } else if (a === 'replacement-apply') {
      applyReplacement(el.dataset.exercise);
    } else if (a === 'replacement-skip') {
      replacementFallback('skipped');
    } else if (a === 'replacement-rest') {
      replacementFallback('rest');
    } else if (a === 'replacement-successor') {
      const i = flatSequence(state.session).findIndex(x => x.we.instanceId === el.dataset.instance);
      if (i >= 0) moveTo(i);
    } else if (a === 'sound-toggle') {
      soundToggle();
    } else if (a === 'exit-player') {
      if (true) {
        pauseSession();
        state.replacementDialog=null;state.addDialog=null;state.planEditing=false;
        go('checkin');
      }
    } else if (a === 'pause-session') {
      if (state.session.clock.runningSince == null) resumeSession();else {
        pauseSession();
        render();
      }
    } else if (a === 'skip-exercise') skipExercise();else if (a === 'view-detail') go('exerciseDetail');else if (a === 'back-to-player') go('player'); else if (a === 'timer-toggle') timerAction(n, 'toggle');else if (a === 'timer-reset') timerAction(n, 'reset');else if (a === 'log-set') logSet(n);else if (a === 'add-set') changeSets(0, 'add');else if (a === 'remove-set') changeSets(n, 'remove');else if (a === 'delete-logged-set') changeSets(n,'remove');else if (a === 'finish-session') finishSession();else if (a === 'reopen-session') {
      delete state.session.endedAt;
      delete state.session.elapsedSec;
      state.session.notice = '';
      resumeSession();
    } else if (a === 'save-feedback') {
      if (state.session) finishSession();
      else go('history');
    } else if (a === 'reset-app' && confirm(translateText('Erase ALL SeaGym data on this device, including saved workouts and equipment? Export JSON first to keep a copy.'))) {
      resetAllData();
    }
  }));
  document.querySelectorAll('[data-check] .chip').forEach(el => el.addEventListener('click', () => {
    const key = el.parentElement.dataset.check,
      value = el.dataset.chipValue;
    if (state.route === 'summary') {const saved=state.session||state.history.find(x=>x.id===state.lastFinishedId);if(saved){saved.feedbackDraft ||= {difficulty:null,pain:null,seaChange:'same',notes:''};saved.feedbackDraft[key]=value;if(saved.finished)saved.feedback={...saved.feedbackDraft};}}else state.checkinDraft[key] = key === 'duration' ? Number(value) : key === 'painToday' ? value === 'true' : value;
    if (key === 'workoutMode') {
      state.checkinDraft.duration = normalDuration(state.profile.preferredDuration);
      if (value === 'cabin_core') state.checkinDraft.zone = 'cabin';
    }
    if (key === 'durationMode' && state.profile) state.profile.durationMode = value;
    const details=document.getElementById('readiness-options');
    state.readinessOpen=!!details?.open||el?.parentElement?.parentElement?.parentElement===details;
    const scrollY=window.scrollY||0;
    persistAll();
    render();
    const selected=Array.from(document.querySelectorAll('[data-check] .chip')).find(button=>button.parentElement.dataset.check===key&&button.dataset.chipValue===value);
    selected?.focus?.({preventScroll:true});
    window.scrollTo(0,scrollY);
  if(state.route==='player'&&!modalActive){
   if(state.pendingSetAnchor){const anchor=state.pendingSetAnchor;delete state.pendingSetAnchor;queueMicrotask(()=>(document.querySelector('.player-exercise>.set-clock-controls')||document.getElementById(anchor))?.scrollIntoView?.({block:'center',behavior:'auto'}));}
  }
  }));
  document.querySelectorAll('[data-inventory-zone] .chip').forEach(el => el.addEventListener('click', () => {
    captureWeights();
    state.inventoryZone = el.dataset.chipValue==='bridge'?'cabin':el.dataset.chipValue;
    render();
  }));
  document.querySelectorAll('[data-gym-profiles] .chip').forEach(el => el.addEventListener('click', () => {
    captureWeights();
    state.activeGymId = el.dataset.chipValue;
    state.profile.activeGymProfileId = state.activeGymId;
    persistAll();
    render();
  }));
  document.querySelectorAll('[data-eq]').forEach(el => el.addEventListener('click', () => {
    captureWeights();
    const g = activeGymProfile(),
      z = state.inventoryZone==='bridge'?'cabin':state.inventoryZone,
      e = el.dataset.eq;
    if (e === 'bodyweight') return;
    const zones=['cabin','bridge'].includes(z)?['cabin','bridge']:[z],enabled=zoneEquipment(g,z).includes(e);
    for(const zone of zones){const list=g.zoneEquipment[zone]||[];g.zoneEquipment[zone]=enabled?list.filter(x=>x!==e):[...new Set([...list,e])];}
    if (z === 'gym') g.equipment = [...g.zoneEquipment.gym];
    persistAll();
    render();
  }));
  document.querySelectorAll('[data-draft],[data-extra]').forEach(el => el.addEventListener('input', () => {
    const we = currentPlayerItem().we,
      n = Number(el.dataset.n),
      d = rowDraft(we, n);
    if (el.dataset.extra) {
      d.extras ||= {};
      d.extras[el.dataset.extra] = String(unitIn(el.value,el.dataset.extra==='distanceKm'?'distance':el.dataset.extra==='speedKmh'?'speed':'none'));
      d.edited ||= {};
      d.edited[el.dataset.extra] = true;
    } else {
      if (el.dataset.draft === 'seconds') {
        const a = activeTimerInfo();
        if (a?.exerciseIndex === state.session.playerIndex && a.setNumber === n) {
          pauseWork();
          state.session.activeTimer = null;
        }
      }
      d[el.dataset.draft] = el.dataset.draft==='weight'?String(Number(el.value)===Number(unitOut(d.weight))?d.weight:unitIn(el.value)):el.value;
      d.edited ||= {};
      d.edited[el.dataset.draft] = true;
    }
    saveEditedSet(we, n);
    if (el.dataset.draft === 'weight') propagateWeight(we, n, d.weight);
    if (el.dataset.draft === 'reps' && !we.actualSets.some(l=>l.setNumber===n)) {
      propagateReps(we,n,d.reps);
      for(const input of document.querySelectorAll('[data-draft="reps"]')){const j=Number(input.dataset.n);if(j>n)input.value=rowDraft(we,j).reps;}
    }
    refreshPrediction(state.session);
    const estimate = document.getElementById('plan-estimate');
    if (estimate) estimate.textContent = planEstimateText(state.session);
    persistAll();
  }));
  document.querySelectorAll('[data-rest]').forEach(el => el.addEventListener('click', () => restAction(el.dataset.rest)));
  document.getElementById('feedback-notes')?.addEventListener('input', e => {
    const saved=state.session||state.history.find(x=>x.id===state.lastFinishedId);
    if(!saved)return; saved.feedbackDraft.notes = e.target.value;
    if(saved.finished)saved.feedback={...saved.feedbackDraft};
    persistAll();
  });
  bindV5Inputs();
  bindV6Inputs();
  bindV7Inputs();
  bindData();
  if (state.route === 'gymProfile') {
    const d = weightsDraft(activeGymProfile());
    document.getElementById('db-weights').value = d.db;
    document.getElementById('bar-weights').value = d.bars;
    document.getElementById('plates').value = d.plates;
  }
}
export function estimatedSetWindows(s,waiting){
 const ranges=[];
 for(const w of Object.values(s.blocks||{}).flat())for(const log of w.actualSets||[]){
  const f=log.performance;
  if(!log.completed||log.skipped||log.editedAt||!(log.actualReps>0)||log.timing?.source!=='manual'||f?.source!=='rest_to_log'||f.confidence!=='estimated'||!f.instanceId||f.instanceId!==w.instanceId||f.setNumber!==log.setNumber||!Number.isFinite(f.startMs)||!Number.isFinite(f.endMs))continue;
  for(const x of s.timing?.segments||[]){
   if(x.kind!=='waiting'||x.context!=='unclassified'||x.instanceId&&x.instanceId!==w.instanceId||x.setNumber&&x.setNumber!==log.setNumber)continue;
   const start=Math.max(f.startMs,x.fromMs),end=Math.min(f.endMs,x.toMs);
   if(end>start)ranges.push([start,end]);
  }
 }
 let total=0,last=0;
 for(const [a,b] of ranges.sort((a,b)=>a[0]-b[0])){total+=Math.max(0,b-Math.max(a,last));last=Math.max(last,b);}
 return Math.min(waiting,total/1000);
}
function durationFeedbackHTML(s) {
  const initial = s.initialPrediction?.totalSec ?? s.legacyInitialEstimateSec ?? s.estimatedSec,
    actual = s.elapsedSec ?? sessionSeconds(s),
    difference = Number.isFinite(initial) ? Math.round(actual - initial) : null,
    m = measuredTotals(s);
  let text = `<div class="card duration-feedback"><div class="list-row"><div class="lr-label">Predicted at start</div><div class="lr-value">${initial != null ? formatTime(initial) : 'Unavailable'}</div></div><div class="list-row"><div class="lr-label">Actual minus prediction</div><div class="lr-value">${difference == null ? 'Unavailable' : (difference >= 0 ? '+' : '−') + formatTime(Math.abs(difference))}</div></div><p class="small">${s.durationMode === 'strict' ? 'Strict limit' : 'Target'}: ${s.durationTargetMin} min. Actual time includes rest and unclassified time, excluding manual pauses.</p>`;
  if(Number.isFinite(s.prediction?.totalSec)&&s.prediction.totalSec!==initial)text+='<div class="list-row"><div class="lr-label">'+poolCopy('Updated estimate','Оновлений прогноз','Обновлённый прогноз')+'</div><div class="lr-value">'+formatTime(s.prediction.totalSec)+'</div></div>';
  const manual=estimatedSetWindows(s,m.totals.waiting);
  m.totals.waiting-=manual;
  if (s.timing) {
    text += `<details><summary>Observed timing · ${formatTime(m.totals.work)} work on set timers</summary>`;
    if(manual>0)text+=`<div class="list-row" data-no-translate><div class="lr-label">${poolCopy('Manual sets incl. entry (estimate)','Ручні підходи з введенням (оцінка)','Подходы с вводом вручную (оценка)')}</div><div class="lr-value">${formatTime(manual)}</div></div>`;
    const names = {
      work: 'Observed set-timer time',
      rest_sets: 'Measured between-set rest',
      rest_exercises: 'Measured between-exercise rest',
      preparation: 'Measured preparation',
      waiting: 'Unclassified time (may include untimed work)'
    };
    for (const [k, l] of Object.entries(names)) text += `<div class="list-row"><div class="lr-label">${l}</div><div class="lr-value">${formatTime(m.totals[k])}</div></div>`;
    text += `<p class="small">${m.unobserved ? formatTime(m.unobserved) + ' before tracking began. ' : ''}${m.paused != null ? 'Measured manual pauses: ' + formatTime(m.paused) + '. ' : ''}Manual logs do not measure rep tempo. Countdown completion never confirms a performed set.</p>`;
    const comps = s.initialPrediction?.components,
      allMeasured = flatSequence(s).every(({
        we
      }) => we.actualSets.every(x => x.timing?.precision === 'measured'));
    if (comps && workoutFullyPerformed(s) && allMeasured && s.timing.startedElapsedMs === 0) {
      const diffs = [['Work', m.totals.work - comps.warmup - comps.active - comps.cooldown], ['Rest', m.totals.rest_sets + m.totals.rest_exercises - comps.restSets - comps.restExercises], ['Preparation', m.totals.preparation - comps.preparation], ['Unclassified time vs setup allowance', m.totals.waiting - comps.transitions]].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      text += `<p class="small">Largest observed differences: ${diffs.slice(0, 2).map(([k, v]) => esc(k) + ': ' + (v >= 0 ? '+' : '−') + formatTime(Math.abs(v))).join('; ')}. Unclassified time is not a measured physical transition.</p>`;
    } else text += '<p class="small">Insufficient measured coverage to attribute the whole prediction difference to individual components.</p>';
    text += '</details>';
  } else text += '<p class="small">No measured timing split exists for this earlier session.</p>';
  return text + '</div>';
}
function planEstimateText(s) {
  return `${s.durationTargetMin} min ${s.durationMode === 'strict' ? 'strict limit' : 'target'} · ~${formatTime(s.estimatedSec)} estimated`;
}
function storageRecoveryHTML() {
  return `${storageConflict ? '<div class="notice error">This tab has a separate recovery copy. <button class="btn btn-secondary btn-sm" data-action="reload-current">Reload saved data</button></div>' : ''}${recoveryChoices.length ? `<details class="duration-details"><summary>Other unfinished local copies (${recoveryChoices.length})</summary><p class="small">These are separate copies. Review and export each one before moving to another browser; a backup contains the selected current workout.</p>${recoveryChoices.slice(0, 10).map((c, i) => `<div class="card"><b>${esc(c.data.session.title)}</b><p class="small">${esc(sessionLifecycle(c.data.session))} · ${stats(c.data.session).sets} logged sets · ${esc(c.raw.appVersion)} · ${esc(new Date(c.time).toLocaleString())}<br>Session ${esc(c.data.session.id)}</p><button class="btn btn-secondary btn-sm" data-action="recover-copy" data-n="${i}">Review this separate workout</button></div>`).join('')}</details>` : ''}`;
}
function renderStorageConflict() {
  return `<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="recovery-conflict-title"><div class="modal-card"><h2 id="recovery-conflict-title">Another copy saved newer data</h2><p class="small">This tab is paused and its work is preserved as a separate recovery copy. Export it before switching if you want a portable backup. Workouts are not merged automatically.</p><button class="btn btn-primary" data-action="export-recovery">Export this tab’s work</button><button class="btn btn-secondary" data-action="reload-current">Review current saved data</button></div></div>`;
}
function lastResultHTML(we, ex) {
  const r = we.lastResult;
  if (!r) return '';
  return `<details class="duration-details"><summary>Last performed: ${r.actualReps != null ? r.actualReps + ' reps' + (r.countScope === 'reps_per_side' ? ' / side' : '') : formatTime(r.actualDurationSec)}${r.actualWeightKg != null ? ' · ' + r.actualWeightKg + ' kg' : ''}</summary><p class="small">${esc(new Date(r.date).toLocaleDateString())} · Actual saved result, separate from today's recommended ${esc(targetText(we, ex))}. ${esc(we.suggestedWeightText || '')}</p></details>`;
}
function offerUnknownWeight(we, ex, weight) {
  if (!ex.equipmentRequired.includes('fixed_dumbbells') || !(weight > 0)) return;
  const g = replacementGym();
  if (!g.dumbbellWeightsKg.some(x => Math.abs(x - weight) < .001)) state.weightConfirmation = {
    kg: weight,
    gymId: g.id,
    exerciseId: ex.id
  };
}

function confirmLoggedWeight() {
  const w = state.weightConfirmation,
    g = state.gymProfiles.find(g => g.id === w?.gymId);
  if (!g) return;
  if (!g.dumbbellWeightsKg.includes(w.kg)) g.dumbbellWeightsKg.push(w.kg);
  g.dumbbellWeightsKg.sort((a, b) => a - b);
  if (state.session?.gymProfileSnapshot?.id === g.id) state.session.gymProfileSnapshot.dumbbellWeightsKg = [...g.dumbbellWeightsKg];
  state.weightDraft = null;
  state.weightConfirmation = null;
  persistAll();
  render();
}
function coreCoverageHTML(s) {
  if(s.dailyCheckIn.zone==='pool')return '';
  if (coreCovered(s)) return '';
  const options = coreRepairOptions(s);
  return `<details class="notice"><summary>Abdominal/core slot is currently missing</summary><p class="small">${options.length ? 'You can add a suitable core option, or keep your decision to skip. Adding work may exceed a strict target.' : 'No suitable core option is available under current conditions. Rest or skip; safety takes priority.'}</p>${options.map(ex => `<button class="btn btn-secondary btn-sm" data-action="add-core-option" data-exercise="${ex.id}">${esc(exerciseDisplayName(ex))} · 1 set</button>`).join('')}</details>`;
}
function handleV5Action(action, el, n) {
  const actions = {
    'export-recovery': exportJSON,
    'reload-current': reloadCurrentData,
    'recover-copy': () => recoverChoice(n),
    'timer-next-side': () => nextTimerSide(n),
    'replacement-confirm': () => confirmReplacementSetup(el.dataset.exercise),
    'replacement-unconfirm': () => {
      state.replacementDialog.confirmCandidate = null;
      render();
    },
    'replacement-add-equipment': () => {
      state.replacementDialog.equipmentEditor = true;
      render();
    },
    'replacement-equipment-cancel': () => {
      state.replacementDialog.equipmentEditor = false;
      render();
    },
    'replacement-equipment-save': saveReplacementEquipment,
    'confirm-logged-weight': confirmLoggedWeight,
    'dismiss-logged-weight': () => {
      state.dismissedWeightOffers = [...(state.dismissedWeightOffers || []), state.weightConfirmation?.kg];
      state.weightConfirmation = null;
      render();
    },
    'add-core-option': () => addCoreOption(el.dataset.exercise)
  };
  if (!actions[action]) return false;
  actions[action]();
  return true;
}
function bindV5Inputs() {
  document.querySelectorAll('[data-actual-time]').forEach(el => el.addEventListener('input', () => {
    if (storageConflict) return;
    const n = Number(el.dataset.actualTime),
      we = currentPlayerItem().we,
      d = rowDraft(we, n);
    if(activeTimerInfo()?.setNumber===n){pauseWork();state.session.activeTimer=null;}
    d.timeText = el.value;
    d.actualTimeEdited = true;
    const sec = parseActualTime(el.value);
    d.seconds = sec == null ? '' : String(sec);
    saveEditedSet(we, n);
    persistAll();
  }));
}
function visibleExtras(ex) {
  return (EXTRA_FIELDS[ex.id] || []);
}
function loggedSummary(log, ex) {
  return `✓ Set ${log.setNumber} · ${log.actualDurationSec != null ? formatTime(log.actualDurationSec) : log.actualReps + ' reps' + (log.countScope === 'reps_per_side' ? ' per side' : ' total')}${log.actualWeightKg != null ? ' · ' + log.actualWeightKg + ' kg' + (ex.equipmentRequired.includes('fixed_dumbbells') ? ' / dumbbell' : ex.equipmentRequired.some(q => ['barbell', 'ez_curl_bar'].includes(q)) ? ' total' : ' stack') : ''}`;
}
function partialHTML(e) {
  return partialActivity(e).map(p => `<p class="small">Interrupted / partially completed: Set ${p.setNumber} · ${formatTime(p.actualDurationSec)}${p.sidesCompleted === 1 && findExercise(e.originalExerciseId)?.perSide ? ' · one side' : ''} · ${esc(p.provenance.precision)} (${esc(p.provenance.source.replaceAll('_', ' '))}). Not logged as a completed set.</p>`).join('');
}
function replacementAuditHTML(s) {
 const events=s.replacements||[];
 if(!events.length)return '';
 return '<div class="section-title">Replacement history</div>'+events.map(event=>{
  const original=findExercise(event.originalExerciseId),replacement=findExercise(event.replacementExerciseId);
  const title=original?exerciseDisplayName(original):event.originalExerciseId;
  const result=replacement?exerciseDisplayName(replacement):event.outcome==='rest'?'Rest':'Skipped';
  return `<div class="replacement-audit"><b>${esc(title)} → ${esc(result)}</b><p class="small">${esc(REPLACEMENT_REASONS[event.reason])} · ${esc(new Date(event.timestamp).toLocaleString(locale()==='ru'?'ru-RU':'en-GB'))}</p>${event.notes?`<p class="small">${esc(event.notes)}</p>`:''}${partialHTML(event)}</div>`;
 }).join('');
}
function historyRows(s) {
  return function (s) {
    return flatSequence(s).map(({
      we,
      ex
    }) => `<div class="list-row"><div class="lr-label">${esc(ex?.name)}<div class="small">${we.actualSets.length}/${we.targetSets} sets logged</div></div><div class="lr-value">${statusOf(we)}</div></div>${we.replacedBy ? '<div class="small">Remaining sets transferred; original plan retained.</div>' : ''}${we.actualSets.map(x => `<div class="small">Set ${x.setNumber}: ${x.actualDurationSec != null ? formatTime(x.actualDurationSec) + (x.countScope === 'both_sides_total_seconds' ? x.sidesCompleted === 1 ? ' total · only one side recorded' : ' total, both sides' : '') : x.actualReps + ' reps' + (x.countScope === 'reps_per_side' ? ' per side' : ' total')}${x.actualWeightKg != null ? ' · ' + roundKg(x.actualWeightKg) + ' kg' : ''}</div>`).join('')}`).join('') + replacementAuditHTML(s);
  }(s) + flatSequence(s).filter(x => x.we.origin === 'manual_addition').map(x => `<p class="small">${esc(x.ex.name)} · Manually added · ${x.we.actualSets.length} logged set(s).</p>`).join('') + flatSequence(s).filter(x => ['SG-0234','SG-0235', 'ex_treadmill_walk'].includes(x.ex.id)).map(({
    we,
    ex
  }) => we.actualSets.map(l => `<p class="small">${esc(exerciseDisplayName(ex))}: ${l.distanceKm != null ? l.distanceKm + ' km' : 'Distance not recorded'} · ${l.inclinePercent != null ? l.inclinePercent + '% incline' : 'Incline not recorded'}${averageSpeed(l) != null ? ' · Average ' + averageSpeed(l) + ' km/h (compare similar duration and incline)' : ''}</p>`).join('')).join('');
}

function ezInventoryHTML(g) {
  return `<details class="card"><summary>EZ Curl Bar · independent catalogue</summary><label for="ez-bars">Empty EZ bar weights kg (comma separated)</label><input id="ez-bars" value="${esc((g.ezBarWeightsKg || []).map(n=>unitOut(n)).join(', '))}" placeholder="e.g. 8"><label for="ez-plates">Compatible individual plates only · kg x count</label><textarea id="ez-plates" placeholder="2.5 x 2">${esc((g.ezPlates || []).map(p => unitOut(p.kg) + ' x ' + p.count).join('\n'))}</textarea><button class="btn btn-secondary" data-action="save-ez">Save EZ catalogue</button><p class="small">Straight bar changes belong in Bars → Edit. Historical actual loads are never changed by catalogue edits.</p></details>`;
}
function saveEZ() {
  const g=activeGymProfile();
  try {
    const text = document.getElementById('ez-bars').value,
      weights = text.trim() ? text.split(/[,;\n]/).map(s => catalogueWeightIn(s.trim(),g.ezBarWeightsKg||[])) : [];
    if (weights.length > 40 || weights.some(n => !Number.isFinite(n) || n <= 0 || n > 500)) throw Error('Use actual empty EZ bar weights from 0.01 to 500 kg.');
    const plates = document.getElementById('ez-plates').value.split('\n').filter(s => s.trim()).map(s => {
      const m = s.trim().match(/^(\d+(?:\.\d{1,2})?)\s*[x×]\s*(\d+)$/i);
      if (!m || +m[1] <= 0 || unitIn(m[1]) > 100 || +m[2] < 1 || +m[2] > 100) throw Error('Plates use kg x individual count.');
      return {
        kg: catalogueWeightIn(m[1],(g.ezPlates||[]).map(x=>x.kg)),
        count: +m[2]
      };
    });
    if (plates.length > 30 || new Set(plates.map(p => p.kg)).size !== plates.length) throw Error('Use unique plate sizes.');
    activeGymProfile().ezBarWeightsKg = [...new Set(weights)].sort((a, b) => a - b);
    activeGymProfile().ezPlates = plates;
    state.notice = 'EZ catalogue saved.';
    persistAll();
    render();
  } catch (e) {
    state.notice = e.message;
    render();
  }
}
function renderProfile() {
  const p = state.profile;
  if (!state.profileEdit) return renderProfileReadOnly();
  return `<h2>Edit Profile</h2>${languageControl()}<div class="card profile-edit">${performanceSettingsHTML(p)}${['role', 'fitnessLevel', 'goal', 'activityLevel'].map(k => `<label for="profile-${k}">${{
    role: 'Maritime role',
    fitnessLevel: 'Fitness level',
    goal: 'Fitness goal',
    activityLevel: 'Typical workday (optional)'
  }[k]}</label><select id="profile-${k}">${(k==='role'?roleOptions(p[k]):Object.entries(LABELS[k])).map(([v, l]) => `<option value="${v}" ${p[k] === v ? 'selected' : ''}>${esc(translateText(l))}</option>`).join('')}</select>`).join('')}<label for="profile-customRole">Custom role (when Other selected)</label><input id="profile-customRole" maxlength="100" value="${esc(p.customRole || '')}"><label for="profile-duration">Preferred duration</label><select id="profile-duration">${[20, 45, 60].map(n => `<option value="${n}" ${normalDuration(p.preferredDuration) === n ? 'selected' : ''}>${n} minutes</option>`).join('')}</select><label for="profile-units">Units</label><select id="profile-units"><option value="kg" ${p.units!=='lb'?'selected':''}>kg / km / cm</option><option value="lb" ${p.units==='lb'?'selected':''}>lb / mi / ft</option></select><p class="small">Today’s readiness takes priority over typical workday; role does not determine fitness.</p><button class="btn btn-primary" data-action="save-profile">Save Profile</button><button class="btn btn-ghost" data-action="cancel-profile">Cancel</button></div>`;
}
function saveProfile() {
  const p = {
    ...state.profile
  };
  for (const k of ['role', 'fitnessLevel', 'goal', 'activityLevel']) {
    const v = document.getElementById('profile-' + k).value;
    if (!Object.hasOwn(LABELS[k], v)) return;
    p[k] = v;
  }
  p.preferredDuration = +document.getElementById('profile-duration').value;
  if (![20, 45, 60].includes(p.preferredDuration)) return;
  p.customRole = document.getElementById('profile-customRole').value.trim().slice(0, 100);
  p.units = document.getElementById('profile-units').value==='lb'?'lb':'kg';p.unitStorage='si-1';state.weightDraft=null;state.inventoryEditorDraft=null;
  try{p.performanceSettings=readPerformanceSettings();}catch(error){state.notice=error.message;return;}
  state.profile = p;
  state.checkinDraft.duration = p.preferredDuration;
  state.profileEdit = false;
  persistAll();
  render();
}
function exerciseEquipmentText(ex){return ex.id==='SG-0071'?translateText('Bench or fixed ship support'):ex.equipmentRequired.map(equipmentName).join(' · ');}
function targetMusclesHTML(ex) {
 if(ex.id==='SG-0071')return '<div data-no-translate><b>'+poolCopy('Triceps','Трицепс','Трицепс')+'</b><p>'+poolCopy('Assisting muscles include the anterior deltoid and pectoralis major.','Допомагають передня частина дельтоподібного та великий грудний м’яз.','Помогают передняя дельта и большая грудная мышца.')+'</p></div>';
 const weights=Object.entries(muscleWeights(ex)).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]);
 const names={chest:'Chest',back:'Back',shoulders:'Shoulders',arms:'Arms',legs:'Legs',glutes:'Glutes',core:'Core',calves:'Calves'};
 return '<ul class="target-muscles">'+weights.map(([name])=>'<li>'+esc(translateText(names[name]||name))+'</li>').join('')+'</ul>';
}
export function nextDose(we,ex,n){
 const d=we.drafts?.[n]||{};
 const timed=!!we.targetDurationSec;
 const qty=timed?formatTime(d.targetDurationSec??we.targetDurationSec):(d.reps||we.targetReps||'—');
 const side=ex.perSide?poolCopy(' per side',' на бік',' на сторону'):'';
 const weighted=usesWeightedEquipment(ex);
 if(timed&&!weighted)return qty+side;
 const kg=weighted?(d.weight??we.entryWeightKg??we.suggestedWeightKg):0;
 const weight=kg==null||kg===''?(ex.optionalExternalLoad?'0':'—'):unitOut(kg);
 const unit=imperialUnits()?'lb':poolCopy('kg','кг','кг');
 const scope=ex.equipmentRequired.includes('fixed_dumbbells')?poolCopy(' each',' за гантель',' на гантель'):ex.equipmentRequired.some(k=>['barbell','ez_curl_bar'].includes(k))?poolCopy(' total',' разом',' всего'):'';
 return qty+side+' × '+weight+' '+unit+scope;
}
function renderRestModal() {
  const r = state.session.rest,
    seq = flatSequence(state.session),
    next = seq[r.nextIndex ?? state.session.playerIndex];
  return `<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="rest-title"><div class="modal-card"><div class="section-title" id="rest-title">${r.nextIndex != null ? 'Rest between exercises' : 'Rest between sets'}</div><h3>${esc(exerciseDisplayName(next.ex))}${r.nextSet ? ' · Next set ' + r.nextSet + '/' + next.we.targetSets : ' · Next set 1/' + next.we.targetSets}</h3><p class="load-summary next-dose" data-no-translate>${next.we.targetDurationSec?poolCopy("Work time","Час виконання","Время работы")+" · ":""}${esc(nextDose(next.we,next.ex,r.nextSet||1))}</p>${exerciseInfoHTML(next.ex)}<div class="porthole"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="pgrad"><stop offset="0%" stop-color="#3AAFD9"/><stop offset="100%" stop-color="#2DD4BF"/></linearGradient></defs><circle class="porthole-ring-bg" cx="100" cy="100" r="88"/><circle id="rest-ring" class="porthole-ring" cx="100" cy="100" r="88" stroke-dasharray="${2 * Math.PI * 88}" style="stroke-dashoffset:${2 * Math.PI * 88 * (1 - remaining(r) / Math.max(1, r.total * 1000))}"/></svg><div class="porthole-center"><div class="porthole-time mono" id="rest-time">${formatTime(Math.ceil(remaining(r) / 1000))}</div><div class="porthole-label">remaining</div></div></div><p class="small">${r.running ? 'Resting' : 'Rest paused'}</p><div class="btn-row rest-controls"><button class="btn btn-secondary btn-sm" data-rest="minus" aria-label="Shorten rest by 10 seconds">−10s</button><button class="btn btn-secondary btn-sm" data-rest="pause" aria-label="${r.running ? 'Pause rest' : 'Resume rest'}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">${r.running ? '<path fill="currentColor" d="M6 4h4v16H6zm8 0h4v16h-4z"/>' : '<path fill="currentColor" d="M7 3v18l15-9z"/>'}</svg></button><button class="btn btn-secondary btn-sm" data-rest="plus" aria-label="Extend rest by 10 seconds">+10s</button></div><button class="btn btn-primary" style="margin-top:12px" data-rest="skip">Skip rest</button><div class="btn-row rest-actions"><button class="btn btn-secondary" data-action="replace-exercise" aria-label="${r.nextIndex != null ? 'Replace next exercise' : 'Replace Exercise'}" title="${r.nextIndex != null ? 'Replace next exercise' : 'Replace Exercise'}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M17 2l5 5-5 5V8H7V6h10zM7 12v4h10v2H7v4l-5-5z"/></svg></button><button class="btn btn-ghost" data-action="exit-player" aria-label="Save and leave workout" title="Save and leave workout"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M3 3h10v2H5v14h8v2H3zm13 4 5 5-5 5-1.4-1.4 2.6-2.6H9v-2h8.2l-2.6-2.6z"/></svg></button></div></div></div>`;
}
function handleV6Action(a, el, n) {
  const actions = {
    'adjust-target': () => adjustSetTarget(n, Number(el.dataset.delta)),
    'library-close': () => { const d=libraryState(libraryMode()); if(d?.selectedId){d.selectedId=null;d.error='';render();} else if(libraryMode()==='replace')closeReplacement();else closeAddExercise(); },
    'add-exercise': () => openAddExercise(),
    'edit-manual': () => openAddExercise(true),
    'remove-manual': () => {
      const s = state.session,
        w = currentPlayerItem().we;
      if (!manualEditable(w) || s.replacements.some(e => e.originalInstanceId === w.instanceId)) return;
      const index = s.playerIndex;
      pauseWork();
      s.activeTimer = null;
      s.rest = null;
      for (const b of Object.keys(s.blocks)) s.blocks[b] = s.blocks[b].filter(x => x !== w);
      s.playerIndex = Math.max(0, Math.min(index, flatSequence(s).length - 1));
      refreshPrediction(s);
      persistAll();
      render();
    },
    'add-close': closeAddExercise,
    'add-search': () => {
      state.addDialog.search = document.getElementById('add-search').value.slice(0, 100);
      render();
    },
    'add-select': () => {
      const o = manualOptions().find(x => x.ex.id === el.dataset.exercise);
      if (!o) return;
      const d = state.addDialog,
        w = makeExtraPlan(o.ex, state.session, 1);
      d.exerciseId = o.ex.id;
      d.reps = String(w.targetReps || 10);
      d.seconds = w.targetDurationSec ? formatTime(w.targetDurationSec) : '0:30';
      d.weight = w.suggestedWeightKg != null ? String(w.suggestedWeightKg) : '';
      render();
    },
    'add-back': () => {
      state.addDialog.exerciseId = null;
      render();
    },
    'add-confirm': appendManual,
    'edit-profile': () => {
      state.profileEdit = true;
      render();
    },
    'cancel-profile': () => {
      state.profileEdit = false;
      render();
    },
    'save-profile': saveProfile,
    'save-ez': saveEZ
  };
  if (!actions[a]) return false;
  actions[a]();
  return true;
}
function bindV6Inputs() {
 document.querySelectorAll('[data-info-close]').forEach(el=>el.addEventListener('click',()=>{const detail=el.closest('details');detail.open=false;detail.querySelector('summary')?.focus();}));
 document.querySelectorAll('details.exercise-info').forEach(el=>{el.addEventListener('toggle',()=>{if(el.open){for(const other of document.querySelectorAll('details.exercise-info'))if(other!==el)other.open=false;el.querySelector('[data-info-close]')?.focus({preventScroll:true});}});el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();el.open=false;el.querySelector('summary')?.focus({preventScroll:true});}else if(e.key==='Tab'&&el.open){const nodes=[...el.querySelectorAll('.exercise-info-panel button,.exercise-info-panel a[href]')],first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});});
  document.querySelectorAll('[data-add-field]').forEach(el => el.addEventListener('input', () => {
    state.addDialog[el.dataset.addField] = el.value;
  }));
  document.querySelectorAll('[data-add-setup]').forEach(el => el.addEventListener('change', () => {
    state.addDialog.setup[el.dataset.addSetup] = el.checked;
  }));
  document.querySelectorAll('[data-zone-setup]').forEach(el => el.addEventListener('change', () => {
    if (storageConflict) return;
    const {
        zone,
        zoneSetup: key,
        where
      } = el.dataset,
      g = activeGymProfile();
    g.verifiedSetup ||= {};
    g.verifiedSetup[zone] ||= {};
    if(zone==='deck'&&state.checkinDraft.setupCheckedDay?.deck!==new Date().toDateString()){
      for(const field of ['deckSurface','motionStable','jumpClearance','operationalClear','motionControlled']){
        for(const setup of [g.verifiedSetup.deck,state.checkinDraft.setupByZone?.deck,state.checkinDraft.setup])if(setup?.[field]===true)delete setup[field];
      }
    }
    g.verifiedSetup[zone][key] = el.checked;
    {
      state.checkinDraft.setupCheckedDay ||= {};
      state.checkinDraft.setupCheckedDay[zone] = new Date().toDateString();
      state.checkinDraft.setupByZone ||= {};
      state.checkinDraft.setupByZone[zone] ||= {};
      state.checkinDraft.setupByZone[zone][key] = el.checked;
    }
    if (state.session?.dailyCheckIn.zone === zone) {
      state.session.replacementConstraints ||= {};
      const c = replacementConstraints(state.session);
      state.session.replacementConstraints[zone] = {
        ...c,
        setup: {
          ...resolvedSetup(state.session),
          [key]: el.checked
        },
        setupContext:{zone,seaState:state.session.dailyCheckIn.seaState,day:new Date().toDateString()}
      };
    }
    persistAll();
  }));
}
function exerciseDisplayName(ex){
 if(locale()!=='en')return localizedInstruction(ex.id,null)?.name||ex.name;
 if(['SG-0234','SG-0235','ex_treadmill_walk'].includes(ex.id))return 'Treadmill Walk';
 if(ex.equipmentRequired.includes('fixed_dumbbells')&&!/dumbbell/i.test(ex.name))return 'Dumbbell '+ex.name;
 if(ex.equipmentRequired.includes('barbell')&&!/barbell/i.test(ex.name))return 'Barbell '+ex.name;
 return ex.name;
}
function loadSummary(we,ex){
 if(ex.optionalExternalLoad)return (we.entryWeightKg??we.suggestedWeightKg??0)>0?(we.entryWeightKg??we.suggestedWeightKg)+' kg additional TOTAL':'Bodyweight';
 if(!usesWeightedEquipment(ex))return '';
 const kg=we.suggestedWeightKg;
 const kind=ex.equipmentRequired.includes('fixed_dumbbells')?'Dumbbells':ex.equipmentRequired.some(q=>['barbell','ez_curl_bar'].includes(q))?'Barbell':'Machine';
 const scope=kind==='Dumbbells'?'per dumbbell':kind==='Barbell'?'total, including bar':'stack setting';
 return `${kind} · ${kg!=null?kg+' kg '+scope:'enter the actual measured load'}`;
}
function libraryVariants(mode,id){const ex=findExercise(id);return ex?libraryCandidates(mode).filter(x=>x.ex.name.trim().toLowerCase()===ex.name.trim().toLowerCase()):[];}
function exerciseClock(we,ex){
 if(!needsWork(we)||ex.id==='SG-0005'||!(we.targetDurationSec||ex.tempoPhases))return '';
 const n=currentSet(we),d=rowDraft(we,n),timer=d.timer,timed=!!we.targetDurationSec;
 return `<div class="set-clock-controls">
 ${timed?`<div class="work-clock">${poolCopy('Set','Підхід','Подход')} ${n}/${we.targetSets}<span hidden class="mono" data-work-clock="${n}">${d.stoppedAtZero?'00:00':timer?timerDisplay(timer):formatTime(d.targetDurationSec??we.targetDurationSec)}</span></div>`:''}
 ${timed?`<button class="btn btn-secondary" data-action="adjust-target" data-delta="-5" data-n="${n}" aria-label="Reduce target by five seconds">−5s</button>`:`<span class="tempo-clock mono" data-timer-value="${n}">${timer?timerDisplay(timer):formatTime(we.targetReps*ex.tempoPhases.reduce((a,p)=>a+p.seconds,0))}</span>`}
 <button class="btn btn-secondary" data-action="${timed&&ex.perSide&&timer?.stage==='ready'&&timer.side===0?'timer-next-side':'timer-toggle'}" data-n="${n}">${timed&&ex.perSide&&timer?.stage==='ready'&&timer.side===0?'Next side':`<span class="sr-only">${timer?.running?'Pause':timer?.stage==='ready'?'Repeat timer':timer?'Resume':'Start'}</span><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="${timer?.running?'M6 4h4v16H6zm8 0h4v16h-4z':'M7 4v16l13-8z'}"/></svg>`}</button>
 ${timed?`<button class="btn btn-secondary" data-action="adjust-target" data-delta="5" data-n="${n}" aria-label="Add five seconds to target">+5s</button>`:''}
 ${timer?.stage==='ready'&&!ex.perSide&&!d.actualTimeEdited&&ex.equipmentRequired.includes('stationary_bike')?`<button class="btn btn-secondary" data-action="confirm-overrun" data-n="${n}">${poolCopy('I pedalled until now','Крутив педалі до цієї миті','Крутил педали до этого момента')}</button>`:''}
 <div class="timer-label" data-timer-label="${n}">${esc(translateText(timerText(timer,ex)))}</div></div>`;
}

function renderSet(we, ex, n) {
 hydrateLoggedDraft(we,n);
 const d=rowDraft(we,n),log=we.actualSets.find(x=>x.setNumber===n),timed=!!we.targetDurationSec,timer=d.timer;
 const current=currentSet(we)===n&&!we.skipped,target=d.targetDurationSec??we.targetDurationSec;
 const scope=log?(log.perSide??['reps_per_side','both_sides_total_seconds'].includes(log.countScope)):ex.perSide;
 const weight=usesWeightedEquipment(ex),extras=visibleExtras(ex).filter(f=>f.key!=='speedKmh'&&f.key!=='speed');
 const timeValue=log?(d.timeText??formatTime(Number(d.seconds)||0)):(d.stoppedAtZero?'00:00':current&&timer?timerDisplay(timer):formatTime(target));
 const trash='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 return `<section id="set-${esc(we.instanceId)}-${n}" aria-label="Set ${n}" class="set-row ${timed&&extras.length?'cardio-set':''} ${log?'done logged-set':''} ${current?'current':''}" data-set="${n}" ${current?'aria-current="step"':''}>
 <div class="set-row-head" tabindex="-1"><span class="set-row-number" aria-label="${log?'Recorded set':'Set'} ${n}">${log?'✓':n}</span><span class="sr-only">${current?'Current set ':''}${n}/${we.targetSets}</span>${log?'<span class="sr-only" id="logged-summary-'+n+'">'+esc(log.actualDurationSec!=null?formatTime(log.actualDurationSec):log.actualReps+' reps')+'</span>':''}</div>
 <div class="set-row-fields ${!weight&&!extras.length?'single-field':''}">
 ${timed?`<div class="num-field"><label for="${log?'actual':'target'}-${n}">${scope?(log?'Time · both sides':'Time per side'):'Time'} (MM:SS)</label><input id="${log?'actual':'target'}-${n}" class="${log?'':'timer-target-input timer-value mono'}" type="text" inputmode="text" autocomplete="off" pattern="[0-9]{1,3}:[0-5][0-9]" ${log?'data-actual-time="'+n+'"':'data-target-time="'+n+'"'+(current?' data-timer-value="'+n+'"':'')} value="${esc(timeValue.padStart(5,'0'))}"></div>`:`<div class="num-field"><label for="actual-${n}">Reps${scope?' per side':' total'}</label><input id="actual-${n}" type="number" inputmode="numeric" min="1" step="1" data-draft="reps" data-n="${n}" value="${esc(d.reps)}"></div>`}
 ${weight?`<div class="num-field"><label for="weight-${n}">Weight (${state.profile.units})${ex.equipmentRequired.includes('fixed_dumbbells')?' / dumbbell':ex.optionalExternalLoad?' additional':(ex.equipmentRequired.some(q=>['barbell','ez_curl_bar'].includes(q))||ex.catalog?.loadKind==='total')?' TOTAL':' stack'}</label><input id="weight-${n}" type="number" inputmode="decimal" min="0" step="any" data-draft="weight" data-n="${n}" value="${esc(unitOut(d.weight===''&&ex.optionalExternalLoad?'0':d.weight))}"></div>`:''}
 ${extras.map(f=>`<div class="num-field"><label for="extra-${n}-${f.key}">${f.label}</label><input id="extra-${n}-${f.key}" type="number" min="0" step="${f.step}" data-extra="${f.key}" data-n="${n}" value="${esc(unitOut(d.extras?.[f.key]??f.default??'',f.key==='distanceKm'?'distance':f.key==='speedKmh'?'speed':'none'))}"></div>`).join('')}
 ${log?`<span class="edit-status sr-only" id="edit-status-${n}" role="status"></span>`:''}</div>
 <button class="set-delete" data-action="${log?'delete-logged-set':'remove-set'}" data-n="${n}" aria-label="Remove set" title="Remove set" ${!log&&we.targetSets<=1?'disabled':''}>${trash}</button>
</section>`;
}

function instructionHTML(ex){
 if(ex.id==='SG-0244')return '<div data-no-translate>'+poolCopy(
 '<ol><li>Stand with feet shoulder-width apart. Keep both heels down.</li><li>Sit back into a squat. Let your torso lean slightly forward without rounding your back.</li><li>Stand up and reach both hands forward at shoulder height. With enough headroom you may reach overhead. Lower your arms.</li></ol>One squat and reach counts as one rep in total. Do not alternate sides.',
 '<ol><li>Стопи на ширині плечей, п’яти на підлозі.</li><li>Відведи таз назад і присядь. Легко нахили корпус уперед, тримай спину рівно.</li><li>Встань і витягни обидві руки вперед до рівня плечей. Якщо стеля висока, можна підняти їх над головою. Опусти руки.</li></ol>Один присід і рух обома руками — один повтор загалом.',
 '<ol><li>Стопы на ширине плеч, пятки на полу.</li><li>Отведи таз назад и присядь. Можно слегка наклонить корпус вперёд, сохраняя спину прямой.</li><li>Встань и вытяни обе руки вперёд до уровня плеч. Если высота позволяет, можно поднять их над головой. Опусти руки.</li></ol>Один присед с движением обеих рук — один повтор всего. Чередовать стороны не нужно.')+'</div>';
 const content=localizedInstruction(ex.id,instructionContent(ex));if(!content)return `<p class="instruction" lang="en">${esc(ex.technique)}</p>`;
 const easier=ex.id==='SG-0071'?'<p>'+poolCopy('For an easier dip, bend your knees and bring your feet closer to your hips.','Щоб полегшити вправу, зігніть коліна й поставте стопи ближче до таза.','Чтобы было легче, согните колени и поставьте стопы ближе к тазу.')+'</p>':'';
 const beginner=state.profile?.fitnessLevel==='beginner';
 return `<section class="exercise-instructions" lang="${localizedInstruction(ex.id,null)?esc(locale()):'en'}" data-no-translate>${beginner?easier:''}<ol>${[...new Set([content.setup,...content.steps,...content.cues].filter(Boolean))].map(x=>'<li>'+esc(x)+'</li>').join('')}</ol>${beginner?'':easier}<p class="counting-note">${esc(translateText(ex.continuousWarmup?'Use the displayed total time; no repetition count is required.':ex.perSide?(ex.defaultDurationSec?'Complete the displayed time on each side; use Next side before logging both sides.':'Complete the displayed repetitions on each side. One movement on one side counts once for that side.'):ex.defaultDurationSec?'Use the displayed total time; no repetition count is required.':content.counting))}</p><p class="instruction">${esc(content.breathing)}</p></section>`;
}
function languageControl(){const tester=state.profile?`<label class="server-export-setting"><input type="checkbox" id="enable-server-export" ${load('seagym_server_export_enabled',false)?'checked':''}> Enable tester server export</label>`:'';return `${tester}<div class="language-control"><label data-no-translate for="ui-language">Language</label><select id="ui-language">${availableLanguages().map(p=>'<option value="'+esc(p.code)+'" '+(locale()===p.code?'selected':'')+'>'+esc(p.nativeName)+'</option>').join('')}</select></div>`;}

function bindLanguage(){
 document.getElementById('enable-server-export')?.addEventListener('change',event=>{try{localStorage.setItem('seagym_server_export_enabled',JSON.stringify(event.target.checked));render();}catch{event.target.checked=!event.target.checked;}});
 document.getElementById('pool-footing')?.addEventListener('change',event=>{activeGymProfile().poolStandingFooting=event.target.checked;persistAll();});
 document.getElementById('library-target')?.addEventListener('input',event=>{const ex=findExercise(libraryState(libraryMode())?.selectedId);if(ex?.defaultDurationSec&&event.target.value==='')event.target.value='00:00';});
 document.querySelector('[data-history-more]')?.addEventListener('click',()=>{historyLimit+=5;render();});
 document.getElementById('ui-language')?.addEventListener('change',e=>{setLocale(e.target.value);render();});
 document.querySelectorAll('[data-target-time]').forEach(el=>{
  const commit=()=>{if(el.dataset.committedTime===el.value)return;const seconds=parseActualTime(el.value);if(setTimerValue(Number(el.dataset.targetTime),seconds,false)){el.value=formatTime(seconds).padStart(5,'0');el.dataset.committedTime=el.value;const readout=document.querySelector(`[data-work-clock="${el.dataset.targetTime}"]`);if(readout)readout.textContent=el.value;el.removeAttribute?.('aria-invalid');}else el.setAttribute?.('aria-invalid','true');};
  el.addEventListener('focus',()=>{delete el.dataset.committedTime;el.dataset.editing='true';});
  el.addEventListener('input',()=>{if(el.value==='')el.value='00:00';});
  el.addEventListener('change',commit);
  el.addEventListener('blur',()=>{commit();delete el.dataset.editing;});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'){commit();el.blur?.();}});
 });
}


function renderLibrary(mode) {
  const s = state.session,
    d = libraryState(mode),
    rows = libraryVisible(mode),
    option = d.selectedId ? libraryCandidates(mode).find(x => x.ex.id === d.selectedId) : null,
    ex = option?.ex,
    selected = !!d.selectedId,
    source = mode === 'replace' ? replacementTarget(d) : null,
    c = libraryContext(mode),
    eq = [...new Set([...EQUIPMENT_LIST.map(([id])=>id),...zoneEquipment(replacementGym(s),c.zone)])],
    groups = [...new Set(libraryCandidates(mode).flatMap(x => Object.keys(muscleWeights(x.ex))))].filter(k=>!['cardio','recovery','mobility'].includes(k));
  return `<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="library-title"><div class="modal-card replacement-sheet exercise-library"><div class="inv-modal-head"><h2 id="library-title">${mode === 'replace' ? 'Replace' : 'Add'} Exercise</h2><button class="icon-btn" data-action="library-close" aria-label="Close exercise library">✕</button></div>${source ? '<p class="small">' + esc(source.ex.name) + ' · ' + source.we.actualSets.length + ' logged · ' + (source.we.targetSets - source.we.actualSets.length) + ' remaining</p>' : ''}${d.error ? '<p class="notice error" role="alert">' + esc(d.error) + '</p>' : ''}${selected ? ex ? `<h3>${esc(exerciseDisplayName(ex))}</h3>${libraryVariants(mode,ex.id).length>1?`<label for="library-variant">Equipment / support</label><select id="library-variant">${libraryVariants(mode,ex.id).map(x=>`<option value="${x.ex.id}" ${x.ex.id===ex.id?'selected':''}>${x.ex.equipmentRequired.map(equipmentName).map(esc).join(' · ')}</option>`).join('')}</select>`:''}${mode==='add'?additionPositionHTML(d):''}${source && (!option.similarity || option.similarity.points < 65) ? '<p class="small">Different training purpose from ' + esc(source.ex.name) + '.</p>' : ''}${exerciseInfoHTML(ex)}${option.hard.some(text=>/equipment|weights|weight|machine/i.test(text))?'<button class="btn btn-secondary btn-sm" data-action="library-equipment">Edit saved equipment</button>':''}${option.cautions?.length ? '<p class="safety-note">' + esc(option.cautions.join(' · ')) + '</p>' : ''}<p class="small">${esc(ex.breathing)} · ${ex.equipmentRequired.map(equipmentName).map(esc).join(' · ')}</p><div class="manual-fields"><div><label for="library-sets">Sets</label><input id="library-sets" type="number" min="1" max="20" inputmode="numeric" data-library-field="sets" value="${esc(d.sets)}" ${mode === 'replace' ? 'readonly aria-describedby="remaining-note"' : ''}>${mode === 'replace' ? '<p id="remaining-note" class="small">Remaining prescribed sets. Use Add Set afterward for extra work.</p>' : ''}</div><div><label for="library-target">${ex.defaultDurationSec ? 'Target time (MM:SS)' : 'Reps ' + (ex.perSide ? 'per side' : 'total')}</label><input id="library-target" type="${ex.defaultDurationSec ? 'text' : 'number'}" ${ex.defaultDurationSec ? 'inputmode="text" placeholder="00:30" pattern="[0-9]{1,3}:[0-5][0-9]"' : 'min="1" max="1000" inputmode="numeric"'} data-library-field="${ex.defaultDurationSec ? 'seconds' : 'reps'}" value="${esc(ex.defaultDurationSec ? String(d.seconds).padStart(5,'0') : d.reps)}"></div>${usesWeightedEquipment(ex) ? `<div><label for="library-weight">kg ${ex.equipmentRequired.includes('fixed_dumbbells') ? 'per dumbbell' : (ex.equipmentRequired.some(q => ['barbell', 'ez_curl_bar'].includes(q))||ex.catalog?.loadKind==='total') ? 'total' : 'stack'}</label><input id="library-weight" type="number" inputmode="decimal" min="0" max="2000" data-library-field="weight" value="${esc(unitOut(d.weight))}"></div>` : ''}</div><button class="btn btn-primary" data-action="library-use" ${option.hard.length?'disabled':''}>${d.editInstanceId ? 'Save changes' : mode === 'replace' ? 'Use replacement' : additionLabel(d)}</button><button class="btn btn-ghost" data-action="library-back">Back to exercises</button>` : '<p class="notice">This exercise is no longer available under current conditions.</p><button class="btn btn-ghost" data-action="library-back">Back to exercises</button>' : `<div class="library-search"><label for="library-search">Search all exercises</label><div class="library-search-row"><input id="library-search" type="search" maxlength="100" placeholder="Name or exercise ID" value="${esc(d.search || '')}"><button class="btn btn-secondary btn-sm" data-action="library-search">Search</button></div></div><div class="library-tabs" role="tablist" aria-label="Browse exercises">${['best', 'muscles', 'equipment'].map(tab => `<button id="library-tab-${tab}" tabindex="${d.libraryTab===tab?0:-1}" class="chip ${d.libraryTab === tab ? 'active' : ''}" data-action="library-tab" data-tab="${tab}" role="tab" aria-selected="${d.libraryTab === tab}">${{
    best: 'Best',
    muscles: 'Muscles',
    equipment: 'Gear'
  }[tab]}</button>`).join('')}</div>${d.libraryTab === 'muscles' || d.libraryTab === 'equipment' ? `<div class="library-filters"><label for="library-filter-select">${d.libraryTab==='muscles'?'Muscles':'Gear'}</label><select id="library-filter-select"><option value="">All</option>${(d.libraryTab==='muscles'?groups.map(k=>[k,k.replaceAll('_',' ')]):eq.map(k=>[k,equipmentName(k)])).map(([key,name])=>`<option value="${esc(key)}" ${d.libraryFilter===key?'selected':''}>${esc(name)}</option>`).join('')}</select></div>` : ''}<div class="library-results">${rows.slice(0, d.showAll ? rows.length : d.libraryTab === 'best' && !d.search ? 6 : 20).map(({
    ex,
    hard,
    missingEquipment
  }) => `<button class="library-exercise-row" data-action="library-select" data-exercise="${ex.id}"><span><b>${esc(exerciseDisplayName(ex))}</b><span class="small">${ex.equipmentRequired.map(equipmentName).map(esc).join(' · ')}${missingEquipment?.length ? ' · Not enabled in this zone' : ''}${hard?.length ? ' · Check suitability' : ''}</span></span><span class="library-chevron" aria-hidden="true">›</span></button>`).join('') || '<p class="notice">No available exercises match. Check your search or rest.</p>'}${rows.length > (d.libraryTab === 'best' && !d.search ? 6 : 20) && !d.showAll ? '<button class="btn btn-ghost" data-action="library-more">Show more exercises</button>' : ''}</div>${mode === 'replace' ? '<div class="replacement-footer"><button class="btn btn-ghost btn-sm" data-action="replacement-close">Cancel</button><button class="btn btn-secondary btn-sm" data-action="replacement-rest">Rest 60s</button><button class="btn btn-ghost btn-sm" data-action="replacement-skip">Skip Exercise</button></div>' : ''}`}</div></div>`;
}
function additionLabel(d){if(d.position==='here'||!d.position)return 'Add here';if(d.position==='end')return 'Add at end';const rows=flatSequence(state.session),target=rows.find(x=>x.we.instanceId===d.afterInstanceId);return target?'Add after '+target.ex.name:'Add here';}
function additionPositionHTML(d){const rows=flatSequence(state.session),anchor=rows.find(x=>x.we.instanceId===(d.hereBeforeInstanceId||d.hereAfterInstanceId)),hereText=d.hereAfterInstanceId?'Add here · after '+(anchor?.ex.name||'current exercise'):anchor?'Add here · before '+anchor.ex.name:'Add here',value=d.position||'here';return `<label for="addition-position">Place in workout</label><select id="addition-position"><option value="here" ${value==='here'?'selected':''}>${esc(hereText)}</option>${rows.slice(0,-1).map(x=>`<option value="after:${esc(x.we.instanceId)}" ${value==='after:'+x.we.instanceId?'selected':''}>After ${esc(x.ex.name)}</option>`).join('')}<option value="end" ${value==='end'?'selected':''}>At end</option></select>`;}
function renderAddExercise() {
  return renderLibrary('add');
}
function renderReplacementSheet() {
  return renderLibrary('replace');
}
function bindV7Inputs() {
 document.getElementById('library-filter-select')?.addEventListener('change',event=>{const d=libraryState(libraryMode());d.libraryFilter=event.target.value;d.showAll=false;render();});
 document.getElementById('library-variant')?.addEventListener('change',event=>{const mode=libraryMode();if(libraryVariants(mode,libraryState(mode).selectedId).some(x=>x.ex.id===event.target.value))selectLibraryExercise(mode,event.target.value);});
 document.querySelectorAll('[data-action="library-tab"]').forEach(tab=>tab.addEventListener('keydown',event=>{
  const tabs=['best','muscles','equipment'],index=tabs.indexOf(tab.dataset.tab);
  const next=event.key==='Home'?0:event.key==='End'?2:['ArrowRight','ArrowDown'].includes(event.key)?(index+1)%3:['ArrowLeft','ArrowUp'].includes(event.key)?(index+2)%3:null;
  if(next===null)return;event.preventDefault();handleV7Action('library-tab',{dataset:{tab:tabs[next]}});document.getElementById('library-tab-'+tabs[next])?.focus?.({preventScroll:true});
 }));
 document.getElementById('addition-position')?.addEventListener('change',e=>{const d=state.addDialog;if(!d)return;delete d.beforeInstanceId;delete d.afterInstanceId;const value=e.target.value,[side,...parts]=value.split(':');const id=parts.join(':');d.position=side==='after'?'after:'+id:value;d.atEnd=value==='end';if(value==='here'){d.beforeInstanceId=d.hereBeforeInstanceId;d.afterInstanceId=d.hereAfterInstanceId;}else if(side==='after')d.afterInstanceId=id;else if(value==='end')d.afterInstanceId=flatSequence(state.session).at(-1)?.we.instanceId;render();});
  document.querySelectorAll('[data-library-field]').forEach(el => el.addEventListener('input', () => {
    libraryState(libraryMode())[el.dataset.libraryField] = el.dataset.libraryField==='weight'?String(unitIn(el.value)):el.value;
  }));
  document.getElementById('library-search')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      libraryState(libraryMode()).search = e.target.value;
      render();
    }
  });
}
function handleV7Action(a, el) {
  if (a === 'library-sea' || a === 'library-recheck') {
    const s = state.session,
      z = s.dailyCheckIn.zone,
      d = libraryState(libraryMode()),
      old = s.dailyCheckIn.seaState;
    s.replacementConstraints ||= {};
    const prior = replacementConstraints(s, z),
      setup = {
        ...resolvedSetup(s, z)
      };
    if (a === 'library-sea') {
      if (!Object.hasOwn(LABELS.seaState, el.dataset.sea)) return true;
      s.dailyCheckIn.seaState = el.dataset.sea;
      d.seaState = el.dataset.sea;
      if (old !== d.seaState) {
        setup.motionStable = false;
        setup.motionControlled = false;
        if (z === 'deck') setup.deckSurface = false;
      }
    } else for (const k of Object.keys(setup)) setup[k] = false;
    s.replacementConstraints[z] = {
      ...prior,
      setup,
      setupContext: {
        zone: z,
        seaState: s.dailyCheckIn.seaState,
        day: new Date().toDateString()
      }
    };
    d.setup = {
      ...setup
    };
    d.selectedId = null;
    persistAll();
    render();
    return true;
  }
  return function (a, el) {
    if (a === 'order-earlier' || a === 'order-later') {
      reorderCurrent(a === 'order-earlier' ? -1 : 1);
      return true;
    }
    if (!a.startsWith('library-')) return false;
    const mode = libraryMode(),
      d = libraryState(mode);
    if (!d) return true;
    if (a === 'library-close') {
      if(d.selectedId){d.selectedId=null;d.error='';render();}
      else if (mode === 'replace') closeReplacement();else closeAddExercise();
      return true;
    }
    if(a==='library-equipment'){const zone=state.session.dailyCheckIn.zone;state.activeGymId=state.session.gymProfileSnapshot.id;if(mode==='replace')closeReplacement();else closeAddExercise();state.inventoryZone=zone;go('gymProfile');return true;}
    if (a === 'library-context') { d.libraryTab='muscles'; d.libraryFilter=libraryMuscleContext(mode)||''; d.search=''; d.showAll=false; } else if (a === 'library-tab') {
      d.search = document.getElementById('library-search')?.value || d.search || '';
      d.libraryTab = el.dataset.tab;
      d.libraryFilter = d.libraryTab === 'muscles' ? libraryMuscleContext(mode) || '' : '';
      d.showAll = false;
    } else if (a === 'library-filter') d.libraryFilter = el.dataset.filter;else if (a === 'library-search') {
      d.search = document.getElementById('library-search').value;
      d.showAll = false;
    } else if (a === 'library-more') d.showAll = true;else if (a === 'library-back') {
      d.selectedId = null;
      d.exerciseId = null;
      d.error = '';
    } else if (a === 'library-select') {
      selectLibraryExercise(mode, el.dataset.exercise);
      return true;
    } else if (a === 'library-use') {
      useLibrarySelection();
      return true;
    }
    render();
    return true;
  }(a, el);
}

function bindData() {
  document.querySelector('[data-action="export-json"]')?.addEventListener('click', exportJSON);
  document.querySelector('[data-action="import-json"]')?.addEventListener('click', () => document.getElementById('import-file').click());
  document.getElementById('import-file')?.addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('JSON file is larger than 5 MB.');
      const raw = JSON.parse(await file.text());
      const data = validateImport(raw);
      const reviewedHead = localStorage.getItem(CURRENT_KEY);
      if (!confirm(translateText(importReviewText(data)))) return;
      importBackup(raw, data, reviewedHead);
      settleTimers();
      render();
    } catch (error) {
      state.notice = 'Import failed: ' + error.message;
      render();
    }
  });
}
function environmentNote(c) {
  return c.zone === 'deck' ? '<p class="small">Deck at sea: clear authorized route, dry footing and stable motion. Stop if conditions change. Use ship stairs and rails only when available; use only available, suitable equipment.</p>' : c.zone === 'cabin' ? '<p class="small">Cabin/Bridge: limited space and neighbours. Quiet, low-impact movements come first.</p>' : '';
}
export function canExtendWalk(s){
 return !!s&&!s.endedAt&&!s.rest&&!s.activeTimer&&s.dailyCheckIn.zone==='deck'&&s.profileSnapshot.goal==='weight_loss'&&
   !s.dailyCheckIn.painToday&&!healthRestrictionPresent(s)&&s.recovery?.level==='standard'&&
   s.clock.runningSince!=null&&s.durationMode!=='strict'&&sessionSeconds(s)+300<=s.durationTargetMin*60&&
   flatSequence(s).every(x=>!needsWork(x.we))&&flatSequence(s).some(x=>x.we.actualSets.some(a=>a.completed))&&
   exerciseAllowed(findExercise('deck_walk'),s.gymProfileSnapshot,s.dailyCheckIn)&&
   !s.finished&&flatSequence(s).length<300;
}
function renderWorkoutOverview(s){
 state.planOpen=true;
 return `<div class="session-bar"><div><span class="mono" id="session-time">${formatTime(sessionSeconds(s))}</span> · ${s.clock.runningSince==null?'Paused':'Session time'}<div class="small" id="plan-estimate">${planEstimateText(s)}</div></div><button class="btn btn-ghost btn-sm" data-action="pause-session">${s.clock.runningSince==null?'Resume':'Pause'}</button><button class="icon-btn" data-action="exit-player" aria-label="Save and leave workout">✕</button></div>${s.notice?'<div class="notice" role="status">'+esc(s.notice)+'</div>':''}${workoutPlanHTML(s)}${s.dailyCheckIn.zone==='pool'&&!s.activeTimer&&!s.rest&&poolSchedule(s).length>1?'<p class="small">'+poolCopy('Do not train alone.','Не тренуйтеся наодинці.','Не занимайтесь в одиночку.')+'</p>'+'<p class="small" data-no-translate>'+poolCopy('60 s to get ready. Blue — prepare or rest. Green — move. Yellow — last 5 s.','60 с на підготовку. Синій — підготовка або відпочинок. Зелений — рух. Жовтий — останні 5 с.','60 с на подготовку. Синий — подготовка или отдых. Зелёный — движение. Жёлтый — последние 5 с.')+'</p>'+poolButton('start',poolCopy('Start Pool Mode','Почати Pool Mode','Начать Pool Mode')):flatSequence(s).some(x=>needsWork(x.we))?'<button class="btn btn-primary" data-action="plan-return">Continue active exercise</button>':canExtendWalk(s)?'<button class="btn btn-secondary" data-action="extend-walk">'+poolCopy('+5 min walking','+5 хв ходьби','+5 мин ходьбы')+'</button>':''}<button class="btn btn-ghost" data-action="finish-session">Finish workout</button>`;
}
function workoutPlanHTML(s) {
 const rows=flatSequence(s);
 return `<details class="card workout-plan" ${state.planOpen||state.planEditing?'open':''}><summary>Workout Plan · ${rows.length} exercises</summary><p class="small">Drag a handle to reorder. Tap an exercise to open it.</p>${s.rest?'<div class="notice">Rest <span id="rest-plan-time">'+formatTime(Math.ceil(remaining(s.rest)/1000))+'</span><button class="btn btn-ghost btn-sm" data-action="plan-close">Back to rest</button></div>':''}<div class="plan-list">${rows.map(({we,ex},i)=>`<div class="plan-entry" data-plan-id="${esc(we.instanceId)}"><button class="drag-handle" aria-label="Drag ${esc(exerciseDisplayName(ex))} to reorder" data-drag-id="${esc(we.instanceId)}">⠿</button><button class="plan-open" data-action="plan-go" data-instance="${esc(we.instanceId)}"><b>${esc(exerciseDisplayName(ex))}</b><span>${we.targetSets} × ${we.targetDurationSec?formatTime(we.targetDurationSec):we.targetReps+' reps'}${ex.perSide?' / side':''}${we.suggestedWeightKg!=null?' · '+we.suggestedWeightKg+' kg':''}</span><small>${we.actualSets.length}/${we.targetSets} logged · ${statusOf(we)}</small></button>${needsWork(we)?`<div class="plan-inline-actions"><button class="btn btn-secondary btn-sm" data-action="plan-replace" data-instance="${esc(we.instanceId)}" ${!needsWork(we)?'disabled':''} aria-label="Replace exercise" title="Replace exercise"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M17 2l5 5-5 5V8H7V6h10zM7 12v4h10v2H7v4l-5-5z"/></svg></button><button class="btn btn-danger btn-sm" data-action="plan-remove" data-instance="${esc(we.instanceId)}" ${!needsWork(we)?'disabled':''} aria-label="Remove unlogged sets" title="Remove unlogged sets"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 6V4h10v2h4v2H3V6zm-2 4h14l-1 12H6z"/></svg></button></div>`:''}</div>`).join('')}</div><button class="btn btn-secondary" data-action="plan-add-end">＋ Add Exercise</button></details>`;
}
function bindPlanDrag(){
 document.querySelectorAll('[data-drag-id]').forEach(handle=>{
  let id=null,y=0;
  handle.addEventListener('pointerdown',e=>{if(e.button!=null&&e.button!==0)return;id=handle.dataset.dragId;y=e.clientY;handle.setPointerCapture?.(e.pointerId);handle.classList.add('dragging');});
  handle.addEventListener('pointermove',e=>{if(!id)return;e.preventDefault();y=e.clientY;const target=document.elementFromPoint?.(e.clientX,y)?.closest('[data-plan-id]');document.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));target?.classList.add('drop-target');});
  handle.addEventListener('pointerup',e=>{if(!id)return;const target=document.elementFromPoint?.(e.clientX,e.clientY)?.closest('[data-plan-id]');const moving=id;id=null;handle.classList.remove('dragging');document.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));if(target){const at=flatSequence(state.session).findIndex(x=>x.we.instanceId===target.dataset.planId);if(at>=0)editWorkoutPlan(moving,'move',at);}});
  handle.addEventListener('pointercancel',()=>{id=null;handle.classList.remove('dragging');document.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));});
 });
}
function handlePlanAction(a, el) {
  if (!a.startsWith('plan-')) return false;
  if(a==='plan-overview'){state.playerView='plan';state.planOpen=true;if(state.session?.rest)state.planEditing=true;render();return true;}
  if(a==='plan-add-end'){openAddExercise();if(state.addDialog){delete state.addDialog.beforeInstanceId;delete state.addDialog.afterInstanceId;state.addDialog.keepCurrentId=currentPlayerItem()?.we.instanceId;state.addDialog.atEnd=true;state.addDialog.position='end';render();}return true;}
  if(a==='plan-return'){const s=state.session;if(s){const id=s.activeTimer?flatSequence(s)[s.activeTimer.exerciseIndex]?.we.instanceId:s.rest?.nextIndex!=null?flatSequence(s)[s.rest.nextIndex]?.we.instanceId:state.planReturnId||currentPlayerItem()?.we.instanceId;const rows=flatSequence(s);const at=rows.findIndex(x=>x.we.instanceId===id);const target=at>=0&&needsWork(rows[at].we)?at:rows.findIndex(x=>needsWork(x.we));if(target>=0)s.playerIndex=target;state.playerView='exercise';state.planEditing=false;delete state.planReturnId;persistAll();render()}return true;}
  if (a === 'plan-edit' || a === 'plan-close') {
    state.planEditing = a === 'plan-edit';
    state.playerView=a==='plan-edit'?'plan':'exercise';
    state.planOpen = state.planEditing;
    render();
    return true;
  }
  const s = state.session,
    id = el.dataset.instance,
    item = flatSequence(s).find(x => x.we.instanceId === id);
  if (!item || s.endedAt || storageConflict) return true;
  state.planOpen = true;
  if (a === 'plan-remove') editWorkoutPlan(id, a.slice(5));else if (a === 'plan-go'){state.planReturnId||=currentPlayerItem()?.we.instanceId;s.playerIndex=flatSequence(s).findIndex(x=>x.we.instanceId===id);state.playerView='exercise';state.planOpen=false;state.planEditing=false;persistAll();render();}else if (a === 'plan-insert'||a==='plan-insert-after') {
    openAddExercise();
    if (state.addDialog) {
      if(a==='plan-insert-after'){state.addDialog.afterInstanceId=id;delete state.addDialog.beforeInstanceId}else{state.addDialog.beforeInstanceId=id;delete state.addDialog.afterInstanceId}
      state.addDialog.keepCurrentId = currentPlayerItem()?.we.instanceId;
      state.addDialog.hereBeforeInstanceId=state.addDialog.beforeInstanceId||null;
      state.addDialog.hereAfterInstanceId=state.addDialog.afterInstanceId||null;
      state.addDialog.position='here';state.addDialog.atEnd=false;
      render();
    }
  } else if (a === 'plan-replace' && needsWork(item.we)) {
    openReplacement(id);
    if (state.replacementDialog) {
      state.replacementDialog.instanceId = id;
      state.replacementDialog.selectedId = null;
      render();
    }
  }
  return true;
}
function renderProfileReadOnly() {
  const p = state.profile;
  return `<h2>Profile</h2>${languageControl()}${themeOptions()}<button class="btn btn-primary" data-action="edit-profile">Edit Profile</button><button class="btn btn-secondary btn-sm" data-action="sound-toggle">Sound countdown: ${soundEnabled ? 'ON 🔊' : 'OFF 🔇'}</button><div class="card">${['role', 'activityLevel', 'fitnessLevel', 'goal'].map(k => `<div class="list-row"><div class="lr-label">${esc({
    role: 'Role',
    activityLevel: 'Typical workday',
    fitnessLevel: 'Fitness',
    goal: 'Goal'
  }[k])}</div><div class="lr-value">${esc(k === 'role' && p.role === 'Other' && p.customRole ? p.customRole : LABELS[k][p[k]])}</div></div>`).join('')}<div class="list-row"><div class="lr-label">Preferred duration</div><div class="lr-value">${p.preferredDuration} min</div></div><div class="list-row"><div class="lr-label">Units</div><div class="lr-value">${p.units}</div></div></div><button class="btn btn-secondary" data-action="nav" data-route="gymProfile">Edit Equipment & Known Weights</button>${renderBodyMetrics()}${renderMuscleMap()}${dataControls()}<div class="section-title">Local storage</div><p class="small">${esc(storageContextText())} Data stays in this browser on this site. To move from a local HTML file or another device: Export JSON there, then Import JSON here. Keep using the same site address.</p><button class="btn btn-danger" data-action="reset-app">Reset All Data</button>`;
}

export { esc, formatTime, shortLabel, topbar, bottomNav, renderOnboarding, chip, bindOnboarding, go, render, choiceField, checkinCompactField, renderCheckin, renderGymProfile, renderPlayer, renderExerciseDetail, renderSummary, renderHistory, dataControls, EQUIPMENT_UI, _initializeUi45, INVENTORY_GROUPS, _initializeUi46, INVENTORY_PRESETS, _initializeUi47, serializePlateText, compactList, compactPlates, ensureWeightDraft, editorTitle, openInventoryEditor, closeInventoryEditor, toggleInventoryChoice, stepPlate, addCustomInventoryWeight, applyInventoryEditor, equipmentCard, renderInventoryEditor, equipmentName, retiredSetHTML, bindReplacementEvents, weightsDraft, captureWeights, saveWeights, bindEvents, durationFeedbackHTML, planEstimateText, storageRecoveryHTML, renderStorageConflict, lastResultHTML, offerUnknownWeight, confirmLoggedWeight, coreCoverageHTML, handleV5Action, bindV5Inputs, visibleExtras, loggedSummary, partialHTML, replacementAuditHTML, historyRows, ezInventoryHTML, saveEZ, renderProfile, saveProfile, renderRestModal, handleV6Action, bindV6Inputs, renderSet, renderLibrary, renderAddExercise, renderReplacementSheet, bindV7Inputs, handleV7Action, bindData, environmentNote, workoutPlanHTML, handlePlanAction, renderProfileReadOnly };

function performanceSettingsHTML(p){
 const v=p.performanceSettings||{adaptiveEnabled:true,watchEnabled:false,preset:'none',periods:[]};
 return `<details class="card"><summary>Performance &amp; watchkeeping (optional)</summary><label><input id="adaptive-enabled" type="checkbox" ${v.adaptiveEnabled?'checked':''}> Adaptive performance recommendations</label><label><input id="watch-enabled" type="checkbox" ${v.watchEnabled?'checked':''}> Use planned watch context</label><label for="watch-preset">Watch pattern</label><select id="watch-preset">${Object.keys(WATCH_PRESETS).map(k=>'<option value="'+k+'" '+(v.preset===k?'selected':'')+'>'+({none:'Not set',first:'00–04 / 12–16',second:'04–08 / 16–20',third:'08–12 / 20–24',day:'Day work',irregular:'Irregular / variable',custom:'Custom / split watches'}[k])+'</option>').join('')}</select><label for="watch-periods">Custom daily periods (HH:MM-HH:MM; ...)</label><input id="watch-periods" maxlength="250" value="${esc(formatWatchPeriods(v.periods))}" placeholder="22:00-02:00; 10:00-14:00"><p class="small">Planned watches are optional context, not proof of sleep or fatigue. Turning recommendations off preserves History.</p></details>`;
}
function readPerformanceSettings(){const v={adaptiveEnabled:!!document.getElementById('adaptive-enabled')?.checked,watchEnabled:!!document.getElementById('watch-enabled')?.checked,preset:document.getElementById('watch-preset')?.value||'none',periods:parseWatchPeriods(document.getElementById('watch-periods')?.value||'')};validateWatchProfile(v);return v;}
function performanceHistoryHTML(s){
 if(state.profile?.performanceSettings?.adaptiveEnabled===false)return '';
 const observations=Object.values(s.blocks).flat().flatMap(w=>w.actualSets.map(a=>a.performance).filter(Boolean));
 const ids=[...new Set(Object.values(s.blocks).flat().filter(w=>w.actualSets.length&&!w.targetDurationSec).map(w=>w.exerciseId))];
 const contextPatterns=s.profileSnapshot?.performanceSettings?.watchEnabled?ids.flatMap(id=>{const samples=performanceSamples(state.history.filter(h=>(h.endedAt||0)<=(s.endedAt||0)),id,{gymId:s.gymProfileSnapshot.id,now:s.endedAt});return [...watchTimingInsights(samples),...watchTimingInsights(samples,'clockWindow')];}).slice(0,3):[];
 const insights=ids.map(id=>({ex:findExercise(id),insight:exerciseTimingInsight(state.history.filter(h=>(h.endedAt||0)<=(s.endedAt||0)),id,{gymId:s.gymProfileSnapshot.id,now:s.endedAt})})).filter(x=>x.insight.status!=='insufficient');
 return `<details class="performance-history"><summary>Performance observations</summary><p class="small">${observations.length} set observations · rest-to-log intervals are estimates, including possible preparation or logging delay.</p>${insights.map(x=>'<p><b>'+esc(x.ex?.name||'Exercise')+'</b>: '+esc(x.insight.reason)+'</p>').join('')||'<p class="small">Not enough comparable timing evidence. Progression uses recorded repetitions and loads.</p>'}${contextPatterns.map(p=>'<p class="small">Comparable intervals differ around '+esc(p.context.replaceAll('_',' '))+'. This is an association with recorded clock/planned watch context, not a cause or fatigue measurement.</p>').join('')}${s.watchContext?.kind&&s.watchContext.kind!=='unknown'?'<p class="small">Planned watch context: '+esc(s.watchContext.kind.replaceAll('_',' '))+'. This is not a sleep or fatigue measurement.</p>':''}</details>`;
}

// Pool playback uses absolute deadlines. Only explicitly confirmed intervals become logs.
function poolCopy(en,uk,ru){return locale()==='uk'?uk:locale()==='ru'?ru:en;}
function poolRead(key){try{return localStorage.getItem('seagym_'+key)}catch{return null}}
function poolWrite(key,value){try{localStorage.setItem('seagym_'+key,value)}catch{}}
function themeOptions(){
 const current=poolRead('theme')||'system';
 return '<div class="chip-group theme-options">'+['system','light','dark'].map((v,i)=>'<button class="chip" aria-pressed="'+(v===current)+'" data-action="theme-'+v+'">'+poolCopy(['System','Light','Dark'][i],['Системна','Світла','Темна'][i],['Системная','Светлая','Тёмная'][i])+'</button>').join('')+'</div>';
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
 if(a.startsWith('theme-')){poolWrite('theme',a.slice(6));render();return true;}
 if(!a.startsWith('pool-'))return false;
 if(a==='pool-back'||a==='pool-agree'){
  state.poolIntro=false;
  if(a==='pool-agree'){poolWrite('pool_intro','1');startWorkout();}else render();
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
 persistAll();render();return true;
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
  interruptPool(s);persistAll();render();return;
 }
 if(Date.now()>=p.until){
  const step=p.steps[++p.at];
  if(step){p.until+=step.sec*1000;markPoolClock(s);syncTiming(s);}

  else pauseClock();
  persistAll();render();return;
 }
 savePoolCheckpoint(s);
 const left=poolLeft(p),clock=document.getElementById('pool-clock');
 if(left<=3&&clock&&clock.textContent!==String(left))countdownBeep(false);
 if(clock)clock.classList?.toggle?.('long',left>=60);if(clock)clock.textContent=left<60?String(left):formatTime(left).replace(/^0/,'');
 if(left<=5)document.getElementById('pool-display')?.classList?.add('soon');
}
export { poolTick, poolAction, poolSchedule };
