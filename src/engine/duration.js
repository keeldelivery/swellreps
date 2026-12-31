import { predictedDuration } from './timing.js';
import { replacementMeta, findExercise, EXERCISES } from '../exercises/index.js';
import { isAbdominal, recoveryAssessment, healthRestrictionPresent, selectionFamily, repeatedArmWork, exerciseAllowed, muscleWeights, localFatigue, isSmallAccessory, coreFamily, reducedLoad } from './rules.js';
import { goalDose, makeExtraPlan } from './prescription.js';
import { returnAssessment } from './return.js';
import { rollingWorkload } from './workload.js';
import { state } from '../core/model.js';
import { flatSequence } from '../sessions/model.js';

function trimOptionalVolume(s, finalize) {
  const estimate=()=>{finalize?.();return predictedDuration(s);};
  const strict = s.durationMode === 'strict',
    limit = s.durationTargetMin * 60 + (strict ? 0 : Math.min(120, s.durationTargetMin * 3));
  const changes = [];
  let guard = 0;
  while (estimate().totalSec > limit && guard++ < 100) {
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
    fits: estimate().totalSec <= limit,
    adjustments: changes
  };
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
function fitDuration(s, finalize) {
  const estimate=()=>{finalize?.();return predictedDuration(s);};
  if(returnAssessment()){trimOptionalVolume(s, finalize);return;}
  trimOptionalVolume(s, finalize);
  if (s.workoutMode === 'cabin_core' || s.dailyCheckIn.workoutMode === 'cabin_core') return;
  if (estimate().totalSec > s.durationTargetMin * 60) {
    const mode = s.durationMode;
    s.durationMode = 'strict';
    const reasonCount=s.recovery.reasons.length;
    trimOptionalVolume(s, finalize);
    if(mode!=='strict')s.recovery.reasons=s.recovery.reasons.map((r,i)=>i>=reasonCount?r.replace('Strict limit','Duration target'):r);
    s.durationMode = mode;
  }
  const c = s.dailyCheckIn,
    g = s.gymProfileSnapshot,
    range = DURATION_RANGES[s.durationTargetMin] || [s.durationTargetMin * .83, s.durationTargetMin],
    lo = range[0] * 60,
    hi = s.durationTargetMin * 60,
    fillTarget = s.durationTargetMin >= 45 ? hi - 60 : lo,
    low = c.energy === 'low',
    assessment = recoveryAssessment(c),
    blocked = c.painToday || healthRestrictionPresent(s) || c.seaState === 'rough',
    changes = [];
  if (!blocked) {
    const floorLimited=false; // Floor position alone is not a volume limit; sea/space rules still apply.
    if(floorLimited){const floor=[...s.blocks.main,...s.blocks.core].filter(w=>findExercise(w.exerciseId)?.position==='floor');for(const w of floor.slice(3)){s.blocks.main=s.blocks.main.filter(x=>x!==w);s.blocks.core=s.blocks.core.filter(x=>x!==w);}}
    const weekly=rollingWorkload(state.history);
    const seen = new Set(flatSequence(s).map(x => selectionFamily(x.ex))),
      pool = EXERCISES.filter(ex => !repeatedArmWork(weekly,ex) && !(s.profileSnapshot.goal==='strength'&&s.profileSnapshot.fitnessLevel!=='beginner'&&!low&&/wall.*push|push.*wall/i.test(ex.name)) && !ex.generationDisabled&&ex.id!=='SG-0235' && (['main', 'core'].includes(ex.category) || assessment.level!=='standard'&&replacementMeta(ex).pattern==='mobility') && exerciseAllowed(ex, g, c) && replacementMeta(ex).difficulty <= (assessment.level==='high'?2:low||s.profileSnapshot.fitnessLevel==='beginner'?3:4) && !assessment.sore.some(m => muscleWeights(ex)[m]) && localFatigue(ex, assessment) < 4 && (!ex.equipmentRequired.includes('fixed_dumbbells') || g.dumbbellWeightsKg.length));
    if (low) for (const {
      we
    } of flatSequence(s)) {
      if (we.targetReps) we.targetReps = Math.min(we.targetReps, 10);
    }
    const cap = low || assessment.level!=='standard' ? 3 : 4;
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
    while (estimate().totalSec < fillTarget && guard++ < 60) {
      let grew = false;
      const rows = [...s.blocks.main, ...s.blocks.core].filter(w => !w.performanceHold && !w.recentWorkAdjustment && !w.actualSets.length && !(w.progression?.samples && (w.targetReps ?? w.targetDurationSec)>w.progression.workingTarget) && pool.some(e => replacementMeta(e).variant === replacementMeta(findExercise(w.exerciseId)).variant) && !(lowerBodyOverloaded() && region(findExercise(w.exerciseId))==='lower')).sort((a, b) => regionLoad(region(findExercise(a.exerciseId)))-regionLoad(region(findExercise(b.exerciseId))) || a.targetSets - b.targetSets);
      for (const w of rows) {
        if (w.targetSets >= (isSmallAccessory(findExercise(w.exerciseId))?Math.min(cap,2):cap) || w.performanceHold) continue;
        w.targetSets++;
        if (estimate().totalSec <= hi) {
          changes.push('useful set');
          grew = true;
          break;
        }
        w.targetSets--;
      }
      if (grew) continue;
      if (s.blocks.main.length + s.blocks.core.length >= (s.durationTargetMin >= 45 ? 14 : 10)) break;
      const ex = pool.filter(e => !(region(e)==='push'&&regionLoad('push')>=4) && !(floorLimited&&e.position==='floor'&&flatSequence(s).filter(x=>x.ex.position==='floor').length>=3) && !(isAbdominal(e)&&flatSequence(s).filter(x=>isAbdominal(x.ex)).length>=2) && !(coreFamily(e)==='plank'&&flatSequence(s).some(x=>coreFamily(x.ex)==='plank')) && !seen.has(selectionFamily(e)) && flatSequence(s).filter(x => replacementMeta(x.ex).pattern === replacementMeta(e).pattern).length < (isSmallAccessory(e)?1:2) && !(lowerBodyOverloaded() && region(e)==='lower')).sort((a,b)=>overdueCalf(b)-overdueCalf(a)||regionLoad(region(a))-regionLoad(region(b)) || localFatigue(a,assessment)-localFatigue(b,assessment) || EXERCISES.indexOf(a)-EXERCISES.indexOf(b))[0];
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
      if (estimate().totalSec > hi) {
        s.blocks.main = s.blocks.main.filter(x => x !== w);
        s.blocks.core = s.blocks.core.filter(x => x !== w);
      } else changes.push('suitable movement');
    }
  }
  // Longer low-effort intervals are useful work, not inflated recovery or extra calf variants.
  if(!blocked&&!flatSequence(s).some(x=>x.we.actualSets.length)&&estimate().totalSec<fillTarget){
    const ids=c.zone==='deck'?['deck_walk']:c.zone==='gym'?['SG-0234','bike_easy','ex_cardio_bike','cabin_march']:['cabin_march'];
    const gentle=ids.map(findExercise).find(ex=>ex&&exerciseAllowed(ex,g,c));
    if(gentle){
      // Keep a distinct brief movement preparation rather than listing the same
      // march/walk twice under different block headings.
      const preparation=findExercise('ex_bw_squat');
      if(s.blocks.warmup.some(w=>w.exerciseId===gentle.id)&&preparation&&exerciseAllowed(preparation,g,c)){
        s.blocks.warmup=s.blocks.warmup.map(w=>{if(w.exerciseId!==gentle.id)return w;const p=makeExtraPlan(preparation,s,1);p.targetReps=p.entryReps=6;p.targetDurationSec=null;p.doseMode='warmup';return p;});
      }
      let row=s.blocks.main.find(w=>w.exerciseId===gentle.id&&!w.actualSets.length);
      if(!row){row=makeExtraPlan(gentle,s,1);row.targetDurationSec=60;row.targetReps=null;row.origin='duration_balance';s.blocks.main.push(row);}
      row.durationFillCardio=true;
      const original={sets:row.targetSets,seconds:row.targetDurationSec};
      let guard=0;
      while(estimate().totalSec<fillTarget&&guard++<240){
        const before={sets:row.targetSets,seconds:row.targetDurationSec};
        if(row.targetDurationSec<600)row.targetDurationSec=Math.min(600,row.targetDurationSec+Math.max(30,Math.ceil((fillTarget-estimate().totalSec)/row.targetSets/30)*30));
        else if(row.targetSets<Math.min(20,Math.ceil(hi/600))){row.targetSets++;row.targetDurationSec=Math.ceil((before.sets*before.seconds+30)/row.targetSets/30)*30;}
        else break;
        if(estimate().totalSec>hi){
          const attempted={sets:row.targetSets,seconds:row.targetDurationSec};
          row.targetSets=before.sets;row.targetDurationSec=before.seconds;
          // A coarse jump can overshoot even when a smaller useful increment fits.
          if(attempted.sets===before.sets)for(let sec=attempted.seconds-30;sec>before.seconds;sec-=30){
            row.targetDurationSec=sec;if(estimate().totalSec<=hi)break;
          }
          if(estimate().totalSec>hi)row.targetDurationSec=before.seconds;
          break;
        }
      }
      if(estimate().totalSec>hi){row.targetSets=original.sets;row.targetDurationSec=original.seconds;s.blocks.main=s.blocks.main.filter(w=>w!==row);}
      else if(row.targetSets!==original.sets||row.targetDurationSec!==original.seconds)changes.push('gentle cardio intervals');
    }
  }
  const sec = estimate().totalSec;
  s.durationFidelity = {
    limitedByRecovery: !!blocked,
    preferredMinSec: lo,
    targetFillSec: fillTarget,
    preferredMaxSec: hi,
    plannedSec: sec,
    met: sec >= lo && sec <= hi,
    adjustments: changes,
    reason: sec < lo ? blocked ? 'Shorter plan: current pain, recovery or vessel-motion limits take priority.' : 'Shorter plan: suitable movement variety and comfortable working volume are limited. Add safe work only if you feel ready.' : 'Useful movement and normal recovery intervals balance this duration.'
  };
  s.durationFit.fits = sec <= s.durationFit.limitSec;
  s.recovery.reasons.push(s.durationFidelity.reason);
}

export { trimOptionalVolume, DURATION_RANGES, _initializeEngine86, fitDuration };
