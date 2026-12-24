import { clearWorkoutUndo } from './history.js';
import { durableStorageInfo, commitDurableSnapshot, expandStoredHead, initializeDurableStorage, migrateDurableStorage, eraseWorkoutDatabase } from './database.js';
import { translateText } from '../core/i18n.js';
import { validatePerformanceExtensions } from '../core/watchkeeping.js';
import { validateBodyMetrics } from '../core/body-metrics.js';
/* SeaGym v0.0.11 — storage; native ES module. */
import { DEFAULT_PROFILE, LABELS, STANDARD_SHIP_GYM, ZONES, migrateMetricDrafts, normalizeGym, state, uid } from '../core/index.js';
import { REPLACEMENT_REASONS, REPLACEMENT_SETUP, TIMING_KINDS, exerciseForPlan, activeTimerInfo, elapsedMsAt, ensureWorkoutIds, flatSequence, initTiming, normalizeSession, pauseClock, pauseWork, recordTime, remaining, sessionLifecycle, settleTimers, updateTimerDraft, upgradeActiveTimers } from '../sessions/index.js';
import { render } from '../ui/index.js';
import { EQUIPMENT_LIST, EXTRA_FIELDS, findExercise } from '../exercises/index.js';
import { DURATION_MODEL } from '../engine/index.js';

let STORE_KEYS;
function _initializeStorage0() {
  STORE_KEYS = {
    profile: 'seagym_userProfile',
    gymProfiles: 'seagym_gymProfiles',
    activeGym: 'seagym_activeGymProfileId',
    history: 'seagym_history',
    session: 'seagym_activeSession'
  };
}
let SNAPSHOT_KEY;
function _initializeStorage1() {
  SNAPSHOT_KEY = 'seagym_v011_snapshot';
}
function load(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    return (key === 'seagym_current_snapshot' ? expandStoredHead(raw) : raw) ?? fallback;
  } catch {
    return fallback;
  }
}
let storageError;
function _initializeStorage31() {
  storageError = '';
}
let retainedEnvelope;
let retainedData;
function _initializeStorage32() {
  retainedEnvelope = {};
  retainedData = {};
}
let ownSnapshot;
let legacySnapshot;
let oldSnapshot;
let migratingLegacy;
function _initializeStorage33() {
  ownSnapshot = null;
  legacySnapshot = null;
  oldSnapshot = null;
  migratingLegacy = false;
}
// Portable backup grouping only. Never use it as an access token or a local conflict key.
function backupGroup(raw) {
  return [raw?.backupGroupId,raw?.lineageId].find(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,200}$/.test(id));
}
function snapshot() {
  return {
    ...retainedEnvelope,
    schemaVersion: 4,
    backupGroupId: backupGroup(retainedEnvelope) || dataLineage,
    lineageId: dataLineage,
    revision: dataRevision,
    updatedAt: dataUpdatedAt,
    writerId: TAB_ID,
    app: 'SeaGym',
    appVersion: '__APP_VERSION__', buildId: '__BUILD_ID__',
    exportedAt: new Date().toISOString(),
    data: {
      ...retainedData,
      profile: state.profile,
      gymProfiles: state.gymProfiles,
      activeGymId: state.activeGymId,
      history: state.history,
      session: state.session,
      checkinDraft: state.checkinDraft
    }
  };
}
function persistAll() {
  return writeSnapshot();
}
function save() {
  persistAll();
}
function applyPersistentData(data) {
  for (const key of ['profile', 'gymProfiles', 'activeGymId', 'history', 'session', 'checkinDraft']) if (Object.hasOwn(data, key)) state[key] = data[key];
}
function exportJSON() {
  if(unreadableHead||staleReset()||durableStorageInfo().blocked){state.notice='Incomplete history. Full export unavailable.';render();return;}
  settleTimers();
  updateTimerDraft(activeTimerInfo());
  persistAll();
  const blob = new Blob([JSON.stringify(snapshot(), null, 2)], {
      type: 'application/json'
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = 'SeaGym___APP_VERSION___backup_' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  state.notice = 'JSON exported. It includes the active session and all logged workouts.';
  render();
}
function validateBaselineImport(raw) {
  const fail = msg => {
    throw Error(msg);
  };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const num = (x, min = 0, max = 1e15) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
  const int = (x, min = 0, max = 1e15) => num(x, min, max) && Number.isInteger(x);
  const str = (x, max = 1000) => typeof x === 'string' && x.length <= max;
  if (!obj(raw) || raw.app !== 'SeaGym' || raw.schemaVersion !== 1 || !obj(raw.data)) fail('Expected a SeaGym JSON backup with schemaVersion 1.');
  const d = raw.data;
  const enums = (value, list) => list.includes(value);
  function profile(p) {
    if (p === null) return null;
    if (!obj(p) || !['role', 'activityLevel', 'fitnessLevel', 'goal'].every(k => Object.hasOwn(LABELS[k], p[k])) || !enums(p.preferredDuration, [15, 20, 30, 45, 60]) || !enums(p.units, ['kg', 'lb'])) fail('Invalid profile.');
    return {
      role: p.role,
      activityLevel: p.activityLevel,
      fitnessLevel: p.fitnessLevel,
      goal: p.goal,
      preferredDuration: p.preferredDuration,
      units: p.units,
      ...(p.unitStorage==='si-1'?{unitStorage:'si-1'}:{}),
      activeGymProfileId: str(p.activeGymProfileId, 100) ? p.activeGymProfileId : 'standard_ship_gym',
      healthLimitations: p.healthLimitations ?? 'none'
    };
  }
  function equipment(a) {
    if (!Array.isArray(a) || a.length > 60 || a.some(x => !EQUIPMENT_LIST.some(e => e[0] === x))) fail('Invalid equipment list.');
    return [...new Set(a)];
  }
  function weights(a) {
    if (!Array.isArray(a) || a.length > 40 || a.some(x => !num(x, .01, 500))) fail('Invalid weight catalogue.');
    return a;
  }
  function gym(g) {
    if (!obj(g) || !str(g.id, 100) || !g.id || !str(g.name, 200) || !obj(g.zoneEquipment)) fail('Invalid vessel inventory.');
    const zones = {};
    for (const z of Object.keys(ZONES)) if(z!=='pool'||g.zoneEquipment[z]!=null) zones[z] = equipment(g.zoneEquipment[z]);
    if (!Array.isArray(g.plates) || g.plates.length > 30 || g.plates.some(p => !obj(p) || !num(p.kg, .01, 100) || !int(p.count, 1, 100))) fail('Invalid plate quantities.');
    return {
      id: g.id,
      name: g.name,
      equipment: equipment(g.equipment),
      zoneEquipment: zones,
      dumbbellWeightsKg: weights(g.dumbbellWeightsKg),
      barbellWeightsKg: weights(g.barbellWeightsKg),
      plates: g.plates.map(p => ({
        kg: p.kg,
        count: p.count
      }))
    };
  }
  function checkin(c) {
    if (!obj(c) || !Object.hasOwn(LABELS.seaState, c.seaState) || !Object.hasOwn(ZONES, c.zone) || !Object.hasOwn(LABELS.energy, c.energy) || !Object.hasOwn(LABELS.soreness, c.soreness) || typeof c.painToday !== 'boolean' || !enums(c.duration, [5, 10, 15, 20, 30, 45, 60])) fail('Invalid daily check-in.');
    return {
      seaState: c.seaState,
      zone: c.zone,
      energy: c.energy,
      soreness: c.soreness,
      painToday: c.painToday,
      duration: c.duration
    };
  }
  function feedback(f) {
    if (!obj(f) || !enums(f.difficulty, [null, 'too_easy', 'good', 'too_hard']) || !enums(f.seaChange, ['same', 'improved', 'worse']) || !enums(f.pain, [null, 'yes', 'no']) || !str(f.notes, 10000)) fail('Invalid workout feedback.');
    return {
      difficulty: f.difficulty,
      seaChange: f.seaChange,
      pain: f.pain,
      notes: f.notes
    };
  }
  function timer(t) {
    if (!obj(t) || !enums(t.stage, ['prepare', 'work', 'ready']) || typeof t.running !== 'boolean' || !num(t.remainingMs, 0, 86400000) || !num(t.completedMs, 0, 86400000) || !num(t.segmentMs, 0, 86400000) || !num(t.totalMs, 1, 86400000) || !int(t.parts, 1, 2) || !int(t.side, 0, t.parts - 1) || t.running && !num(t.deadline, 0, 8640000000000000)) fail('Invalid set timer.');
    return {
      stage: t.stage,
      running: t.running,
      remainingMs: t.remainingMs,
      completedMs: t.completedMs,
      segmentMs: t.segmentMs,
      totalMs: t.totalMs,
      parts: t.parts,
      side: t.side,
      deadline: t.deadline
    };
  }
  function loadPlan(p) {
    if (p == null) return null;
    if (!obj(p) || !num(p.bar, .01, 500) || !num(p.total, .01, 2500) || !Array.isArray(p.plates) || p.plates.length > 100 || p.plates.some(x => !num(x, .01, 100))) fail('Invalid barbell load.');
    return {
      bar: p.bar,
      total: p.total,
      plates: p.plates
    };
  }
  function workout(s) {
    if (!obj(s) || !str(s.id, 100) || !s.id || !str(s.title, 300) || !str(s.date, 50) || !Number.isFinite(Date.parse(s.date)) || !obj(s.blocks) || !obj(s.clock) || !num(s.clock.elapsedMs, 0, 31536000000) || s.clock.runningSince !== null && !num(s.clock.runningSince, 0, 8640000000000000) || !num(s.startedAt, 0, 8640000000000000) || !enums(s.durationTargetMin, [5, 10, 15, 20, 30, 45, 60])) fail('Invalid workout.');
    const blocks = {};
    let total = 0;
    for (const b of ['warmup', 'main', 'core', 'cooldown']) {
      if (!Array.isArray(s.blocks[b]) || s.blocks[b].length > 260) fail('Invalid workout blocks.');
      blocks[b] = s.blocks[b].map(w => {
        if (!obj(w) || !findExercise(w.exerciseId) || !int(w.targetSets, 1, 20) || !(w.targetReps === null || int(w.targetReps, 1, 1000)) || !(w.targetDurationSec === null || num(w.targetDurationSec, 1, 86400)) || !w.targetReps && !w.targetDurationSec || !num(w.restBetweenSetsSec, 0, 3600) || !num(w.restBetweenExercisesSec, 0, 3600) || !(w.suggestedWeightKg === null || num(w.suggestedWeightKg, 0, 2500)) || !str(w.suggestedWeightText, 2000) || !Array.isArray(w.actualSets) || w.actualSets.length > w.targetSets) fail('Invalid exercise or set targets.');
        const seen = new Set(),
          logs = w.actualSets.map(x => {
            if (!obj(x) || !int(x.setNumber, 1, w.targetSets) || seen.has(x.setNumber) || x.completed !== true || !num(x.timestamp, 0, 8640000000000000) || !(x.actualWeightKg == null || num(x.actualWeightKg, 0, 2500)) || (w.targetDurationSec ? !num(x.actualDurationSec, .01, 86400) : !int(x.actualReps, 1, 1000))) fail('Invalid logged set.');
            if(x.targetDurationSec!=null&&!num(x.targetDurationSec,1,86400)||x.targetReps!=null&&!int(x.targetReps,1,1000))fail('Invalid logged prescription.');
            seen.add(x.setNumber);
            const log = {
              setNumber: x.setNumber,
              completed: true,
              timestamp: x.timestamp,
              actualWeightKg: x.actualWeightKg ?? null,
              countScope: x.countScope ?? (exerciseForPlan(w).perSide ? w.targetDurationSec ? 'both_sides_total_seconds' : 'reps_per_side' : 'total'),
              perSide: typeof x.perSide === 'boolean' ? x.perSide : !!exerciseForPlan(w).perSide,
              loadPlan: loadPlan(x.loadPlan)
            };
            if (w.targetDurationSec) Object.assign(log, {
              targetDurationSec: x.targetDurationSec ?? w.targetDurationSec,
              actualDurationSec: x.actualDurationSec
            });else Object.assign(log, {
              targetReps: x.targetReps ?? w.targetReps,
              actualReps: x.actualReps
            });
            for (const f of EXTRA_FIELDS[w.exerciseId] || []) if (x[f.key] != null) {
              if (!num(x[f.key], 0, 1000)) fail('Invalid cardio data.');
              log[f.key] = x[f.key];
            }
            return log;
          });
        const drafts = {};
        if (w.drafts != null) {
          if (!obj(w.drafts) || Object.keys(w.drafts).length > 20) fail('Invalid draft sets.');
          for (const [n, x] of Object.entries(w.drafts)) {
            if (!/^\d+$/.test(n) || !int(+n, 1, w.targetSets) || !obj(x) || !['reps', 'seconds', 'weight'].every(k => str(x[k], 40))) fail('Invalid set entry.');
            const extras = {};
            for (const f of EXTRA_FIELDS[w.exerciseId] || []) if (x.extras?.[f.key] != null) {
              if (!str(String(x.extras[f.key]), 40)) fail('Invalid cardio entry.');
              extras[f.key] = String(x.extras[f.key]);
            }
            drafts[n] = {
              reps: x.reps,
              seconds: x.seconds,
              weight: x.weight,
              extras,
              ...(x.timer ? {
                timer: timer(x.timer)
              } : {})
            };
          }
        }
        total++;
        return {
          exerciseId: w.exerciseId,
          targetSets: w.targetSets,
          targetReps: w.targetReps,
          targetDurationSec: w.targetDurationSec,
          restBetweenSetsSec: w.restBetweenSetsSec,
          restBetweenExercisesSec: w.restBetweenExercisesSec,
          suggestedWeightKg: w.suggestedWeightKg,
          suggestedWeightText: w.suggestedWeightText,
          loadPlan: loadPlan(w.loadPlan),
          actualSets: logs,
          drafts,
          ...(Object.hasOwn(w,'selectedSet')?{selectedSet:int(w.selectedSet,1,w.targetSets)?w.selectedSet:null}:{}),
          skipped: !!w.skipped
        };
      });
    }
    if (total < 1 || total > 300 || !int(s.playerIndex, 0, total - 1)) fail('Invalid workout position.');
    const clean = {
      id: s.id,
      version: s.version || 'legacy',
      title: s.title,
      date: s.date,
      startedAt: s.startedAt,
      durationTargetMin: s.durationTargetMin,
      profileSnapshot: profile(s.profileSnapshot),
      gymProfileSnapshot: gym(s.gymProfileSnapshot),
      dailyCheckIn: checkin(s.dailyCheckIn),
      blocks,
      clock: {
        elapsedMs: s.clock.elapsedMs,
        runningSince: s.clock.runningSince
      },
      playerIndex: s.playerIndex,
      feedbackDraft: feedback(s.feedbackDraft),
      feedback: s.feedback ? feedback(s.feedback) : null,
      completed: !!s.completed,
      finished: !!s.finished,
      rest: null,
      activeTimer: null,
      estimatedSec: num(s.estimatedSec, 0, 86400) ? s.estimatedSec : 0,
      notice: ''
    };
    for (const k of ['endedAt', 'completedAt', 'elapsedSec']) if (s[k] != null) {
      if (!num(s[k], 0, 8640000000000000)) fail('Invalid session time.');
      clean[k] = s[k];
    }
    if (s.rest) {
      const r = s.rest;
      if (!obj(r) || !num(r.total, 0, 3600) || !num(r.remainingMs, 0, 3600000) || typeof r.running !== 'boolean' || r.running && !num(r.deadline, 0, 8640000000000000) || r.nextIndex !== null && !int(r.nextIndex, 0, total - 1) || r.nextSet !== null && !int(r.nextSet, 1, 20)) fail('Invalid rest timer.');
      clean.rest = {
        total: r.total,
        remainingMs: r.remainingMs,
        running: r.running,
        deadline: r.deadline,
        nextIndex: r.nextIndex,
        nextSet: r.nextSet
      };
    }
    if (s.activeTimer) {
      const a = s.activeTimer;
      if (!obj(a) || !int(a.exerciseIndex, 0, total - 1) || !int(a.setNumber, 1, 20) || !flatSequence(clean)[a.exerciseIndex].we.drafts[a.setNumber]?.timer) fail('Invalid active timer.');
      clean.activeTimer = {
        exerciseIndex: a.exerciseIndex,
        setNumber: a.setNumber
      };
    }
    if (clean.endedAt) {
      clean.clock.runningSince = null;
      clean.rest = null;
      clean.activeTimer = null;
    }
    return clean;
  }
  if (!Array.isArray(d.gymProfiles) || !d.gymProfiles.length || d.gymProfiles.length > 30 || !Array.isArray(d.history) || d.history.length > 1000) fail('Invalid backup contents.');
  const gyms = d.gymProfiles.map(gym);
  if (new Set(gyms.map(g => g.id)).size !== gyms.length || !gyms.some(g => g.id === d.activeGymId)) fail('Invalid active vessel profile.');
  const p = profile(d.profile),
    history = d.history.map(workout),
    session = d.session === null ? null : workout(d.session);
  for(const saved of [...d.history,d.session]){
    const run=saved?.poolRun;
    if(run==null)continue;
    if(saved!==d.session||saved.dailyCheckIn.zone!=='pool'||!Array.isArray(run.steps)||run.steps.length>3000||!Number.isInteger(run.at)||run.at<0||run.at>run.steps.length||typeof run.paused!=='boolean'||!Number.isFinite(run.until)||run.paused&&!Number.isFinite(run.left))fail('Invalid pool timer');
    const seq=['warmup','main','core','cooldown'].flatMap(k=>saved.blocks[k]||[]);
    const seen=new Set();
    for(const x of run.steps){
      if(!['prep','work','rest'].includes(x?.kind)||!Number.isInteger(x.sec)||x.sec<1||x.sec>3600)fail('Invalid interval');
      if(x.reported!=null&&(!Number.isInteger(x.reported)||x.reported<0||x.reported>3600))fail('Invalid interval seconds');
      if(x.kind!=='work')continue;
      const row=seq[x.i],key=x.i+'-'+x.n;
      if(!Number.isInteger(x.i)||!row||!Number.isInteger(x.n)||x.n<1||x.n>row.targetSets||seen.has(key)||row.actualSets.some(l=>l.setNumber===x.n))fail('Invalid interval index');
      seen.add(key);
    }
  }
  if (!p && (history.length || session)) fail('Workout data requires a user profile.');
  if (new Set(history.map(s => s.id)).size !== history.length || session && history.some(h => h.id === session.id)) fail('Duplicate workout IDs.');
  return {
    profile: p,
    gymProfiles: gyms,
    activeGymId: d.activeGymId,
    history,
    session,
    checkinDraft: checkin(d.checkinDraft)
  };
}
function copyBackupJSON(value, depth = 0) {
  if (depth > 60) throw Error('Backup nesting is too deep.');
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(x => copyBackupJSON(x, depth + 1));
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw Error('Unsafe backup field.');
    out[key] = copyBackupJSON(item, depth + 1);
  }
  return out;
}
function mergeValidatedFields(original, validated) {
  if (Array.isArray(validated)) return validated.map((v, i) => mergeValidatedFields(original?.[i], v));
  if (validated && typeof validated === 'object') {
    const out = original && typeof original === 'object' && !Array.isArray(original) ? {
      ...original
    } : {};
    for (const [key, v] of Object.entries(validated)) out[key] = mergeValidatedFields(original?.[key], v);
    return out;
  }
  return validated;
}
function migrateBackup(raw) {
  if (!raw || !['1', '2', '3', '4'].includes(String(raw.schemaVersion)) || !raw.data) throw Error('Expected a SeaGym JSON backup with schemaVersion 1, 2, 3 or 4.');
  const copy = copyBackupJSON(raw);
  copy.schemaVersion = Number(copy.schemaVersion);
  if (copy.schemaVersion === 1) for (const s of [...(copy.data.history || []), ...(copy.data.session ? [copy.data.session] : [])]) {
    ensureWorkoutIds(s);
    s.sourceVersion ||= s.version || copy.appVersion;
    s.replacements ||= [];
    s.replacementConstraints ||= {};
  }
  return copy;
}
function validateDurationData(data) {
  const fail = () => {
      throw Error('Invalid duration, recovery or measured-timing data.');
    },
    obj = x => x && typeof x === 'object' && !Array.isArray(x),
    num = (x, max = 31536000000) => Number.isFinite(x) && x >= 0 && x <= max,
    str = (x, max = 200) => typeof x === 'string' && x.length <= max;
  function checkin(c) {
    if (c.durationMode != null && !['target', 'strict'].includes(c.durationMode)) fail();
    if (c.restQuality != null && !['not_reported', 'rested', 'interrupted', 'poor'].includes(c.restQuality)) fail();
  }
  function prediction(p) {
    if (!obj(p) || p.model !== DURATION_MODEL || !num(p.totalSec, 10000000) || !obj(p.components) || Object.keys(p.components).length !== 7 || !['warmup', 'active', 'restSets', 'restExercises', 'preparation', 'transitions', 'cooldown'].every(k => num(p.components[k], 10000000)) || Math.abs(Object.values(p.components).reduce((a, b) => a + b, 0) - p.totalSec) > 1) fail();
  }
  function segment(x, current = false) {
    if (!obj(x) || !TIMING_KINDS.includes(x.kind) || !num(x.fromMs) || !current && (!num(x.toMs) || x.toMs < x.fromMs) || x.instanceId != null && !str(x.instanceId) || x.exerciseId != null && !findExercise(x.exerciseId) || x.setNumber != null && (!Number.isInteger(x.setNumber) || x.setNumber < 1 || x.setNumber > 20) || x.restId != null && !str(x.restId) || x.baseRestSec != null && !num(x.baseRestSec, 3600) || x.plannedRestSec != null && !num(x.plannedRestSec, 3600) || x.precision != null && !['measured', 'partial'].includes(x.precision) || x.restEnd != null && !['completed', 'skipped', 'abandoned'].includes(x.restEnd) || x.context != null && !str(x.context)) fail();
  }
  function weFields(we) {
    if (we.tempoSec != null && (!num(we.tempoSec, 20) || we.tempoSec < .5)) fail();
    if (we.timingSamples != null && (!Number.isInteger(we.timingSamples) || !num(we.timingSamples, 24))) fail();
    if (we.timingConfidence != null && !['baseline', 'cautious', 'personal', 'prescribed'].includes(we.timingConfidence)) fail();
    for (const k of ['baseRestBetweenSetsSec', 'baseRestBetweenExercisesSec']) if (we[k] != null && !num(we[k], 3600)) fail();
    if (we.restSamples != null && (!obj(we.restSamples) || !['sets', 'exercises'].every(k => Number.isInteger(we.restSamples[k]) && num(we.restSamples[k], 24)))) fail();
    for (const d of Object.values(we.drafts || {})) if (d.timer) {
      if (d.timer.mode != null && !['reps', 'target'].includes(d.timer.mode)) fail();
      if (d.timer.measuredFromStart != null && typeof d.timer.measuredFromStart !== 'boolean') fail();
    }
    for (const log of we.actualSets || []) if (log.timing) {
      const t = log.timing;
      if (!obj(t) || !['set_timer', 'manual'].includes(t.source) || !['measured', 'reported'].includes(t.precision) || !(t.activeSec === null || num(t.activeSec, 86400)) || t.precision === 'measured' && (t.source !== 'set_timer' || !(t.activeSec > 0))) fail();
    }
  }
  if (data.profile?.durationMode != null && !['target', 'strict'].includes(data.profile.durationMode)) fail();
  checkin(data.checkinDraft);
  for (const s of [...data.history, ...(data.session ? [data.session] : [])]) {
    checkin(s.dailyCheckIn);
    if (s.initialConditions && (!obj(s.initialConditions) || !Object.hasOwn(ZONES, s.initialConditions.zone) || !Object.hasOwn(LABELS.seaState, s.initialConditions.seaState))) fail();
    if (s.legacyInitialEstimateSec != null && !num(s.legacyInitialEstimateSec, 10000000)) fail();
    if (s.durationMode != null && !['target', 'strict'].includes(s.durationMode)) fail();
    if (s.prediction) prediction(s.prediction);
    if (s.initialPrediction) prediction(s.initialPrediction);
    if (s.recovery && (!obj(s.recovery) || s.recovery.model !== 'readiness-1' || !['standard', 'moderate', 'high', 'pain'].includes(s.recovery.level) || !Array.isArray(s.recovery.reasons) || s.recovery.reasons.length > 30 || s.recovery.reasons.some(x => !str(x, 1000)))) fail();
    if (s.durationFit && (!obj(s.durationFit) || !num(s.durationFit.limitSec, 10000) || typeof s.durationFit.fits !== 'boolean' || !Array.isArray(s.durationFit.adjustments) || s.durationFit.adjustments.length > 100 || s.durationFit.adjustments.some(x => !str(x)))) fail();
    if (s.timing) {
      const t = s.timing;
      if (!obj(t) || t.version !== 1 || !num(t.startedElapsedMs) || !num(t.pausedWallMs) || t.pauseStartedWallAt != null && !num(t.pauseStartedWallAt, 8640000000000000) || !Array.isArray(t.segments) || t.segments.length > 15000) fail();
      let end = t.startedElapsedMs;
      for (const x of t.segments) {
        segment(x);
        if (Math.abs(x.fromMs - end) > 1) fail();
        end = x.toMs;
      }
      if (t.current) {
        segment(t.current, true);
        if (Math.abs(t.current.fromMs - end) > 1) fail();
        end = t.current.fromMs;
      }
      if (end > elapsedMsAt(s) + 1) fail();
    }
    if (s.rest?.measurement) {
      const m = s.rest.measurement;
      if (!obj(m) || !str(m.id) || !['rest_sets', 'rest_exercises'].includes(m.kind) || !num(m.baseRestSec, 3600) || !num(m.plannedRestSec, 3600) || !['measured', 'partial'].includes(m.precision)) fail();
    }
    for (const {
      we
    } of flatSequence(s)) weFields(we);
    for (const e of s.replacements || []) weFields(e.originalRecord);
  }
  return data;
}
let CURRENT_KEY;
function _initializeStorage66() {
  CURRENT_KEY = 'seagym_current_snapshot';
}
let SNAPSHOT_KEYS;
function _initializeStorage67() {
  SNAPSHOT_KEYS = [CURRENT_KEY, SNAPSHOT_KEY, 'seagym_v0107_fix1_snapshot', 'seagym_v0107_snapshot', 'seagym_v0106_snapshot', 'seagym_v0105_snapshot', 'seagym_v0104_snapshot', 'seagym_v0103_snapshot', 'seagym_v0102_snapshot', 'seagym_v0101_snapshot', 'seagym_v010d_snapshot', 'seagym_v010c_snapshot', 'seagym_v010_snapshot', 'seagym_v009_snapshot', 'seagym_v0105_journal_a', 'seagym_v0105_journal_b'];
}
let TAB_ID;
function _initializeStorage68() {
  TAB_ID = uid();
}
let dataLineage;
let dataRevision;
let dataUpdatedAt;
let storageConflict;
let unreadableHead = false;
export function needsRecovery() { return unreadableHead; }
let recovering;
let recoveryChoices;
let headStamp;
const resetKey = 'seagym_reset_epoch';
let resetEpoch, resetting = false;
function staleReset() {
  return resetting || resetEpoch?.startsWith('pending:') || localStorage.getItem(resetKey) !== resetEpoch;
}
function savedManifest(text) { headStamp = text; }
function _initializeStorage69() {
  dataLineage = uid();
  dataRevision = 0;
  dataUpdatedAt = 0;
  storageConflict = false;
  recovering = false;
  recoveryChoices = [];
  headStamp = null;
}
function storageKeys() {
  let current = null;
  try { current = JSON.parse(localStorage.getItem(CURRENT_KEY) || 'null'); } catch {}
  const keys = current?.storageFormat ? [CURRENT_KEY] : [...SNAPSHOT_KEYS];
  try {
    if (typeof localStorage.key === 'function') for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('seagym_branch_')) keys.push(key);
    }
  } catch {}
  return [...new Set(keys)];
}
function writeSnapshot() {
  if (unreadableHead) return false;
  if (recovering) return true;
  // Compare the stored manifest before resolving any IndexedDB references.
  let head;
  try {
    if (staleReset()) {
      storageConflict = true;
      storageError = 'Local reset in progress or completed. Reload this page before continuing.';
      return false;
    }
    const text = localStorage.getItem(CURRENT_KEY);
    head = JSON.parse(text);
    if (text !== headStamp) storageConflict = true;
  } catch {
    storageError = 'Cannot read saved data. Export JSON before reloading.';
    return false;
  }

  const at = Date.now();
  if (storageConflict && state.session) {
    pauseWork();
    const r = state.session.rest;
    if (r?.running) {
      r.remainingMs = remaining(r);
      r.running = false;
    }
    if (state.session.timing && state.session.clock.runningSince != null) state.session.timing.pauseStartedWallAt = at;
    pauseClock();
  }
  if (state.session && !state.session.finished) state.session.updatedAt = at;
  const nextRevision = Math.max(dataRevision, Number(head?.revision) || 0) + 1;
  dataUpdatedAt = at;
  const raw = snapshot();
  raw.revision = nextRevision;
  raw.updatedAt = at;
  raw.writerId = TAB_ID;
  raw.lineageId = dataLineage;
  raw.conflictBranch = storageConflict;
  try {
    validateImport(raw);
    if (storageConflict) {
      localStorage.setItem('seagym_branch_' + TAB_ID, JSON.stringify(raw));
      storageError = 'Another tab saved newer data. This tab is preserved separately. Export it or reload the current saved data before continuing.';
      return false;
    }
    commitDurableSnapshot(raw, {expectedHead: headStamp, onSaved: savedManifest});
    dataRevision = nextRevision;

    pruneRedundantBranches(raw);
    storageError = '';
    return true;
  } catch {
    storageError = 'Browser storage is unavailable or full. Keep this page open and export JSON to preserve the workout.';
    return false;
  }
}
function pruneRedundantBranches(head) {
  const records = new Map([...(head.data.history || []), ...(head.data.session ? [head.data.session] : [])].map(s => [s.id, s]));
  function covered(s) {
    const target = records.get(s.id);
    if (!target) return false;
    const logs = new Map(flatSequence(target).flatMap(({
      we
    }) => we.actualSets.map(l => [we.instanceId + ':' + l.setNumber, JSON.stringify(l)])));
    return flatSequence(s).every(({
      we
    }) => we.actualSets.every(l => logs.get(we.instanceId + ':' + l.setNumber) === JSON.stringify(l)));
  }
  for (const key of storageKeys()) {
    if (!key.startsWith('seagym_branch_') || key === 'seagym_branch_' + TAB_ID) continue;
    try {
      const old = load(key, null);
      if (!old || old.conflictBranch || old.lineageId !== head.lineageId || JSON.stringify(old.data.gymProfiles) !== JSON.stringify(head.data.gymProfiles) || JSON.stringify(old.data.profile) !== JSON.stringify(head.data.profile)) continue;
      if (old.data.history.every(covered) && (!old.data.session || covered(old.data.session))) localStorage.removeItem(key);
    } catch {}
  }
}
async function reloadCurrentData() {
  if (staleReset()) return window.location.reload();
  try { await initializeDurableStorage(); }
  catch (error) {
    state.notice = error.message;
    render();
    return false;
  }
  recoverStorage();
  persistAll();
  render();
}
function recoverChoice(index) {
  if (staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp) return;
  const c = recoveryChoices[index];
  if (!c) return;
  if (!confirm(translateText('Restore this separate unfinished workout? Current work is preserved in a local recovery branch. Export first if you want a portable copy.'))) return;
  const before = snapshot();
  before.conflictBranch = true;
  try {
    localStorage.setItem('seagym_branch_saved_' + uid(), JSON.stringify(before));
  } catch {}
  state.session = normalizeSession(JSON.parse(JSON.stringify(c.data.session)), true);
  state.route = state.session.endedAt ? 'summary' : 'checkin';
  state.replacementDialog = null;
  storageConflict = false;
  const head = load(CURRENT_KEY, null);
  dataRevision = Number(head?.revision) || dataRevision;
  dataLineage = head?.lineageId || dataLineage;
  headStamp = localStorage.getItem(CURRENT_KEY);
  upgradeActiveTimers();
  initTiming(state.session);
  persistAll();
  render();
}
function storageContextText() {
  return `Backup ID ${(backupGroup(retainedEnvelope)||dataLineage).slice(-8)}. JSON keeps this ID. Separate browser storage does not sync. Before switching, export your latest JSON. Import only if needed. It replaces local history.`;
}
function resetStorageV5() {
  for (const key of storageKeys()) try {
    localStorage.removeItem(key);
  } catch {}
  dataLineage = uid();
  dataRevision = 0;
  dataUpdatedAt = 0;
  storageConflict = false;
  recoveryChoices = [];
  headStamp = null;
}
function _initializeStorage70() {
  window.addEventListener('storage', e => {
    if (e.key === CURRENT_KEY || e.key === resetKey || e.key == null) {
      let changed = true;
      try { changed = staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp; } catch {}
      if (changed) {
        storageConflict = true;
        storageError = 'Another tab saved newer data. Export this tab or reload saved data before continuing.';
        render();
      }
    }
  });
}
function recoverStorage() {
  state.addDialog = null;
  state.profileEdit = false;
  return function () {
    recovering = true;
    state.replacementDialog = null;
    state.weightConfirmation = null;
    let initialHead;
    try {
      resetEpoch = localStorage.getItem(resetKey);
      initialHead = localStorage.getItem(CURRENT_KEY);
    } catch {}
    const candidates = [];
    let rejected = 0;
    for (const key of storageKeys()) {
      const raw = load(key, null);
      if (!raw) continue;
      try {
        const data = validateImport(raw);
        candidates.push({
          key,
          raw,
          data,
          time: recordTime(raw)
        });
      } catch {
        rejected++;
        // A damaged active session must not invalidate an otherwise valid history.
        if(raw.data?.session)try {
          const recovered={...raw,data:{...raw.data,session:null}};
          const data=validateImport(recovered);
          candidates.push({key,raw:recovered,data,time:recordTime(raw)});
        } catch {}
      }
    }
    candidates.sort((a, b) => b.time - a.time || (Number(b.raw.revision) || 0) - (Number(a.raw.revision) || 0) || (a.key === CURRENT_KEY ? -1 : b.key === CURRENT_KEY ? 1 : 0));
    const authoritative = candidates.find(x => x.key === CURRENT_KEY)?.raw;
    const winner = candidates.find(x => !x.raw.conflictBranch && sameRecoveryScope(x.raw, authoritative));
    recoveryChoices = [];
    if (winner) {
      retainedEnvelope = winner.raw;
      retainedData = winner.data;
      applyPersistentData(winner.data);
      dataLineage = winner.raw.lineageId || uid();
      dataRevision = Number(winner.raw.revision) || 0;
      dataUpdatedAt = winner.time;
      const deleted=new Set(retainedData.deletedWorkoutIds||[]);
      state.history=state.history.filter(s=>!deleted.has(s.id));
      const seen = new Map(state.history.map(s => [s.id, s]));
      let retained = 0;
      for (const c of candidates) {
        if (!sameRecoveryScope(c.raw, winner.raw)) continue;
        for (const s of c.data.history) {
          if (!seen.has(s.id) && !deleted.has(s.id)) {
            state.history.push(s);
            seen.set(s.id, s);
            retained++;
          }
        }
      }
      if (state.session?.finished) {
        if (!seen.has(state.session.id)) {
          state.history.unshift(state.session);
          seen.set(state.session.id, state.session);
        }
        state.session = null;
      }
      if (state.session && seen.has(state.session.id)) state.session = null;
      if (state.session) {
        const activity = s => Number(s.updatedAt) || Math.max(s.startedAt || 0, ...flatSequence(s).flatMap(x => x.we.actualSets || []).map(l => l.timestamp || 0));
        const active = candidates.filter(c => sameRecoveryScope(c.raw, winner.raw) && c.data.session && !c.data.session.finished && !c.raw.conflictBranch && !seen.has(c.data.session.id) && !(retainedData.discardedSessionIds || []).includes(c.data.session.id)).sort((a, b) => activity(b.data.session) - activity(a.data.session) || b.time - a.time);
        if (active[0]) state.session = active[0].data.session;
      }
      const archived = new Set();
      for (const c of candidates) {
        const s = c.data.session;
        if (!s || s.finished || (retainedData.discardedSessionIds || []).includes(s.id) || seen.has(s.id) || s.id === state.session?.id && !c.raw.conflictBranch) continue;
        const signature = s.id + ':' + c.time;
        if (archived.has(signature)) continue;
        archived.add(signature);
        recoveryChoices.push(c);
      }
      state.gymProfiles = state.gymProfiles.map(normalizeGym);
      state.session = normalizeSession(state.session, true);
      migrateMetricDrafts(state);
      state.route = state.session ? state.session.endedAt ? 'summary' : 'checkin' : 'checkin';
      state.notice = state.session ? 'Recovered ' + sessionLifecycle(state.session) + ' workout · ' + new Date(state.session.updatedAt || winner.time).toLocaleString() + '. Check the session before resuming.' : retained ? `Recovered ${retained} additional saved workout(s) from local snapshots.` : '';
    } else if (rejected) state.notice = 'Some local snapshots could not be validated. Import your latest JSON backup to recover missing data.';
    headStamp = initialHead;
    dataRevision = Math.max(dataRevision, Number(authoritative?.revision) || 0);
    unreadableHead = initialHead === undefined || (initialHead !== null && !authoritative) || durableStorageInfo().blocked;
    storageConflict = unreadableHead;
    recovering = false;
    upgradeActiveTimers();
    initTiming(state.session);
    return !!winner;
  }();
}
function validateV5Data(raw, data) {
  (function (raw, data) {
    (function (raw, data) {
      const obj = x => x && typeof x === 'object' && !Array.isArray(x),
        num = (n, max = 8640000000000000) => Number.isFinite(n) && n >= 0 && n <= max,
        str = (v, max = 200) => typeof v === 'string' && v.length <= max,
        fail = () => {
          throw Error('Invalid session recovery, time or equipment data.');
        };
      for (const k of ['updatedAt', 'revision']) if (raw[k] != null && (!num(raw[k]) || !Number.isInteger(raw[k]))) fail();
      for (const k of ['writerId', 'lineageId']) if (raw[k] != null && !str(raw[k])) fail();
      if (raw.conflictBranch != null && typeof raw.conflictBranch !== 'boolean') fail();
      function gym(g) {
        if (g.verifiedSetup) {
          if (!obj(g.verifiedSetup)) fail();
          for (const [z, v] of Object.entries(g.verifiedSetup)) {
            if (!Object.hasOwn(ZONES, z) || !obj(v) || Object.entries(v).some(([k, v]) => !Object.hasOwn(REPLACEMENT_SETUP, k) || typeof v !== 'boolean')) fail();
          }
        }
        if (g.customEquipment) {
          if (!Array.isArray(g.customEquipment) || g.customEquipment.length > 30) fail();
          for (const e of g.customEquipment) if (!obj(e) || !str(e.id) || !str(e.name, 120) || !str(e.notes, 500) || !Object.hasOwn(ZONES, e.zone) || e.reviewed !== false) fail();
        }
      }
      data.gymProfiles.forEach(gym);
      if (data.deletedWorkoutIds && (!Array.isArray(data.deletedWorkoutIds)||data.deletedWorkoutIds.length>10000||data.deletedWorkoutIds.some(id=>!str(id)))) fail();
      if (data.discardedSessionIds && (!Array.isArray(data.discardedSessionIds) || data.discardedSessionIds.length > 1000 || data.discardedSessionIds.some(id => !str(id)))) fail();
      const returnMetadata = value => {
        if(value==null)return;
        if(!obj(value)||value.model!=='return-1'||!num(value.anchor)||!num(value.gapDays,36500)||!Number.isInteger(value.stage)||value.stage<0||value.stage>3||!num(value.factor,1)||value.factor<.5||!['repeat','rebuild','recalibrate'].includes(value.mode)||value.noNewRecord!==true)fail();
      };
      for(const session of [...data.history,...(data.session?[data.session]:[])]){
        returnMetadata(session.returnContext);
        for(const {we} of flatSequence(session))returnMetadata(we.returnDose);
      }
      if (data.checkinDraft.workoutMode != null && !['normal', 'cabin_core'].includes(data.checkinDraft.workoutMode)) fail();
      for (const s of [...data.history, ...(data.session ? [data.session] : [])]) {
        gym(s.gymProfileSnapshot);
        if (s.updatedAt != null && !num(s.updatedAt)) fail();
        if (s.workoutMode != null && !['normal', 'cabin_core'].includes(s.workoutMode)) fail();
        if (s.workoutMode === 'cabin_core' && (![5, 10, 15, 20, 45, 60].includes(s.durationTargetMin) || s.dailyCheckIn.zone !== 'cabin')) fail();
        if (s.feedback?.interrupted != null && typeof s.feedback.interrupted !== 'boolean' || s.feedbackDraft?.interrupted != null && typeof s.feedbackDraft.interrupted !== 'boolean') fail();
        for (const {
          we
        } of flatSequence(s)) {
          if (we.lastResult) {
            const r = we.lastResult;
            if (!obj(r) || !str(r.sessionId) || !str(r.date) || !findExercise(r.exerciseId) || !['total', 'reps_per_side', 'both_sides_total_seconds'].includes(r.countScope) || !(r.actualReps == null || num(r.actualReps, 1000)) || !(r.actualDurationSec == null || num(r.actualDurationSec, 86400)) || !(r.actualWeightKg == null || num(r.actualWeightKg, 2500))) fail();
          }
          for (const k of ['entryReps', 'entryWeightKg']) if (we[k] != null && !num(we[k], 2500)) fail();
          for (const d of Object.values(we.drafts || {})) {
            if (d.fromPrevious != null && typeof d.fromPrevious !== 'boolean') fail();
            if (d.edited && (!obj(d.edited) || Object.values(d.edited).some(v => typeof v !== 'boolean'))) fail();
            if (d.timeText != null && !str(d.timeText, 40)) fail();
            if (d.actualTimeEdited != null && typeof d.actualTimeEdited !== 'boolean') fail();
            if(d.timeEditScope!=null&&d.timeEditScope!=='current_side')fail();
            const t = d.timer;
            if (t) {
              for (const k of ['continuous', 'milestoneReached', 'interrupted']) if (t[k] != null && typeof t[k] !== 'boolean') fail();
              for (const k of ['overrunMs', 'lastObservedAt']) if (t[k] != null && !num(t[k])) fail();
              if (t.overrunSince != null && !num(t.overrunSince)) fail();
              if(t.reportedSideSec!=null&&(!Number.isInteger(t.reportedSideSec)||!num(t.reportedSideSec,3600)||t.reportedSideSec===0))fail();
              if(t.reportedSideDurationsSec!=null&&(!Array.isArray(t.reportedSideDurationsSec)||t.reportedSideDurationsSec.length>1||t.reportedSideDurationsSec.some(n=>!Number.isInteger(n)||!num(n,3600)||n===0)))fail();
              if (t.sideDurationsMs && (!Array.isArray(t.sideDurationsMs) || t.sideDurationsMs.length > 2 || t.sideDurationsMs.some(n => !num(n, 86400000)))) fail();
            }
          }
          for (const log of we.actualSets) if (log.sidesCompleted != null && ![1, 2].includes(log.sidesCompleted)) fail();
        }
      }
      return data;
    })(raw, data);
    const obj = x => x && typeof x === 'object' && !Array.isArray(x),
      validNumber = (n, max = 8640000000000000) => Number.isFinite(n) && n >= 0 && n <= max,
      fail = () => {
        throw Error('Invalid v0.0.11 extension data.');
      };
    function gym(g) {
      if(g.poolStandingFooting!=null&&typeof g.poolStandingFooting!=='boolean')fail();
      if(g.zoneCeilingHeightM!=null&&(!obj(g.zoneCeilingHeightM)||Object.entries(g.zoneCeilingHeightM).some(([zone,height])=>!Object.hasOwn(ZONES,zone)||!validNumber(height,10)||height<1.5)))fail();
      if (g.ezBarWeightsKg != null && (!Array.isArray(g.ezBarWeightsKg) || g.ezBarWeightsKg.length > 40 || g.ezBarWeightsKg.some(x => !validNumber(x, 500) || x === 0))) fail();
      if (g.ezPlates != null && (!Array.isArray(g.ezPlates) || g.ezPlates.length > 30 || g.ezPlates.some(p => !obj(p) || !validNumber(p.kg, 100) || p.kg === 0 || !Number.isInteger(p.count) || p.count < 1 || p.count > 100))) fail();
    }
    function setup(v) {
      if (!obj(v) || Object.entries(v).some(([k, b]) => !Object.hasOwn(REPLACEMENT_SETUP, k) || typeof b !== 'boolean')) fail();
    }
    function checkin(c) {
      if (c.setup != null) setup(c.setup);
      if (c.setupByZone != null) {
        if (!obj(c.setupByZone)) fail();
        for (const [z, v] of Object.entries(c.setupByZone)) {
          if (!Object.hasOwn(ZONES, z)) fail();
          setup(v);
        }
      }
      if (c.setupCheckedDay != null && (!obj(c.setupCheckedDay) || Object.entries(c.setupCheckedDay).some(([z, d]) => !Object.hasOwn(ZONES, z) || typeof d !== 'string' || d.length > 40))) fail();
    }
    data.gymProfiles.forEach(gym);
    checkin(data.checkinDraft);
    if (data.profile?.customRole != null && (typeof data.profile.customRole !== 'string' || data.profile.customRole.length > 100)) fail();
    for (const s of [...data.history, ...(data.session ? [data.session] : [])]) {
      gym(s.gymProfileSnapshot);
      checkin(s.dailyCheckIn);
      for (const {
        we
      } of flatSequence(s)) {
        if (we.origin != null && !['manual_addition', 'duration_balance', 'conditioning'].includes(we.origin)) fail();
        if (we.addedAt != null && !validNumber(we.addedAt)) fail();
        if(we.originalPrescription!=null){const p=we.originalPrescription;if(!obj(p)||!Number.isInteger(p.targetSets)||p.targetSets<1||p.targetSets>20||p.targetReps!=null&&(!Number.isInteger(p.targetReps)||p.targetReps<1||p.targetReps>1000)||p.targetDurationSec!=null&&(!Number.isInteger(p.targetDurationSec)||p.targetDurationSec<1||p.targetDurationSec>3600))fail();}
        if(we.setChanges!=null){
          if(!Array.isArray(we.setChanges)||we.setChanges.length>1000)fail();
          for(const x of we.setChanges){
            if(!obj(x)||!['manual_add_set','manual_remove_set'].includes(x.action)||!Number.isInteger(x.setNumber)||x.setNumber<1||x.setNumber>20||!validNumber(x.timestamp))fail();
            if(x.action==='manual_remove_set'){
              if(!Number.isInteger(x.priorTargetSets)||x.priorTargetSets<1||x.priorTargetSets>20||typeof x.recorded!=='boolean'||x.recorded!==(x.removedRecord!=null)||!we.originalPrescription)fail();
              if(x.recorded){const a=x.removedRecord;if(!obj(a)||a.completed!==true||a.setNumber!==x.setNumber||a.actualReps!=null&&(!Number.isInteger(a.actualReps)||a.actualReps<1||a.actualReps>1000)||a.actualDurationSec!=null&&(!validNumber(a.actualDurationSec,86400)||a.actualDurationSec===0)||a.actualReps==null&&a.actualDurationSec==null||a.actualWeightKg!=null&&!validNumber(a.actualWeightKg,2000)||JSON.stringify(a).length>20000)fail();}
            }
          }
        }
        for (const l of we.actualSets) if (l.editedAt != null && !validNumber(l.editedAt)) fail();
      }
      for (const e of s.replacements || []) if (e.partialActivity != null && (!Array.isArray(e.partialActivity) || e.partialActivity.length > 20 || e.partialActivity.some(p => !obj(p) || p.status !== 'interrupted' || p.logged !== false || !Number.isInteger(p.setNumber) || p.setNumber < 1 || p.setNumber > e.originalTargetSets || !validNumber(p.actualDurationSec, 86400) || p.actualDurationSec === 0 || !obj(p.provenance) || !['archived_set_timer', 'reported_draft'].includes(p.provenance.source) || !['measured', 'reported'].includes(p.provenance.precision)))) fail();
    }
    return data;
  })(raw, data);
  for (const s of [...data.history, ...(data.session ? [data.session] : [])]) for (const c of Object.values(s.replacementConstraints || {})) {
    if (c.setupContext) {
      const x = c.setupContext;
      if (!Object.hasOwn(ZONES, x.zone) || !Object.hasOwn(LABELS.seaState, x.seaState) || typeof x.day !== 'string' || x.day.length > 40) throw Error('Invalid current setup context.');
    }
  }
  return data;
}
function validateImport(raw) {
  validatePerformanceExtensions(raw);
  validateBodyMetrics(raw?.data?.profile?.bodyMetrics);
  const data = function (raw) {
    const copy = migrateBackup(raw),
      base = validateBaselineImport({
        ...copy,
        schemaVersion: 1
      }),
      data = mergeValidatedFields(copy.data, base),
      bad = message => {
        throw Error(message);
      };
    const obj = x => x && typeof x === 'object' && !Array.isArray(x),
      str = (x, max = 2000) => typeof x === 'string' && x.length <= max,
      num = (x, max = 8640000000000000) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max,
      int = (x, max = 1000) => num(x, max) && Number.isInteger(x);
    function setup(x) {
      if (!obj(x)) bad('Invalid replacement setup.');
      for (const [key, value] of Object.entries(x)) if (!Object.hasOwn(REPLACEMENT_SETUP, key) || typeof value !== 'boolean') bad('Invalid setup confirmation.');
    }
    function conditions(c) {
      if (!obj(c) || !Object.hasOwn(ZONES, c.zone) || !Object.hasOwn(LABELS.seaState, c.seaState) || !Array.isArray(c.unavailableEquipment) || c.unavailableEquipment.length > 30 || c.unavailableEquipment.some(q => q === 'bodyweight' || !EQUIPMENT_LIST.some(e => e[0] === q))) bad('Invalid replacement conditions.');
      setup(c.setup);
    }
    function validateArchive(we, s) {
      const temporary = {
        ...s,
        blocks: {
          warmup: [],
          main: [we],
          core: [],
          cooldown: []
        },
        playerIndex: 0,
        activeTimer: null,
        rest: null
      };
      validateBaselineImport({
        ...copy,
        schemaVersion: 1,
        data: {
          ...data,
          history: [],
          session: temporary
        }
      });
    }
    for (const s of [...data.history, ...(data.session ? [data.session] : [])]) {
      if (!s.profileSnapshot) bad('Workout profile is missing.');
      if (!str(s.sourceVersion || s.version, 100)) bad('Invalid source version.');
      const entries = flatSequence(s),
        byId = new Map();
      for (const {
        we
      } of entries) {
        if(we.perSide!=null&&typeof we.perSide!=='boolean')bad('Invalid plan side scope.');
        for(const draft of Object.values(we.drafts||{}))if(draft.targetDurationSec!=null&&(!Number.isInteger(draft.targetDurationSec)||draft.targetDurationSec<5||draft.targetDurationSec>3600))bad('Invalid set time target.');
        if (!str(we.instanceId, 200) || !we.instanceId || byId.has(we.instanceId)) bad('Invalid or duplicate exercise instance ID.');
        byId.set(we.instanceId, we);
        for (const log of we.actualSets) {
          if (!['total', 'reps_per_side', 'both_sides_total_seconds'].includes(log.countScope) || typeof log.perSide !== 'boolean') bad('Invalid set count scope.');
        }
        if (we.replacesEventId != null && !str(we.replacesEventId, 100)) bad('Invalid replacement source.');
        if (we.skipReason != null && !Object.hasOwn(REPLACEMENT_REASONS, we.skipReason)) bad('Invalid skip reason.');
        if (we.skipNotes != null && !str(we.skipNotes)) bad('Invalid skip notes.');
      }
      if (!Array.isArray(s.replacements) || s.replacements.length > 200 || !obj(s.replacementConstraints)) bad('Invalid replacement history.');
      if (s.replacementPainReported != null && typeof s.replacementPainReported !== 'boolean') bad('Invalid pain restriction.');
      for (const [zone, c] of Object.entries(s.replacementConstraints)) {
        if (!Object.hasOwn(ZONES, zone) || !obj(c) || typeof c.painReported !== 'boolean') bad('Invalid zone replacement constraints.');
        conditions({
          ...c,
          zone,
          seaState: s.dailyCheckIn.seaState
        });
      }
      const ids = new Set();
      for (const e of s.replacements) {
        if (!obj(e) || !str(e.id, 100) || !e.id || ids.has(e.id) || e.sessionId !== s.id || !['replaced', 'skipped', 'rest'].includes(e.outcome) || !str(e.originalInstanceId, 200) || !findExercise(e.originalExerciseId) || !Object.hasOwn(REPLACEMENT_REASONS, e.reason) || !str(e.notes) || !num(e.timestamp) || !int(e.completedSetsBefore, 20) || !int(e.originalTargetSets, 20) || e.originalTargetSets < 1 || e.completedSetsBefore > e.originalTargetSets || e.remainingSets !== e.originalTargetSets - e.completedSetsBefore || !num(e.estimatedSecBefore) || !num(e.estimatedSecAfter)) bad('Invalid replacement event.');
        ids.add(e.id);
        conditions(e.conditions);
        if (!obj(e.originalRecord) || e.originalRecord.instanceId !== e.originalInstanceId || e.originalRecord.exerciseId !== e.originalExerciseId || e.originalRecord.actualSets?.length !== e.completedSetsBefore || e.originalRecord.targetSets !== e.originalTargetSets) bad('Original replacement record is inconsistent.');
        validateArchive(e.originalRecord, s);
        if (e.outcome === 'replaced') {
          if (!str(e.replacementInstanceId, 200) || !e.replacementInstanceId || !findExercise(e.replacementExerciseId) || e.replacementExerciseId === e.originalExerciseId || e.remainingSets < 1) bad('Invalid replacement destination.');
          const destination = byId.get(e.replacementInstanceId) || s.replacements.find(x => x.originalInstanceId === e.replacementInstanceId)?.originalRecord;
          if (!destination || destination.exerciseId !== e.replacementExerciseId || destination.replacesEventId !== e.id) bad('Replacement relationship is broken.');
          if (e.completedSetsBefore) {
            const origin = byId.get(e.originalInstanceId);
            if (!origin || origin.exerciseId !== e.originalExerciseId || origin.replacedBy?.eventId !== e.id || origin.replacedBy?.instanceId !== e.replacementInstanceId || origin.actualSets.length !== e.completedSetsBefore) bad('Retained original sets are inconsistent.');
          }
        } else if (e.replacementInstanceId !== null || e.replacementExerciseId !== null) bad('Unexpected replacement destination.');
      }
      for (const {
        we
      } of entries) {
        if(we.perSide!=null&&typeof we.perSide!=='boolean')bad('Invalid plan side scope.');
        for(const draft of Object.values(we.drafts||{}))if(draft.targetDurationSec!=null&&(!Number.isInteger(draft.targetDurationSec)||draft.targetDurationSec<5||draft.targetDurationSec>3600))bad('Invalid set time target.');
        if (we.replacedBy) {
          const e = s.replacements.find(e => e.id === we.replacedBy.eventId);
          if (!e || e.outcome !== 'replaced' || e.originalInstanceId !== we.instanceId || e.replacementExerciseId !== we.replacedBy.exerciseId) bad('Unresolved replaced-exercise link.');
        }
        if (we.replacesEventId && !s.replacements.some(e => e.id === we.replacesEventId && e.replacementInstanceId === we.instanceId)) bad('Unresolved replacement source link.');
      }
      if (s.estimateFactor != null && (!(s.estimateFactor >= .1) || !num(s.estimateFactor, 10))) bad('Invalid duration estimate factor.');
    }
    return validateV5Data(raw, validateDurationData(data));
  }(raw);
  for (const s of data.history) {
    const old = raw.data?.history?.find(x => x.id === s.id);
    if (old && typeof old.notice === 'string' && old.notice.length <= 5000) s.notice = old.notice;
  }
  return data;
}
function sameRecoveryScope(candidate, authoritative) {
  const boundary = authoritative?.importBoundary?.id;
  return !boundary || candidate?.importBoundary?.id === boundary;
}
function beginImportedState(raw, data = validateImport(raw)) {
  applyPersistentData(data);
  const head = load(CURRENT_KEY, null);
  dataRevision = Number(head?.revision) || dataRevision;
  dataLineage = uid();
  headStamp = localStorage.getItem(CURRENT_KEY);
  storageConflict = false;
  recoveryChoices = [];
  state.addDialog = null;
  state.replacementDialog = null;
  state.profileEdit = false;
  state.weightConfirmation = null;
  state.dismissedWeightOffers = [];
  if (state.session?.finished) {
    if (!state.history.some(s => s.id === state.session.id)) state.history.unshift(state.session);
    state.session = null;
  }
  if (state.session && state.history.some(s => s.id === state.session.id)) state.session = null;
}
function stableRecordContent(value) {
  if (Array.isArray(value)) return value.map(stableRecordContent);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableRecordContent(value[key])]));
  return value;
}
function importReviewText(data) {
  const local = new Map(state.history.map(s => [s.id, s]));
  let changed = 0;
  for (const incoming of data.history) {
    const previous = local.get(incoming.id);
    if (previous && JSON.stringify(stableRecordContent(previous)) !== JSON.stringify(stableRecordContent(incoming))) changed++;
  }
  const missing = state.history.filter(s => !data.history.some(t => t.id === s.id)).length;
  return `Import this SeaGym backup? It contains ${data.history.length} saved workouts, ` + `${data.gymProfiles.length} vessel profiles and ${data.session ? 'one active session' : 'no active session'}. ` + `This replaces the current data; it does not merge workouts. ` + `${changed ? `${changed} same-ID workout(s) differ: the imported records will replace the local records. ` : ''}` + `${missing ? `${missing} local saved workout(s) are absent from this backup and will no longer be in History. ` : ''}` + `${state.session ? 'The current unfinished workout will also be replaced. ' : ''}` + 'Export the current data first if you want to keep a separate copy.';
}
function importBackup(raw, data, reviewedHead) {
  if (unreadableHead && (reviewedHead !== headStamp || !data.profile || !data.history.length && !data.session))
    throw Error('Reload and select a complete backup with a profile and workout data.');
  if (staleReset() || localStorage.getItem(CURRENT_KEY) !== reviewedHead) {
    throw Error('Another tab changed the saved data. Review the current data before importing again.');
  }
  const previous = {
    state: copyBackupJSON(state),
    retainedEnvelope,
    retainedData,
    dataLineage,
    dataRevision,
    dataUpdatedAt,
    headStamp,
    storageConflict,
    recoveryChoices,
    storageError
  };
  let committed;
  try {
    retainedEnvelope = {
      ...copyBackupJSON(raw),
      backupGroupId: backupGroup(raw),
      conflictBranch: false
    };
    retainedData = data;
    beginImportedState(raw, data);
    state.gymProfiles = state.gymProfiles.map(normalizeGym);
    state.session = normalizeSession(state.session, true);
    migrateMetricDrafts(state);
    upgradeActiveTimers();
    initTiming(state.session);
    state.weightDraft = null;
    state.route = state.session ? state.session.endedAt ? 'summary' : 'player' : 'checkin';
    dataUpdatedAt = Date.now();
    dataRevision = Math.max(previous.dataRevision, Number(load(CURRENT_KEY, null)?.revision) || 0) + 1;
    retainedEnvelope.importBoundary = {
      id: uid(),
      lineageId: dataLineage,
      at: dataUpdatedAt
    };
    committed = snapshot();
    committed.conflictBranch = false;
    validateImport(committed);

    if (staleReset() || localStorage.getItem(CURRENT_KEY) !== reviewedHead) {
      throw Error('Another tab changed the saved data. Import was not applied.');
    }
    commitDurableSnapshot(committed, { replaceBlocked: true, preserveOriginal: unreadableHead, expectedHead: reviewedHead, onSaved: savedManifest });
  } catch (error) {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, previous.state);
    retainedEnvelope = previous.retainedEnvelope;
    retainedData = previous.retainedData;
    dataLineage = previous.dataLineage;
    dataRevision = previous.dataRevision;
    dataUpdatedAt = previous.dataUpdatedAt;
    headStamp = previous.headStamp;
    storageConflict = previous.storageConflict;
    recoveryChoices = previous.recoveryChoices;
    storageError = previous.storageError;
    throw Error('Import was not saved; your previous data remain active. ' + (String(error.message).includes('Another tab') ? error.message : 'Browser storage may be unavailable or full. Export your current data before retrying.'));
  }

  storageError = '';
  unreadableHead = false;
  state.notice = 'Backup imported and saved.';
  return true;
}
async function resetAllData() {
  if (resetting) return false;
  resetting = true;
  const token = uid();
  try {
    // Keep the reset fence across reloads on failure. Old tabs must never
    // recreate deleted sessions, even as conflict branches.
    localStorage.setItem(resetKey, 'pending:' + token);
    await eraseWorkoutDatabase();
    if (localStorage.getItem(resetKey) !== 'pending:' + token) throw Error('Concurrent reset');
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith('seagym_') && key !== resetKey) localStorage.removeItem(key);
    }
    localStorage.setItem(resetKey, token);
    resetEpoch = token;
  } catch {
    storageError = 'Reset incomplete. Close other tabs and retry Reset before continuing.';
    resetting = false;
    render();
    return false;
  }
  resetStorageV5();
  clearWorkoutUndo();
  state.addDialog = null;
  state.profileEdit = false;
  state.weightConfirmation = null;
  resetting = false;
  retainedEnvelope = {};
  retainedData = {};
  state.replacementDialog = null;
  state.profile = null;
  state.gymProfiles = [normalizeGym({
    ...STANDARD_SHIP_GYM
  })];
  state.activeGymId = 'standard_ship_gym';
  state.history = [];
  state.session = null;
  state.checkinDraft = {
    seaState: 'calm',
    zone: 'deck',
    energy: 'normal',
    soreness: 'none',
    painToday: false,
    duration: 30
  };
  state.onboardDraft = {
    ...DEFAULT_PROFILE
  };
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  state.weightDraft = null;
  state.inventoryZone = 'gym';
  state.route = 'checkin';
  state.notice = 'All SeaGym data was reset.';
  const saved = persistAll();
  if (!saved) state.notice = storageError;
  render();
  window.scrollTo(0, 0);
  if (saved) window.location?.reload?.();
  return saved;
}
function clearRecoveryChoices() {
  recoveryChoices = [];
}

export { STORE_KEYS, _initializeStorage0, SNAPSHOT_KEY, _initializeStorage1, load, storageError, _initializeStorage31, retainedEnvelope, retainedData, _initializeStorage32, ownSnapshot, legacySnapshot, oldSnapshot, migratingLegacy, _initializeStorage33, snapshot, persistAll, save, applyPersistentData, exportJSON, validateBaselineImport, copyBackupJSON, mergeValidatedFields, migrateBackup, validateDurationData, CURRENT_KEY, _initializeStorage66, SNAPSHOT_KEYS, _initializeStorage67, TAB_ID, _initializeStorage68, dataLineage, dataRevision, dataUpdatedAt, storageConflict, recovering, recoveryChoices, headStamp, _initializeStorage69, storageKeys, writeSnapshot, pruneRedundantBranches, reloadCurrentData, recoverChoice, storageContextText, resetStorageV5, _initializeStorage70, recoverStorage, validateV5Data, validateImport, sameRecoveryScope, beginImportedState, stableRecordContent, importReviewText, importBackup, resetAllData, clearRecoveryChoices };

export async function prepareDurableStorage() { await initializeDurableStorage(); }
export async function migrateCurrentStorage() {
  const raw = snapshot(); validateImport(raw);
  if (storageConflict || staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp) return;
  await migrateDurableStorage(raw, storageKeys(), savedManifest);
}
