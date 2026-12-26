import { retainedPrescription } from './work-dose.js';
import { rollingWorkload } from './workload.js';
import { ownerSeaPolicy } from '../exercises/sea-policy.js';
import { returnAssessment, applyReturnDose } from './return.js';
import { median, finalized, interruptionHeavy } from './history-utils.js';
import { personalRest, retainPersonalRest } from './personal-rest.js';
import { applyRecentWorkDose } from './adaptive.js';
import { makePoolWorkout } from './pool.js';
import { captureLocalContext, watchContext } from '../core/watchkeeping.js';
import { adaptivePatterns, adaptiveRole, coreSuitability, orderMainMovements } from './adaptive.js';
import { applyProgression, durationTrend } from './progression.js';
/* SeaGym — engine; native ES module. */
import { ZONES, bounded, state, uid, zoneEquipment } from '../core/index.js';
import { flatSequence, initTiming, lastActualResult, partialActivity, plausibleMeasuredWork, replacementGym, stableTimingConditions, statusOf, workoutFullyPerformed } from '../sessions/index.js';
import { equipmentName, formatTime } from '../ui/index.js';
import { EXERCISES, findExercise, replacementMeta } from '../exercises/index.js';

function roundKg(n) {
  return Math.round(n * 100) / 100;
}
function displayWeight(kg) {
  return {
    value: roundKg(kg),
    unit: 'kg'
  };
}
function fromDisplay(n) {
  return n;
}
function lastLoggedWeightKg(id) {
  for (const s of state.history.filter(finalized).sort((a, b) => trainingAt(b) - trainingAt(a))) {
    const logs = flatSequence(s).find(x => x.we.exerciseId === id)?.we.actualSets || [];
    const x = logs.filter(x => x.actualWeightKg > 0).at(-1);
    if (x) return x.actualWeightKg;
  }
  return null;
}
function barLoad(g, target) {
  if (!g.barbellWeightsKg.length) return null;
  const maxSide = Math.max(0, Math.round((target - Math.min(...g.barbellWeightsKg)) * 50));
  let plans = new Map([[0, []]]);
  for (const p of g.plates) {
    const grams = Math.round(p.kg * 100);
    for (let pair = 0; pair < Math.floor(p.count / 2); pair++) {
      const before = [...plans];
      for (const [sum, items] of before) {
        const next = sum + grams;
        if (next <= maxSide && !plans.has(next)) plans.set(next, [...items, p.kg]);
      }
    }
  }
  let best = null;
  for (const bar of g.barbellWeightsKg) for (const [side, plates] of plans) {
    const total = roundKg(bar + 2 * side / 100);
    if (total <= target && (!best || total > best.total)) best = {
      bar,
      plates,
      total
    };
  }
  if (!best && g.barbellWeightsKg.length) best = {
    bar: Math.min(...g.barbellWeightsKg),
    plates: [],
    total: Math.min(...g.barbellWeightsKg)
  };
  return best;
}
function exerciseWorkSeconds(we, ex, sets = we.targetSets) {
  return sets * (we.targetDurationSec ? we.targetDurationSec * (ex.perSide ? 2 : 1) : we.targetReps * (ex.perSide ? 2 : 1) * (we.tempoSec ?? baseTempo(ex)));
}
function estimatedSeconds(s) {
  return predictedDuration(s).totalSec;
}
function targetText(we, ex) {
  if(ex.id==='SG-0041'&&we.targetReps&&!ex.perSide)return `${we.targetReps} reps total per set · ${we.targetReps%2===0?we.targetReps/2+' each leg':'alternate legs'}`;
  return we.targetDurationSec ? `${formatTime(we.targetDurationSec)}${ex.perSide ? ' per side · ' + formatTime(we.targetDurationSec * 2) + ' total' : ' per set'}` : `${we.targetReps} reps ${ex.perSide ? 'per side · ' + we.targetReps * 2 + ' movements total' : 'total per set'}`;
}
function replacementTarget(d = state.replacementDialog) {
  return d && flatSequence(state.session).find(x => x.we.instanceId === d.instanceId);
}
function healthRestrictionPresent(s) {
  return [state.profile?.healthLimitations, s?.profileSnapshot?.healthLimitations].some(x => x != null && String(x).trim() && !['none', 'no', 'no limitations'].includes(String(x).trim().toLowerCase()));
}
function movementSimilarity(a, b) {
  const x = replacementMeta(a).pattern,
    y = replacementMeta(b).pattern;
  if (x === y) return {
    points: 100,
    text: `Same ${x.replaceAll('_', ' ')} pattern.`
  };
  const relatives = [['knee_dominant', 'knee_hold', 'step'], ['hip_hinge', 'hip_extension'], ['anti_extension', 'anti_rotation', 'lateral_stability']];
  if (relatives.some(g => g.includes(x) && g.includes(y))) return {
    points: 65,
    text: x === 'hip_hinge' || y === 'hip_hinge' ? 'Posterior-chain work; changes the hip hinge to a different loading position.' : `Related training goal; changes ${x.replaceAll('_', ' ')} to ${y.replaceAll('_', ' ')}.`
  };
  if ([x, y].includes('hip_abduction') && [x, y].includes('hip_extension')) return {
    points: 45,
    text: `Glute-focused alternative; ${y.replaceAll('_', ' ')} is different from ${x.replaceAll('_', ' ')}.`
  };
  if (a.muscleGroup === b.muscleGroup) return {
    points: 40,
    text: `Same broad target area; ${y.replaceAll('_', ' ')} is not mechanically equivalent to ${x.replaceAll('_', ' ')}.`
  };
  return null;
}
let DURATION_MODEL;
function _initializeEngine54() {
  DURATION_MODEL = 'components-1';
}
function reliableHistory(c) {
  return state.history.filter(s => finalized(s) && !interruptionHeavy(s) && plausibleMeasuredWork(s) && s.feedback?.pain !== 'yes' && s.feedback?.difficulty !== 'too_hard' && s.feedback?.seaChange === 'same' && stableTimingConditions(s) && s.dailyCheckIn?.zone === c.zone && s.dailyCheckIn?.seaState === c.seaState).sort((a, b) => (b.completedAt ?? b.endedAt) - (a.completedAt ?? a.endedAt)).slice(0, 24);
}
function robustBlend(values, baseline, lo = .7, hi = 1.4) {
  const valid = values.filter(x => Number.isFinite(x) && x >= baseline * .5 && x <= baseline * 2),
    mid = median(valid);
  if (mid == null) return {
    value: baseline,
    samples: 0,
    confidence: 'baseline'
  };
  const mad = median(valid.map(x => Math.abs(x - mid))) || 0,
    clean = valid.filter(x => Math.abs(x - mid) <= Math.max(baseline * .15, 3 * mad)),
    m = median(clean),
    n = clean.length,
    consistent = (median(clean.map(x => Math.abs(x - m))) || 0) / Math.max(.01, m) <= .25;
  const blend = n >= 6 && consistent ? .5 : n >= 3 && consistent ? .2 : 0;
  return {
    value: baseline * (1 - blend) + bounded(m, baseline * lo, baseline * hi) * blend,
    samples: n,
    confidence: blend === .5 ? 'personal' : blend ? 'cautious' : 'baseline'
  };
}
function baseTempo(ex) {
  if(ex.id==='deck_core')return 1.5;
  const m = replacementMeta(ex);
  if(ex.tempoPhases)return ex.tempoPhases.reduce((a,p)=>a+p.seconds,0);
  const variants = {
    heel_tap_deadbug: 4,
    arm_birddog: 4,
    bent_leg_lower: 4,
    reverse_crunch: 4,
    heel_touch: 2,
    bw_hinge: 4,
    seated_leg_curl: 4,
    deadbug: 4,
    birddog: 5,
    hydrant: 4,
    catcow: 6,
    bicycle: 2,
    slow_climber: 3,
    single_bridge: 4
  };
  return variants[m.variant] ?? {
    hip_hinge: 4,
    hip_extension: 3,
    hip_abduction: 4,
    horizontal_pull: 3.5,
    vertical_pull: 4,
    external_rotation: 4,
    calf: 2,
    tibialis: 2,
    mobility: 5,
    breathing: 6
  }[m.pattern] ?? 3;
}
function tempoObservation(ex, c, history = reliableHistory(c)) {
  const baseline = baseTempo(ex);
  if (ex.tempoPhases || ex.defaultDurationSec) return {
    value: baseline,
    samples: 0,
    confidence: 'prescribed'
  };
  const values = [], estimates=[];
  for (const s of history) {
    const rates = [], windows=[];
    for (const {
      we,
      ex: e
    } of flatSequence(s)) if (replacementMeta(e).variant === replacementMeta(ex).variant) for (const log of we.actualSets) {
      const t = log.timing, perf=log.performance;
      if(e.id===ex.id&&t?.source==='manual'&&perf?.source==='rest_to_log'&&perf.confidence==='estimated'&&
        log.completed&&!log.skipped&&!log.editedAt&&log.actualReps>0&&log.countScope===(ex.perSide?'reps_per_side':'total')&&
        Number.isFinite(perf.intervalSec)&&perf.intervalSec>0&&perf.intervalSec<=900){
        windows.push(perf.intervalSec/(log.actualReps*(ex.perSide?2:1)));
      }
      if (t?.source !== 'set_timer' || t.precision !== 'measured' || !Number.isFinite(t.activeSec) || t.activeSec <= 0 || log.countScope !== (ex.perSide ? 'reps_per_side' : 'total') || !(log.actualReps > 0)) continue;
      const rate = t.activeSec / (log.actualReps * (ex.perSide ? 2 : 1));
      if (rate >= 1 && rate <= 12) rates.push(rate);
    }
    if (rates.length) values.push(median(rates));
    else if(windows.length>=2)estimates.push(median(windows));
  }
  // Windows include logging delay. Use only repeated evidence of a shorter duration.
  if(!values.length&&estimates.length>=3&&state.profile?.performanceSettings?.adaptiveEnabled!==false){
    const result=robustBlend(estimates,baseline,.7,1);
    if(result.value<baseline)return {...result,confidence:'cautious'};
  }
  return robustBlend(values, baseline);
}
function restObservation(c, kind, history = reliableHistory(c)) {
  const values = [];
  for (const s of history) {
    const groups = new Map();
    for (const seg of s.timing?.segments || []) if (seg.kind === kind && seg.restId && seg.precision === 'measured') {
      let group = groups.get(seg.restId);
      if (!group) groups.set(seg.restId, group = {
        ms: 0,
        base: seg.baseRestSec,
        end: false
      });
      group.ms += seg.toMs - seg.fromMs;
      group.end ||= seg.restEnd === 'completed';
    }
    const ratios = [...groups.values()].filter(x => x.end && x.base > 0 && x.ms > 0).map(x => x.ms / 1000 / x.base);
    if (ratios.length) values.push(median(ratios));
  }
  return robustBlend(values, 1, 1, 1.5);
}
function createTimingContext(c) {
  const history = reliableHistory(c);
  return {
    history,
    tempos: new Map(),
    restSets: restObservation(c, 'rest_sets', history),
    restExercises: restObservation(c, 'rest_exercises', history)
  };
}
function timingForPlan(we, ex, c, learning = createTimingContext(c)) {
  const key = replacementMeta(ex).variant + ':' + !!ex.perSide;
  let tempo = learning.tempos.get(key);
  if (!tempo) {
    tempo = tempoObservation(ex, c, learning.history);
    learning.tempos.set(key, tempo);
  }
  we.tempoSec = tempo.value;
  we.timingConfidence = tempo.confidence;
  we.timingSamples = tempo.samples;
  we.baseRestBetweenSetsSec ??= we.restBetweenSetsSec;
  we.baseRestBetweenExercisesSec ??= we.restBetweenExercisesSec;
  const sets = learning.restSets,
    exercises = learning.restExercises;
  we.restLearning=personalRest(we,ex,c);
  we.restBetweenSetsSec = we.restLearning?.seconds ?? Math.ceil(we.baseRestBetweenSetsSec * sets.value);
  we.restBetweenExercisesSec = Math.ceil(we.baseRestBetweenExercisesSec * exercises.value);
  we.restSamples = {
    sets: sets.samples,
    exercises: exercises.samples
  };
  return we;
}
function setupSeconds(ex, c) {
  if (ex.equipmentRequired.includes('barbell')) return 35;
  if (usesWeightedEquipment(ex)) return c.zone === 'gym' ? 25 : 20;
  return ['mobility', 'breathing'].includes(replacementMeta(ex).pattern) ? 8 : 15;
}
function refreshPrediction(s) {
  if (!s || s.endedAt || s.finished) return;
  s.prediction = predictedDuration(s);
  s.estimatedSec = s.prediction.totalSec;
  if(s.durationFidelity){s.durationFidelity.initialPlannedSec??=s.durationFidelity.plannedSec;s.durationFidelity.plannedSec=s.prediction.totalSec;s.durationFidelity.met=s.prediction.totalSec>=s.durationFidelity.preferredMinSec&&s.prediction.totalSec<=s.durationFidelity.preferredMaxSec;}
}
function muscleWeights(ex) {
  if(ex.id==='SG-0211')return {core:1,glutes:.55,shoulders:.4};
  if(ex.id==='SG-0166')return {arms:1,shoulders:.2,core:.15};
  if(ex.deepRail)return {[ex.muscleGroup]:1,shoulders:.25,arms:.2};

  if(ex.muscleGroup==='core'&&replacementMeta(ex).pattern==='cardio')return {core:1,legs:.4};
  if(ex.id==='SG-0218')return {legs:1,glutes:.6,chest:.7,shoulders:.5,arms:.4,core:.5};
  if(['deck_burpee','SG-0217'].includes(ex.id))return {legs:.8,glutes:.5,chest:.6,shoulders:.5,arms:.4,core:.5};
  if(ex.id==='SG-0247')return {calves:1,legs:.5,shoulders:.2,arms:.2,core:.2};
  const p = replacementMeta(ex).pattern;
  const map = {
    horizontal_push: {
      chest: 1,
      arms: .5,
      shoulders: .4
    },
    vertical_push: {
      shoulders: 1,
      arms: .5
    },
    horizontal_pull: {
      back: 1,
      arms: .5
    },
    vertical_pull: {
      back: 1,
      arms: .5
    },
    knee_dominant: {
      legs: 1,
      glutes: .6
    },
    knee_hold: {
      legs: .8,
      glutes: .4
    },
    step: {
      legs: 1,
      glutes: .6
    },
    hip_hinge: {
      legs: .7,
      glutes: 1,
      back: .3
    },
    hip_extension: {
      glutes: 1,
      legs: .3
    },
    hip_abduction: {
      glutes: .6
    },
    calf: {
      calves: .7
    },
    tibialis: {
      legs: .4
    },
    elbow_extension: {arms:1,shoulders:.2},
    grip_hang: {back:.5,arms:.7,shoulders:.3},
    trunk_flexion: {core:1},
    trunk_rotation: {core:1},
    elbow_flexion: {
      arms: .7
    },
    back_extension: {
      back: .6,
      glutes: .3
    },
    anti_extension: {core:1,shoulders:.3,arms:.2},
    lateral_stability: {core:1,shoulders:.3},
    anti_rotation: {core:1},
    mobility: {},
    breathing: {},
    cardio: {
      legs: .2
    }
  };
  return map[p] || {
    [ex.muscleGroup === 'core' ? 'core' : ex.muscleGroup]: .6
  };
}
function trainingAt(s) {
  const logs = flatSequence(s).flatMap(x => x.we.actualSets || []).map(x => x.timestamp).filter(x => Number.isFinite(x) && x >= s.startedAt && x <= Date.now() + 60000);
  return logs.length ? Math.max(...logs) : Date.parse(s.date) || (s.completedAt ?? s.endedAt);
}
function recentLoad(c) {
  const muscles = {},
    patterns = {};
  let sessions = 0,
    recentPain = false;
  for (const s of state.history) {
    if (!finalized(s)) continue;
    const age = (Date.now() - trainingAt(s)) / 3600000;
    if (!Number.isFinite(age) || age < 0 || age > 168) continue;
    const decay = Math.pow(.5, age / 24);
    let work = false;
    for (const {
      we,
      ex
    } of flatSequence(s)) {
      for (const log of we.actualSets || []) {
        if (log.completed === false) continue;
        const amount = we.targetDurationSec ? log.actualDurationSec / (we.targetDurationSec * (ex.perSide ? 2 : 1)) : log.actualReps / we.targetReps;
        if (!Number.isFinite(amount) || amount <= 0) continue;
        const relativeLoad = log.actualWeightKg > 0 && we.suggestedWeightKg > 0 ? bounded(log.actualWeightKg / we.suggestedWeightKg, .7, 1.3) : 1;
        const difficulty = {
          too_easy: .8,
          good: 1,
          too_hard: 1.25
        }[s.feedback?.difficulty] || 1;
        const demand = bounded(replacementMeta(ex).difficulty / 3, .5, 1.5);
        if(ex.aquatic)continue;
        const value = bounded(amount, .5, 1.5) * relativeLoad * difficulty * demand * decay;
        for (const [muscle, w] of Object.entries(muscleWeights(ex))) muscles[muscle] = (muscles[muscle] || 0) + value * w;
        const pattern = replacementMeta(ex).pattern;
        patterns[pattern] = (patterns[pattern] || 0) + value;
        work = true;
      }
    }
    if (work) {
      sessions++;
      if (age < 48 && s.feedback?.pain === 'yes') recentPain = true;
    }
  }
  return {
    muscles,
    patterns,
    sessions,
    recentPain
  };
}
function recoveryAssessment(c) {
  const load = recentLoad(c),
    sore = {
      full_body: [...new Set(EXERCISES.flatMap(ex=>Object.keys(muscleWeights(ex))))],
      upper_body: ['chest', 'back', 'arms', 'shoulders'],
      lower_body: ['legs', 'glutes', 'calves'],
      back: ['back'],
      shoulders: ['shoulders'],
      knees: ['legs']
    }[c.soreness] || [];
  let score = (c.energy === 'low' ? 2 : 0) + (sore.length ? 2 : 0) + (c.restQuality === 'poor' ? 2 : c.restQuality === 'interrupted' ? 1 : 0) + (c.seaState === 'rough' ? 1 : 0) + (load.recentPain ? 1 : 0);
  const level = c.painToday ? 'pain' : score >= 4 ? 'high' : score >= 2 ? 'moderate' : 'standard';
  const reasons = [];
  if (c.energy === 'low') reasons.push('Reduced volume because you reported low energy.');
  if (c.restQuality === 'poor' || c.restQuality === 'interrupted') reasons.push('Allowing for poor or interrupted rest onboard.');
  if (sore.length) reasons.push('Reduced volume for the sore areas you reported.');
  if (load.recentPain) reasons.push('Recent saved feedback mentioned pain; keep effort gentle and stop if it returns.');
  const loaded = Object.entries(load.muscles).filter(([_, v]) => v >= 4).map(([m]) => m);
  if (loaded.length) reasons.push('Reduced recent load on ' + loaded.join(', ') + '.');
  if (c.painToday) reasons.push('Pain reported: rest today; no automatic strength prescription. Seek assessment for persistent or acute pain.');
  if (!load.sessions && !reasons.length) reasons.push('Standard plan. Recovery data are limited; watchkeeping and physical work may still affect readiness.');
  return {
    level,
    score,
    load,
    sore,
    reasons
  };
}
function localFatigue(ex, r) {
  return Math.max(0, ...Object.keys(muscleWeights(ex)).map(m => r.load.muscles[m] || 0));
}
function reducedLoad(ex, we, g) {
  if (we.suggestedWeightKg == null) return;
  if(ex.optionalExternalLoad){we.suggestedWeightKg=0;we.entryWeightKg=0;we.suggestedWeightText='0 kg additional TOTAL · bodyweight';return;}
  const target = we.suggestedWeightKg * .8;
  if (ex.equipmentRequired.includes('fixed_dumbbells')) {
    const choices = g.dumbbellWeightsKg.filter(x => x <= target);
    const kg = choices.length ? Math.max(...choices) : Math.min(...g.dumbbellWeightsKg);
    if (Number.isFinite(kg)) {
      we.suggestedWeightKg = kg;
      we.suggestedWeightText = `Recovery suggestion: ${kg} kg per dumbbell; reduce reps if needed.`;
    }
  } else if (ex.equipmentRequired.includes('barbell')) {
    const plan = barLoad(g, target);
    if (plan) {
      we.suggestedWeightKg = plan.total;
      we.loadPlan = plan;
      we.suggestedWeightText = `Recovery suggestion: ${plan.total} kg TOTAL = ${plan.bar} kg bar + ${plan.plates.length ? plan.plates.join(' + ') + ' kg' : 'no plates'} EACH SIDE.`;
    }
  } else {
    we.suggestedWeightKg = null;
    we.suggestedWeightText = 'Recovery suggestion: choose a lighter verified machine setting.';
  }
}
function trimOptionalVolume(s) {
  const strict = s.durationMode === 'strict',
    limit = s.durationTargetMin * 60 + (strict ? 0 : Math.min(120, s.durationTargetMin * 3));
  const changes = [];
  let guard = 0;
  while (predictedDuration(s).totalSec > limit && guard++ < 100) {
    const main = [...(s.blocks.main || []), ...(s.blocks.core || [])].filter(w => !w.actualSets.length);
    const accessory = w => ['elbow_flexion', 'calf', 'tibialis', 'scapular_push', 'scapular_pull', 'chest_adduction', 'external_rotation'].includes(replacementMeta(findExercise(w.exerciseId)).pattern);
    let w = main.find(w => accessory(w) && w.targetSets > 1);
    if (w) {
      w.targetSets--;
      changes.push('accessory set');
      continue;
    }
    w = main.find(w => accessory(w));
    if (w && main.length > 3) {
      for (const b of ['main', 'core']) s.blocks[b] = s.blocks[b].filter(x => x !== w);
      changes.push('optional accessory');
      continue;
    }
    w = main.filter(w => w.targetSets > 1).sort((a, b) => b.targetSets - a.targetSets)[0];
    if (w) {
      w.targetSets--;
      changes.push('extra set');
      continue;
    }
    // If even single sets do not fit, retain the core and two useful movements
    // rather than silently shortening required recovery or warm-up.
    w = main.slice().reverse().find(w => !isAbdominal(findExercise(w.exerciseId)));
    if(w && main.length > 2) {
      for(const block of ['main','core'])s.blocks[block]=s.blocks[block].filter(x=>x!==w);
      changes.push('optional movement');
      continue;
    }
    break;
  }
  if (changes.length) s.recovery.reasons.push((strict ? 'Strict limit' : 'Duration target') + ': removed ' + changes.length + ' optional exercise(s) / extra set(s); warm-up and rest retained.');
  s.durationFit = {
    limitSec: limit,
    fits: predictedDuration(s).totalSec <= limit,
    adjustments: changes
  };
}
function isAbdominal(ex) {
  return !!ex && ex.muscleGroup === 'core' && ['anti_extension', 'anti_rotation', 'lateral_stability', 'trunk_flexion', 'trunk_rotation'].includes(replacementMeta(ex).pattern);
}
function coreFamily(ex) {
  const v = replacementMeta(ex).variant;
  if (/plank|bear|climber|hollow/.test(v)) return 'plank';
  if (/deadbug|dead_bug|heel_tap|leg_lower/.test(v)) return 'supine_control';
  return replacementMeta(ex).pattern;
}
function ensureInitialCore(s, pool) {
  if (flatSequence(s).some(x => isAbdominal(x.ex))) return;
  const ex = pool.filter(isAbdominal).sort((a, b) => coreSuitability(a,s.profileSnapshot,recoveryAssessment(s.dailyCheckIn)) - coreSuitability(b,s.profileSnapshot,recoveryAssessment(s.dailyCheckIn)))[0];
  if (ex) s.blocks.core.push(makeExtraPlan(ex, s, 1));else s.coreException = 'No eligible abdominal exercise for the current pain, sea state or equipment.';
}
function coreCovered(s) {
  return flatSequence(s).some(({
    we,
    ex
  }) => isAbdominal(ex) && (!we.skipped && !we.replacedBy || we.actualSets.length > 0));
}
function coreRepairOptions(s) {
  if (!s || coreCovered(s) || s.dailyCheckIn.painToday || s.replacementPainReported) return [];
  return EXERCISES.filter(ex => isAbdominal(ex) && exerciseAllowed(ex, replacementGym(s), s.dailyCheckIn) && !ex.generationDisabled&&ex.id!=='SG-0235').sort((a, b) => replacementMeta(a).difficulty - replacementMeta(b).difficulty).slice(0, 3);
}
function configureCabinCore(s, pool, duration, make) {
  s.workoutMode = 'cabin_core';
  s.title = `${duration}-Minute Cabin Core`;
  s.dailyCheckIn.zone = 'cabin';
  s.blocks = {
    warmup: [],
    main: [],
    core: [],
    cooldown: []
  };
  const gentle = pool.filter(e => e.equipmentRequired.every(q => q === 'bodyweight'));
  const mobility = gentle.find(e => ['ex_catcow', 'r_catcow'].includes(e.id));
  if (mobility) {
    const w = make(mobility);
    w.targetSets = 1;
    w.targetReps = 3;
    w.targetDurationSec = null;
    w.restBetweenSetsSec = 0;
    w.restBetweenExercisesSec = 10;
    s.blocks.warmup.push(w);
  }
  const recent = recentLoad(s.dailyCheckIn),
    families = new Set();
  const options = gentle.filter(isAbdominal).sort((a, b) => {
    const score = e => replacementMeta(e).difficulty + (recent.patterns[replacementMeta(e).pattern] || 0);
    return score(a) - score(b);
  });
  const count = duration === 5 ? 2 : duration === 10 ? 3 : 4;
  for (const ex of options) {
    const family = coreFamily(ex);
    if (families.has(family)) continue;
    families.add(family);
    const w = make(ex);
    w.targetSets = duration === 5 ? 1 : s.recovery.level === 'high' ? 1 : 2;
    if (w.targetDurationSec) w.targetDurationSec = duration === 5 ? 15 : duration === 10 ? 20 : 25;else w.targetReps = duration === 5 ? 5 : duration === 10 ? 6 : 8;
    w.restBetweenSetsSec = 25;
    w.restBetweenExercisesSec = 20;
    w.baseRestBetweenSetsSec = 25;
    w.baseRestBetweenExercisesSec = 20;
    s.blocks.core.push(w);
    if (s.blocks.core.length >= count) break;
  }
  const breathe = gentle.find(e => e.id === 'ex_breathing');
  if (breathe) {
    const w = make(breathe);
    w.targetSets = 1;
    w.targetDurationSec = 32;
    w.restBetweenSetsSec = 0;
    w.restBetweenExercisesSec = 0;
    s.blocks.cooldown.push(w);
  }
  if (s.recovery.level === 'standard' && s.dailyCheckIn.energy !== 'low') {
    const cap = duration === 15 ? 4 : duration === 10 ? 3 : 2;
    let guard = 0;
    while (predictedDuration(s).totalSec < duration * 54 && guard++ < 20) {
      let grew = false;
      for (const w of s.blocks.core.slice().sort((a, b) => a.targetSets - b.targetSets)) {
        if (w.targetSets >= (isSmallAccessory(findExercise(w.exerciseId))?Math.min(cap,2):cap) || w.performanceHold) continue;
        w.targetSets++;
        if (predictedDuration(s).totalSec <= duration * 60) {
          grew = true;
          break;
        }
        w.targetSets--;
      }
      if (!grew) break;
    }
  }
  s.recovery.reasons.push('Short bodyweight core session: distinct movement families, controlled effort and deliberate brief recovery intervals.');
}
function effectiveSetup(g,c){
 const zone=c.zone, stamp=c.setupCheckedDay?.[zone], current=stamp===new Date().toDateString();
 const setup={...(g.verifiedSetup?.[zone]||{}),...(c.setupByZone?.[zone]||{})};
 if(zone==='deck'&&!current)for(const key of ['deckSurface','motionStable','jumpClearance','operationalClear','motionControlled'])if(setup[key]===true)delete setup[key];
 for(const [key,value]of Object.entries(c.setup||{})){
  if(zone==='deck'&&stamp&&!current&&['deckSurface','motionStable','jumpClearance','operationalClear','motionControlled'].includes(key)&&value===true)delete setup[key];else setup[key]=value;
 }
 return setup;
}
function lowStandingHeadroom(ex,g,c){
 const standing=ex.position==='standing'&&!/seated|kneel|lying/i.test(ex.name)&&(replacementMeta(ex).pattern==='vertical_push'||/overhead/i.test(ex.name));
 const height=c.zone==='deck'?null:2.03;
 return standing&&height!=null&&height<2.6;
}
function equipmentForExercise(ex,g,c){
 const available=zoneEquipment(g,c.zone).filter(q=>!(c.unavailableEquipment||[]).includes(q));
 return [ex.equipmentRequired,...(ex.equipmentAlternatives||[])].find(list=>list.every(q=>available.includes(q)))||ex.equipmentRequired;
}
function assessExercise(ex,g,c,reason='preference',s=state.session){
 const setup=effectiveSetup(g,c), unavailable=c.unavailableEquipment||[], equipment=zoneEquipment(g,c.zone).filter(q=>!unavailable.includes(q)), missingEquipment=equipmentForExercise(ex,g,c).filter(q=>!equipment.includes(q));
 const hard=[];
 if(reason==='pain'||c.painToday||c.painReported||healthRestrictionPresent(s))hard.push('pain or health restriction: rest or skip');
 if(ex.generationDisabled&&ex.id!=='ex_treadmill_walk')hard.push('legacy machine type is unspecified; choose a confirmed machine');
 if(missingEquipment.length)hard.push('Equipment not enabled here: '+missingEquipment.map(equipmentName).join(', '));
 const context={...c,setup}, gym={...g,zoneEquipment:{...g.zoneEquipment,[c.zone]:[...new Set([...equipment,...equipmentForExercise(ex,g,c).filter(q=>!unavailable.includes(q))])]}};
 if(!movementAllowed(ex,gym,context,true))hard.push('Movement is not suitable for the current sea state or location');
 if(ex.equipmentRequired.includes('fixed_dumbbells')&&!g.dumbbellWeightsKg.length)hard.push('No known dumbbell weights');
 if(ex.equipmentRequired.includes('barbell')&&!barLoad(g,20))hard.push('Empty-bar weight unverified');
 if(ex.equipmentRequired.includes('ez_curl_bar')&&!(g.ezBarWeightsKg||[]).length)hard.push('Empty-bar weight unverified');
 // Space and ship-operation checks are communicated as concise guidance; they
 // are never an acknowledgement gate or persisted “verified” state.
 const missing=[];
 return {hard:[...new Set(hard)],missing,missingEquipment,setup,headroomCaution:lowStandingHeadroom(ex,g,c)?'Standing overhead lift needs more clearance than the saved room height. Prefer a seated or kneeling variant.':null};
}
function replacementProblems(ex,g,c,reason,s=state.session){return assessExercise(ex,g,c,reason,s)}
function usesWeightedEquipment(e) {
  if(e.optionalExternalLoad)return true;
  return function (e) {
    return e.equipmentRequired.some(x => ['fixed_dumbbells', 'barbell', 'weight_plates', 'multigym', 'cable_machine', 'smith_machine', 'machine_shoulder_press', 'chest_supported_row_machine', 'leg_press_machine', 'seated_leg_curl_machine'].includes(x));
  }(e) || e.equipmentRequired.includes('ez_curl_bar') || !!e.catalog?.loadKind;
}

function movementAllowed(ex, g, c, forReplacement = false) {
  const seaPolicy=ownerSeaPolicy(ex.id,forReplacement);
  if(seaPolicy&&!seaPolicy.includes(c.seaState))return false;
  if(!seaPolicy&&!forReplacement&&/^no/i.test(ex.catalog?.seaRules?.[c.seaState]||''))return false;
  if(!forReplacement&&lowStandingHeadroom(ex,g,c))return false;
  if(ex.id==='SG-0218'&&(c.zone!=='deck'||!['calm','slight'].includes(c.seaState)))return false;
  if(!forReplacement&&ex.catalog&&ex.id!=='SG-0071'){if(!ex.catalog.setting.toLowerCase().includes(c.zone==='bridge'?'cabin':c.zone))return false;if(['cabin','bridge'].includes(c.zone)&&ex.catalog.impact>0&&!['SG-0204','SG-0205','SG-0227'].includes(ex.id))return false;}

  const setup = {
    ...(g.verifiedSetup?.[c.zone] || {}),
    ...(c.setup || {})
  };
  if (['deck_jump', 'deck_burpee', 'deck_run', 'deck_jog','deck_jacks'].includes(ex.id) && !seaPolicy && c.seaState !== 'calm') return false;
  if (!forReplacement && c.energy === 'low' && ['deck_jump', 'deck_burpee', 'deck_run', 'deck_jacks'].includes(ex.id)) return false;
  if (!forReplacement && c.zone === 'deck' && (ex.position === 'floor' || /plank/i.test(ex.name)) && ex.id!=='SG-0218') return false;
  if (!forReplacement && c.zone !== 'deck' && ex.id.startsWith('deck_')) return false;
  if (ex.id === 'SG-0247' && (!['gym', 'deck'].includes(c.zone) || !['calm','slight'].includes(c.seaState))) return false;
  if (!forReplacement && ex.equipmentRequired.includes('ez_curl_bar') && !(g.ezBarWeightsKg || []).length) return false;
  return function (e, g, c, forReplacement = false) {
    if (c.painToday && !['ex_breathing', 'ex_catcow', 'ex_dead_bug', 'r_catcow', 'r_deadbug'].includes(e.id)) return false;
    const eq = zoneEquipment(g, c.zone);
    if (!equipmentForExercise(e,g,c).every(x => eq.includes(x))) return false;
    if (c.seaState === 'rough'&&!seaPolicy) return e.id.startsWith('r_') && e.equipmentRequired.every(x => ['bodyweight', 'low_bar'].includes(x));
    if(e.id==='r_lowrow'&&c.zone==='deck'&&c.seaState==='calm')return true;
    if (e.id.startsWith('r_') && !(e.replacementInQuieterSeas&&(forReplacement||c.zone==='deck'&&e.position==='supported'))) return false;
    if (!seaPolicy&&!e.seaStateAllowed.includes(c.seaState) && !(c.seaState === 'slight' && e.seaStateAllowed.includes('calm'))) return false;
    if (!seaPolicy&&c.seaState === 'moderate' && (e.position === 'standing' || e.position === 'hanging'&&e.id!=='SG-0117')) return false;
    if (!forReplacement && e.equipmentRequired.includes('barbell') && !g.barbellWeightsKg.length) return false;
    if (c.painToday && !['ex_breathing', 'ex_catcow', 'ex_dead_bug', 'r_catcow', 'r_deadbug'].includes(e.id)) return false;
    return true;
  }(ex, g, c, forReplacement);
}
function exerciseAllowed(ex,g,c,forReplacement=false){
 if(!!ex.aquatic !== (c.zone==='pool'))return false;
 if(!forReplacement&&(ex.generationDisabled||ex.id==='SG-0235'||ex.catalog?.status==='Exclude'))return false;
 const result=assessExercise(ex,g,c,'preference',null);
 return !result.hard.length&&!result.missing.length&&(forReplacement||movementAllowed(ex,g,{...c,setup:result.setup},false));
}
function suggestedLoad(ex, p, g) {
  if(ex.optionalExternalLoad){const kg=lastLoggedWeightKg(ex.id)||0;return {kg,text:kg+' kg additional TOTAL · bodyweight if 0'};}
  if (ex.equipmentRequired.includes('ez_curl_bar')) {
    const last = state.session ? lastActualResult(ex, g, state.session.dailyCheckIn) : null,
      plan = barLoad({
        ...g,
        barbellWeightsKg: g.ezBarWeightsKg || [],
        plates: g.ezPlates || []
      }, last?.actualWeightKg ?? 12);
    return plan ? {
      kg: plan.total,
      plan: {
        ...plan,
        barType: 'ez_curl_bar'
      },
      text: `${plan.total} kg TOTAL = ${plan.bar} kg EZ bar + ${plan.plates.length ? plan.plates.join(' + ') + ' kg' : 'no plates'} EACH SIDE; compatible plates only.`
    } : {
      kg: null,
      text: 'Enter the actual EZ bar weight and compatible plate quantities in Equipment.'
    };
  }
  return function (ex, p, g) {
    if (!usesWeightedEquipment(ex)) return {
      kg: null,
      text: 'Bodyweight · controlled movement'
    };
    const base = {
      chest: 8,
      back: 8,
      shoulders: 5,
      legs: 10,
      arms: 4
    };
    const target = (state.session ? lastActualResult(ex, g, state.session.dailyCheckIn)?.actualWeightKg : null) ?? lastLoggedWeightKg(ex.id) ?? (base[ex.muscleGroup] || 6) * ({
      beginner: 1,
      intermediate: 1.6,
      advanced: 2.2
    }[p.fitnessLevel] || 1);
    if (ex.equipmentRequired.includes('barbell')) {
      const plan = barLoad(g, target);
      return plan ? {
        kg: plan.total,
        plan,
        text: `${plan.total} kg TOTAL = ${plan.bar} kg bar + ${plan.plates.length ? plan.plates.join(' + ') + ' kg' : 'no plates'} EACH SIDE.`
      } : {
        kg: null,
        text: 'Enter the actual bar weight and plate quantities in Equipment before using a barbell.'
      };
    }
    if (ex.equipmentRequired.includes('fixed_dumbbells')) {
      const sizes = [...g.dumbbellWeightsKg].sort((a, b) => a - b);
      const kg = sizes.filter(x => x <= target).at(-1) ?? sizes[0] ?? null;
      return {
        kg,
        text: kg != null ? `${displayWeight(kg).value} ${displayWeight(kg).unit} per dumbbell · choose fewer reps if needed.` : 'Dumbbell weight unverified: enter the measured weight.'
      };
    }
    return {
      kg: null,
      text: 'Machine load: enter the stack setting actually used; no unverified load assumed.'
    };
  }(ex, p, g);
}
function useHistoryTarget(we, ex, g, c) {
  we = function (we, ex, g, c) {
    const last = lastActualResult(ex, g, c);
    if (!last) return we;
    we.lastResult = last;
    if (ex.equipmentRequired.includes('fixed_dumbbells') && last.actualWeightKg > 0) {
      const ceiling = c.energy === 'low' ? Math.min(last.actualWeightKg, we.suggestedWeightKg ?? last.actualWeightKg) : last.actualWeightKg;
      const known = g.dumbbellWeightsKg.filter(kg => kg <= ceiling).sort((a, b) => a - b).at(-1) ?? Math.min(...g.dumbbellWeightsKg);
      if (Number.isFinite(known)) {
        we.suggestedWeightKg = known;
        we.suggestedWeightText = `Today: ${known} kg per dumbbell, using confirmed sizes. Last actual: ${last.actualWeightKg} kg per dumbbell.`;
      }
    }
    if (we.targetReps && last.actualReps) {
      we.entryReps = last.actualReps;
      we.targetReps = last.actualReps;
    }
    if (last.actualWeightKg != null && !ex.equipmentRequired.includes('fixed_dumbbells') && !ex.equipmentRequired.includes('barbell') && usesWeightedEquipment(ex)) {
      we.suggestedWeightKg = last.actualWeightKg;
      we.suggestedWeightText = `Last actual machine setting: ${last.actualWeightKg} kg. ${c.energy === 'low' ? 'Choose a lighter setting if needed; stack increments are not assumed.' : 'Reuse only on the same confirmed machine.'}`;
    }
    if (usesWeightedEquipment(ex) && last.actualWeightKg != null && !ex.equipmentRequired.includes('barbell')) we.entryWeightKg = last.actualWeightKg;
    return we;
  }(we, ex, g, c);
  const last = we.lastResult;
  if (!last || !usesWeightedEquipment(ex)) return applyProgression(we,ex,g,c);
  const assessment = recoveryAssessment(c),
    tired = c.energy === 'low' || assessment.level !== 'standard' || localFatigue(ex, assessment) >= 4;
  const factor = tired ? .8 : 1;
  if (ex.equipmentRequired.includes('fixed_dumbbells') && last.actualWeightKg > 0) {
    const sizes = g.dumbbellWeightsKg.filter(x => x <= last.actualWeightKg * factor).sort((a, b) => a - b);
    const kg = sizes.at(-1) ?? Math.min(...g.dumbbellWeightsKg);
    if (Number.isFinite(kg)) {
      we.suggestedWeightKg = kg;
      we.entryWeightKg = kg;
      we.suggestedWeightText = `${tired ? 'Recovery suggestion' : 'Repeat prior working load'}: ${kg} kg per dumbbell. Last actual ${last.actualWeightKg} kg; no automatic increase.`;
    }
  } else if (ex.equipmentRequired.some(q => ['barbell', 'ez_curl_bar'].includes(q)) && last.actualWeightKg > 0) {
    const ez = ex.equipmentRequired.includes('ez_curl_bar'),
      plan = barLoad(ez ? {
        ...g,
        barbellWeightsKg: g.ezBarWeightsKg || [],
        plates: g.ezPlates || []
      } : g, last.actualWeightKg * factor);
    if (plan && plan.total > last.actualWeightKg * factor) {
      we.suggestedWeightKg = null;
      we.entryWeightKg = last.actualWeightKg;
      we.loadPlan = null;
      we.suggestedWeightText = `Known bars cannot build a load at or below ${roundKg(last.actualWeightKg * factor)} kg. Check the empty-bar catalogue; last actual ${last.actualWeightKg} kg remains unchanged.`;
    } else if (plan) {
      we.loadPlan = {
        ...plan,
        ...(ez ? {
          barType: 'ez_curl_bar'
        } : {})
      };
      we.suggestedWeightKg = we.entryWeightKg = plan.total;
      we.suggestedWeightText = `${plan.total} kg TOTAL = ${plan.bar} kg ${ez ? 'EZ ' : ''}bar + ${plan.plates.length ? plan.plates.join(' + ') + ' kg' : 'no plates'} EACH SIDE. Last actual ${last.actualWeightKg} kg stays unchanged.`;
    }
  } else if (last.actualWeightKg > 0 && usesWeightedEquipment(ex)) {
    we.suggestedWeightKg = we.entryWeightKg = roundKg(last.actualWeightKg * factor);
    we.suggestedWeightText = `Same machine only: ${tired ? 'lighter starting suggestion' : 'repeat prior setting'} ${we.suggestedWeightKg} kg; last actual ${last.actualWeightKg} kg. Adjust to a real stack increment.`;
  }
  return applyProgression(we,ex,g,c);
}
let DURATION_RANGES;
function _initializeEngine86() {
  DURATION_RANGES = {
    15: [12, 15],
    20: [17, 20],
    30: [25, 30],
    45: [38, 45],
    60: [52, 60]
  };
}
export function repeatedArmWork(weekly,ex){
 const week=weekly.windows[7].patterns;
 return replacementMeta(ex).pattern==='elbow_extension'&&week.elbow_extension>=8&&
   (week.horizontal_push||0)+(week.vertical_push||0)>=6;
}
function fitDuration(s) {
  if(returnAssessment()){trimOptionalVolume(s);return;}
  trimOptionalVolume(s);
  if (s.workoutMode === 'cabin_core' || s.dailyCheckIn.workoutMode === 'cabin_core') return;
  if (predictedDuration(s).totalSec > s.durationTargetMin * 60) {
    const mode = s.durationMode;
    s.durationMode = 'strict';
    const reasonCount=s.recovery.reasons.length;
    trimOptionalVolume(s);
    if(mode!=='strict')s.recovery.reasons=s.recovery.reasons.map((r,i)=>i>=reasonCount?r.replace('Strict limit','Duration target'):r);
    s.durationMode = mode;
  }
  const c = s.dailyCheckIn,
    g = s.gymProfileSnapshot,
    range = DURATION_RANGES[s.durationTargetMin] || [s.durationTargetMin * .83, s.durationTargetMin],
    lo = range[0] * 60,
    hi = s.durationTargetMin * 60,
    low = c.energy === 'low',
    assessment = recoveryAssessment(c),
    blocked = c.painToday || healthRestrictionPresent(s) || assessment.level !== 'standard' || ['moderate', 'rough'].includes(c.seaState),
    changes = [];
  if (!blocked) {
    const floorLimited=low&&['cabin','bridge'].includes(c.zone);
    if(floorLimited){const floor=[...s.blocks.main,...s.blocks.core].filter(w=>findExercise(w.exerciseId)?.position==='floor');for(const w of floor.slice(3)){s.blocks.main=s.blocks.main.filter(x=>x!==w);s.blocks.core=s.blocks.core.filter(x=>x!==w);}}
    const weekly=rollingWorkload(state.history);
    const seen = new Set(flatSequence(s).map(x => selectionFamily(x.ex))),
      pool = EXERCISES.filter(ex => !repeatedArmWork(weekly,ex) && !(s.profileSnapshot.goal==='strength'&&s.profileSnapshot.fitnessLevel!=='beginner'&&!low&&/wall.*push|push.*wall/i.test(ex.name)) && !ex.generationDisabled&&ex.id!=='SG-0235' && ['main', 'core'].includes(ex.category) && replacementMeta(ex).pattern!=='mobility' && ex.category!=='mobility' && !/mobility|stretch|breathing/i.test((ex.catalog?.sourceCategory||'')+' '+(ex.catalog?.exerciseType||'')) && exerciseAllowed(ex, g, c) && replacementMeta(ex).difficulty <= (low ? 3 : s.profileSnapshot.fitnessLevel === 'beginner' ? 3 : 4) && !assessment.sore.some(m => muscleWeights(ex)[m]) && localFatigue(ex, assessment) < 4 && (!ex.equipmentRequired.includes('fixed_dumbbells') || g.dumbbellWeightsKg.length));
    if (low) for (const {
      we
    } of flatSequence(s)) {
      if (we.targetReps) we.targetReps = Math.min(we.targetReps, 10);
    }
    const cap = low ? 3 : 4;
    const region = ex => {
      const pattern = replacementMeta(ex).pattern;
      if (['knee_dominant','knee_hold','step','hip_hinge','hip_extension','calf_raise','calf','tibialis'].includes(pattern)) return 'lower';
      if (['horizontal_push','vertical_push','elbow_flexion'].includes(pattern)) return 'push';
      if (['horizontal_pull','vertical_pull'].includes(pattern)) return 'pull';
      if (['anti_extension','anti_rotation','lateral_stability','trunk_flexion','trunk_rotation'].includes(pattern)) return 'core';
      if (pattern === 'cardio') return 'cardio';
      return 'other';
    };
    const regionLoad = key => flatSequence(s).reduce((sum,x)=>sum+(region(x.ex)===key?x.we.targetSets:0),0);
    const lowerBodyOverloaded = () => {
      const total=flatSequence(s).reduce((sum,x)=>sum+x.we.targetSets,0);
      return total>=5 && regionLoad('lower')/total>.45;
    };
    const calfMissing=!(rollingWorkload(state.history).windows[14].patterns.calf>0);
    const overdueCalf=e=>calfMissing&&replacementMeta(e).pattern==='calf'?1:0;
    let guard = 0;
    while (predictedDuration(s).totalSec < lo && guard++ < 60) {
      let grew = false;
      const rows = [...s.blocks.main, ...s.blocks.core].filter(w => !w.performanceHold && !w.recentWorkAdjustment && !w.actualSets.length && !(w.progression?.samples && (w.targetReps ?? w.targetDurationSec)>w.progression.workingTarget) && pool.some(e => replacementMeta(e).variant === replacementMeta(findExercise(w.exerciseId)).variant) && !(lowerBodyOverloaded() && region(findExercise(w.exerciseId))==='lower')).sort((a, b) => regionLoad(region(findExercise(a.exerciseId)))-regionLoad(region(findExercise(b.exerciseId))) || a.targetSets - b.targetSets);
      for (const w of rows) {
        if (w.targetSets >= (isSmallAccessory(findExercise(w.exerciseId))?Math.min(cap,2):cap) || w.performanceHold) continue;
        w.targetSets++;
        if (predictedDuration(s).totalSec <= hi) {
          changes.push('useful set');
          grew = true;
          break;
        }
        w.targetSets--;
      }
      if (grew) continue;
      if (s.blocks.main.length + s.blocks.core.length >= (s.durationTargetMin >= 45 ? 14 : 10)) break;
      const ex = pool.filter(e => !(region(e)==='push'&&regionLoad('push')>=4) && !(floorLimited&&e.position==='floor'&&flatSequence(s).filter(x=>x.ex.position==='floor').length>=3) && !(isAbdominal(e)&&flatSequence(s).filter(x=>isAbdominal(x.ex)).length>=2) && !(coreFamily(e)==='plank'&&flatSequence(s).some(x=>coreFamily(x.ex)==='plank')) && !seen.has(selectionFamily(e)) && flatSequence(s).filter(x => replacementMeta(x.ex).pattern === replacementMeta(e).pattern).length < 2 && !(lowerBodyOverloaded() && region(e)==='lower')).sort((a,b)=>overdueCalf(b)-overdueCalf(a)||regionLoad(region(a))-regionLoad(region(b)) || localFatigue(a,assessment)-localFatigue(b,assessment) || EXERCISES.indexOf(a)-EXERCISES.indexOf(b))[0];
      if (!ex) break;
      seen.add(selectionFamily(ex));
      const w = goalDose(makeExtraPlan(ex, s, 1),ex,s.profileSnapshot,c,assessment.level);
      if(w.recentWorkAdjustment)continue;
      if (low) {
        w.targetReps = w.targetReps ? Math.min(w.targetReps, 10) : null;
        if (w.targetDurationSec) w.targetDurationSec = Math.min(w.targetDurationSec, 25);
        reducedLoad(ex, w, g);
      }
      w.origin = 'duration_balance';
      s.blocks[isAbdominal(ex) ? 'core' : 'main'].push(w);
      if (predictedDuration(s).totalSec > hi) {
        s.blocks.main = s.blocks.main.filter(x => x !== w);
        s.blocks.core = s.blocks.core.filter(x => x !== w);
      } else changes.push('suitable movement');
    }
  }
  // Low energy lowers intensity; useful gentle cardio can still meet the requested duration.
  // Never resize logged work or compensate for pain/high recovery with extra volume.
  if(!blocked&&(low||s.profileSnapshot.goal==='weight_loss')&&c.zone==='deck'&&!flatSequence(s).some(x=>x.we.actualSets.length)&&predictedDuration(s).totalSec<lo){
    const walk=findExercise('deck_walk');
    if(walk&&exerciseAllowed(walk,g,c)&&!s.blocks.warmup.some(w=>w.exerciseId===walk.id)){
      let row=s.blocks.main.find(w=>w.exerciseId==='deck_walk'&&!w.actualSets.length);
      if(!row){row=makeExtraPlan(walk,s,1);row.origin='duration_balance';row.targetDurationSec=60;row.targetReps=null;s.blocks.main.push(row);if(predictedDuration(s).totalSec>hi){s.blocks.main.pop();row=null}}
      if(row){const previous=row.targetDurationSec;while(predictedDuration(s).totalSec<lo&&row.targetDurationSec<480){row.targetDurationSec+=30;if(predictedDuration(s).totalSec>hi){row.targetDurationSec-=30;break}}if(row.targetDurationSec!==previous)changes.push('gentle walking interval');}
    }
  }
  const sec = predictedDuration(s).totalSec;
  s.durationFidelity = {
    preferredMinSec: lo,
    preferredMaxSec: hi,
    plannedSec: sec,
    met: sec >= lo && sec <= hi,
    adjustments: changes,
    reason: sec < lo ? blocked ? 'Shorter plan: current pain, recovery or vessel-motion limits take priority.' : 'Shorter plan: suitable movement variety and comfortable working volume are limited. Add safe work only if you feel ready.' : 'Useful movement and normal recovery intervals balance this duration.'
  };
  s.durationFit.fits = sec <= s.durationFit.limitSec;
  s.recovery.reasons.push(s.durationFidelity.reason);
}
function averageSpeed(log) {
  return Number.isFinite(log.distanceKm) && log.distanceKm > 0 && Number.isFinite(log.actualDurationSec) && log.actualDurationSec > 0 ? roundKg(log.distanceKm * 3600 / log.actualDurationSec) : null;
}
function selectionFamily(ex){return ['cabin_march','SG-0224'].includes(ex.id)?'march-in-place':/burpee/i.test(ex.name)?'burpee-family':replacementMeta(ex).variant;}
function isSmallAccessory(ex){return ['deck_hinge'].includes(ex.id)||['calf','calf_raise','tibialis','grip_hang'].includes(replacementMeta(ex).pattern);}
function goalDose(plan,ex,p,c,recoveryLevel){
 if(c.workoutMode==='cabin_core'||recoveryLevel!=='standard'||c.energy==='low'||plan.doseMode==='warmup_continuous'||!['main','core'].includes(ex.category)&&replacementMeta(ex).pattern!=='knee_dominant')return plan;
 const pattern=replacementMeta(ex).pattern, strength=['horizontal_push','vertical_push','horizontal_pull','vertical_pull','knee_dominant','hip_hinge','hip_extension','step','elbow_flexion'].includes(pattern);
 if(p.goal==='strength'&&strength){
  if(!plan.progression?.workingTarget&&!plan.startingEvidence&&plan.targetReps)plan.targetReps=Math.max(5,Math.min(plan.targetReps,8));
  plan.targetSets=Math.min(Math.max(p.fitnessLevel==='beginner'?3:4,plan.progression?.workingSets||0),Math.max(2,plan.targetSets));
  plan.restBetweenSetsSec=Math.max(plan.restBetweenSetsSec,75);
  plan.restBetweenExercisesSec=Math.max(plan.restBetweenExercisesSec,60);
 }else if(p.goal==='weight_loss'){
  // Greater density, not maximal effort or a calorie/weight-loss claim.
  if(!plan.progression?.samples){plan.restBetweenSetsSec=Math.max(30,Math.min(plan.restBetweenSetsSec,45));plan.restBetweenExercisesSec=Math.max(30,Math.min(plan.restBetweenExercisesSec,45));}
 }
 plan.goalContext=p.goal;
 return applyRecentWorkDose(plan,ex,c);
}
function exerciseRestPolicy(plan, ex, c, p) {
 retainPersonalRest(plan);
 const heavy=ex.equipmentRequired.some(id=>['pull_up_bar','dip_bars','parallel_bars'].includes(id))&&
  ['vertical_pull','vertical_push','elbow_extension'].includes(replacementMeta(ex).pattern)&&!ex.defaultDurationSec;
 if(heavy&&plan.targetSets>1)plan.restBetweenSetsSec=Math.max(90,plan.restBetweenSetsSec||0);
 if(![20,45,60].includes(c.duration))return plan;
 // Only new plans pass here. Stored workouts and their actual rest stay intact.
 if(plan.targetSets>1)plan.restBetweenSetsSec=Math.max(20,plan.restBetweenSetsSec||0);
 const between=plan.restBetweenSetsSec;
 const cardio=replacementMeta(ex).pattern==='cardio';
 plan.restBetweenExercisesSec=Math.max(plan.restBetweenExercisesSec,between+15,cardio?120:90);
 return plan;
}
export function transitionReduction(base,seconds){
 // Three additional independent sessions per step, with recent support.
 for(const step of [15,10,5]){
  const n=3*step/5;
  if(seconds.length>=n&&seconds.slice(0,n).every((sec,i)=>sec>=20&&sec<=base-step+5*Math.floor(i/3)))return step;
 }
 return 0;
}
function generateWorkout(p, g, c, duration) {
  const weeklyWork=rollingWorkload(state.history);
  const setup = effectiveSetup(g,c);
  return function (p, g, c, duration) {
    if(c.zone==='pool')return makePoolWorkout(p,g,c,duration);
    if (c.workoutMode === 'cabin_core') c = {
      ...c,
      zone: 'cabin'
    };
    c = {
      durationMode: p.durationMode || 'target',
      restQuality: 'not_reported',
      ...c,
      duration
    };
    const recovery = recoveryAssessment(c),
      used = new Set(),
      learning = createTimingContext(c),
      selectionSeed=Number.isInteger(c.selectionSeed)?c.selectionSeed>>>0:Math.floor(Math.random()*4294967296);
    const tie=e=>{let n=selectionSeed;for(const ch of replacementMeta(e).variant)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return (n/4294967296)*3};
    const pool = EXERCISES.filter(e => !repeatedArmWork(weeklyWork,e) && !e.generationDisabled && e.catalog?.status!=='Exclude' && (!e.catalog?.imported||replacementMeta(e).difficulty<=(p.fitnessLevel==='beginner'?3:4)) && (c.seaState==='rough'||replacementMeta(e).pattern!=='breathing') && !(c.energy === 'low' && ['deck_run', 'deck_jump', 'deck_burpee'].includes(e.id)) && exerciseAllowed(e, g, c) && !c.painToday && (!e.equipmentRequired.includes('fixed_dumbbells') || g.dumbbellWeightsKg.length));
    const choicesByRole=[];
    const recent = new Map();
    state.history.filter(finalized).sort((a, b) => (b.completedAt ?? b.endedAt) - (a.completedAt ?? a.endedAt)).slice(0, 5).forEach((s, i) => flatSequence(s).forEach(({
      we
    }) => {
      if (we.actualSets.length) recent.set(replacementMeta(findExercise(we.exerciseId)).variant, (recent.get(replacementMeta(findExercise(we.exerciseId)).variant) || 0) + 5 - i);
    }));
    function rank(e) {
      const m = replacementMeta(e),
        sore = Object.keys(muscleWeights(e)).some(x => recovery.sore.includes(x));
      const fatigue=c.energy==='low'||['poor','interrupted'].includes(c.restQuality);
      const balance=c.seaState!=='calm'&&/standing|single.leg|lunge/i.test(e.name)?9:0;
      const impact=fatigue&&(e.environment?.impact==='high'||/jump|burpee|sprint/i.test(e.name))?45:0;
      return balance + impact + (fatigue&&e.id==='ex_bicycle_crunch'?18:0) + environmentPenalty(e, c) + (recent.get(m.variant) || 0) + localFatigue(e, recovery) * 3 + (sore ? 20 : 0) + (recovery.level === 'high' || recovery.level === 'moderate' ? m.difficulty * 5 : 0) + (recovery.level === 'high' && usesWeightedEquipment(e) ? 20 : 0);
    }
    function pick(pattern) {
      const matches = {
        push: ['horizontal_push', 'vertical_push'],
        pull: ['horizontal_pull', 'vertical_pull'],
        squat: ['knee_dominant', 'knee_hold', 'step'],
        hinge: ['hip_hinge', 'hip_extension'],
        core: ['anti_extension', 'anti_rotation', 'lateral_stability', 'trunk_flexion', 'trunk_rotation'],
        standing_core: ['anti_rotation', 'lateral_stability', 'trunk_rotation'],
        arms: ['elbow_flexion','elbow_extension','grip_hang'],
        mobility: ['mobility'],
        'anti-extension': ['anti_extension']
      };
      const represented = new Set(pool.filter(e => used.has(selectionFamily(e))).map(e => replacementMeta(e).pattern));
      const score = e => rank(e) + (pattern==='pull'?((weeklyWork.windows[14].patterns[replacementMeta(e).pattern]||0)+(weeklyWork.windows[7].patterns[replacementMeta(e).pattern]||0)*4):0) + (pattern==='core'?coreSuitability(e,p,recovery)*3+
        (p.activityLevel==='mostly_sitting'?Math.min(4,weeklyWork.windows[7].patterns[replacementMeta(e).pattern]||0):0):0) + (!pattern && represented.has(replacementMeta(e).pattern) ? 100 : 0);
      const choices = pool.filter(e => !(pattern==='core'&&p.fitnessLevel!=='beginner'&&recovery.level==='standard'&&/knee.*plank|plank.*knee/i.test(e.name)) && !used.has(selectionFamily(e)) && (!pattern || (matches[pattern] || [pattern]).includes(replacementMeta(e).pattern)));
      choices.sort((a, b) => score(a) - score(b) + tie(a)-tie(b) || EXERCISES.indexOf(a) - EXERCISES.indexOf(b));
      const e = choices[0];
      choicesByRole.push({role:pattern,eligible:choices.length,selected:e?.id??null,alternatives:choices.slice(1,4).map(x=>x.id)});
      if (e) used.add(selectionFamily(e));
      return e;
    }
    const count = recovery.level === 'high' ? 3 : p.goal==='strength' ? (duration<=20?3:duration<=30?4:5) : duration <= 20 ? 4 : duration <= 30 ? 5 : 7;
    const cardio = pool.filter(e => (e.category === 'warmup_cardio'||e.sessionRoles?.includes('warmup')) && (e.defaultDurationSec||e.warmupTimed) && !used.has(selectionFamily(e))).sort((a,b)=> (environmentPenalty(a,c)+(recent.get(replacementMeta(a).variant)||0)*12+localFatigue(a,recovery)*4+(a.position==='floor'?15:0)+tie(a))-(environmentPenalty(b,c)+(recent.get(replacementMeta(b).variant)||0)*12+localFatigue(b,recovery)*4+(b.position==='floor'?15:0)+tie(b)))[0];
    const warmup = [cardio || pick('mobility')].filter(Boolean);
    if(warmup[0])used.add(selectionFamily(warmup[0]));
    const roles=recovery.level==='high'?['mobility','core','hinge']:adaptivePatterns(pool,c,recovery,p.goal,selectionSeed);
    const main=roles.slice(0,count).map(pat=>pick(pat)).filter(Boolean);
    // Fill unavailable patterns with distinct available roles, not a repeated fixed template.
    for(const pat of roles.slice(count)){if(main.length>=count)break;const ex=pick(pat);if(ex)main.push(ex);}
    const cooldown = [];
    function make(e) {
      if(e.supportsTimedMovement&&c.restQuality==='poor'&&!main.some(x=>x.id==='SG-0039'))e=pool.find(x=>x.id==='SG-0039')||e;
      const load = suggestedLoad(e, p, g),
        local = localFatigue(e, recovery),
        sore = Object.keys(muscleWeights(e)).some(x => recovery.sore.includes(x)),
        gentle = recovery.level === 'high' || sore || local >= 7;
      let sets = e.defaultSets || 1;
      if (sore) sets = Math.max(1, sets - 1);else if (gentle) sets = Math.min(2, sets);else if (recovery.level === 'moderate' || local >= 4) sets = Math.max(1, sets - 1);
      let reps = e.defaultReps || null;
      const we = {
        instanceId: uid(),
        exerciseId: e.id,
        perSide: !!e.perSide,
        targetSets: sets,
        targetReps: reps,
        targetDurationSec: e.defaultDurationSec || null,
        restBetweenSetsSec: e.defaultRestSec ?? 30,
        restBetweenExercisesSec: Math.max(45, e.defaultRestSec || 0),
        suggestedWeightKg: load.kg,
        suggestedWeightText: load.text,
        loadPlan: load.plan || null,
        actualSets: [],
        drafts: {},
        skipped: false
      };
      if (gentle || recovery.level === 'moderate') reducedLoad(e, we, g);
      const plan=timingForPlan(useHistoryTarget(we,e,g,c),e,c,learning);
      if(plan.progression?.workingSets){
        const working=plan.progression.workingSets;
        plan.targetSets=Math.min(4,gentle?Math.min(2,working):(c.energy==='low'||recovery.level==='moderate'||local>=4)?Math.max(1,working-1):working);
        plan.prescriptionContext={workingSets:working,recovery:recovery.level,recentLoad:local,assignedSets:plan.targetSets};
      }
      
      return exerciseRestPolicy(goalDose(plan,e,p,c,recovery.level),e,c,p);
    }
    const s = {
      buildId: '__BUILD_ID__',
      id: uid(),
      version: '__APP_VERSION__',
      selectionSeed,
      title: `${duration}-Minute ${ZONES[c.zone]} Workout`,
      date: new Date().toISOString(),
      startedAt: Date.now(),
      durationTargetMin: duration,
      durationMode: c.durationMode,
      initialConditions: {
        zone: c.zone,
        seaState: c.seaState
      },
      profileSnapshot: {
        ...p
      },
      gymProfileSnapshot: JSON.parse(JSON.stringify(g)),
      dailyCheckIn: {
        ...c
      },
      blocks: {
        warmup: warmup.map(make),
        main: main.map(make),
        core: [],
        cooldown: cooldown.map(make)
      },
      clock: {
        elapsedMs: 0,
        runningSince: Date.now()
      },
      playerIndex: 0,
      rest: null,
      activeTimer: null,
      feedbackDraft: {
        difficulty: null,
        seaChange: 'same',
        pain: null,
        notes: ''
      },
      completed: false,
      recovery: {
        level: recovery.level,
        reasons: [...recovery.reasons],
        model: 'readiness-1'
      },
      replacements: [],
      replacementConstraints: {}
    };
    if(p.goal==='weight_loss'&&c.workoutMode!=='cabin_core'&&['cabin','bridge'].includes(c.zone)&&!c.painToday&&recovery.level==='standard'){
      const already=[...warmup,...main].map(selectionFamily);
      const movement=pool.filter(e=>e.sessionRoles?.includes('conditioning')&&!already.includes(selectionFamily(e)))
        .sort((a,b)=>rank(a)-rank(b)+tie(a)-tie(b))[0];
      if(movement){
        const interval=make(movement);
        const demanding=movement.position==='floor'||movement.muscleGroup==='core'||/burpee|inchworm|climber|windmill/i.test(movement.name);
        interval.targetSets=demanding&&c.energy!=='low'?2:1;
        interval.targetDurationSec=demanding?(c.energy==='low'?20:30):(c.energy==='low'?120:180);
        interval.targetReps=null;interval.perSide=false;
        interval.doseMode='warmup_continuous';interval.origin='conditioning';
        s.blocks.main.unshift(interval);
      }
    }
    if (c.workoutMode === 'cabin_core') configureCabinCore(s, pool, duration, make);else ensureInitialCore(s, pool);
    if(c.workoutMode!=='cabin_core'){
      const planks=flatSequence(s).filter(x=>isAbdominal(x.ex)&&coreFamily(x.ex)==='plank').sort((a,b)=>coreSuitability(a.ex,p,recovery)-coreSuitability(b.ex,p,recovery));
      for(const duplicate of planks.slice(1))if(!duplicate.we.actualSets.length){for(const block of Object.keys(s.blocks))s.blocks[block]=s.blocks[block].filter(w=>w!==duplicate.we);}
    }
    if(c.workoutMode!=='cabin_core'&&s.blocks.warmup[0]&&cardio){
      const demand=cardio.position==='floor'||cardio.muscleGroup==='core'||/burpee|inchworm|climber|windmill/i.test(cardio.name);
      const total=demand?(recovery.level==='standard'?90:45):recovery.level==='high'?120:duration<=20?180:300;
      const w=s.blocks.warmup[0];w.targetSets=1;w.targetReps=null;w.targetDurationSec=cardio.position==='floor'?45:total;w.perSide=false;w.doseMode='warmup_continuous';
      if(duration>=45&&['cabin','bridge'].includes(c.zone)&&recovery.level==='standard'){
        const second=pool.filter(e=>e.sessionRoles?.includes('warmup')&&e.id!==cardio.id&&!flatSequence(s).some(x=>replacementMeta(x.ex).variant===replacementMeta(e).variant)).sort((a,b)=>rank(a)-rank(b)+tie(a)-tie(b))[0];
        if(second){const next=make(second);next.targetSets=1;next.targetReps=null;next.perSide=false;next.doseMode='warmup_continuous';next.targetDurationSec=second.position==='floor'||second.muscleGroup==='core'?45:Math.min(120,total/2);s.blocks.warmup.push(next);w.targetDurationSec=Math.max(45,total-next.targetDurationSec);}
      }
    }
    prepareWarmup(s, pool, make);
    // A brief, controlled finish uses an existing movement, with no new setup form.
    if(p.goal==='general_fitness'&&recovery.level==='standard'&&c.energy!=='low'&&!returnAssessment()){
      const control=pool.find(ex=>ex.id==='SG-0041'&&!flatSequence(s).some(x=>selectionFamily(x.ex)===selectionFamily(ex)));
      if(control){const finish=make(control);finish.targetSets=1;finish.targetReps=4;finish.targetDurationSec=null;finish.perSide=true;finish.suggestedWeightKg=finish.entryWeightKg=null;finish.restBetweenSetsSec=0;finish.restBetweenExercisesSec=0;finish.coordinationFinish=true;delete finish.progression;s.blocks.cooldown.push(finish);if(predictedDuration(s).totalSec>duration*60)s.blocks.cooldown.pop();else s.functionalFinish={model:'movement-control-1',exerciseId:control.id};}
    }
    for(const {we,ex} of flatSequence(s))exerciseRestPolicy(we,ex,c,p);
    const trend=durationTrend(c,g);s.durationTrend=trend;
    if(c.durationMode==='strict'&&trend.factor<1)for(const w of s.blocks.main)if(w.targetSets>1)w.targetSets=Math.max(1,w.targetSets-1);
    fitDuration(s);
    if(recovery.level==='standard'&&c.durationMode==='strict'&&trend.factor>1&&predictedDuration(s).totalSec<duration*60){const w=s.blocks.main.find(w=>w.targetSets<4&&!w.performanceHold&&!w.recentWorkAdjustment);if(w){w.targetSets++;if(predictedDuration(s).totalSec>duration*60)w.targetSets--;}}
    s.blocks.main=orderMainMovements(s.blocks.main);
    s.decisionLog={version:1,eligible:pool.length,excluded:EXERCISES.length-pool.length,choicesByRole,recovery:recovery.level,activity:p.activityLevel};
    s.composition={model:'history-balanced-2',roles:roles,selectionSeed,workload:weeklyWork};
    // Duration balancing may append extra rows after the initial rest pass.
    // Reapply the exercise-transition policy so cardio and between-exercise
    // recovery never inherit the shorter within-exercise rest by accident.
    for(const {we,ex} of flatSequence(s))exerciseRestPolicy(we,ex,c,p);
    for(const w of s.blocks.warmup)if(w.progression)w.progression={...w.progression,reason:'Warm-up dose for today: '+w.targetSets+' × '+targetText(w,findExercise(w.exerciseId))+'. Prior working results are retained.'};
    const ordered=flatSequence(s);
    for(const [i,{we,ex,block}] of ordered.entries()){
      const next=ordered[i+1];if(!next)continue;
      const light=x=>x.equipmentRequired.every(id=>['bodyweight','exercise_mat'].includes(id));
      const walking=['cabin_march','deck_walk','SG-0224'].includes(next.ex.id);
      if(!light(ex)||!light(next.ex)||we.restLearning?.seconds>60||we.restBetweenSetsSec>60||c.painToday||recovery.level==='high')continue;
      const overlap=ex.muscleGroup===next.ex.muscleGroup;
      const base=block==='warmup'||walking?60:overlap||replacementMeta(ex).pattern==='cardio'?90:75;
      const observations=new Map();
      for(const prior of learning.history||[]){
        if(recovery.level!=='standard'||prior.dailyCheckIn.restQuality==='poor'||prior.gymProfileSnapshot?.id!==g.id||observations.has(prior.id))continue;
        const list=flatSequence(prior),at=list.findIndex(x=>x.ex.id===ex.id);
        if(at<0||list[at+1]?.ex.id!==next.ex.id||prior.dailyCheckIn.energy!==c.energy||!retainedPrescription(list[at+1].we)||!list[at+1].we.actualSets.length)continue;
        const segments=prior.timing.segments.filter(x=>x.instanceId===list[at].we.instanceId&&x.kind==='rest_exercises'&&x.precision==='measured');
        if(segments.length===1&&segments[0].restEnd==='completed')observations.set(prior.id,(segments[0].toMs-segments[0].fromMs)/1000);
      }
      const step=transitionReduction(base,[...observations.values()]);
      const sec=Math.min(we.restBetweenExercisesSec,Math.max(we.restBetweenSetsSec+15,base-step));
      we.transitionDecision={before:we.restBetweenExercisesSec,observations:observations.size,seconds:sec,next:next.we.exerciseId,reason:block==='warmup'?'warmup':walking?'walk':overlap?'same_group':'bodyweight'};
      we.restBetweenExercisesSec=sec;
    }
    s.returnContext=returnAssessment();
    for(const {we,ex} of flatSequence(s))finalPrescription(we,ex,s,g);
    refreshPrediction(s);
    if(s.durationFit)s.durationFit.fits=s.prediction.totalSec<=s.durationFit.limitSec;
    if(s.durationFidelity){s.durationFidelity.plannedSec=s.prediction.totalSec;s.durationFidelity.met=s.prediction.totalSec>=s.durationFidelity.preferredMinSec&&s.prediction.totalSec<=s.durationFidelity.preferredMaxSec;}
    s.initialPrediction = JSON.parse(JSON.stringify(s.prediction));
    s.calibration = 'Component estimate; no total-session multiplier. Measured observations require finalized comparable workouts.';
    s.localContext=captureLocalContext(s.startedAt);
    s.watchContext=watchContext(p.performanceSettings,s.localContext);
    initTiming(s);
    return s;
  }(p, g, {
    ...c,
    setup
  }, duration);
}
function predictedDuration(s) {
  const p = function (s) {
    const components = {
      warmup: 0,
      active: 0,
      restSets: 0,
      restExercises: 0,
      preparation: 0,
      transitions: 0,
      cooldown: 0
    };
    const seq = flatSequence(s).filter(({
      we
    }) => !(we.skipped || we.replacedBy) || we.actualSets.length);
    seq.forEach(({
      we,
      ex,
      block
    }, index) => {
      const count = we.skipped || we.replacedBy ? we.actualSets.length : we.targetSets;
      if (!count) return;
      const tempo = we.tempoSec ?? baseTempo(ex),
        logs = new Map(we.actualSets.map(x => [x.setNumber, x]));
      let work = 0,
        prep = 0;
      const numbers = we.skipped || we.replacedBy ? we.actualSets.map(x => x.setNumber) : Array.from({
        length: count
      }, (_, i) => i + 1);
      for (const n of numbers) {
        const log = logs.get(n),
          d = we.drafts?.[n],
          parts = ex.perSide ? 2 : 1;
        if (log) {
          work += log.actualDurationSec ?? (log.timing?.precision === 'measured' ? log.timing.activeSec : log.actualReps * (log.countScope === 'reps_per_side' ? 2 : 1) * tempo);
        } else if (we.targetDurationSec) work += we.targetDurationSec * parts;else {
          const draft = Number(d?.reps);
          work += ((d?.edited?.reps || d?.fromPrevious) && Number.isInteger(draft) && draft > 0 && draft <= 1000 ? draft : we.targetReps) * parts * tempo;
        }
        prep += 3 * (we.targetDurationSec && ex.perSide ? 2 : 1);
      }
      const key = block === 'warmup' ? 'warmup' : block === 'cooldown' ? 'cooldown' : 'active';
      components[key] += work;
      components.preparation += prep;
      components.restSets += Math.max(0, count - 1) * we.restBetweenSetsSec;
      if (index < seq.length - 1 && seq[index+1].we.noTransitionFrom!==we.instanceId) components.restExercises += we.restBetweenExercisesSec;
      components.transitions += setupSeconds(ex, s.dailyCheckIn) + Math.max(0, count - 1) * 5;
    });
    if(s.dailyCheckIn?.zone==='pool'){
      components.preparation=seq.length?60:0;
      components.transitions=0;
    }
    const totalSec = Object.values(components).reduce((a, b) => a + b, 0);
    return {
      model: DURATION_MODEL,
      totalSec: Math.round(totalSec),
      components: Object.fromEntries(Object.entries(components).map(([k, v]) => [k, Math.round(v * 100) / 100]))
    };
  }(s);
  if (s.finished) return p;
  const seen = new Set();
  let observed = 0;
  for (const e of s.replacements || []) {
    if (!['replaced', 'skipped'].includes(e.outcome)) continue;
    const live = flatSequence(s).find(x => x.we.instanceId === e.originalInstanceId);
    for (const a of partialActivity(e)) {
      const key = e.originalInstanceId + ':' + a.setNumber;
      if (seen.has(key) || live?.we.actualSets.some(l => l.setNumber === a.setNumber)) continue;
      seen.add(key);
      const block = e.originalBlock || (findExercise(e.originalExerciseId)?.category === 'warmup_cardio' ? 'warmup' : 'main'),
        component = block === 'warmup' ? 'warmup' : block === 'cooldown' ? 'cooldown' : 'active';
      p.components[component] += a.actualDurationSec;
      observed += a.actualDurationSec;
    }
  }
  p.observedInterruptedSec = observed;
  p.totalSec = Math.round(Object.values(p.components).reduce((a, b) => a + b, 0));
  return p;
}
function prepareWarmup(s, pool, make) {
  if (s.dailyCheckIn.workoutMode === 'cabin_core' || s.dailyCheckIn.painToday) return;
  for (const {
    we,
    ex
  } of flatSequence(s)) {
    if (ex.defaultReps && !ex.defaultDurationSec && we.doseMode!=='warmup_continuous' && we.doseMode!=='dynamic_timed') {
      we.targetDurationSec = null;
      we.targetReps ??= ex.defaultReps;
    }
  }
  const first = s.blocks.warmup[0];
  if (!first) return;
  if (first.exerciseId === 'SG-0247') {
    const dose = ropeDose(s);
    first.targetSets=dose.sets;
    first.targetDurationSec=dose.seconds;
    first.doseMode='warmup_continuous';
    first.targetReps = null;
    first.restBetweenSetsSec = first.baseRestBetweenSetsSec = 45;
    first.restLearning=personalRest(first,findExercise(first.exerciseId),s.dailyCheckIn);retainPersonalRest(first);
    return;
  }
  if (first.targetDurationSec) return;
  const target = s.durationTargetMin <= 15 ? 60 : s.durationTargetMin <= 30 ? 120 : 180;
  s.warmupTargetSec = target;
  const used = new Set(flatSequence(s).map(x => selectionFamily(x.ex))),
    options = pool.filter(ex => replacementMeta(ex).pattern === 'mobility' && !used.has(selectionFamily(ex)) && replacementMeta(ex).difficulty <= 2);
  for (const ex of options) {
    const work = s.blocks.warmup.reduce((n, w) => n + exerciseWorkSeconds(w, findExercise(w.exerciseId)), 0);
    if (work >= target || s.blocks.warmup.length >= 3) break;
    const w = make(ex);
    w.targetSets = 1;
    if (ex.defaultReps && !ex.defaultDurationSec) {
      w.targetDurationSec = null;
      w.targetReps = Math.min(ex.defaultReps, s.dailyCheckIn.energy === 'low' ? 6 : 8);
    }
    s.blocks.warmup.push(w);
    used.add(selectionFamily(ex));
  }
}
function ropeDose(s) {
  const level = s.profileSnapshot.fitnessLevel,
    low = s.dailyCheckIn.energy === 'low';
  return {
    sets: low ? 2 : 3,
    seconds: low ? 20 : level === 'beginner' ? 30 : level === 'intermediate' ? 45 : 60
  };
}
function makeExtraPlan(ex, s, sets = 1) {
  const w = function (ex, s, sets = 1) {
    const g = replacementGym(s),
      load = suggestedLoad(ex, s.profileSnapshot, g);
    return timingForPlan(useHistoryTarget({
      instanceId: uid(),
      exerciseId: ex.id,
      perSide: !!ex.perSide,
      targetSets: sets,
      targetReps: ex.defaultReps || null,
      targetDurationSec: ex.defaultDurationSec || null,
      restBetweenSetsSec: ex.defaultRestSec ?? 30,
      restBetweenExercisesSec: Math.max(45, ex.defaultRestSec || 0),
      suggestedWeightKg: load.kg,
      suggestedWeightText: load.text,
      loadPlan: load.plan || null,
      actualSets: [],
      drafts: {},
      skipped: false
    }, ex, g, s.dailyCheckIn), ex, s.dailyCheckIn);
  }(ex, s, sets);
  if (ex.id === 'SG-0247') {
    w.targetReps = null;
    if(!w.progression?.samples)w.targetDurationSec = ropeDose(s).seconds;
    w.restBetweenSetsSec = 45;
    w.baseRestBetweenSetsSec = 45;
    w.restLearning=personalRest(w,ex,s.dailyCheckIn);retainPersonalRest(w);
  }
  finalPrescription(w,ex,s,replacementGym(s));
  return exerciseRestPolicy(w,ex,s.dailyCheckIn,s.profileSnapshot);
}
function environmentPenalty(ex,c){
 if(c.zone==='gym'&&(ex.category==='warmup_cardio'||ex.sessionRoles?.includes('warmup'))){
  if(ex.equipmentRequired.some(q=>['stationary_bike','treadmill','elliptical_trainer','rowing_machine'].includes(q)))return -18;
 }
 const env=ex.environment;if(!env)return 0;
 let penalty=-(env.zoneSuitability[c.zone]||0);
 if(c.zone==='cabin'||c.zone==='bridge'){
  if(env.overheadClearanceM>2.5)penalty+=35;
  if(env.impact==='high')penalty+=30;
  if(env.noise!=='quiet')penalty+=15;
  if(env.locomotion==='route')penalty+=40;
 }
 if(c.zone==='deck'){
  if(c.energy==='low'&&ex.id==='deck_walk')penalty-=20;
  if(c.energy==='high'&&['deck_run','deck_burpee','deck_jacks'].includes(ex.id))penalty-=10;
 }
 return penalty;
}

export { roundKg, displayWeight, fromDisplay, lastLoggedWeightKg, barLoad, exerciseWorkSeconds, estimatedSeconds, targetText, replacementTarget, healthRestrictionPresent, movementSimilarity, DURATION_MODEL, _initializeEngine54, median, finalized, interruptionHeavy, reliableHistory, robustBlend, baseTempo, tempoObservation, restObservation, createTimingContext, timingForPlan, setupSeconds, refreshPrediction, muscleWeights, trainingAt, recentLoad, recoveryAssessment, localFatigue, reducedLoad, trimOptionalVolume, isAbdominal, coreFamily, ensureInitialCore, coreCovered, coreRepairOptions, configureCabinCore, effectiveSetup, assessExercise, goalDose, exerciseRestPolicy, replacementProblems, usesWeightedEquipment, exerciseAllowed, suggestedLoad, useHistoryTarget, DURATION_RANGES, _initializeEngine86, fitDuration, averageSpeed, generateWorkout, predictedDuration, prepareWarmup, ropeDose, makeExtraPlan, environmentPenalty };

function finalPrescription(plan,ex,session,gym){
 const recovery=session.recovery??recoveryAssessment(session.dailyCheckIn);
 if(plan.origin!=='manual_addition'&&plan.progression?.workingTarget){
  if(recovery.level!=='standard'){
   const cap=Math.max(plan.targetDurationSec?5:1,Math.floor(plan.progression.workingTarget*.8));
   if(plan.targetReps)plan.targetReps=Math.min(plan.targetReps,cap);
   if(plan.targetDurationSec)plan.targetDurationSec=Math.min(plan.targetDurationSec,cap);
   if(plan.progression.workingWeightKg!=null&&plan.suggestedWeightKg>plan.progression.workingWeightKg)plan.entryWeightKg=plan.suggestedWeightKg=plan.progression.workingWeightKg;
  }
  const returning=returnAssessment(state.history,Date.now(),replacementMeta(ex).pattern,gym.id);
  applyReturnDose(plan,returning,recovery.level==='standard');
 }
 plan.entryReps=plan.targetReps;
 if(plan.suggestedWeightKg!=null)plan.entryWeightKg=plan.suggestedWeightKg;
 return plan;
}
