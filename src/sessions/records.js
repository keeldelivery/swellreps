import { state, normalizeGym, activeGymProfile, DEFAULT_PROFILE } from '../core/model.js';
import { flatSequence, statusOf, exerciseForPlan, currentSet } from './model.js';
import { replacementMeta, EXTRA_FIELDS } from '../exercises/index.js';
import { finalized } from '../engine/history-utils.js';
import { trainingAt } from '../engine/rules.js';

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
function workoutFullyPerformed(s) {
  const entries = flatSequence(s).filter(x => !x.we.replacedBy);
  return entries.length > 0 && entries.every(x => statusOf(x.we) === 'completed');
}
function plausibleMeasuredWork(s) {
  const work = flatSequence(s).flatMap(x => x.we.actualSets || []).reduce((n, l) => n + (l.timing?.precision === 'measured' && Number.isFinite(l.timing.activeSec) ? l.timing.activeSec : 0), 0);
  return work <= s.elapsedSec + 2;
}
function stableTimingConditions(s) {
  const initial = s.initialConditions || s.dailyCheckIn;
  return initial.zone === s.dailyCheckIn.zone && initial.seaState === s.dailyCheckIn.seaState && !(s.replacements || []).some(e => e.reason === 'movement' || e.conditions?.seaState !== initial.seaState || e.conditions?.zone !== initial.zone);
}
function validActualLog(log, we) {
  return log.completed === true && log.skipped !== true && (we.targetDurationSec ? Number.isFinite(log.actualDurationSec) && log.actualDurationSec > 0 : Number.isInteger(log.actualReps) && log.actualReps > 0) && !(log.actualWeightKg != null && (!Number.isFinite(log.actualWeightKg) || log.actualWeightKg < 0 || log.actualWeightKg > 2000));
}
function lastActualResult(ex, g, c) {
  const variant = replacementMeta(ex).variant;
  const past = state.history.filter(s => finalized(s) && s.feedback?.pain !== 'yes' && s.gymProfileSnapshot?.id === g.id && (s.dailyCheckIn?.zone === c.zone || s.dailyCheckIn?.zone!=='pool'&&c.zone!=='pool')).sort((a, b) => trainingAt(b) - trainingAt(a));
  for (const s of past) {
    const candidates = flatSequence(s).filter(x => !['warmup','cooldown'].includes(x.block)&&x.we.doseMode!=='warmup_continuous'&&replacementMeta(x.ex).variant === variant && x.ex.equipmentRequired.slice().sort().join() === ex.equipmentRequired.slice().sort().join());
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

export { ensureWorkoutIds, REPLACEMENT_REASONS, _initializeSessions48, REPLACEMENT_SETUP, _initializeSessions49, REPLACEMENT_GROUPS, _initializeSessions50, REPLACEMENT_MUSCLES, _initializeSessions53, replacementGym, workoutFullyPerformed, plausibleMeasuredWork, stableTimingConditions, validActualLog, lastActualResult, partialActivity, needsWork, nextUnfinishedIndex, appropriatePosition, normalizeSession };
