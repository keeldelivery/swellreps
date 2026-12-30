import { difficultyCategory } from '../core/feedback.js';
import { BACKUP_HISTORY_LIMIT } from '../core/backup-limits.js';
import { LABELS, ZONES } from '../core/model.js';
import { EQUIPMENT_LIST, findExercise, EXTRA_FIELDS } from '../exercises/index.js';
import { exerciseForPlan, flatSequence } from '../sessions/model.js';
import { ensureWorkoutIds, REPLACEMENT_SETUP, REPLACEMENT_REASONS } from '../sessions/records.js';
import { TIMING_KINDS, elapsedMsAt } from '../sessions/timing.js';
import { DURATION_MODEL } from '../engine/timing.js';
import { validatePerformanceExtensions } from '../core/watchkeeping.js';
import { validateBodyMetrics } from '../core/body-metrics.js';

function validateBaselineImport(raw) {
  const fail = msg => {
    throw Error(msg);
  };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const num = (x, min = 0, max = 1e15) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
  const int = (x, min = 0, max = 1e15) => num(x, min, max) && Number.isInteger(x);
  const str = (x, max = 1000) => typeof x === 'string' && x.length <= max;
  if (!obj(raw) || raw.app !== 'SeaGym' || raw.schemaVersion !== 1 || !obj(raw.data)) fail('Expected a SwellReps or legacy SeaGym JSON backup with schemaVersion 1.');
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
    if(f.difficultyPercent!=null&&(!int(f.difficultyPercent,0,100)||f.difficultyPercent%10!==0||f.difficulty!==difficultyCategory(f.difficultyPercent)))fail('Invalid difficulty percentage.');
    return {
      ...(f.difficultyPercent!=null?{difficultyPercent:f.difficultyPercent}:{}),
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
  if (!Array.isArray(d.gymProfiles) || !d.gymProfiles.length || d.gymProfiles.length > 30 || !Array.isArray(d.history) || d.history.length > BACKUP_HISTORY_LIMIT) fail('Invalid backup contents.');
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
  if (!raw || !['1', '2', '3', '4'].includes(String(raw.schemaVersion)) || !raw.data) throw Error('Expected a SwellReps or legacy SeaGym JSON backup with schemaVersion 1, 2, 3 or 4.');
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
    if(we.omittedTimerAttempts!=null&&(!Number.isSafeInteger(we.omittedTimerAttempts)||we.omittedTimerAttempts<0))fail();
    if(we.transitionSec!=null&&!num(we.transitionSec,120))fail();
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
    function prescriptionSnapshot(x,initial=false){
      if(!obj(x)||!['generated','observed','plan_edit'].includes(x.source)||!num(x.capturedAt,8640000000000000)||!Array.isArray(x.rows)||x.rows.length>500||!initial&&!num(x.elapsedMs))fail();
      for(const w of x.rows)if(!obj(w)||!str(w.instanceId,200)||!findExercise(w.exerciseId)||!['warmup','main','core','cooldown'].includes(w.block)||!Number.isInteger(w.targetSets)||!num(w.targetSets,20)||w.targetSets<1||w.targetReps!=null&&(!Number.isInteger(w.targetReps)||w.targetReps<1||w.targetReps>1000)||w.targetDurationSec!=null&&(!num(w.targetDurationSec,3600)||w.targetDurationSec<1)||w.weightKg!=null&&!num(w.weightKg,2000)||!num(w.restSetsSec,3600)||!num(w.restExercisesSec,3600)||typeof w.skipped!=='boolean'||w.replacedBy!=null&&!str(w.replacedBy,200))fail();
    }
    if(s.prescriptionChangesLimited!=null&&typeof s.prescriptionChangesLimited!=='boolean')fail();
    if(s.initialPrescription!=null)prescriptionSnapshot(s.initialPrescription,true);
    if(s.prescriptionChanges!=null){if(!Array.isArray(s.prescriptionChanges)||s.prescriptionChanges.length>10000)fail();for(const x of s.prescriptionChanges)prescriptionSnapshot(x);}

    if (s.recovery && (!obj(s.recovery) || s.recovery.model !== 'readiness-1' || !['standard', 'moderate', 'high', 'pain'].includes(s.recovery.level) || !Array.isArray(s.recovery.reasons) || s.recovery.reasons.length > 30 || s.recovery.reasons.some(x => !str(x, 1000)))) fail();
    if (s.durationFit && (!obj(s.durationFit) || !num(s.durationFit.limitSec, 10000) || typeof s.durationFit.fits !== 'boolean' || !Array.isArray(s.durationFit.adjustments) || s.durationFit.adjustments.length > 100 || s.durationFit.adjustments.some(x => !str(x)))) fail();
    if (s.timing) {
      const t = s.timing;
      if(t.detailsLimited!=null&&typeof t.detailsLimited!=='boolean')fail();
      if(t.contextModel!=null&&t.contextModel!=='ui-context-1'||t.omittedEvents!=null&&(!Number.isSafeInteger(t.omittedEvents)||t.omittedEvents<0))fail();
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
        if(s.timing?.events!=null){
          if(!Array.isArray(s.timing.events)||s.timing.events.length>100000)fail();
          for(const e of s.timing.events)if(!obj(e)||!str(e.action,40)||!Number.isInteger(e.sequence)||e.sequence<1||!num(e.elapsedMs)||e.instanceId!=null&&!str(e.instanceId,200)||e.attemptId!=null&&!str(e.attemptId,200)||e.restId!=null&&!str(e.restId,200)||e.setNumber!=null&&(!Number.isInteger(e.setNumber)||e.setNumber<1||e.setNumber>20)||e.seconds!=null&&!num(e.seconds,86400)||e.remainingMs!=null&&!num(e.remainingMs,3600000))fail();
        }
        if (s.updatedAt != null && !num(s.updatedAt)) fail();
        if (s.workoutMode != null && !['normal', 'cabin_core'].includes(s.workoutMode)) fail();
        if (s.workoutMode === 'cabin_core' && (![5, 10, 15, 20, 45, 60].includes(s.durationTargetMin) || s.dailyCheckIn.zone !== 'cabin')) fail();
        if (s.feedback?.interrupted != null && typeof s.feedback.interrupted !== 'boolean' || s.feedbackDraft?.interrupted != null && typeof s.feedbackDraft.interrupted !== 'boolean') fail();
        for (const {
          we
        } of flatSequence(s)) {
          if(we.timerAttempts!=null){
            if(!Array.isArray(we.timerAttempts)||we.timerAttempts.length>10000)fail();
            for(const a of we.timerAttempts)if(!obj(a)||!str(a.attemptId,200)||!Number.isInteger(a.setNumber)||a.setNumber<1||a.setNumber>20||!['reset','restart'].includes(a.reason)||!num(a.elapsedMs)||!num(a.measuredSec,86400)||typeof a.interrupted!=='boolean')fail();
          }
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
      if(g.machineStepsKg!=null&&(!obj(g.machineStepsKg)||Object.keys(g.machineStepsKg).length>100||Object.entries(g.machineStepsKg).some(([id,kg])=>!findExercise(id)||!validNumber(kg,100)||kg<=0)))fail();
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

export { validateBaselineImport, copyBackupJSON, mergeValidatedFields, migrateBackup, validateDurationData, validateV5Data, validateImport };
