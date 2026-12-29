import { lastLoggedWeightKg, suggestedLoad, useHistoryTarget, goalDose, exerciseRestPolicy, ropeDose, makeExtraPlan, finalPrescription } from './prescription.js';
import { displayWeight, fromDisplay, barLoad, healthRestrictionPresent, movementSimilarity, muscleWeights, trainingAt, recentLoad, recoveryAssessment, localFatigue, reducedLoad, isAbdominal, coreFamily, effectiveSetup, lowStandingHeadroom, equipmentForExercise, assessExercise, replacementProblems, usesWeightedEquipment, movementAllowed, exerciseAllowed, repeatedArmWork, selectionFamily, isSmallAccessory, environmentPenalty } from './rules.js';
import { roundKg } from './numbers.js';
import { trimOptionalVolume, DURATION_RANGES, _initializeEngine86, fitDuration } from './duration.js';
import { exerciseWorkSeconds, estimatedSeconds, DURATION_MODEL, _initializeEngine54, reliableHistory, robustBlend, baseTempo, tempoObservation, restObservation, createTimingContext, timingForPlan, setupSeconds, refreshPrediction, predictedDuration } from './timing.js';
import { retainedPrescription } from './work-dose.js';
import { rollingWorkload } from './workload.js';

import { returnAssessment } from './return.js';
import { median, finalized, interruptionHeavy } from './history-utils.js';
import { personalRest, retainPersonalRest } from './personal-rest.js';

import { makePoolWorkout } from './pool.js';
import { captureLocalContext, watchContext } from '../core/watchkeeping.js';
import { adaptivePatterns, coreSuitability, orderMainMovements } from './adaptive.js';
import { durationTrend } from './progression.js';
/* SwellReps — engine; native ES module. */
import { ZONES, state, uid } from '../core/model.js';
import { flatSequence } from '../sessions/model.js';
import { initTiming } from '../sessions/timing.js';
import { replacementGym } from '../sessions/records.js';
import { formatTime } from '../ui/format.js';
import { EXERCISES, findExercise, replacementMeta } from '../exercises/index.js';








function targetText(we, ex) {
  if(ex.id==='SG-0041'&&we.targetReps&&!ex.perSide)return `${we.targetReps} reps total per set · ${we.targetReps%2===0?we.targetReps/2+' each leg':'alternate legs'}`;
  return we.targetDurationSec ? `${formatTime(we.targetDurationSec)}${ex.perSide ? ' per side · ' + formatTime(we.targetDurationSec * 2) + ' total' : ' per set'}` : `${we.targetReps} reps ${ex.perSide ? 'per side · ' + we.targetReps * 2 + ' movements total' : 'total per set'}`;
}
function replacementTarget(d = state.replacementDialog) {
  return d && flatSequence(state.session).find(x => x.we.instanceId === d.instanceId);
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
  if (s.recovery.level === 'standard' || s.dailyCheckIn.energy==='low'&&recoveryAssessment(s.dailyCheckIn).score===2&&!s.dailyCheckIn.painToday&&!['moderate','rough'].includes(s.dailyCheckIn.seaState)) {
    const cap = Math.min(s.dailyCheckIn.energy==='low'?3:4,duration === 15 ? 4 : duration === 10 ? 3 : 2);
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















function averageSpeed(log) {
  return Number.isFinite(log.distanceKm) && log.distanceKm > 0 && Number.isFinite(log.actualDurationSec) && log.actualDurationSec > 0 ? roundKg(log.distanceKm * 3600 / log.actualDurationSec) : null;
}




export function transitionReduction(base,seconds){
 // Three additional independent sessions per step, with recent support.
 for(const step of [15,10,5]){
  const n=3*step/5;
  if(seconds.length>=n&&seconds.slice(0,n).every((sec,i)=>sec>=20&&sec<=base-step+5*Math.floor(i/3)))return step;
 }
 return 0;
}
// Evaluate the same final prescription during fitting and at delivery.
// Reapplying base rest before transitions makes this operation idempotent.
function finalizeGeneratedPlan(s,c,p,recovery,g,learning){
    s.blocks.main=orderMainMovements(s.blocks.main);
    for(const {we,ex} of flatSequence(s)){
      finalPrescription(we,ex,s,g);
      exerciseRestPolicy(we,ex,c,p);
      delete we.transitionDecision;
    }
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
      durationMode: 'target',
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
    fitDuration(s,()=>finalizeGeneratedPlan(s,c,p,recovery,g,learning));
    if(recovery.level==='standard'&&c.durationMode==='strict'&&trend.factor>1&&predictedDuration(s).totalSec<duration*60){const w=s.blocks.main.find(w=>w.targetSets<4&&!w.performanceHold&&!w.recentWorkAdjustment);if(w){w.targetSets++;if(predictedDuration(s).totalSec>duration*60)w.targetSets--;}}
    s.blocks.main=orderMainMovements(s.blocks.main);
    s.decisionLog={version:1,eligible:pool.length,excluded:EXERCISES.length-pool.length,choicesByRole,recovery:recovery.level,activity:p.activityLevel};
    s.composition={model:'history-balanced-2',roles:roles,selectionSeed,workload:weeklyWork};
    // Duration balancing may append extra rows after the initial rest pass.
    // Reapply the exercise-transition policy so cardio and between-exercise
    // recovery never inherit the shorter within-exercise rest by accident.
    for(const {we,ex} of flatSequence(s))exerciseRestPolicy(we,ex,c,p);
    for(const w of s.blocks.warmup)if(w.progression)w.progression={...w.progression,reason:'Warm-up dose for today: '+w.targetSets+' × '+targetText(w,findExercise(w.exerciseId))+'. Prior working results are retained.'};
    finalizeGeneratedPlan(s,c,p,recovery,g,learning);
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




export { roundKg, displayWeight, fromDisplay, lastLoggedWeightKg, barLoad, exerciseWorkSeconds, estimatedSeconds, targetText, replacementTarget, healthRestrictionPresent, movementSimilarity, DURATION_MODEL, _initializeEngine54, median, finalized, interruptionHeavy, reliableHistory, robustBlend, baseTempo, tempoObservation, restObservation, createTimingContext, timingForPlan, setupSeconds, refreshPrediction, muscleWeights, trainingAt, recentLoad, recoveryAssessment, localFatigue, reducedLoad, trimOptionalVolume, isAbdominal, coreFamily, ensureInitialCore, coreCovered, coreRepairOptions, configureCabinCore, effectiveSetup, assessExercise, goalDose, exerciseRestPolicy, replacementProblems, usesWeightedEquipment, exerciseAllowed, suggestedLoad, useHistoryTarget, DURATION_RANGES, _initializeEngine86, fitDuration, averageSpeed, generateWorkout, predictedDuration, prepareWarmup, ropeDose, makeExtraPlan, environmentPenalty };



export { selectionFamily, isSmallAccessory };

export { lowStandingHeadroom, equipmentForExercise, movementAllowed };

export { finalPrescription };

export { repeatedArmWork };
