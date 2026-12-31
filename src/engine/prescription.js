import { state, uid } from '../core/model.js';
import { finalized } from './history-utils.js';
import { trainingAt, barLoad, usesWeightedEquipment, displayWeight, recoveryAssessment, localFatigue } from './rules.js';
import { flatSequence } from '../sessions/model.js';
import { lastActualResult, replacementGym } from '../sessions/records.js';
import { applyProgression } from './progression.js';
import { roundKg } from './numbers.js';
import { replacementMeta } from '../exercises/index.js';
import { applyRecentWorkDose } from './adaptive.js';
import { retainPersonalRest, personalRest } from './personal-rest.js';
import { timingForPlan } from './timing.js';
import { returnAssessment, applyReturnDose } from './return.js';

function lastLoggedWeightKg(id) {
  for (const s of state.history.filter(finalized).sort((a, b) => trainingAt(b) - trainingAt(a))) {
    const logs = flatSequence(s).find(x => x.we.exerciseId === id)?.we.actualSets || [];
    const x = logs.filter(x => x.actualWeightKg > 0).at(-1);
    if (x) return x.actualWeightKg;
  }
  return null;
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
      ...(ex.climbRungs?{climbRungs:ex.climbRungs}:{}),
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
function finalPrescription(plan,ex,session,gym){
 const recovery=session.recovery??recoveryAssessment(session.dailyCheckIn);
 if(plan.origin!=='manual_addition'&&!plan.durationFillCardio&&plan.progression?.workingTarget){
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

export { lastLoggedWeightKg, suggestedLoad, useHistoryTarget, goalDose, exerciseRestPolicy, ropeDose, makeExtraPlan, finalPrescription };
