import { localizedInstruction } from '../core/i18n.js';
import { beginPerformanceWindow, interruptPerformanceWindow, performanceObservation } from './performance-observation.js';
import { translateText } from '../core/i18n.js';
/* SeaGym — sessions; native ES module. */
import { EQUIPMENT_LIST, EXERCISES, EXTRA_FIELDS, findExercise, replacementMeta } from '../exercises/index.js';
import { DEFAULT_PROFILE, ZONES, activeGymProfile, normalizeGym, resetDailyCheckin, state, uid } from '../core/index.js';
import { load, persistAll, storageConflict } from '../storage/index.js';
import { equipmentName, esc, formatTime, loggedSummary, offerUnknownWeight, partialHTML, render, visibleExtras } from '../ui/index.js';
import { assessExercise, exerciseRestPolicy, effectiveSetup, coreCovered, coreRepairOptions, createTimingContext, environmentPenalty, estimatedSeconds, exerciseAllowed, finalized, fromDisplay, generateWorkout, isAbdominal, localFatigue, makeExtraPlan, movementSimilarity, recoveryAssessment, refreshPrediction, replacementProblems, replacementTarget, ropeDose, suggestedLoad, timingForPlan, trainingAt, useHistoryTarget, usesWeightedEquipment } from '../engine/index.js';

function flatSequence(s) {
  return s ? ['warmup', 'main', 'core', 'cooldown'].flatMap(block => (s.blocks?.[block] || []).map(we => ({
    block,
    we,
    ex: exerciseForPlan(we)
  }))) : [];
}
function exerciseForPlan(we) {
  const ex=findExercise(we.exerciseId);
  return ex ? {...ex,continuousWarmup:we.doseMode==='warmup_continuous',perSide:we.perSide ?? ex.legacyPerSide ?? ex.perSide,defaultDurationSec:we.doseMode==='dynamic_timed'?we.targetDurationSec:ex.defaultDurationSec} : ex;
}
export function switchBridgeMode(mode){
 const item=currentPlayerItem();if(!item?.ex.supportsTimedMovement||!['reps','time'].includes(mode))return;
 const w=item.we;if(w.actualSets.length||Object.values(w.drafts||{}).some(d=>d.timer))return;
 if(mode==='time'){w.doseMode='dynamic_timed';w.targetDurationSec=30;w.targetReps=null;}else{delete w.doseMode;w.targetReps=12;w.targetDurationSec=null;}
 w.drafts={};refreshPrediction(state.session);persistAll();render();
}

function currentPlayerItem() {
  return flatSequence(state.session)[state.session?.playerIndex || 0];
}
function statusOf(we) {
  if (we.replacedBy) return 'replaced';
  if (we.skipped) return 'skipped';
  let n = we.actualSets.length;
  const partialSide = !!we.targetDurationSec && exerciseForPlan(we)?.perSide && we.actualSets.some(l => l.sidesCompleted === 1);
  return n >= we.targetSets ? partialSide ? 'partial' : 'completed' : n ? 'partial' : 'pending';
}
function currentSet(we) {
  if (we.replacedBy) return null;
  if (we.selectedSet && !we.actualSets.some(x => x.setNumber === we.selectedSet)) return we.selectedSet;
  return Array.from({
    length: we.targetSets
  }, (_, i) => i + 1).find(n => !we.actualSets.some(x => x.setNumber === n)) || null;
}
function sessionSeconds(s = state.session) {
  return ((s?.clock?.elapsedMs || 0) + (s?.clock?.runningSince != null ? Date.now() - s.clock.runningSince : 0)) / 1000;
}
function pauseClock() {
  const c = state.session?.clock;
  if (c?.runningSince != null) {
    c.elapsedMs += Math.max(0, Date.now() - c.runningSince);
    c.runningSince = null;
  }
}
function resumeClock() {
  const c = state.session?.clock;
  if (c && c.runningSince == null && !state.session.endedAt) c.runningSince = Date.now();
}
let audioCtx;
function _initializeSessions41() {
  audioCtx = null;
}
let soundEnabled;
function _initializeSessions42() {
  soundEnabled = load('seagym_sound_v0102', true);
}
let lastRestBeat;
function _initializeSessions43() {
  lastRestBeat = null;
}
let lastPrepareBeat;
function _initializeSessions44() {
  lastPrepareBeat = null;
}
function soundToggle() {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem('seagym_sound_v0102', JSON.stringify(soundEnabled));
  } catch {}
  ;
  if (soundEnabled) unlockAudio();
  render();
}
function countdownBeep(final = false) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const o = audioCtx.createOscillator(),
      g = audioCtx.createGain(),
      now = audioCtx.currentTime;
    o.type = 'sine';
    o.frequency.value = final ? 1050 : final === false ? 730 : 730;
    g.gain.setValueAtTime(.0001, now);
    g.gain.exponentialRampToValueAtTime(.085, now + .015);
    g.gain.exponentialRampToValueAtTime(.0001, now + (final ? .38 : .11));
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + (final ? .4 : .13));
  } catch {}
}
function unlockAudio() {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const o = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    g.gain.value = 0;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + .01);
  } catch {}
}
function signal() {
  try {
    if (!soundEnabled) return;
    if (navigator.vibrate) navigator.vibrate([150, 70, 150]);
    if (audioCtx?.state === 'running') for (let i = 0; i < 2; i++) {
      const o = audioCtx.createOscillator(),
        g = audioCtx.createGain();
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(.12, audioCtx.currentTime + i * .2);
      g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + i * .2 + .15);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(audioCtx.currentTime + i * .2);
      o.stop(audioCtx.currentTime + i * .2 + .16);
    }
  } catch {}
}
function activeTimerInfo(s = state.session) {
  const a = s?.activeTimer;
  if (!a) return null;
  const item = flatSequence(s)[a.exerciseIndex];
  return item ? {
    ...a,
    ...item,
    draft: rowDraft(item.we, a.setNumber),
    timer: rowDraft(item.we, a.setNumber).timer
  } : null;
}
function remaining(t) {
  return Math.max(0, t.running ? t.deadline - Date.now() : t.remainingMs);
}
function updateTimerDraft(info) {
  if(!info?.timer)return;
  const t=info.timer,d=info.draft;
  if(t.continuous&&t.reportedSideDurationsSec?.length){
   const prior=(t.sideDurationsMs||[]).reduce((a,b)=>a+b,0)/1000;
   const actual=t.reportedSideDurationsSec.reduce((a,b)=>a+b,0)+(t.reportedSideSec??Math.max(0,Math.floor(timerElapsed(t)/1000)-prior));
   d.seconds=String(actual);d.timeText=actualTimeInputValue(actual);d.actualTimeEdited=true;d.timeEditScope='current_side';
  }else if(!d.actualTimeEdited)d.seconds=String(Math.floor(timerElapsed(t)/1000));
}
function startRest(seconds, nextIndex = null, nextSet = null) {
  state.planEditing=false;state.playerView='exercise';
  pauseWork();
  state.session.activeTimer = null;
  if (seconds <= 0) {
    if (nextIndex != null) state.session.playerIndex = nextIndex;
    const item=currentPlayerItem();if(item)beginPerformanceWindow(state.session,item.we,nextSet||currentSet(item.we),Date.now(),elapsedMsAt(state.session));
    persistAll();
    render();
    return;
  }
  unlockAudio();
  lastRestBeat = null;
  const s = state.session,
    item = currentPlayerItem(),
    kind = nextIndex != null ? 'rest_exercises' : 'rest_sets';
  trackPhase(s, 'waiting', {
    context: 'unclassified'
  }, elapsedMsAt(s), {
    restEnd: 'abandoned'
  });
  state.session.rest = {
    measurement: {
      id: uid(),
      kind,
      instanceId: item?.we.instanceId,
      exerciseId: item?.ex.id,
      baseRestSec: (kind === 'rest_sets' ? item?.we.baseRestBetweenSetsSec : item?.we.baseRestBetweenExercisesSec) ?? seconds,
      plannedRestSec: seconds,
      precision: 'measured'
    },
    total: seconds,
    remainingMs: seconds * 1000,
    running: true,
    deadline: Date.now() + seconds * 1000,
    nextIndex,
    nextSet
  };
  syncTiming(s);
  persistAll();
  render();
}
function pauseSession() {
  settleTimers();
  interruptPerformanceWindow(state.session);
  if (state.session?.timing && state.session.clock.runningSince != null) state.session.timing.pauseStartedWallAt = Date.now();
  pauseWork();
  const r = state.session?.rest;
  if (r?.running) {
    r.remainingMs = remaining(r);
    r.running = false;
  }
  pauseClock();
  persistAll();
}
function moveTo(i) {
  settleTimers();
  const s = state.session;
  if (!s || i < 0 || i >= flatSequence(s).length) return;
  pauseWork();
  trackPhase(s, 'waiting', {
    context: 'unclassified'
  }, elapsedMsAt(s), {
    restEnd: 'abandoned'
  });
  s.activeTimer = null;
  s.rest = null;
  s.playerIndex = i;
  const opened=currentPlayerItem();if(opened)beginPerformanceWindow(s,opened.we,currentSet(opened.we),Date.now(),elapsedMsAt(s),'exercise_open_to_log');
  s.notice = '';
  persistAll();
  render();
  window.scrollTo(0, 0);
}
function finishSession() {
  if (!state.session) return;
  const before = JSON.parse(JSON.stringify(state.session)), historyBefore = state.history;
  settleTimers();
  const s = state.session;
  refreshPrediction(s);
  pauseClock();
  trackPhase(s, null, {}, elapsedMsAt(s), {restEnd:'abandoned'});
  s.endedAt ||= Date.now();
  s.elapsedSec = Math.round(sessionSeconds(s));
  s.rest = null; s.activeTimer = null;
  if (s.timing) delete s.timing.pauseStartedWallAt;
  s.completed = workoutFullyPerformed(s);
  s.completedAt = s.endedAt; s.finished = true;
  // Unanswered feedback is unknown, never an invented "Just Right" or "No pain".
  s.feedback = {...s.feedbackDraft};
  state.history = [s, ...state.history.filter(x=>x.id!==s.id)];
  state.session = null;
  if (!persistAll()) {
    state.history = historyBefore; state.session = before;
    state.session.notice = 'Workout could not be saved. Your workout is retained; free storage or export a backup, then try again.';
    render(); return;
  }
  state.lastFinishedId = s.id; state.weightDraft = null;
  state.route = 'summary';
  render(); window.scrollTo(0,0);
}

function skipExercise() {
  if (currentPlayerItem()?.we.replacedBy) return;
  const s = state.session;
  pauseWork();
  const we = currentPlayerItem().we;
  we.skipped = true;
  s.activeTimer = null;
  refreshPrediction(s);
  persistAll();
  const next = nextUnfinishedIndex(s, s.playerIndex);
  if (next != null) moveTo(next);else showPlanCompleted();
}
function startWorkout() {
 delete state.planReturnId;
 if(state.checkinDraft.zone==='pool'&&(state.checkinDraft.seaState!=='calm'||state.checkinDraft.painToday)){state.notice='Pool sessions require calm conditions and an open pool. Choose a dry training zone today.';render();return;}
 if(state.updateLocked){state.notice='Installing update. Please wait a moment before starting a workout.';render();return;}
  if (state.session) {
    state.notice = 'A workout is already saved. Resume it or finish and save it before generating another.';
    render();
    return;
  }
  if (!persistAll()) {
    state.notice = 'Workout not started: this browser could not save your data. Export JSON below, free device storage, then try again.';
    render();
    return;
  }
  state.session = generateWorkout(state.profile, activeGymProfile(), state.checkinDraft, state.checkinDraft.duration);
  if (!flatSequence(state.session).length || state.session.durationMode === 'strict' && !state.session.durationFit.fits) {
    const pain = state.checkinDraft.painToday,
      tooLong = state.session.durationMode === 'strict' && !state.session.durationFit.fits;
    state.session = null;
    state.notice = pain ? 'Pain reported: rest today. Do not train through acute pain; seek professional assessment when needed.' : tooLong ? 'The balanced minimum plan exceeds this strict limit. Choose a longer duration or Target mode; warm-up and rest were retained.' : state.checkinDraft.zone === 'deck' ? 'No suitable deck plan for these conditions. Choose Cabin or rest until vessel motion settles.' : 'No suitable workout for the saved equipment and conditions. Rest or update the setup.';
    persistAll();
    render();
    return;
  }
  state.route = 'player';
  state.playerView='plan';state.planOpen=true;
  persistAll();
  unlockAudio();
  render();
  window.scrollTo(0, 0);
}
function stats(s) {
  const seq = flatSequence(s),
    logs = seq.flatMap(x => x.we.actualSets);
  return {
    total: seq.filter(x => !x.we.replacedBy).length,
    completed: seq.filter(x => statusOf(x.we) === 'completed').length,
    skipped: seq.filter(x => statusOf(x.we) === 'skipped').length,
    partial: seq.filter(x => statusOf(x.we) === 'partial').length,
    pending: seq.filter(x => statusOf(x.we) === 'pending').length,
    replaced: seq.filter(x => statusOf(x.we) === 'replaced').length + (s.replacements || []).filter(e => e.outcome === 'replaced' && e.completedSetsBefore === 0).length,
    sets: logs.length,
    workSec: logs.reduce((sum, x) => sum + (x.actualDurationSec || 0), 0)
  };
}
function ensureWorkoutIds(s) {
  for (const block of ['warmup', 'main', 'core', 'cooldown']) (s.blocks?.[block] || []).forEach((we, i) => {
    we.instanceId ||= `${s.id}:${block}:${i}`;
  });
}
let REPLACEMENT_REASONS;
function _initializeSessions48() {
  REPLACEMENT_REASONS = {
    equipment: 'Equipment unavailable',
    movement: 'Vessel movement / sea state',
    too_difficult: 'Too difficult',
    too_easy: 'Too easy',
    pain: 'Pain or discomfort',
    preference: 'Prefer another exercise'
  };
}
let REPLACEMENT_SETUP;
function _initializeSessions49() {
  REPLACEMENT_SETUP = {
    machineSecured: 'Machine secured and stable, intended controls accessible',
    floorSpace: 'Clear floor space',
    standingSpace: 'Standing room',
    wallSupport: 'Verified fixed bulkhead',
    fixedSupport: 'Verified fixed rail / bar',
    overheadSpace: 'Clear overhead space',
    benchStable: 'Stable bench / seat',
    motionControlled: 'Stable contact in this motion'
  };
}
let REPLACEMENT_GROUPS;
function _initializeSessions50() {
  REPLACEMENT_GROUPS = [['horizontal_push', 2, 'incline_push', ['ex_incline_pushup', 'SG-0058']], ['horizontal_push', 2, 'wall_push', ['r_wallpush']], ['horizontal_push', 2, 'knee_push', ['r_floor_push']], ['horizontal_push', 4, 'tempo_push', ['SG-0061']], ['horizontal_push', 4, 'close_push', ['SG-0064']], ['horizontal_push', 4, 'release_push', ['SG-0067']], ['horizontal_push', 3, 'db_bench', ['ex_db_bench']], ['horizontal_push', 3, 'db_floor', ['SG-0073']], ['horizontal_push', 2, 'machine_chest', ['ex_machine_chest', 'SG-0082']], ['vertical_push', 3, 'db_shoulder', ['ex_shoulder_press', 'SG-0091']], ['scapular_push', 2, 'scapular_push', ['SG-0070']], ['chest_adduction', 3, 'cable_fly', ['ex_cable_fly']], ['horizontal_pull', 2, 'machine_row', ['ex_row', 'SG-0133']], ['horizontal_pull', 2, 'cable_row', ['SG-0130']], ['horizontal_pull', 3, 'db_row', ['ex_bench_row']], ['horizontal_pull', 3, 'incline_db_row', ['SG-0121']], ['horizontal_pull', 3, 'inverted_row', ['SG-0109', 'r_lowrow']], ['horizontal_pull', 1, 'band_row', ['SG-0136']], ['vertical_pull', 5, 'pullup', ['SG-0112']], ['vertical_pull', 2, 'lat_machine', ['SG-0139']], ['vertical_pull', 1, 'lat_band', ['SG-0145']], ['scapular_pull', 1, 'band_apart', ['SG-0103']], ['external_rotation', 1, 'band_rotation', ['SG-0106']], ['knee_dominant', 2, 'squat', ['ex_bw_squat', 'SG-0001']], ['knee_dominant', 2, 'sumo', ['SG-0007']], ['knee_hold', 2, 'wall_sit', ['SG-0004']], ['knee_dominant', 3, 'goblet', ['ex_goblet_squat', 'SG-0010']], ['knee_dominant', 3, 'split_squat', ['SG-0016']], ['knee_dominant', 3, 'reverse_lunge', ['SG-0019']], ['step', 3, 'stepup', ['SG-0025']], ['hip_hinge', 3, 'db_rdl', ['ex_rdl', 'SG-0031']], ['hip_hinge', 3, 'bar_rdl', ['v9_barbell_rdl']], ['hip_extension', 2, 'bridge', ['ex_glute_bridge', 'r_bridge']], ['hip_extension', 3, 'single_bridge', ['SG-0040']], ['hip_abduction', 2, 'hydrant', ['SG-0046']], ['calf', 1, 'calf', ['SG-0052']], ['tibialis', 1, 'tibialis', ['SG-0055']], ['elbow_flexion', 2, 'db_curl', ['ex_curl', 'SG-0151']], ['elbow_flexion', 2, 'cable_curl', ['ex_cable_curl']], ['elbow_flexion', 2, 'hammer', ['ex_hammer_curl']], ['elbow_flexion', 2, 'concentration', ['SG-0154']], ['elbow_flexion', 1, 'band_curl', ['SG-0157']], ['back_extension', 2, 'superman', ['ex_superman']], ['trunk_flexion', 2, 'crunch', ['r_crunch']], ['trunk_rotation', 3, 'bicycle', ['ex_bicycle_crunch']], ['anti_extension', 3, 'plank', ['ex_plank']], ['anti_extension', 2, 'low_plank', ['r_plank']], ['anti_extension', 2, 'deadbug', ['ex_dead_bug', 'r_deadbug']], ['anti_extension', 4, 'bear', ['SG-0207']], ['anti_extension', 3, 'slow_climber', ['SG-0204']], ['anti_rotation', 2, 'birddog', ['ex_bird_dog']], ['lateral_stability', 3, 'side_plank', ['ex_side_plank']], ['mobility', 1, 'catcow', ['ex_catcow', 'r_catcow']], ['mobility', 1, 'stretch', ['ex_stretch_general']], ['breathing', 1, 'breathing', ['ex_breathing']], ['cardio', 1, 'bike', ['ex_cardio_bike']], ['cardio', 1, 'walk', ['ex_treadmill_walk']]];
}
let REPLACEMENT_MUSCLES;
function _initializeSessions53() {
  REPLACEMENT_MUSCLES = {
    horizontal_push: 'Chest, triceps',
    vertical_push: 'Shoulders, triceps',
    scapular_push: 'Shoulder-blade stabilizers',
    chest_adduction: 'Chest',
    horizontal_pull: 'Upper back, lats, arms',
    vertical_pull: 'Lats, upper back',
    scapular_pull: 'Upper back, rear shoulders',
    external_rotation: 'Rotator-cuff muscles',
    knee_dominant: 'Quadriceps, glutes',
    knee_hold: 'Quadriceps, glutes',
    step: 'Quadriceps, glutes',
    hip_hinge: 'Hamstrings, glutes',
    hip_extension: 'Glutes',
    hip_abduction: 'Side glutes',
    calf: 'Calves',
    tibialis: 'Front of lower legs',
    elbow_flexion: 'Biceps, forearms',
    back_extension: 'Spinal extensors, glutes',
    trunk_flexion: 'Abdominals',
    trunk_rotation: 'Abdominals, obliques',
    anti_extension: 'Abdominals, deep core',
    anti_rotation: 'Core, trunk stabilizers',
    lateral_stability: 'Obliques, lateral core',
    mobility: 'Spine, hips',
    breathing: 'Breathing control',
    cardio: 'Cardiovascular system'
  };
}
function replacementGym(s = state.session) {
  return state.gymProfiles.find(g => g.id === s.gymProfileSnapshot.id) || s.gymProfileSnapshot;
}
function replacementConstraints(s, zone = s.dailyCheckIn.zone) {
  return s.replacementConstraints?.[zone] || {
    unavailableEquipment: [],
    setup: {},
    painReported: false
  };
}
function closeReplacement() {
  const d = state.replacementDialog;
  if (!d) return;
  if (d.restWasRunning && state.session?.rest && state.session.clock.runningSince != null) {
    const r = state.session.rest;
    r.running = true;
    r.deadline = Date.now() + r.remainingMs;
  }
  state.replacementDialog = null;
  persistAll();
  render();
  queueMicrotask(() => document.querySelector('[data-action="replace-exercise"]')?.focus({
    preventScroll: true
  }));
}
function commitReplacementConstraints(d) {
  const s = state.session,
    c = replacementContext(d);
  s.replacementConstraints ||= {};
  s.replacementConstraints[c.zone] = {
    ...replacementConstraints(s, c.zone),
    unavailableEquipment: [...d.unavailableEquipment],
    setup: {
      ...d.setup
    },
    painReported: d.reason === 'pain' || c.painReported
  };
  if (d.reason === 'pain') s.replacementPainReported = true;
  s.dailyCheckIn.seaState = d.seaState;
  return c;
}
function reestimateAfterReplacement(s) {
  refreshPrediction(s);
}
function performReplacement(id) {
  const s = state.session,
    d = state.replacementDialog,
    item = replacementTarget(d);
  if (!s || !d || !item) return;
  const candidate = getReplacementCandidates(d).find(x => x.ex.id === id);
  if (!candidate) {
    d.error = 'That option no longer matches the setup. Review the alternatives.';
    render();
    return;
  }
  const next = candidate.plan,
    event = replacementEvent(d, 'replaced', next),
    array = s.blocks[item.block],
    index = array.indexOf(item.we);
  next.replacesEventId = event.id;
  commitReplacementConstraints(d);
  s.replacements ||= [];
  s.replacements.push(event);
  if (item.we.actualSets.length) {
    item.we.skipped = false;
    item.we.replacedBy = {
      eventId: event.id,
      instanceId: next.instanceId,
      exerciseId: next.exerciseId
    };
    array.splice(index + 1, 0, next);
  } else array.splice(index, 1, next);
  pauseWork();
  s.activeTimer = null;
  s.playerIndex = flatSequence(s).findIndex(x => x.we.instanceId === next.instanceId);
  if (s.rest) {
    s.rest.nextIndex = null;
    s.rest.nextSet = 1;
    if (d.restWasRunning && s.clock.runningSince != null) {
      s.rest.running = true;
      s.rest.deadline = Date.now() + s.rest.remainingMs;
    }
  }
  reestimateAfterReplacement(s);
  event.estimatedSecAfter = s.estimatedSec;
  s.notice = 'Exercise replaced.';
  state.replacementDialog = null;
  persistAll();
  render();
  window.scrollTo(0, 0);
}
function replacementFallback(outcome) {
  const s = state.session,
    d = state.replacementDialog,
    item = replacementTarget(d);
  if (!s || !d?.reason || !item) return;
  if ((s.replacements || []).length >= 200) {
    d.error = 'Save this workout before adding more replacement events.';
    render();
    return;
  }
  const event = replacementEvent(d, outcome);
  commitReplacementConstraints(d);
  s.replacements ||= [];
  s.replacements.push(event);
  pauseWork();
  s.activeTimer = null;
  s.rest = null;
  s.playerIndex = flatSequence(s).findIndex(x => x.we.instanceId === item.we.instanceId);
  state.replacementDialog = null;
  if (outcome === 'skipped') {
    item.we.skipReason = d.reason;
    item.we.skipNotes = d.notes.trim();
    skipExercise();
  } else {
    s.notice = 'Rest requested. No substitute selected and no sets were logged.';
    startRest(Math.max(60, item.we.restBetweenSetsSec), null, currentSet(item.we));
  }
  event.estimatedSecAfter = s.estimatedSec;
  persistAll();
}
function workoutFullyPerformed(s) {
  const entries = flatSequence(s).filter(x => !x.we.replacedBy);
  return entries.length > 0 && entries.every(x => statusOf(x.we) === 'completed');
}
function replacementPositionNote(ex) {
  const notes = [];
  if (ex.position === 'floor') notes.push('Clear floor; maintain stable hand/foot contact.');
  if (['inclined', 'supported'].includes(ex.position)) notes.push('Use the verified fixed support shown.');
  if (ex.equipmentRequired.some(q => ['bench', 'adjustable_bench'].includes(q))) notes.push('Bench must remain stable.');
  if (ex.id.startsWith('r_') && state.replacementDialog?.seaState === 'rough') notes.push('Rough-sea candidate only while support remains controlled.');
  return notes.join(' ');
}
function replacementKeydown(e) {
  if (!state.replacementDialog) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeReplacement();
    return;
  }
  if (e.key === 'Tab') {
    const focusable = [...document.querySelectorAll('.replacement-sheet button:not([disabled]),.replacement-sheet input,.replacement-sheet textarea,.replacement-sheet summary')].filter(el => el.getClientRects().length);
    const first = focusable[0],
      last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
}
let TIMING_KINDS;
function _initializeSessions55() {
  TIMING_KINDS = ['work', 'rest_sets', 'rest_exercises', 'preparation', 'waiting'];
}
function plausibleMeasuredWork(s) {
  const work = flatSequence(s).flatMap(x => x.we.actualSets || []).reduce((n, l) => n + (l.timing?.precision === 'measured' && Number.isFinite(l.timing.activeSec) ? l.timing.activeSec : 0), 0);
  return work <= s.elapsedSec + 2;
}
function stableTimingConditions(s) {
  const initial = s.initialConditions || s.dailyCheckIn;
  return initial.zone === s.dailyCheckIn.zone && initial.seaState === s.dailyCheckIn.seaState && !(s.replacements || []).some(e => e.reason === 'movement' || e.conditions?.seaState !== initial.seaState || e.conditions?.zone !== initial.zone);
}
function elapsedMsAt(s, wall = Date.now()) {
  return Math.max(0, (s.clock?.elapsedMs || 0) + (s.clock?.runningSince != null ? Math.max(0, wall - s.clock.runningSince) : 0));
}
function initTiming(s) {
  if (!s || s.finished || s.endedAt || s.timing) return;
  const at = elapsedMsAt(s);
  s.timing = {
    version: 1,
    startedElapsedMs: at,
    segments: [],
    current: {
      kind: 'waiting',
      fromMs: at,
      context: 'unclassified'
    },
    pausedWallMs: 0
  };
  if (s.rest) s.rest.measurement = {
    id: uid(),
    kind: s.rest.nextIndex != null ? 'rest_exercises' : 'rest_sets',
    baseRestSec: s.rest.total,
    plannedRestSec: s.rest.total,
    precision: 'partial'
  };
  syncTiming(s);
}
function trackPhase(s, kind, meta = {}, at = elapsedMsAt(s), end = {}) {
  if (!s?.timing || s.finished) return;
  const t = s.timing,
    cur = t.current;
  at = Math.max(cur?.fromMs ?? t.startedElapsedMs, at);
  if (cur) {
    if (at > cur.fromMs) t.segments.push({
      ...cur,
      toMs: at,
      ...end
    });else if (end.restEnd) {
      const previous = t.segments.at(-1);
      if (previous && cur.restId && previous.restId === cur.restId) previous.restEnd = end.restEnd;
    }
  }
  t.current = kind ? {
    kind,
    fromMs: at,
    ...meta
  } : null;
}
function setTimingMeta(info) {
  return {
    instanceId: info.we.instanceId,
    exerciseId: info.ex.id,
    block: info.block,
    setNumber: info.setNumber,
    precision: info.timer?.measuredFromStart ? 'measured' : 'partial'
  };
}
function phaseEqual(a, b) {
  return a && a.kind === b.kind && a.instanceId === b.instanceId && a.setNumber === b.setNumber && a.restId === b.restId && a.context === b.context;
}
function syncTiming(s = state.session) {
  if (!s?.timing || s.endedAt) return;
  let next = {
    kind: 'waiting',
    context: 'unclassified'
  };
  const info = activeTimerInfo(s),
    r = s.rest;
  if (state.replacementDialog) next.context = 'replacement';else if (r?.measurement) next = {
    kind: r.measurement.kind,
    ...r.measurement,
    restId: r.measurement.id
  };else if (info?.timer?.running && info.timer.interrupted) next = {
    kind: 'waiting',
    context: 'timer_unverified'
  };else if (info?.timer?.running && ['prepare', 'work'].includes(info.timer.stage)) next = {
    kind: info.timer.stage === 'prepare' ? 'preparation' : 'work',
    ...setTimingMeta(info)
  };
  if (!phaseEqual(s.timing.current, next)) trackPhase(s, next.kind, next);
}
function measuredTotals(s) {
  const totals = Object.fromEntries(TIMING_KINDS.map(k => [k, 0]));
  if (!s.timing) return {
    totals,
    unobserved: Math.round(s.elapsedSec ?? sessionSeconds(s)),
    paused: null
  };
  const segments = [...s.timing.segments, ...(s.timing.current ? [{
    ...s.timing.current,
    toMs: elapsedMsAt(s)
  }] : [])];
  for (const x of segments) totals[x.kind] += (x.toMs - x.fromMs) / 1000;
  return {
    totals,
    unobserved: s.timing.startedElapsedMs / 1000,
    paused: s.timing.pausedWallMs / 1000
  };
}
function heartbeat() {
  if(state.route==='checkin'&&resetDailyCheckin()){persistAll();render();return;}
  const ti = activeTimerInfo()?.timer;
  if (ti?.running) {
    if (ti.lastObservedAt && Date.now() - ti.lastObservedAt > 15000) markTimerInterruption(ti.lastObservedAt);
    ti.lastObservedAt = Date.now();
  }
  if (settleTimers()) {
    render();
    return;
  }
  const s = state.session;
  if (!s) return;
  const clock = document.getElementById('session-time');
  if (clock) clock.textContent = formatTime(sessionSeconds(s));
  const r = s.rest;
  if (r?.running) {
    const b = Math.ceil(remaining(r) / 1000),
      key = r.deadline + ':' + b;
    if (b >= 1 && b <= 3 && lastRestBeat !== key) {
      lastRestBeat = key;
      countdownBeep(false);
    }
  }
  if (r) {
    const text = formatTime(Math.ceil(remaining(r) / 1000));
    for (const id of ['rest-time', 'rest-plan-time']) {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    }
    const ring = document.getElementById('rest-ring');
    if (ring) ring.style.strokeDashoffset = 2 * Math.PI * 88 * (1 - remaining(r) / Math.max(1, r.total * 1000));
  }
  if (state.route === 'player') {
    const item = currentPlayerItem();
    if (!item) return;
    for (let n = 1; n <= item.we.targetSets; n++) {
      const d = rowDraft(item.we, n),
        t = d.timer;
      if (!t || item.we.actualSets.some(x => x.setNumber === n)) continue;
      if (t.running && (t.stage === 'prepare' || t.stage === 'work')) {
        const b = Math.ceil(remaining(t) / 1000),
          key = t.deadline + ':' + t.stage + ':' + b;
        if (b >= 1 && b <= 3 && lastPrepareBeat !== key) {
          lastPrepareBeat = key;
          countdownBeep(false);
        }
      }
      const v = document.querySelector(`[data-timer-value="${n}"]`),
        l = document.querySelector(`[data-timer-label="${n}"]`);
      if (v) {if(typeof v.value!=='undefined'){if(document.activeElement!==v&&v.dataset.editing!=='true')v.value=timerDisplay(t).padStart(5,'0');}else v.textContent=timerDisplay(t);}
      if (l) l.textContent = translateText(timerText(t, item.ex));
      if (t.running && t.stage === 'work') {
        const input = document.getElementById('actual-' + n);
        if (input && item.we.targetDurationSec && document.activeElement !== input && !d.actualTimeEdited) input.value = formatTime(timerElapsed(t) / 1000);
      }
    }
  }
}
function recordTime(raw) {
  return Number(raw.updatedAt) || Date.parse(raw.exportedAt) || Math.max(0, raw.data?.session?.updatedAt || 0, ...(raw.data?.history || []).map(s => s.completedAt || s.endedAt || 0));
}
function sessionLifecycle(s) {
  if (!s) return 'none';
  if (s.finished) return 'finalized';
  if (s.endedAt) return 'ended · awaiting Save';
  return s.clock?.runningSince == null ? 'paused' : 'active';
}
function timerElapsed(t) {
  if (!t) return 0;
  if (t.continuous) return Math.max(0, t.completedMs + (t.stage === 'work' ? t.segmentMs - remaining(t) + (t.overrunMs || 0) + (t.overrunSince != null && t.running ? Math.max(0, Date.now() - t.overrunSince) : 0) : 0));
  return Math.max(0, Math.min(t.totalMs, t.completedMs + (t.stage === 'work' ? t.segmentMs - remaining(t) : 0)));
}
function pauseWork() {
  const a = activeTimerInfo();
  if (a?.timer?.running) {
    const t = a.timer;
    t.remainingMs = remaining(t);
    if (t.overrunSince != null) {
      t.overrunMs = (t.overrunMs || 0) + Math.max(0, Date.now() - t.overrunSince);
      t.overrunSince = null;
    }
    t.running = false;
    updateTimerDraft(a);
    trackPhase(state.session, 'waiting', {
      context: 'unclassified'
    });
  }
}
function timerAction(n, action) {
  if (currentPlayerItem()?.we.replacedBy || storageConflict) return;
  const s = state.session,
    item = currentPlayerItem(),
    d = rowDraft(item.we, n);
  if (s.endedAt) return;
  if (s.clock.runningSince == null) {
    if (s.timing?.pauseStartedWallAt != null) {
      s.timing.pausedWallMs += Math.max(0, Date.now() - s.timing.pauseStartedWallAt);
      delete s.timing.pauseStartedWallAt;
    }
    resumeClock();
    if (s.rest && !s.rest.running) {
      s.rest.running = true;
      s.rest.deadline = Date.now() + s.rest.remainingMs;
    }
  }
  settleTimers();
  unlockAudio();
  if (action === 'reset') {
    pauseWork();
    if (s.activeTimer?.exerciseIndex === s.playerIndex && s.activeTimer?.setNumber === n) s.activeTimer = null;
    delete d.timer;
    d.seconds = '';
    delete d.timeText;d.actualTimeEdited=false;
    syncTiming(s);
    persistAll();
    render();
    return;
  }
  if (d.timer?.stage === 'ready') {
    delete d.timer;
    d.seconds = '';
  }
  if (d.timer?.running) {
    pauseWork();
    persistAll();
    render();
    return;
  }
  pauseWork();
  s.activeTimer = {
    exerciseIndex: s.playerIndex,
    setNumber: n
  };
  if (!d.timer) {
    const timed = !!item.we.targetDurationSec,
      repsMode = !timed && !item.ex.tempoPhases,
      total = timed ? (d.targetDurationSec ?? item.we.targetDurationSec) * (item.ex.perSide ? 2 : 1) : repsMode ? 3600 : Number(d.reps || item.we.targetReps) * (item.ex.tempoPhases?.reduce((a,p)=>a+p.seconds,0)||6);
    d.timer = {
      mode: repsMode ? 'reps' : 'target',
      continuous: timed,
      measuredFromStart: true,
      stage: 'prepare',
      running: false,
      remainingMs: 3000,
      completedMs: 0,
      segmentMs: 0,
      totalMs: total * 1000,
      parts: timed && item.ex.perSide ? 2 : 1,
      side: 0,
      sideDurationsMs: [],
      overrunMs: 0,
      overrunSince: null,
      milestoneReached: false
    };
  }
  const t = d.timer;
  delete d.timeText;
  d.actualTimeEdited = false;
  lastPrepareBeat = null;
  t.running = true;
  t.lastObservedAt = Date.now();
  if (t.milestoneReached) t.overrunSince = Date.now();else t.deadline = Date.now() + t.remainingMs;
  item.we.selectedSet = n;
  syncTiming(s);
  persistAll();
  render();
}
// A target is seconds PER SIDE. Editing the target never erases elapsed work.
function setSetTarget(n, seconds, redraw=true) {
  const s=state.session,item=currentPlayerItem();
  if(!s||!item?.we.targetDurationSec||s.endedAt||storageConflict||!Number.isInteger(seconds)||seconds<5||seconds>3600)return false;
  settleTimers();
  const we=item.we,d=rowDraft(we,n);
  if(we.actualSets.some(l=>l.setNumber===n))return false;
  const before=d.targetDurationSec ?? we.targetDurationSec,change=(seconds-before)*1000;
  d.targetDurationSec=seconds;
  // Future, untouched sets follow the new prescription; earlier work stays intact.
  we.targetDurationSec=seconds;
  for(const [key,other] of Object.entries(we.drafts||{}))if(+key>n&&!other.timer&&!other.targetEdited)other.targetDurationSec=seconds;
  d.targetEdited=true;
  const t=d.timer;
  if(!t&&!d.actualTimeEdited)d.seconds=String(seconds*(item.ex.perSide?2:1));
  if(t){
    t.totalMs=seconds*1000*(t.parts||1);
    if(t.stage==='work'){
      const left=remaining(t),elapsed=Math.max(0,t.segmentMs-left);
      t.segmentMs=Math.max(0,t.segmentMs+change);
      t.remainingMs=Math.max(0,t.segmentMs-elapsed);
      if(t.running)t.deadline=Date.now()+t.remainingMs;
      if(t.remainingMs===0){
        // Preserve work already done even when the new target is shorter.
        t.completedMs+=elapsed;t.segmentMs=0;t.remainingMs=0;
        t.running=false;t.stage='ready';t.milestoneReached=true;
        signal();
      }
    }else if(t.stage==='ready'&&change>0){
      // Extend the completed side without replaying its recorded time.
      const completedSide=t.sideDurationsMs?.reduce((a,b)=>a+b,0)||0;
      t.segmentMs=Math.max(0,seconds*1000-(t.completedMs-completedSide));
      t.remainingMs=t.segmentMs;t.stage='work';t.milestoneReached=false;
    }
    t.targetAdjustedAt=Date.now();updateTimerDraft({timer:t,draft:d});
  }
  persistAll();refreshPrediction(s);if(redraw)render();return true;
}
function setTimerValue(n, seconds, redraw=true) {
  if(!Number.isInteger(seconds)||seconds<0||seconds>3600||storageConflict)return false;
  const item=currentPlayerItem();if(!item||state.session?.endedAt)return false;
  const d=rowDraft(item.we,n),timer=d.timer;
  if(item.we.actualSets.some(l=>l.setNumber===n))return false;
  // A completed countdown is now actual-work entry. Keep the original prescription.
  if(timer?.stage==='ready'){
    if(seconds<=0)return false;
    const priorSides=(timer.sideDurationsMs||[]).reduce((a,b)=>a+b,0);
    const actualMs=seconds*1000;
    timer.reportedSideSec=seconds;
    const priorReported=timer.reportedSideDurationsSec?.reduce((a,b)=>a+b,0)??priorSides/1000;
    d.seconds=String(priorReported+seconds);d.timeText=actualTimeInputValue(Number(d.seconds));d.actualTimeEdited=true;d.timeEditScope='current_side';
    persistAll();if(redraw)render();return true;
  }
  if(timer?.stage==='work'){
    const priorSides=(timer.sideDurationsMs||[]).reduce((a,b)=>a+b,0);
    const elapsed=Math.max(0,timerElapsed(timer)-priorSides);
    return setSetTarget(n,Math.max(5,Math.ceil(elapsed/1000)+seconds),redraw);
  }
  return setSetTarget(n,seconds,redraw);
}
function actualTimeInputValue(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}

function adjustSetTarget(n, delta) {
  const we=currentPlayerItem()?.we;if(!we)return;
  const d=rowDraft(we,n);
  if(d.timer?.stage==='ready'){const prior=(d.timer.sideDurationsMs||[]).reduce((a,b)=>a+b,0)/1000;return setTimerValue(n,Math.max(1,Math.min(3600,(d.timer.reportedSideSec??Math.round(timerElapsed(d.timer)/1000-prior))+delta)));}
  return setSetTarget(n,Math.max(5,Math.min(3600,(d.targetDurationSec??we.targetDurationSec)+delta)));
}
function nextTimerSide(n) {
  const s = state.session,
    info = activeTimerInfo(),
    t = info?.timer;
  if (!info || info.setNumber !== n || !t?.continuous || t.parts !== 2 || t.side !== 0 || s.clock.runningSince == null) return;
  pauseWork();
  const total = timerElapsed(t);
  if(t.reportedSideSec!=null)t.reportedSideDurationsSec=[t.reportedSideSec];
  delete t.reportedSideSec;info.draft.actualTimeEdited=false;delete info.draft.timeText;
  t.sideDurationsMs = [total];
  t.completedMs = total;
  t.side = 1;
  t.stage = 'prepare';
  t.remainingMs = 3000;
  t.overrunMs = 0;
  t.overrunSince = null;
  t.milestoneReached = false;
  t.running = true;
  t.deadline = Date.now() + 3000;
  t.lastObservedAt = Date.now();
  syncTiming(s);
  persistAll();
  render();
}
function markTimerInterruption(at = Date.now()) {
  const info = activeTimerInfo(),
    t = info?.timer;
  if (t?.running) {
    t.interrupted = true;
    trackPhase(state.session, 'waiting', {
      context: 'timer_unverified'
    }, elapsedMsAt(state.session, at));
    state.session.notice = 'A set timer ran while away or without regular updates. Confirm actual work before Log; this interval will not teach exercise speed.';
  }
}
function parseActualTime(value) {
  const m = String(value).trim().match(/^(\d{1,3}):([0-5]\d)$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
function actualTimeInput(we, ex, n, d) {
  return `<label for="actual-${n}">Actual time${ex.perSide ? ' · both sides total' : ''} (MM:SS)</label><input id="actual-${n}" type="text" inputmode="text" autocomplete="off" pattern="[0-9]{1,3}:[0-5][0-9]" data-actual-time="${n}" value="${esc(d.timeText ?? (d.seconds !== '' ? formatTime(Number(d.seconds)) : ''))}" placeholder="0:40" aria-describedby="time-help-${n}"><span class="small" id="time-help-${n}">Minutes:seconds, e.g. 0:45 or 9:05.</span>`;
}
function validActualLog(log, we) {
  return log.completed === true && log.skipped !== true && (we.targetDurationSec ? Number.isFinite(log.actualDurationSec) && log.actualDurationSec > 0 : Number.isInteger(log.actualReps) && log.actualReps > 0) && !(log.actualWeightKg != null && (!Number.isFinite(log.actualWeightKg) || log.actualWeightKg < 0 || log.actualWeightKg > 2000));
}
function lastActualResult(ex, g, c) {
  const variant = replacementMeta(ex).variant;
  const past = state.history.filter(s => finalized(s) && s.feedback?.pain !== 'yes' && s.gymProfileSnapshot?.id === g.id && s.dailyCheckIn?.zone === c.zone).sort((a, b) => trainingAt(b) - trainingAt(a));
  for (const s of past) {
    const candidates = flatSequence(s).filter(x => replacementMeta(x.ex).variant === variant && x.ex.equipmentRequired.slice().sort().join() === ex.equipmentRequired.slice().sort().join());
    const logs = candidates.flatMap(({
      we
    }) => we.actualSets.filter(l => validActualLog(l, we) && l.countScope === (ex.perSide ? we.targetDurationSec ? 'both_sides_total_seconds' : 'reps_per_side' : 'total')).map(log => ({
      log,
      we
    }))).sort((a, b) => b.log.timestamp - a.log.timestamp);
    if (logs.length) {
      const log = logs[0].log;
      return {
        sessionId: s.id,
        date: s.date,
        exerciseId: ex.id,
        actualReps: log.actualReps ?? null,
        actualDurationSec: log.actualDurationSec ?? null,
        actualWeightKg: log.actualWeightKg ?? null,
        countScope: log.countScope,
        extras: Object.fromEntries((EXTRA_FIELDS[ex.id] || []).filter(f => log[f.key] != null).map(f => [f.key, log[f.key]]))
      };
    }
  }
  return null;
}
function rowDraft(we, n) {
  we.drafts ||= {};
  if (!we.drafts[n]) {
    const logged = we.actualSets.find(x => x.setNumber === n),
      previous = we.actualSets.filter(x => x.setNumber < n).at(-1);
    const seed = logged || previous;
    we.drafts[n] = {
      reps: String(seed?.actualReps ?? we.entryReps ?? we.targetReps ?? ''),
      weight: seed?.actualWeightKg != null ? String(seed.actualWeightKg) : we.entryWeightKg != null ? String(we.entryWeightKg) : we.suggestedWeightKg != null ? String(we.suggestedWeightKg) : '',
      seconds: logged?.actualDurationSec != null ? String(logged.actualDurationSec) : we.targetDurationSec ? String(we.targetDurationSec*(exerciseForPlan(we)?.perSide?2:1)) : '',
      extras: {
        ...(we.lastResult?.extras || {}),
        ...(previous ? Object.fromEntries((EXTRA_FIELDS[we.exerciseId] || []).filter(f => previous[f.key] != null).map(f => [f.key, String(previous[f.key])])) : {})
      },
      edited: {}
    };
  }
  return we.drafts[n];
}
function carryForward(we, log) {
  const n = currentSet(we);
  if (!n) return;
  const d = rowDraft(we, n);
  if (d.timer) return;
  propagateReps(we, log.setNumber, String(log.actualReps ?? ''));
  d.fromPrevious = true;
  if (!d.edited?.reps && log.actualReps != null) d.reps = String(log.actualReps);
  if (!d.edited?.weight && log.actualWeightKg != null) d.weight = String(log.actualWeightKg);
  for (const f of EXTRA_FIELDS[we.exerciseId] || []) if (!d.edited?.[f.key] && log[f.key] != null) d.extras[f.key] = String(log[f.key]);
}
function addCoreOption(id) {
  const s = state.session,
    ex = coreRepairOptions(s).find(x => x.id === id);
  if (!ex) return;
  s.blocks.core.push(makeExtraPlan(ex, s, 1));
  refreshPrediction(s);
  persistAll();
  render();
}
function replacementEligibility(ex, g, c, reason, s = state.session) {
  const p = replacementProblems(ex, g, c, reason, s);
  return !p.hard.length && !p.missing.length;
}
function applyReplacement(id) {
  const d = state.replacementDialog,
    candidate = getReplacementCandidates(d).find(x => x.ex.id === id);
  if (!candidate) {
    if (d) d.error = 'That option is no longer suitable. Check current equipment and conditions.';
    render();
    return;
  }
  if (candidate.requirements.length) {
    d.confirmCandidate = id;
    render();
    return;
  }
  performReplacement(id);
}
function confirmReplacementSetup(id) {
  const d = state.replacementDialog,
    candidate = getReplacementCandidates(d).find(x => x.ex.id === id);
  if (!candidate) return;
  const check = document.getElementById('candidate-safety-confirm');
  if (!check?.checked) {
    d.error = 'Confirm only if these conditions are true now.';
    render();
    return;
  }
  const g = replacementGym(),
    z = state.session.dailyCheckIn.zone;
  g.verifiedSetup ||= {};
  g.verifiedSetup[z] ||= {};
  for (const q of candidate.requirements) {
    d.setup[q] = true;
    g.verifiedSetup[z][q] = true;
  }
  d.confirmCandidate = null;
  applyReplacement(id);
}
function replacementEquipmentEditor(g, zone) {
  return `<div class="card"><h3>Add to ${esc(ZONES[zone])}</h3><label class="small" for="replacement-equipment-kind">Equipment</label><select id="replacement-equipment-kind">${EQUIPMENT_LIST.filter(([id]) => id !== 'bodyweight' && id !== 'bike_or_elliptical').map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('')}<option value="custom">Other, unreviewed equipment</option></select><label class="small" for="custom-equipment-name">Name (for other equipment)</label><input id="custom-equipment-name" maxlength="120" placeholder="Describe the actual apparatus"><label class="small" for="custom-equipment-notes">Description / known function</label><input id="custom-equipment-notes" maxlength="500" placeholder="Unknown mechanisms are not used automatically"><label class="small"><input id="equipment-confirm" type="checkbox"> I confirm this equipment is available and stable in ${esc(ZONES[zone])}.</label><button class="btn btn-primary" data-action="replacement-equipment-save">Confirm equipment</button><button class="btn btn-ghost" data-action="replacement-equipment-cancel">Back</button><p class="small">A Scott bench requires a known dumbbell and verified arm support. New unknown equipment is recorded for review; no exercise mechanics are invented.</p></div>`;
}
function saveReplacementEquipment() {
  const d = state.replacementDialog,
    g = replacementGym(),
    zone = state.session.dailyCheckIn.zone,
    id = document.getElementById('replacement-equipment-kind').value;
  if (!document.getElementById('equipment-confirm').checked) {
    d.error = 'Explicitly confirm the equipment and zone first.';
    render();
    return;
  }
  if (id === 'custom') {
    const name = document.getElementById('custom-equipment-name').value.trim(),
      notes = document.getElementById('custom-equipment-notes').value.trim();
    if (name.length < 3 || !notes) {
      d.error = 'Describe the equipment and its known function before recording it for review.';
      render();
      return;
    }
    g.customEquipment ||= [];
    if (g.customEquipment.length >= 30) {
      d.error = 'Custom equipment list is full.';
      render();
      return;
    }
    g.customEquipment.push({
      id: 'custom_' + uid(),
      name,
      notes,
      zone,
      reviewed: false
    });
  } else if (EQUIPMENT_LIST.some(x => x[0] === id)) {
    if (!g.zoneEquipment[zone].includes(id)) g.zoneEquipment[zone].push(id);
    if (zone === 'gym') g.equipment = [...g.zoneEquipment.gym];
    d.unavailableEquipment = d.unavailableEquipment.filter(q => q !== id);
    g.verifiedSetup ||= {};
    g.verifiedSetup[zone] ||= {};
    if (['preacher_bench', 'bench', 'adjustable_bench'].includes(id)) g.verifiedSetup[zone].benchStable = true;else if (['stationary_bike', 'elliptical_trainer', 'treadmill', 'machine_shoulder_press', 'chest_supported_row_machine', 'leg_press_machine', 'seated_leg_curl_machine'].includes(id)) g.verifiedSetup[zone].machineSecured = true;
    d.setup = {
      ...g.verifiedSetup[zone],
      ...d.setup
    };
    if (id === 'preacher_bench') d.setup.benchStable = true;
  } else {
    d.error = 'Choose a known equipment type or record it as unreviewed.';
    render();
    return;
  }
  d.equipmentEditor = false;
  d.error = '';
  persistAll();
  render();
}
function _initializeSessions71() {
  document.addEventListener('keydown', replacementKeydown);
}
function _initializeSessions72() {
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState==='hidden')interruptPerformanceWindow(state.session);
    if (document.visibilityState === 'visible') {
      settleTimers();
      render();
    } else {
      markTimerInterruption();
      persistAll();
    }
  });
}
function _initializeSessions73() {
  window.addEventListener('pagehide', () => {
    updateTimerDraft(activeTimerInfo());
    persistAll();
  });
}
function _initializeSessions74() {
  window.addEventListener('pageshow', () => {
    settleTimers();
    render();
  });
}
function _initializeSessions75() {
  document.addEventListener('pointerdown', unlockAudio, {
    once: true
  });
}
function propagateReps(we, n, value) {
  if (!Number.isInteger(+value) || +value < 1 || +value > 1000) return;
  for (let j=n+1;j<=we.targetSets;j++) {
    if (we.actualSets.some(l=>l.setNumber===j)) continue;
    const d=rowDraft(we,j);
    if (!d.edited?.reps && !d.timer) d.reps=value;
  }
}
function propagateWeight(we, n, value) {
  if (value !== '' && (!Number.isFinite(+value) || +value < 0 || +value > 2000)) return;
  for (let j = n + 1; j <= we.targetSets; j++) {
    if (we.actualSets.some(l => l.setNumber === j)) continue;
    const d = rowDraft(we, j);
    if (!d.edited?.weight) d.weight = value;
  }
}
function saveEditedSet(we, n) {
  const log = we.actualSets.find(x => x.setNumber === n);
  if (!log) return true;
  const d = rowDraft(we, n),
    ex = exerciseForPlan(we),
    sec = d.actualTimeEdited ? parseActualTime(d.timeText) : Number(d.seconds),
    reps = Number(d.reps),
    weight = d.weight === '' ? null : Number(d.weight);
  let error = we.targetDurationSec ? !(sec > 0 && sec <= 86400) : !(Number.isInteger(reps) && reps > 0 && reps <= 1000);
  if (usesWeightedEquipment(ex) && d.weight !== '' && !(Number.isFinite(weight) && weight >= 0 && weight <= 2000)) error = true;
  for (const f of visibleExtras(ex)) {
    const v = d.extras?.[f.key];
    if (v != null && v !== '' && !(Number.isFinite(+v) && +v >= 0 && +v <= 1000)) error = true;
  }
  const el = document.getElementById('edit-status-' + n);
  if (error) {
    if (el) el.textContent = translateText('Enter valid values. The previous logged result is retained.');
    return false;
  }
  if (we.targetDurationSec) {
    if (log.actualDurationSec !== sec) log.timing = {
      source: 'manual',
      precision: 'reported',
      activeSec: null
    };
    log.actualDurationSec = sec;
  } else log.actualReps = reps;
  if (usesWeightedEquipment(ex)) log.actualWeightKg = weight;
  for (const f of visibleExtras(ex)) {
    const v = d.extras?.[f.key];
    if (v === '' || v == null) delete log[f.key];else log[f.key] = +v;
  }
  log.editedAt = Date.now();
  if (el) el.textContent = translateText('Saved automatically.');
  const summary = document.getElementById('logged-summary-' + n);
  if (summary) summary.textContent = loggedSummary(log, ex);
  return true;
}
function changeSets(n, action) {
  const we = currentPlayerItem()?.we;
  if (!we) return;
  const before = we.targetSets;
  if(!we.originalPrescription)we.originalPrescription={targetSets:we.targetSets,targetReps:we.targetReps,targetDurationSec:we.targetDurationSec};
  if(action==='remove'){
    we.setChanges ||= [];
    const removed=we.actualSets.find(x=>x.setNumber===n);
    we.setChanges.push({action:'manual_remove_set',setNumber:n,timestamp:Date.now(),priorTargetSets:before,recorded:!!removed,removedRecord:removed?structuredClone(removed):null});
  }
  (function (n, action) {
    if (currentPlayerItem()?.we.replacedBy) return;
    const {
      we
    } = currentPlayerItem();
    pauseWork();
    state.session.activeTimer = null;
    if (action === 'add' && we.targetSets < 20) we.targetSets++;else if (action === 'remove' && we.targetSets >= 1) {
      we.actualSets = we.actualSets.filter(x => x.setNumber !== n).map(x => ({
        ...x,
        setNumber: x.setNumber > n ? x.setNumber - 1 : x.setNumber
      }));
      const d = {};
      for (let i = 1; i <= we.targetSets; i++) if (i !== n && we.drafts[i]) d[i > n ? i - 1 : i] = we.drafts[i];
      we.drafts = d;
      we.targetSets=Math.max(1,we.targetSets-1);
      we.selectedSet = null;
    }
    refreshPrediction(state.session);
    persistAll();
    render();
  })(n, action);
  if (action === 'add' && we.targetSets > before) {
    we.setChanges ||= [];
    we.setChanges.push({
      action: 'manual_add_set',
      setNumber: we.targetSets,
      timestamp: Date.now()
    });
    persistAll();
  }
}
function logSet(n) {
  if (currentPlayerItem()?.we.actualSets.some(l => l.setNumber === n)) {
    saveEditedSet(currentPlayerItem().we, n);
    persistAll();
    return;
  }
  (function (n) {
    if (currentPlayerItem()?.we.actualSets.some(x => x.setNumber === n)) return;
    if (currentPlayerItem()?.we.replacedBy) return;
    settleTimers();
    const s = state.session,
      {
        we,
        ex
      } = currentPlayerItem(),
      d = rowDraft(we, n);
    if (s.clock.runningSince == null) {
      interruptPerformanceWindow(s);
      if(s.timing?.pauseStartedWallAt!=null){s.timing.pausedWallMs+=Math.max(0,Date.now()-s.timing.pauseStartedWallAt);delete s.timing.pauseStartedWallAt;}
      resumeClock();
    }
    const existing = we.actualSets.find(x => x.setNumber === n);
    const isTimed = !!we.targetDurationSec;
    if (d.timer?.continuous && d.timer.parts === 2 && d.timer.side === 0 && !d.actualTimeEdited) d.sidesCompleted=1;
    const a = activeTimerInfo();
    pauseWork();
    if (a?.exerciseIndex === s.playerIndex && a?.setNumber === n) updateTimerDraft(a);
    let actual = isTimed ? (d.actualTimeEdited ? parseActualTime(d.timeText) : Number(d.seconds)) : Number(d.reps);
    if (!Number.isFinite(actual) || actual < 1 || actual > 86400 || !Number.isInteger(actual) || !isTimed && actual > 1000) {
      state.notice = isTimed ? 'Enter the actual seconds held, or run the timer first.' : 'Enter the actual whole number of reps completed.';
      persistAll();
      render();
      return;
    }
    const weight = d.weight === '' ? null : fromDisplay(Number(d.weight));
    if (weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 2000)) {
      state.notice = 'Enter a valid non-negative weight.';
      persistAll();
      render();
      return;
    }
    const log = {
      sidesCompleted: ex.perSide && isTimed ? d.actualTimeEdited ? (d.timeEditScope==='current_side'&&d.timer?.continuous?d.timer.side+1:2) : d.sidesCompleted || (d.timer?.continuous ? d.timer.side + 1 : undefined) : undefined,
      setNumber: n,
      ...(we.doseMode?{doseMode:we.doseMode}:{}),
      completed: true,
      timestamp: Date.now(),
      ...(isTimed ? {
        targetDurationSec: d.targetDurationSec ?? we.targetDurationSec,
        actualDurationSec: actual
      } : {
        targetReps: we.targetReps,
        actualReps: actual
      }),
      timing: {
        source: d.timer?.measuredFromStart && timerElapsed(d.timer) > 0 ? 'set_timer' : 'manual',
        precision: !d.actualTimeEdited && !d.timer?.interrupted && d.timer?.measuredFromStart && timerElapsed(d.timer) > 0 && (!isTimed || Math.abs(timerElapsed(d.timer) / 1000 - actual) < 1) ? 'measured' : 'reported',
        activeSec: d.timer?.measuredFromStart ? Math.floor(timerElapsed(d.timer) / 1000) : null
      },
      actualWeightKg: weight,
      countScope: ex.perSide ? isTimed ? 'both_sides_total_seconds' : 'reps_per_side' : 'total',
      perSide: !!ex.perSide,
      loadPlan: we.loadPlan
    };
    if (isTimed) for (const f of visibleExtras(ex)) {
      const v = Number(d.extras?.[f.key] ?? f.default ?? '');
      if (d.extras?.[f.key] !== '' && d.extras?.[f.key] != null && Number.isFinite(v) && v >= 0 && v <= 1000) log[f.key] = v;
    }
    log.performance=performanceObservation(s,we,n,log,elapsedMsAt(s));
    delete s.performanceWindow;
    if (existing) we.actualSets[we.actualSets.indexOf(existing)] = log;else we.actualSets.push(log);
    we.actualSets.sort((a, b) => a.setNumber - b.setNumber);
    we.skipped = false;
    s.activeTimer = null;
    we.selectedSet = null;
    state.notice = '';
    carryForward(we, log);
    offerUnknownWeight(we, ex, weight);
    const next = currentSet(we);
    refreshPrediction(s);
    persistAll();
    if (existing) {
      render();
      return;
    }
    if (next) {
      startRest(Math.max(20, we.restBetweenSetsSec || 0), null, next);
    } else advanceAfterExercise(we.restBetweenExercisesSec);
  })(n);
  const we = currentPlayerItem()?.we,
    log = we?.actualSets.find(l => l.setNumber === n);
  if (log?.actualWeightKg != null) {
    propagateWeight(we, n, String(log.actualWeightKg));
    persistAll();
  }
}
function partialActivity(event) {
  if (event.partialActivity) return event.partialActivity;
  const w = event.originalRecord;
  if (!w) return [];
  return Object.entries(w.drafts || {}).filter(([n, d]) => !w.actualSets.some(l => l.setNumber === +n) && (d.timer?.measuredFromStart || d.actualTimeEdited) && Number(d.seconds) > 0).map(([n, d]) => ({
    setNumber: +n,
    status: 'interrupted',
    actualDurationSec: Number(d.seconds),
    countScope: exerciseForPlan(w)?.perSide ? 'both_sides_total_seconds' : 'total',
    sidesCompleted: d.timer?.parts === 2 ? d.timer.side + 1 : 1,
    provenance: {
      source: d.actualTimeEdited ? 'reported_draft' : 'archived_set_timer',
      precision: d.actualTimeEdited || d.timer?.interrupted ? 'reported' : 'measured',
      interrupted: !!d.timer?.interrupted
    },
    logged: false
  }));
}
function replacementEvent(d, outcome, replacement = null) {
  const e = function (d, outcome, replacement = null) {
    const s = state.session,
      item = replacementTarget(d),
      original = JSON.parse(JSON.stringify(item.we));
    return {
      id: uid(),
      sessionId: s.id,
      outcome,
      originalInstanceId: original.instanceId,
      originalExerciseId: original.exerciseId,
      replacementInstanceId: replacement?.instanceId || null,
      replacementExerciseId: replacement?.exerciseId || null,
      reason: d.reason,
      notes: d.notes.trim(),
      timestamp: Date.now(),
      completedSetsBefore: original.actualSets.length,
      originalTargetSets: original.targetSets,
      remainingSets: Math.max(0, original.targetSets - original.actualSets.length),
      originalRecord: original,
      conditions: {
        zone: s.dailyCheckIn.zone,
        seaState: d.seaState,
        unavailableEquipment: [...d.unavailableEquipment],
        setup: {
          ...d.setup
        }
      },
      estimatedSecBefore: s.estimatedSec || estimatedSeconds(s)
    };
  }(d, outcome, replacement);
  e.originalBlock = replacementTarget(d)?.block;
  e.originalExerciseName = findExercise(e.originalExerciseId)?.name;
  e.replacementExerciseName = replacement ? findExercise(replacement.exerciseId)?.name : null;
  e.partialActivity = partialActivity(e);
  return e;
}
function extraReplacementSets(s, e) {
  const w = flatSequence(s).find(x => x.we.instanceId === e.replacementInstanceId)?.we;
  return w ? Math.max(0, w.targetSets - e.remainingSets) : 0;
}
function replacementPlayerNotice(we) {
  return function (we) {
    const s = state.session;
    let html = '';
    if (we.replacedBy) html += `<div class="notice">Remaining work moved to ${esc(findExercise(we.replacedBy.exerciseId)?.name)}.<button class="btn btn-ghost btn-sm" data-action="replacement-successor" data-instance="${esc(we.replacedBy.instanceId)}">Go to replacement →</button></div>`;
    const event = (s.replacements || []).find(e => e.id === we.replacesEventId);
    if (event) html += `<div class="notice">Replacing ${esc(findExercise(event.originalExerciseId)?.name)} · ${esc(REPLACEMENT_REASONS[event.reason])}. ${event.completedSetsBefore} original set(s) retained.</div>`;
    const unavailable = replacementConstraints(s).unavailableEquipment || [];
    const assessment = assessExercise(findExercise(we.exerciseId), replacementGym(s), {...s.dailyCheckIn, unavailableEquipment:unavailable}, 'preference', s);
    const issues = [...assessment.hard, ...assessment.missing.map(key=>'Confirm '+REPLACEMENT_SETUP[key])];
    if (!we.replacedBy && issues.length) html += `<div class="notice error">${esc(issues.join(' · '))}. Replace or skip if unsuitable; previous logs stay intact.</div>`;
    return html;
  }(we) + (state.session.replacements || []).filter(e => e.id === we.replacesEventId).map(partialHTML).join('');
}
function replacementDiagnostics(d) {
  const item = replacementTarget(d),
    c = replacementContext(d),
    g = replacementGym(),
    group = new Map();
  for (const ex of EXERCISES) {
    if (ex.id === item.ex.id || !movementSimilarity(item.ex, ex)) continue;
    const p = replacementProblems(ex, g, c, d.reason);
    if (!p.hard.length) continue;
    const why = p.hard.join('; ');
    if (!group.has(why)) group.set(why, []);
    group.get(why).push(ex.name);
  }
  return [...group].slice(0, 8).map(([why, names]) => ({
    ex: {
      name: names.slice(0, 2).join(' / ') + (names.length > 2 ? ' + ' + (names.length - 2) + ' others' : '')
    },
    why
  }));
}
function manualEditable(we) {
  return we?.origin === 'manual_addition' && !we.actualSets.length && !we.replacedBy && !we.replacesEventId && !Object.values(we.drafts || {}).some(d => d.timer && timerElapsed(d.timer) > 0 || d.actualTimeEdited && Number(d.seconds) > 0);
}
function addContext() {
  return {
    ...replacementContext(null),
    setup: {
      ...resolvedSetup(),
      ...(state.addDialog?.setup || {})
    }
  };
}
function manualOptions() {
  return libraryCandidates('add');
}
function closeAddExercise() {
  state.addDialog = null;
  persistAll();
  render();
}
function needsWork(we) {
  return !we.skipped && !we.replacedBy && currentSet(we) != null;
}
function nextUnfinishedIndex(s, after = s.playerIndex, includeCurrent = false) {
  const seq = flatSequence(s);
  for (let step = includeCurrent ? 0 : 1; step < seq.length + (includeCurrent ? 0 : 1); step++) {
    const i = (Math.max(0, after) + step) % seq.length;
    if (needsWork(seq[i].we)) return i;
  }
  return null;
}
function showPlanCompleted(){
 const s=state.session;if(!s)return;
 s.activeTimer=null;s.rest=null;state.playerView='plan';state.planOpen=true;
 s.notice='';
 persistAll();render();
}
function advanceAfterExercise(restSec = 0) {
  const s = state.session;
  if (!s) return;
  const i = nextUnfinishedIndex(s);
  if (i == null) {
    showPlanCompleted();
    return;
  }
  startRest(restSec, i, currentSet(flatSequence(s)[i].we));
}
function appropriatePosition(s) {
  if (!s || s.endedAt) return;
  const seq = flatSequence(s);
  if (!seq.length) return;
  if (s.rest) {
    if (s.rest.nextIndex != null && !needsWork(seq[s.rest.nextIndex]?.we || {})) {
      s.rest.nextIndex = nextUnfinishedIndex(s);
      s.rest.nextSet = s.rest.nextIndex != null ? currentSet(seq[s.rest.nextIndex].we) : null;
    }
    return;
  }
  if (!seq[s.playerIndex] || !needsWork(seq[s.playerIndex].we)) {
    const i = nextUnfinishedIndex(s, s.playerIndex || 0, true);
    if (i != null) s.playerIndex = i;
  }
}
function resumeSession() {
  appropriatePosition(state.session);
  if(!flatSequence(state.session).some(x=>needsWork(x.we)))state.playerView='plan';
  (function () {
    const s = state.session;
    initTiming(s);
    if (s.timing?.pauseStartedWallAt != null) {
      s.timing.pausedWallMs += Math.max(0, Date.now() - s.timing.pauseStartedWallAt);
      delete s.timing.pauseStartedWallAt;
    }
    resumeClock();
    if (state.session.rest && !state.session.rest.running) {
      const r = state.session.rest;
      r.running = true;
      r.deadline = Date.now() + r.remainingMs;
    }
    state.route = 'player';
    syncTiming(s);
    persistAll();
    render();
  })();
}
function restAction(action) {
  appropriatePosition(state.session);
  (function (action) {
    lastRestBeat = null;
    (function (action) {
      settleTimers();
      const r = state.session?.rest;
      if (!r) return;
      if (action === 'skip') {
        if(state.session.clock.runningSince==null)resumeSession();
        trackPhase(state.session, 'waiting', {
          context: 'unclassified'
        }, elapsedMsAt(state.session), {
          restEnd: 'skipped'
        });
        if (r.nextIndex != null) state.session.playerIndex = r.nextIndex;
        state.session.rest = null;
        const ready=currentPlayerItem();if(ready){if(r.nextSet!=null)ready.we.selectedSet=r.nextSet;state.pendingSetAnchor='set-'+ready.we.instanceId+'-'+currentSet(ready.we);beginPerformanceWindow(state.session,ready.we,r.nextSet||currentSet(ready.we),Date.now(),elapsedMsAt(state.session));}
        state.session.notice = 'Rest skipped. Start the next set when ready.';
      } else if (action === 'pause') {
        if (r.running) {
          pauseSession();
        } else {
          const session=state.session;
          if(session.clock.runningSince==null){
            if(session.timing?.pauseStartedWallAt!=null){session.timing.pausedWallMs+=Math.max(0,Date.now()-session.timing.pauseStartedWallAt);delete session.timing.pauseStartedWallAt;}
            resumeClock();
          }
          r.running = true;
          r.deadline = Date.now() + r.remainingMs;
        }
      } else {
        r.remainingMs = Math.min(3600000, Math.max(0, remaining(r) + (action === 'plus' ? 10000 : -10000)));
        r.deadline = Date.now() + r.remainingMs;
        r.total = Math.max(r.total, r.remainingMs / 1000);
      }
      persistAll();
      if (settleTimers()) {}
      render();
    })(action);
  })(action);
}
function settleTimers() {
  if (state.session?.rest) appropriatePosition(state.session);
  return function () {
    const s = state.session;
    if (!s) return false;
    let changed = false;
    const info = activeTimerInfo(),
      t = info?.timer;
    if (t?.running) {
      let guard = 0;
      while (t.running && !t.milestoneReached && Date.now() >= t.deadline && guard++ < 6) {
        const at = t.deadline;
        if (t.stage === 'prepare') {
          trackPhase(s, t.interrupted ? 'waiting' : 'work', t.interrupted ? {
            context: 'timer_unverified'
          } : setTimingMeta(info), elapsedMsAt(s, at));
          signal();
          t.stage = 'work';
          t.segmentMs = t.totalMs / t.parts;
          t.remainingMs = t.segmentMs;
          t.deadline = at + t.segmentMs;
        } else if (t.stage === 'work') {
          if (t.continuous) {
            trackPhase(s, 'waiting', {
              context: 'unclassified'
            }, elapsedMsAt(s, at));
            t.completedMs += t.segmentMs;
            t.segmentMs = 0;
            t.stage = 'ready';
            t.running = false;
            t.milestoneReached = true;
            t.overrunMs = 0;
            t.overrunSince = null;
            t.remainingMs = 0;
            s.notice = '';
            signal();
            changed = true;
            break;
          }
          trackPhase(s, 'waiting', {
            context: 'unclassified'
          }, elapsedMsAt(s, at));
          t.completedMs += t.segmentMs;
          t.stage = 'ready';
          t.running = false;
          t.remainingMs = 0;
          t.completedMs = t.totalMs;
          s.notice = 'Tempo target reached. Log only completed reps.';
          signal();
        }
        changed = true;
        updateTimerDraft(info);
      }
      updateTimerDraft(info);
    }
    const r = s.rest;
    if (r?.running && Date.now() >= r.deadline) {
      trackPhase(s, 'waiting', {
        context: 'unclassified'
      }, elapsedMsAt(s, r.deadline), {
        restEnd: 'completed'
      });
      s.rest = null;
      if (r.nextIndex != null) s.playerIndex = r.nextIndex;
      if (r.nextSet != null) {
        const item = flatSequence(s)[s.playerIndex];
        if (item) {item.we.selectedSet = r.nextSet;state.pendingSetAnchor='set-'+item.we.instanceId+'-'+r.nextSet;}
      }
      const ready=currentPlayerItem();if(ready){state.pendingSetAnchor='set-'+ready.we.instanceId+'-'+currentSet(ready.we);beginPerformanceWindow(s,ready.we,r.nextSet||currentSet(ready.we),r.deadline,elapsedMsAt(s,r.deadline));}
      s.notice = 'Rest complete · ready for the next ' + (r.nextIndex != null ? 'exercise' : 'set') + '. Start when ready.';
      signal();
      changed = true;
    }
    syncTiming(s);
    if (changed) persistAll();
    return changed;
  }();
}
function replacementPlan(ex, original, reason, g, c, learning) {
  const w = function (ex, original, reason, g, c = state.session.dailyCheckIn, learning = createTimingContext(c)) {
    const load = suggestedLoad(ex, state.profile, g),
      sets = original.targetSets - original.actualSets.length;
    let reps = ex.defaultReps || null,
      duration = ex.defaultDurationSec || null;
    if (reason === 'too_difficult') {
      if (reps) reps = Math.max(4, Math.min(reps, original.targetReps || reps));
      if (duration) duration = Math.min(duration, original.targetDurationSec || duration);
    }
    return timingForPlan(useHistoryTarget({
      instanceId: uid(),
      exerciseId: ex.id,
      targetSets: sets,
      targetReps: reps,
      targetDurationSec: duration,
      restBetweenSetsSec: Math.max(ex.defaultRestSec ?? 30, reason === 'too_difficult' ? 45 : 0),
      restBetweenExercisesSec: Math.max(45, ex.defaultRestSec || 0),
      suggestedWeightKg: load.kg,
      suggestedWeightText: load.text,
      loadPlan: load.plan || null,
      actualSets: [],
      perSide: !!ex.perSide,
      drafts: {},
      skipped: false
    }, ex, g, c), ex, c, learning);
  }(ex, original, reason, g, c, learning);
  if (ex.id === 'SG-0247') {
    w.targetReps = null;
    w.targetDurationSec = ropeDose(state.session).seconds;
    w.restBetweenSetsSec = w.baseRestBetweenSetsSec = 45;
  }
  if(original.doseMode==='warmup_continuous'&&ex.sessionRoles?.includes('warmup')){
    w.doseMode='warmup_continuous';w.targetReps=null;w.perSide=false;w.targetSets=ex.id==='SG-0247'?ropeDose(state.session).sets:1;
    const source=findExercise(original.exerciseId),similar=source&&source.position===ex.position&&replacementMeta(source).difficulty===replacementMeta(ex).difficulty;
    // Different mechanics receive their own useful dose; floor conditioning is not marching.
    const floor=ex.position==='floor'||/climber|inchworm|burpee/i.test(ex.name);
    w.targetDurationSec=ex.id==='SG-0247'?ropeDose(state.session).seconds:similar?original.targetDurationSec:floor?Math.min(60,w.targetDurationSec||45):Math.min(original.targetDurationSec||180,Math.max(60,w.targetDurationSec||120));
    if(w.progression)w.progression={...w.progression,reason:'Warm-up dose adjusted for the replacement movement'};
  }
  return exerciseRestPolicy(w,ex,c,state.session.profileSnapshot);
}
function locateInstance(s, id) {
  for (const [block, rows] of Object.entries(s.blocks)) {
    const index = rows.findIndex(w => w.instanceId === id);
    if (index >= 0) return {
      block,
      rows,
      index,
      we: rows[index]
    };
  }
  return null;
}
function insertAtContext(s, we, beforeId, afterId) {
  const own = locateInstance(s, we.instanceId);
  if (!own) return;
  const target = locateInstance(s, beforeId || afterId);
  if (!target || target.we === we) return;
  own.rows.splice(own.index, 1);
  const at = target.rows.indexOf(target.we);
  target.rows.splice(at + (afterId ? 1 : 0), 0, we);
}
function openAddExercise(edit = false) {
  interruptPerformanceWindow(state.session);
  const s = state.session,
    item = currentPlayerItem(),
    timer = activeTimerInfo(),
    worked = !!item && (item.we.actualSets.length > 0 || timer?.we === item.we && timerElapsed(timer.timer) > 0),
    context = s?.rest?.nextIndex != null ? flatSequence(s)[s.rest.nextIndex] : item;
  (function (edit = false) {
    const s = state.session;
    if (!s || s.finished || flatSequence(s).length >= 300) return;
    settleTimers();
    const r = s.rest,
      restWasRunning = !!r?.running;
    const w = edit ? currentPlayerItem().we : null;
    state.addDialog = {
      search: '',
      exerciseId: w?.exerciseId || null,
      editInstanceId: w?.instanceId || null,
      sets: String(w?.targetSets || 1),
      reps: String(w?.targetReps || 10),
      seconds: String(w?.targetDurationSec || 30),
      weight: w?.suggestedWeightKg != null ? String(w.suggestedWeightKg) : '',
      setup: resolvedSetup(),
      restWasRunning,
      returnRoute: state.route
    };
    render();
    persistAll();
  })(edit);
  const d = state.addDialog;
  if (!d) return;
  d.libraryTab = 'best';
  d.libraryFilter = '';
  d.selectionMode = 'add';
  if (!edit && !s.endedAt && context && needsWork(context.we)) {
    if (worked && context === item) {
      d.afterInstanceId = item.we.instanceId;
      d.keepCurrentId = item.we.instanceId;
    } else d.beforeInstanceId = context.we.instanceId;
  }
  d.hereBeforeInstanceId=d.beforeInstanceId||null;
  d.hereAfterInstanceId=d.afterInstanceId||null;
  d.position='here';
  if (edit) {
    d.selectedId = d.exerciseId;
    d.parameterReady = true;
  }
  render();
}
function appendManual() {
 const s=state.session,d=state.addDialog;
 if(!s||!d||storageConflict)return;
 settleTimers();
 const before=flatSequence(s),currentId=currentPlayerItem()?.we.instanceId,
 activeId=s.activeTimer?before[s.activeTimer.exerciseIndex]?.we.instanceId:null,
 restId=s.rest?.nextIndex!=null?before[s.rest.nextIndex]?.we.instanceId:null,
 wasEnded=!!s.endedAt,ex=findExercise(d.exerciseId),option=manualOptions().find(x=>x.ex.id===d.exerciseId),
 sets=+d.sets,target=ex?.defaultDurationSec?parseActualTime(d.seconds):+d.reps,kg=d.weight===''?null:+d.weight;
 if(!option||option.hard.length||!Number.isInteger(sets)||sets<1||sets>20||!Number.isInteger(target)||target<1||target>(ex.defaultDurationSec?3600:1000)||kg!=null&&(!Number.isFinite(kg)||kg<0||kg>2000)){
  d.error='Check target values and current sea/location restrictions.';render();return;
 }
 const old=d.editInstanceId?before.find(x=>x.we.instanceId===d.editInstanceId):null;
 if(d.editInstanceId&&(!old||!manualEditable(old.we)||old.we.exerciseId!==ex.id)){
  d.error='Only unperformed manual additions can be edited.';render();return;
 }
 const w=old?.we||makeExtraPlan(ex,s,sets);
 Object.assign(w,{targetSets:sets,targetReps:ex.defaultDurationSec?null:target,targetDurationSec:ex.defaultDurationSec?target:null,origin:'manual_addition',suggestedWeightKg:kg,entryWeightKg:kg,drafts:{}});
 w.addedAt??=Date.now();
 if(kg!=null)w.suggestedWeightText=`Editable manual load: ${kg} kg ${ex.equipmentRequired.includes('fixed_dumbbells')?'per dumbbell':ex.equipmentRequired.some(q=>['barbell','ez_curl_bar'].includes(q))||ex.catalog?.loadKind==='total'?'total':'stack setting'}.`;
 if(!old){s.blocks.cooldown.push(w);const rows=flatSequence(s),afterId=d.atEnd?rows.at(-2)?.we.instanceId:d.afterInstanceId,beforeId=d.atEnd?null:d.beforeInstanceId;insertAtContext(s,w,beforeId,afterId);}
 delete s.endedAt;delete s.elapsedSec;if(wasEnded)resumeClock();
 const after=flatSequence(s);
 s.playerIndex=Math.max(0,after.findIndex(x=>x.we.instanceId===(activeId?currentId:d.keepCurrentId||w.instanceId)));
 if(s.activeTimer&&activeId)s.activeTimer.exerciseIndex=after.findIndex(x=>x.we.instanceId===activeId);
 if(s.rest&&restId)s.rest.nextIndex=after.findIndex(x=>x.we.instanceId===(d.beforeInstanceId===restId?w.instanceId:restId));
 state.addDialog=null;state.route='player';state.planOpen=true;
 s.notice=old?'Exercise targets updated.':'Exercise added at your selected position. Recorded work is unchanged.';
 refreshPrediction(s);persistAll();render();
}
function reorderCurrent(direction) {
  const s = state.session,
    seq = flatSequence(s),
    item = currentPlayerItem(),
    target = seq[s.playerIndex + direction];
  if (!item || !target || s.endedAt) return;
  pauseWork();
  trackPhase(s, 'waiting', {
    context: 'unclassified'
  }, elapsedMsAt(s), {
    restEnd: 'abandoned'
  });
  s.activeTimer = null;
  s.rest = null;
  insertAtContext(s, item.we, direction < 0 ? target.we.instanceId : null, direction > 0 ? target.we.instanceId : null);
  s.playerIndex = flatSequence(s).findIndex(x => x.we.instanceId === item.we.instanceId);
  refreshPrediction(s);
  persistAll();
  render();
}
function manualControls(we) {
  return function (we) {
    return `<div class="manual-controls"><button class="btn btn-secondary" data-action="add-exercise">＋ Add Exercise</button>${manualEditable(we) ? '<div class="btn-row"><button class="btn btn-ghost btn-sm" data-action="edit-manual">Edit added exercise</button><button class="btn btn-ghost btn-sm" data-action="remove-manual">Remove added exercise</button></div>' : ''}</div>`;
  }(we);
}
function timerDisplay(t) {
  return t.continuous && t.stage === 'ready' ? actualTimeInputValue(t.reportedSideSec??Math.round((timerElapsed(t)-(t.sideDurationsMs||[]).reduce((a,b)=>a+b,0))/1000)) : t.continuous && t.stage !== 'prepare' ? formatTime(Math.ceil(remaining(t) / 1000)) : function (t) {
    if (t.continuous && t.milestoneReached) return formatTime(timerElapsed(t) / 1000);
    return formatTime(t.mode === 'reps' && t.stage !== 'prepare' ? Math.floor(timerElapsed(t) / 1000) : Math.ceil(remaining(t) / 1000));
  }(t);
}
function timerText(t, ex) {
  return t?.continuous ? t.stage === 'ready' ? t.parts === 2 && t.side === 0 ? 'Side 1 complete · Next side, or log a partial result' : '' : t.stage === 'prepare' ? t.side ? 'Switch sides · get ready' : 'Get into position' : 'Work with control' + (t.parts === 2 ? ' · side ' + (t.side + 1) + ' of 2' : '') : function (t, ex) {
    return ['SG-0234', 'ex_treadmill_walk'].includes(ex.id) && t?.stage === 'work' ? 'Walk at a comfortable pace; stop if footing is uncertain.' : function (t, ex) {
      if (!t) return '3-second preparation before starting';
      if (t.stage === 'prepare') return t.side ? 'Switch sides · get ready' : 'Get into position';
      if (t.stage === 'ready') return '';
      if (t.continuous) return `${t.parts === 2 ? 'Side ' + (t.side + 1) + ' of 2 · ' : ''}${t.milestoneReached ? 'Target reached · continuing · ' + formatTime(timerElapsed(t) / 1000) + ' total' : 'Work toward target'}${t.interrupted ? ' · confirm time after interruption' : ''}`;
      if (t.mode === 'reps') return 'Count reps with control · Log to confirm';
      if(ex.tempoPhases){
        const phases=ex.tempoPhases,cycle=phases.reduce((a,p)=>a+p.seconds,0),elapsed=(t.segmentMs-remaining(t))/1000;
        const phase=elapsed%cycle<phases[0].seconds?phases[0]:phases[1];
        return phase.label+' · '+phase.seconds+' seconds · rep '+Math.min(Math.floor(t.totalMs/(cycle*1000)),Math.floor(elapsed/cycle)+1);
      }
      return 'Hold / move with control';
    }(t, ex);
  }(t, ex);
}
function upgradeActiveTimers() {
  (function () {
    const s = state.session;
    if (!s || s.endedAt) return;
    const info = activeTimerInfo(s),
      t = info?.timer;
    if (t?.running && (!t.lastObservedAt || Date.now() - t.lastObservedAt > 15000)) {
      t.interrupted = true;
      trackPhase(s, 'waiting', {
        context: 'timer_unverified'
      }, elapsedMsAt(s, t.lastObservedAt || s.clock.runningSince || Date.now()));
    }
    if (t && info.we.targetDurationSec && t.stage !== 'ready') {
      t.continuous = true;
      t.overrunMs ||= 0;
      t.overrunSince ??= null;
      t.sideDurationsMs ||= [];
      t.milestoneReached ??= false;
    }
  })();
  const s = state.session;
  if (!s || s.endedAt) return;
  for (const {
    we
  } of flatSequence(s)) {
    if (!we.targetDurationSec) continue;
    for (const [n, d] of Object.entries(we.drafts || {})) {
      if (we.actualSets.some(l => l.setNumber === +n) || !d.timer?.continuous) continue;
      const t = d.timer;
      if ((t.milestoneReached || t.overrunMs > 0 || t.overrunSince != null) && !(t.stage === 'ready' && t.overrunMs === 0 && t.overrunSince == null && t.segmentMs === 0)) {
        const observed = Math.max(Number(d.seconds) || 0, Math.floor(timerElapsed(t) / 1000));
        d.legacyObservedDurationSec = observed;
        s.notice = 'Timer stopped. Confirm the recorded Actual Time before logging.';
        t.running = false;
        t.stage = 'ready';
        t.completedMs = Math.min(observed * 1000, 86400000);
        t.segmentMs = 0;
        t.remainingMs = 0;
        t.overrunSince = null;
        t.overrunMs = 0;
        d.seconds = String(observed);
        if (s.activeTimer?.setNumber === +n && flatSequence(s)[s.activeTimer.exerciseIndex]?.we === we) s.activeTimer = null;
      }
    }
  }
}
function hydrateLoggedDraft(we, n) {
  const log = we.actualSets.find(l => l.setNumber === n);
  if (!log) return;
  const d = rowDraft(we, n);
  d.reps = String(log.actualReps ?? '');
  d.seconds = String(log.actualDurationSec ?? '');
  d.weight = log.actualWeightKg == null ? '' : String(log.actualWeightKg);
  delete d.timeText;
  d.actualTimeEdited = false;
  d.extras = Object.fromEntries((EXTRA_FIELDS[we.exerciseId] || []).filter(f => log[f.key] != null).map(f => [f.key, String(log[f.key])]));
}
function resolvedSetup(s=state.session,zone=s.dailyCheckIn.zone){
 const prior=replacementConstraints(s,zone),c=s.dailyCheckIn,today=new Date().toDateString();
 const setup=effectiveSetup(replacementGym(s),{...c,zone,setupCheckedDay:{...(c.setupCheckedDay||{}),[zone]:c.setupCheckedDay?.[zone]||new Date(s.startedAt).toDateString()}});
 for(const [key,value]of Object.entries(prior.setup||{})){
  if(zone==='deck'&&value===true&&['deckSurface','motionStable','jumpClearance','operationalClear','motionControlled'].includes(key)&&(prior.setupContext?.day||new Date(s.startedAt).toDateString())!==today)continue;
  setup[key]=value;
 }
 return setup;
}
function replacementContext(d = state.replacementDialog) {
  const s = state.session,
    zone = s.dailyCheckIn.zone,
    prior = replacementConstraints(s, zone);
  return {
    ...s.dailyCheckIn,
    setupByZone:{},
    setupCheckedDay:{...(s.dailyCheckIn.setupCheckedDay||{}),[zone]:prior.setupContext?.day||new Date(s.startedAt).toDateString()},
    seaState: d?.seaState || s.dailyCheckIn.seaState,
    unavailableEquipment: d?.unavailableEquipment || prior.unavailableEquipment || [],
    setup: {
      ...resolvedSetup(s, zone),
      ...(d?.setup || {})
    },
    painReported: prior.painReported || s.replacementPainReported || false
  };
}
function libraryState(mode) {
  return mode === 'replace' ? state.replacementDialog : state.addDialog;
}
function libraryMode() {
  return state.replacementDialog ? 'replace' : 'add';
}
function libraryContext(mode) {
  const d = libraryState(mode);
  return replacementContext({
    ...d,
    seaState: state.session.dailyCheckIn.seaState,
    setup: resolvedSetup()
  });
}
function libraryCandidates(mode) {
  const s = state.session,
    d = libraryState(mode),
    c = libraryContext(mode),
    g = replacementGym(s),
    source = mode === 'replace' ? replacementTarget(d) : null,
    assessment = recoveryAssessment(c),
    used = new Set(flatSequence(s).filter(x => !x.we.skipped && !x.we.replacedBy).map(x => replacementMeta(x.ex).variant));
  return EXERCISES.filter(ex=>(!!ex.aquatic===(c.zone==='pool'))&&(!source||ex.id!==source.ex.id)).map(ex => {
    const problems = replacementProblems(ex, g, c, d.reason || 'preference', s),
      similarity = source ? movementSimilarity(source.ex, ex) : null,
      manualHard = problems.hard.filter(reason=>!/^Equipment not enabled here:/.test(reason)&&!/^No known dumbbell weights/.test(reason)&&!/^Empty-bar weight unverified/.test(reason));
    let score = (similarity?.points || 0) * 10 - manualHard.length * 90 - problems.missingEquipment.length*12 - localFatigue(ex, assessment) * 3 - environmentPenalty(ex, c) * 5 - (problems.headroomCaution?160:0);
    if(source&&used.has(replacementMeta(ex).variant))score-=300;
    if(source?.ex.aquatic&&!!ex.swimming!==!!source.ex.swimming)score-=80;
    if(s.profileSnapshot.goal==='strength'&&['main','core'].includes(ex.category))score+=20;
    if(s.profileSnapshot.goal==='weight_loss'&&['cardio','step','knee_dominant','horizontal_push'].includes(replacementMeta(ex).pattern))score+=20;
    if (!source) {
      score += isAbdominal(ex) && !coreCovered(s) ? 150 : 0;
      score += used.has(replacementMeta(ex).variant) ? -30 : 30;
      score -= replacementMeta(ex).difficulty * (c.energy === 'low' ? 8 : 3);
    }
    return {
      ex,
      hard: manualHard,
      missing: [],
      missingEquipment: problems.missingEquipment,
      cautions: [...(problems.headroomCaution?[problems.headroomCaution]:[]),...manualHard, ...(problems.missingEquipment.length ? ['Equipment is not in the saved inventory: '+problems.missingEquipment.map(equipmentName).join(', ')] : [])],
      score,
      similarity
    };
  }).sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name));
}
function libraryVisible(mode) {
  const d = libraryState(mode),
    query = (d.search || '').trim().toLowerCase();
  let rows = libraryCandidates(mode);
  if (query) {
    const normalized=query.replace(/[^a-z0-9]+/g,' ').trim();
    rows=rows.filter(x=>librarySearchMatches(x.ex,query)).sort((a,b)=>{
      const score=ex=>{const name=ex.name.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();return name===normalized?1000:name.startsWith(normalized)?500:name.includes(normalized)?250:0;};
      return score(b.ex)-score(a.ex)||b.score-a.score||a.ex.name.localeCompare(b.ex.name);
    });
  }
  if (!query && d.libraryTab === 'muscles' && d.libraryFilter) rows = rows.filter(x => x.ex.muscleGroup === d.libraryFilter);
  if (!query && d.libraryTab === 'equipment' && d.libraryFilter) rows = rows.filter(x => x.ex.equipmentRequired.includes(d.libraryFilter));
  const seen=new Set();
  return rows.filter(x=>{const key=['SG-0191','ex_bicycle_crunch'].includes(x.ex.id)?'bicycle crunch':['SG-0234','SG-0235','ex_treadmill_walk'].includes(x.ex.id)?'treadmill walk':x.ex.equipmentRequired.includes('stationary_bike')?'stationary bike':x.ex.name.trim().toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
}
function librarySearchMatches(ex, query) {
  const words = text => text.toLowerCase().replace(/[^a-zа-яё0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const aliases = ex.id === 'deck_core' ? 'standing knee to elbow standing elbow to knee cross body knee raise crunch' : ex.equipmentRequired.includes('stationary_bike')||/bike/i.test(ex.name)&&!/bicycle/i.test(ex.name) ? 'bicycle cycling cycle stationary exercise bike велосипед велотренажер велотренажёр' : '';
  const haystack = words(ex.name + ' '+localizedInstruction(ex.id,null)?.name+' ' + ex.id + ' ' + aliases+' '+(ex.searchAliases||''));
  return words(query).every(word => haystack.some(token => token.includes(word)));
}
function libraryMuscleContext(mode) {
  const d = libraryState(mode), rows = flatSequence(state.session);
  const item = mode === 'replace' ? replacementTarget(d) : rows.find(x => x.we.instanceId === (d.beforeInstanceId || d.afterInstanceId)) || currentPlayerItem();
  return item?.ex?.muscleGroup || null;
}
function openReplacement(instanceId = null) {
  interruptPerformanceWindow(state.session);
  (function (instanceId = null) {
    settleTimers();
    const s = state.session;
    if (!s || s.endedAt) return;
    ensureWorkoutIds(s);
    const r = s.rest,
      idx = instanceId ? flatSequence(s).findIndex(x => x.we.instanceId === instanceId) : r?.nextIndex ?? s.playerIndex,
      item = flatSequence(s)[idx];
    if (!item || item.we.replacedBy) return;
    pauseWork();
    const restWasRunning = !!r?.running;
    if (r?.running) {
      r.remainingMs = remaining(r);
      r.running = false;
    }
    const c = replacementConstraints(s),
      dialog = {
        instanceId: item.we.instanceId,
        reason: 'preference',
        notes: '',
        seaState: s.dailyCheckIn.seaState,
        unavailableEquipment: [...(c.unavailableEquipment || [])],
        setup: resolvedSetup(s),
        restWasRunning
      };
    state.replacementDialog = dialog;
    persistAll();
    render();
    queueMicrotask(() => document.querySelector('[data-action="replacement-close"]')?.focus({
      preventScroll: true
    }));
  })(instanceId);
  const d = state.replacementDialog;
  if (!d) return;
  d.libraryTab = 'best';
  d.libraryFilter = '';
  d.search = '';
  d.selectionMode = 'replace';
  render();
}
function candidatePlan(mode, id) {
  const ex = findExercise(id),
    s = state.session,
    d = libraryState(mode);
  if (!ex) return null;
  const w = mode === 'replace' ? replacementPlan(ex, replacementTarget(d).we, d.reason || 'preference', replacementGym(s), libraryContext(mode)) : makeExtraPlan(ex, s, ex.id === 'SG-0247' ? ropeDose(s).sets : 1);
  return w;
}
function selectLibraryExercise(mode, id) {
  const d = libraryState(mode),
    option = libraryCandidates(mode).find(x => x.ex.id === id);
  if (!option) return;
  const w = candidatePlan(mode, id);
  d.selectedId = d.exerciseId = id;
  d.parameterReady = true;
  d.sets = String(w.targetSets);
  d.reps = String(w.targetReps || 10);
  d.seconds = w.targetDurationSec ? `${Math.floor(w.targetDurationSec/60)}:${String(w.targetDurationSec%60).padStart(2,'0')}` : '0:30';
  d.weight = w.suggestedWeightKg == null ? '' : String(w.suggestedWeightKg);
  d.setup = {
    ...resolvedSetup(),
    ...(d.setup || {})
  };
  d.error = '';
  render();
}
function recordEffectiveSetup(d, keys) {
  const s = state.session,
    z = s.dailyCheckIn.zone,
    g = replacementGym(s);
  d.setup = {
    ...resolvedSetup(s)
  };
  for (const key of keys) d.setup[key] = true;
  s.replacementConstraints ||= {};
  s.replacementConstraints[z] = {
    ...replacementConstraints(s, z),
    setup: {
      ...d.setup
    },
    setupContext: {
      zone: z,
      seaState: d.seaState || s.dailyCheckIn.seaState,
      day: new Date().toDateString()
    }
  };
  g.verifiedSetup ||= {};
  g.verifiedSetup[z] = {...d.setup};
}
function getReplacementCandidates(d = state.replacementDialog) {
  const base = function (d = state.replacementDialog) {
    const s = state.session,
      item = replacementTarget(d);
    if (!s || !item || !d.reason || item.we.replacedBy || item.we.actualSets.length >= item.we.targetSets || (s.replacements || []).length >= 200) return [];
    const c = replacementContext(d),
      g = replacementGym(s),
      source = replacementMeta(item.ex),
      seen = new Set(),
      options = [],
      learning = createTimingContext(c),
      recovery = recoveryAssessment(c),
      soleCore = isAbdominal(item.ex) && !flatSequence(s).some(x => x.we !== item.we && isAbdominal(x.ex) && !x.we.skipped && !x.we.replacedBy);
    for (const ex of EXERCISES) {
      const meta = replacementMeta(ex);
      if (meta.variant === source.variant || ex.id === item.ex.id) continue;
      const problem = replacementProblems(ex, g, c, d.reason, s);
      if (problem.hard.length) continue;
      const similarity = movementSimilarity(item.ex, ex);
      if (!similarity) continue;
      if (d.reason === 'too_difficult' && meta.difficulty >= source.difficulty || d.reason === 'too_easy' && meta.difficulty <= source.difficulty) continue;
      const currentPenalty = flatSequence(s).some(x => !x.we.replacedBy && replacementMeta(x.ex).variant === meta.variant) ? 20 : 0;
      const score = similarity.points * 10 + (soleCore && isAbdominal(ex) ? 200 : 0) - currentPenalty - localFatigue(ex, recovery) * 3 - (c.energy === 'low' ? meta.difficulty * 3 : 0) - problem.missing.length;
      options.push({
        ex,
        meta,
        score,
        why: similarity.text + (soleCore && isAbdominal(ex) ? ' Preserves your abdominal/core slot.' : ''),
        requirements: problem.missing,
        plan: replacementPlan(ex, item.we, d.reason, g, c, learning)
      });
    }
    options.sort((a, b) => b.score - a.score || a.ex.id.localeCompare(b.ex.id));
    return options.filter(x => {
      if (seen.has(x.meta.variant)) return false;
      seen.add(x.meta.variant);
      return true;
    }).slice(0, 5);
  }(d);
  if (!d?.selectedId) return base;
  const option = libraryCandidates('replace').find(x => x.ex.id === d.selectedId);
  if (!option||option.hard.length||option.missing.length) return base.filter(x => x.ex.id !== d.selectedId);
  const plan = candidatePlan('replace', option.ex.id);
  const target = option.ex.defaultDurationSec ? parseActualTime(d.seconds) : Number(d.reps);
  if (Number.isInteger(target) && target > 0 && target <= (option.ex.defaultDurationSec ? 3600 : 1000)) {
    plan.targetReps = option.ex.defaultDurationSec ? null : target;
    plan.targetDurationSec = option.ex.defaultDurationSec ? target : null;
  }
  const kg = d.weight === '' ? null : Number(d.weight);
  if (kg != null) {
    plan.suggestedWeightKg = plan.entryWeightKg = kg;
    plan.suggestedWeightText = `Editable working load: ${kg} kg ${option.ex.equipmentRequired.includes('fixed_dumbbells') ? 'per dumbbell' : option.ex.equipmentRequired.some(q => ['barbell', 'ez_curl_bar'].includes(q)) ? 'total' : 'stack setting'}.`;
  }
  return [...base.filter(x => x.ex.id !== option.ex.id), {
    ex: option.ex,
    meta: replacementMeta(option.ex),
    score: option.score,
    why: option.similarity?.text || 'Different training purpose, chosen by you.',
    requirements: option.missing,
    plan
  }];
}
function useLibrarySelection() {
  const mode = libraryMode(),
    d = libraryState(mode);
  d.seaState = state.session.dailyCheckIn.seaState;
  const option = libraryCandidates(mode).find(x => x.ex.id === d.selectedId);
  if (!option) {
    d.error = 'That exercise is no longer available.';
    render();
    return;
  }
  if (mode === 'replace') {
    const source = replacementTarget(d);
    if (!source || !needsWork(source.we) || source.ex.id === d.selectedId || (state.session.replacements || []).length >= 200) {
      d.error = 'Choose a different exercise with remaining work, or save this workout.';
      render();
      return;
    }
  }
  const target = option.ex.defaultDurationSec ? parseActualTime(d.seconds) : Number(d.reps),
    sets = Number(d.sets),
    kg = d.weight === '' ? null : Number(d.weight);
  if (!Number.isInteger(target) || target < 1 || target > (option.ex.defaultDurationSec ? 3600 : 1000) || !Number.isInteger(sets) || sets < 1 || sets > 20 || kg != null && (!Number.isFinite(kg) || kg < 0 || kg > 2000)) {
    d.error = 'Check the sets, target and load.';
    render();
    return;
  }
  if(option.hard.length){d.error=option.hard.join(' · ');render();return;}
  d.exerciseId = d.selectedId;
  if (mode === 'replace') {
    performReplacement(d.selectedId);
  } else appendManual();
}
function normalizeSession(s, active = false) {
  s = function (s, active = false) {
    s = function (s, active = false) {
      if (!s) return null;
      if (active && !s.initialPrediction && s.estimatedSec > 0) s.legacyInitialEstimateSec ??= s.estimatedSec;
      s.gymProfileSnapshot = normalizeGym(s.gymProfileSnapshot || activeGymProfile());
      s.profileSnapshot = {
        ...DEFAULT_PROFILE,
        ...s.profileSnapshot
      };
      s.dailyCheckIn = {
        seaState: 'calm',
        zone: 'gym',
        energy: 'normal',
        soreness: 'none',
        painToday: false,
        duration: s.durationTargetMin || 30,
        ...s.dailyCheckIn
      };
      s.dailyCheckIn.duration = s.dailyCheckIn.duration || s.durationTargetMin || 30;
      if (s.playerIndex == null) s.playerIndex = Math.max(0, flatSequence(s).findIndex(({
        we
      }) => !we.skipped && (we.actualSets || []).length < (we.targetSets || 1)));
      s.playerIndex = Math.max(0, Math.min(Number(s.playerIndex) || 0, flatSequence(s).length - 1));
      s.sourceVersion ||= s.version || 'legacy';
      ensureWorkoutIds(s);
      s.replacements ||= [];
      s.replacementConstraints ||= {};
      s.feedbackDraft ||= {
        difficulty: 'good',
        seaChange: 'same',
        pain: 'no',
        notes: ''
      };
      if (!s.clock) s.clock = {
        elapsedMs: s.completed ? Math.max(0, (s.completedAt || s.startedAt) - s.startedAt) : 0,
        runningSince: active ? Date.now() : null
      };
      if (s.completed && !active) {
        s.endedAt ||= s.completedAt || s.startedAt;
        s.elapsedSec ??= Math.round(s.clock.elapsedMs / 1000);
      }
      for (const {
        we
      } of flatSequence(s)) {
        we.actualSets ||= [];
        we.drafts ||= {};
        we.targetSets ||= 1;
        we.restBetweenExercisesSec ??= Math.max(45, we.restBetweenSetsSec || 0);
        we.actualSets = we.actualSets.filter((x, i, a) => x.completed !== false && x.setNumber >= 1 && x.setNumber <= we.targetSets && a.findIndex(y => y.setNumber === x.setNumber) === i);
      }
      return s;
    }(s, active);
    if (s) for (const e of s.replacements || []) {
      if (e.partialActivity == null) {
        const activity = partialActivity(e);
        if (activity.length) e.partialActivity = activity;
      }
    }
    return s;
  }(s, active);
  if (s && active) appropriatePosition(s);
  return s;
}
function editWorkoutPlan(id, action, destination = null) {
  const s = state.session;
  if (!s || s.endedAt || storageConflict) return;
  settleTimers();
  const seq = flatSequence(s),
    index = seq.findIndex(x => x.we.instanceId === id),
    item = seq[index];
  if (!item) return;
  const current = currentPlayerItem()?.we.instanceId,
    active = s.activeTimer ? seq[s.activeTimer.exerciseIndex]?.we.instanceId : null,
    restNext = s.rest?.nextIndex != null ? seq[s.rest.nextIndex]?.we.instanceId : null;
  if (action === 'remove') {
    if (!needsWork(item.we)) return;
    if (active === id) {
      pauseWork();
      s.activeTimer = null;
    }
    item.we.skipped = true;
    item.we.skipReason = 'preference';
    item.we.skipNotes = 'Remaining work removed in Workout Plan; existing results retained.';
  } else {
    const targetIndex=action==='move'?destination:index+(action==='up'?-1:1);if(!Number.isInteger(targetIndex)||targetIndex<0||targetIndex>=seq.length||targetIndex===index)return;const other=seq[targetIndex];
    if (!other) return;
    insertAtContext(s,item.we,targetIndex<index?other.we.instanceId:null,targetIndex>index?other.we.instanceId:null);
  }
  const after = flatSequence(s);
  s.playerIndex = Math.max(0, after.findIndex(x => x.we.instanceId === current));
  if (s.activeTimer && active) s.activeTimer.exerciseIndex = after.findIndex(x => x.we.instanceId === active);
  if (s.rest && restNext) s.rest.nextIndex = after.findIndex(x => x.we.instanceId === restNext);
  appropriatePosition(s);
  refreshPrediction(s);
  state.planOpen = true;
  persistAll();
  render();
}

export { propagateReps, exerciseForPlan, setTimerValue, setSetTarget, flatSequence, currentPlayerItem, statusOf, currentSet, sessionSeconds, pauseClock, resumeClock, audioCtx, _initializeSessions41, soundEnabled, _initializeSessions42, lastRestBeat, _initializeSessions43, lastPrepareBeat, _initializeSessions44, soundToggle, countdownBeep, unlockAudio, signal, activeTimerInfo, remaining, updateTimerDraft, startRest, pauseSession, moveTo, finishSession, skipExercise, startWorkout, stats, ensureWorkoutIds, REPLACEMENT_REASONS, _initializeSessions48, REPLACEMENT_SETUP, _initializeSessions49, REPLACEMENT_GROUPS, _initializeSessions50, REPLACEMENT_MUSCLES, _initializeSessions53, replacementGym, replacementConstraints, closeReplacement, commitReplacementConstraints, reestimateAfterReplacement, performReplacement, replacementFallback, workoutFullyPerformed, replacementPositionNote, replacementKeydown, TIMING_KINDS, _initializeSessions55, plausibleMeasuredWork, stableTimingConditions, elapsedMsAt, initTiming, trackPhase, setTimingMeta, phaseEqual, syncTiming, measuredTotals, heartbeat, recordTime, sessionLifecycle, timerElapsed, pauseWork, timerAction, adjustSetTarget, nextTimerSide, markTimerInterruption, parseActualTime, actualTimeInput, validActualLog, lastActualResult, rowDraft, carryForward, addCoreOption, replacementEligibility, applyReplacement, confirmReplacementSetup, replacementEquipmentEditor, saveReplacementEquipment, _initializeSessions71, _initializeSessions72, _initializeSessions73, _initializeSessions74, _initializeSessions75, propagateWeight, saveEditedSet, changeSets, logSet, partialActivity, replacementEvent, extraReplacementSets, replacementPlayerNotice, replacementDiagnostics, manualEditable, addContext, manualOptions, closeAddExercise, needsWork, nextUnfinishedIndex, showPlanCompleted, advanceAfterExercise, appropriatePosition, resumeSession, restAction, settleTimers, replacementPlan, locateInstance, insertAtContext, openAddExercise, appendManual, reorderCurrent, manualControls, timerDisplay, timerText, upgradeActiveTimers, hydrateLoggedDraft, resolvedSetup, replacementContext, libraryState, libraryMode, libraryContext, libraryCandidates, librarySearchMatches, libraryMuscleContext, libraryVisible, openReplacement, candidatePlan, selectLibraryExercise, recordEffectiveSetup, getReplacementCandidates, useLibrarySelection, normalizeSession, editWorkoutPlan };
