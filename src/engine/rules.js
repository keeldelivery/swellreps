import { roundKg } from './numbers.js';
import { state, bounded, zoneEquipment } from '../core/model.js';
import { replacementMeta, EXERCISES } from '../exercises/index.js';
import { flatSequence } from '../sessions/model.js';
import { finalized } from './history-utils.js';
import { equipmentName } from '../ui/format.js';
import { ownerSeaPolicy } from '../exercises/sea-policy.js';

function displayWeight(kg) {
  return {
    value: roundKg(kg),
    unit: 'kg'
  };
}
function fromDisplay(n) {
  return n;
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
function healthRestrictionPresent(s) {
  return [state.profile?.healthLimitations, s?.profileSnapshot?.healthLimitations].some(x => x != null && String(x).trim() && !['none', 'no', 'no limitations', 'нет', 'немає', 'нема', 'без ограничений', 'без обмежень'].includes(String(x).trim().toLowerCase()));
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
function muscleWeights(ex) {
  if(ex.id==='sg16_knee_clap')return {legs:1,core:.25};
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
      we.suggestedWeightKg = we.entryWeightKg = kg;
      we.suggestedWeightText = `Recovery suggestion: ${kg} kg per dumbbell; reduce reps if needed.`;
    }
  } else if (ex.equipmentRequired.includes('barbell')||ex.equipmentRequired.includes('ez_curl_bar')) {
    const catalogue=ex.equipmentRequired.includes('ez_curl_bar')?{...g,barbellWeightsKg:g.ezBarWeightsKg||[],plates:g.ezPlates||[]}:g;
    const plan = barLoad(catalogue, target);
    if (plan) {
      we.suggestedWeightKg = we.entryWeightKg = plan.total;
      we.loadPlan = plan;
      we.suggestedWeightText = `Recovery suggestion: ${plan.total} kg TOTAL = ${plan.bar} kg bar + ${plan.plates.length ? plan.plates.join(' + ') + ' kg' : 'no plates'} EACH SIDE.`;
    }else{we.suggestedWeightKg=we.entryWeightKg=null;delete we.loadPlan;we.suggestedWeightText='Choose a lighter available load.';}
  } else if(g.machineStepsKg?.[ex.id]>0){
    const step=g.machineStepsKg[ex.id],kg=Math.floor((target+1e-8)/step)*step;
    we.suggestedWeightKg=we.entryWeightKg=kg>0?Math.round(kg*100)/100:null;
    we.suggestedWeightText='Choose the lighter available stack position.';
  } else {
    we.suggestedWeightKg = we.entryWeightKg = null;
    delete we.loadPlan;
    we.suggestedWeightText = 'Choose a lighter available load.';
  }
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
 const saved=g.zoneCeilingHeightM?.[c.zone];
 const height=c.zone==='deck'?null:(Number.isFinite(saved)?saved:2.03);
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
 if(ex.id==='deck_ladder_climb'&&missingEquipment.includes('fixed_vertical_ladder'))hard.push('Enable a fixed vertical ladder in equipment first.');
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
  if(!Array.isArray(ex.seaStateAllowed))return false;
  if(ex.trainingZones&&!ex.trainingZones.includes(c.zone))return false;
  if(ex.manualOnly&&!forReplacement)return false;
  const seaPolicy=ownerSeaPolicy(ex.id,forReplacement);
  if(seaPolicy&&!seaPolicy.includes(c.seaState))return false;
  if(!seaPolicy&&!forReplacement&&/^no/i.test(ex.catalog?.seaRules?.[c.seaState]||''))return false;
  if(!forReplacement&&lowStandingHeadroom(ex,g,c))return false;
  if(ex.id==='SG-0218'&&(c.zone!=='deck'||!['calm','slight'].includes(c.seaState)))return false;
  if(!forReplacement&&ex.catalog&&ex.id!=='SG-0071'){if(!ex.catalog.setting.toLowerCase().includes(c.zone==='bridge'?'cabin':c.zone))return false;if(['cabin','bridge'].includes(c.zone)&&ex.catalog.impact>0&&!['SG-0204','SG-0205','SG-0227','SG-0229'].includes(ex.id))return false;}

  const setup = {
    ...(g.verifiedSetup?.[c.zone] || {}),
    ...(c.setup || {})
  };
  if (['deck_jump', 'deck_burpee', 'deck_run', 'deck_jog','deck_jacks'].includes(ex.id) && !seaPolicy && c.seaState !== 'calm') return false;
  if (!forReplacement && c.energy === 'low' && ['deck_jump', 'deck_burpee', 'deck_run'].includes(ex.id)) return false;
  if (!forReplacement && c.zone === 'deck' && ['moderate','rough'].includes(c.seaState) && (ex.position === 'floor' || /plank/i.test(ex.name)) && ex.id!=='SG-0218') return false;
  if (!forReplacement && c.zone !== 'deck' && ex.id.startsWith('deck_') && ex.id!=='deck_jacks') return false;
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
function repeatedArmWork(weekly,ex){
 const week=weekly.windows[7].patterns;
 return replacementMeta(ex).pattern==='elbow_extension'&&week.elbow_extension>=8&&
   (week.horizontal_push||0)+(week.vertical_push||0)>=6;
}
function selectionFamily(ex){return ['cabin_march','SG-0224'].includes(ex.id)?'march-in-place':/burpee/i.test(ex.name)?'burpee-family':replacementMeta(ex).variant;}
function isSmallAccessory(ex){return ['deck_hinge'].includes(ex.id)||['calf','calf_raise','tibialis','grip_hang'].includes(replacementMeta(ex).pattern);}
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

export { displayWeight, fromDisplay, barLoad, healthRestrictionPresent, movementSimilarity, muscleWeights, trainingAt, recentLoad, recoveryAssessment, localFatigue, reducedLoad, isAbdominal, coreFamily, effectiveSetup, lowStandingHeadroom, equipmentForExercise, assessExercise, replacementProblems, usesWeightedEquipment, movementAllowed, exerciseAllowed, repeatedArmWork, selectionFamily, isSmallAccessory, environmentPenalty };
