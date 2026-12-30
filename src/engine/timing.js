import { capturePrescription } from '../sessions/prescription-history.js';
import { state, bounded } from '../core/model.js';
import { finalized, interruptionHeavy, median } from './history-utils.js';
import { plausibleMeasuredWork, stableTimingConditions, partialActivity } from '../sessions/records.js';
import { flatSequence } from '../sessions/model.js';
import { elapsedMsAt } from '../sessions/timing.js';
import { replacementMeta, findExercise } from '../exercises/index.js';
import { personalRest } from './personal-rest.js';
import { usesWeightedEquipment } from './rules.js';

function exerciseWorkSeconds(we, ex, sets = we.targetSets) {
  return sets * (we.targetDurationSec ? we.targetDurationSec * (ex.perSide ? 2 : 1) : we.targetReps * (ex.perSide ? 2 : 1) * (we.tempoSec ?? baseTempo(ex)));
}
function estimatedSeconds(s) {
  return predictedDuration(s).totalSec;
}
let DURATION_MODEL;
function _initializeEngine54() {
  DURATION_MODEL = 'components-1';
}
function reliableHistory(c) {
  return state.history.filter(s => finalized(s) && (s.completedAt??s.endedAt)<=Date.now() && s.gymProfileSnapshot?.id===state.activeGymId && Date.now()-(s.completedAt??s.endedAt)<=90*86400000 && !interruptionHeavy(s) && plausibleMeasuredWork(s) && s.feedback?.pain !== 'yes' && s.feedback?.difficulty !== 'too_hard' && s.feedback?.seaChange === 'same' && stableTimingConditions(s) && s.dailyCheckIn?.zone === c.zone && s.dailyCheckIn?.seaState === c.seaState).sort((a, b) => (b.completedAt ?? b.endedAt) - (a.completedAt ?? a.endedAt)).slice(0, 24);
}
// Tempo is transferable only for the same mechanics and equipment at the same sea state.
function tempoHistory(c){
 return state.history.filter(s=>finalized(s)&&(s.completedAt??s.endedAt)<=Date.now()&&Date.now()-(s.completedAt??s.endedAt)<=90*86400000&&!interruptionHeavy(s)&&plausibleMeasuredWork(s)&&stableTimingConditions(s)&&s.feedback?.pain!=='yes'&&s.feedback?.difficulty!=='too_hard'&&s.feedback?.seaChange==='same'&&s.gymProfileSnapshot?.id===state.activeGymId&&s.dailyCheckIn?.zone!=='pool'&&c.zone!=='pool'&&s.dailyCheckIn?.seaState===c.seaState).sort((a,b)=>(b.completedAt??b.endedAt)-(a.completedAt??a.endedAt)).slice(0,24);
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
  const blend = !consistent?0:n>=18?1:n>=12?.75:n>=6?.5:n>=3?.2:0;
  return {
    value: baseline * (1 - blend) + bounded(m, baseline * lo, baseline * hi) * blend,
    samples: n,
    confidence: blend >= .5 ? 'personal' : blend ? 'cautious' : 'baseline'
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
  const values = [], estimates=[], seen=new Set();
  for (const s of history) {
    if(seen.has(s.id))continue;seen.add(s.id);
    const rates = [], windows=[];
    for (const {
      we,
      ex: e
    } of flatSequence(s)) if (replacementMeta(e).variant === replacementMeta(ex).variant && e.equipmentRequired.slice().sort().join()===ex.equipmentRequired.slice().sort().join()) for (const log of we.actualSets) {
      const t = log.timing, perf=log.performance;
      if(e.id===ex.id&&t?.source==='manual'&&perf?.source==='rest_to_log'&&perf.confidence==='estimated'&&
        log.completed&&!log.skipped&&!log.editedAt&&log.actualReps>0&&log.countScope===(ex.perSide?'reps_per_side':'total')&&
        Number.isFinite(perf.intervalSec)&&perf.intervalSec>0&&perf.intervalSec<=900){
        windows.push(perf.intervalSec/(log.actualReps*(ex.perSide?2:1)));
      }
      if (!log.completed || log.skipped || log.editedAt || t?.source !== 'set_timer' || t.precision !== 'measured' || !Number.isFinite(t.activeSec) || t.activeSec <= 0 || log.countScope !== (ex.perSide ? 'reps_per_side' : 'total') || !(log.actualReps > 0)) continue;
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
  return robustBlend(values, baseline, .5, 2);
}
function restObservation(c, kind, history = reliableHistory(c)) {
  const values = [];
  for (const s of history) {
    const groups = new Map();
    for (const seg of s.timing?.segments || []) if (seg.kind === kind && seg.restId && seg.precision === 'measured') {
      let group = groups.get(seg.restId);
      if (!group) groups.set(seg.restId, group = {
        ms: 0,
        base: seg.plannedRestSec ?? seg.baseRestSec,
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
    tempoHistory: tempoHistory(c),
    tempos: new Map(),
    interactions: interactionCalibration(c),
    restSets: restObservation(c, 'rest_sets', history),
    restExercises: restObservation(c, 'rest_exercises', history)
  };
}
function timingForPlan(we, ex, c, learning = createTimingContext(c)) {
  const key = replacementMeta(ex).variant + ':' + !!ex.perSide + ':' + ex.equipmentRequired.slice().sort().join(',');
  let tempo = learning.tempos.get(key);
  if (!tempo) {
    tempo = tempoObservation(ex, c, learning.tempoHistory||learning.history);
    learning.tempos.set(key, tempo);
  }
  we.transitionSec=interactionSeconds(ex,c,learning.interactions);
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
  if(s.initialPrediction)capturePrescription(s,'observed',elapsedMsAt(s));
  s.prediction = predictedDuration(s);
  s.estimatedSec = s.prediction.totalSec;
  updateDurationStatus(s);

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
      components.transitions += (we.transitionSec??setupSeconds(ex, s.dailyCheckIn)) + Math.max(0, count - 1) * 5;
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

export { exerciseWorkSeconds, estimatedSeconds, DURATION_MODEL, _initializeEngine54, reliableHistory, robustBlend, baseTempo, tempoObservation, restObservation, createTimingContext, timingForPlan, setupSeconds, refreshPrediction, predictedDuration };

export function updateDurationStatus(s){
 if(s.durationFit)s.durationFit.fits=s.prediction.totalSec<=s.durationFit.limitSec;
 const f=s.durationFidelity;if(!f)return;
 const previous=f.reason;
 f.initialPlannedSec??=f.plannedSec;
 f.plannedSec=s.prediction.totalSec;
 f.met=f.plannedSec>=f.preferredMinSec&&f.plannedSec<=f.preferredMaxSec;
 f.reason=f.met&&f.plannedSec>=(f.targetFillSec??f.preferredMinSec)?'Useful movement and normal recovery intervals balance this duration.':f.plannedSec>f.preferredMaxSec?'Plan exceeds the preferred duration; review the remaining work.':f.limitedByRecovery?'Shorter plan: current pain, recovery or vessel-motion limits take priority.':'Shorter plan: suitable movement variety and comfortable working volume are limited. Add safe work only if you feel ready.';
 if(s.recovery?.reasons){s.recovery.reasons=s.recovery.reasons.filter(r=>r!==previous&&r!==f.reason);s.recovery.reasons.push(f.reason);}
}

// Only labelled interaction windows can adjust overhead. Unknown/background time
// stays unknown, and cannot silently change physical tempo or training capacity.
export function interactionCalibration(c){
 if(state.profile?.performanceSettings?.adaptiveEnabled===false)return {samples:0,secondsPerExercise:null,confidence:'disabled'};
 const values=[],seen=new Set();
 const sessions=[...state.history].sort((a,b)=>(b.endedAt??b.completedAt)-(a.endedAt??a.completedAt));
 for(const s of sessions){
  const at=s.endedAt??s.completedAt;
  if(seen.has(s.id)||!finalized(s)||at>Date.now()||Date.now()-at>90*86400000||s.gymProfileSnapshot?.id!==state.activeGymId||s.dailyCheckIn?.zone==='pool'||c.zone==='pool'||s.dailyCheckIn?.seaState!==c.seaState||s.feedback?.pain==='yes'||s.feedback?.interrupted||s.timing?.contextModel!=='ui-context-1')continue;
  seen.add(s.id);
  const groups=new Map();
  for(const seg of s.timing?.segments||[]){
   if(seg.kind!=='waiting'||seg.precision!=='measured'||!['library_search','instruction'].includes(seg.context)||!seg.instanceId||!(seg.toMs>seg.fromMs))continue;
   const sec=(seg.toMs-seg.fromMs)/1000;if(sec>120)continue;
   groups.set(seg.instanceId,(groups.get(seg.instanceId)||0)+sec);
  }
  const windows=[...groups.values()].filter(x=>x>=3&&x<=120);
  if(windows.length>=2)values.push(median(windows));
  if(values.length===18)break;
 }
 if(values.length<3)return {samples:values.length,secondsPerExercise:null,confidence:'baseline'};
 const mid=median(values),clean=values.filter(x=>Math.abs(x-mid)<=Math.max(10,mid*.5));
 if(clean.length<3)return {samples:clean.length,secondsPerExercise:null,confidence:'baseline'};
 return {samples:clean.length,secondsPerExercise:median(clean),confidence:clean.length>=6?'personal':'cautious'};
}
export function interactionSeconds(ex,c,calibration){
 const base=setupSeconds(ex,c);if(!calibration?.secondsPerExercise)return base;
 const weight=calibration.samples>=12?.75:calibration.samples>=6?.5:.2;
 return Math.round(base*(1-weight)+Math.max(5,Math.min(90,calibration.secondsPerExercise))*weight);
}
