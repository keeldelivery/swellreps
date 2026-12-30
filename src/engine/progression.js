import { retainedPrescription } from './work-dose.js';
import { exerciseTimingInsight } from './performance.js';
import { equivalentWorkingIds } from './adaptive.js';
import { finalized } from './history-utils.js';
import { state } from '../core/model.js';
import { findExercise, replacementMeta } from '../exercises/index.js';
function progressRows(ex,g,c,plan){
 const matching=state.history.filter(s=>finalized(s)&&s.feedback?.pain!=='yes'&&s.gymProfileSnapshot?.id===g.id).sort((a,b)=>(b.completedAt||b.endedAt||Date.parse(b.date))-(a.completedAt||a.endedAt||Date.parse(a.date)));
 return matching.flatMap(s=>Object.values(s.blocks).flat().filter(w=>!['warmup_continuous','warmup'].includes(w.doseMode)&&!s.blocks.warmup?.includes(w)&&!s.blocks.cooldown?.includes(w)&&equivalentWorkingIds(ex).includes(w.exerciseId)&&!!w.targetDurationSec===!!plan.targetDurationSec).map(w=>{
  const logs=w.actualSets.filter(a=>a.completed===true&&a.skipped!==true&&(w.targetDurationSec?a.actualDurationSec>0&&(!ex.perSide||a.countScope==='both_sides_total_seconds'&&a.sidesCompleted!==1):a.actualReps>0)).map(a=>{
   if(ex.perSide&&!w.targetDurationSec&&a.countScope==='total'&&ex.legacyPerSide===false)return {...a,actualReps:Math.floor(a.actualReps/2),targetReps:Math.floor((a.targetReps??w.targetReps)/2),countScope:'reps_per_side'};
   return a;
  }).filter(a=>!a.countScope||a.countScope===(ex.perSide?(w.targetDurationSec?'both_sides_total_seconds':'reps_per_side'):'total'));
  return {s,w,logs:ex.id==='deck_ladder_climb'?logs.filter(a=>a.climbRungs===(plan.climbRungs??4)):logs};
 })).filter(x=>x.logs.length);
}
function relatedEquipmentCompatible(a,b){
 const normalize=ex=>ex.equipmentRequired.filter(id=>!['bodyweight','exercise_mat'].includes(id));
 const press=ex=>replacementMeta(ex).pattern==='horizontal_push'&&ex.equipmentRequired.includes('fixed_dumbbells')&&/press/i.test(ex.name)&&!/alternating|single.arm|one.arm/i.test(ex.name);
 const curls=[a,b].every(e=>replacementMeta(e).pattern==='elbow_flexion'&&e.equipmentRequired.includes('fixed_dumbbells'));
 const strip=ex=>normalize(ex).filter(id=>!(press(a)&&press(b)&&['bench','adjustable_bench'].includes(id))&&!(curls&&id==='preacher_bench')).sort().join('|');
 return strip(a)===strip(b);
}
function relatedDifficultyCompatible(a,b){return replacementMeta(a).difficulty===replacementMeta(b).difficulty||replacementMeta(a).pattern==='horizontal_push'&&replacementMeta(b).pattern==='horizontal_push'&&/press/i.test(a.name)&&/press/i.test(b.name)&&Math.abs(replacementMeta(a).difficulty-replacementMeta(b).difficulty)<=1;}
function cautiousVariantBaseline(w,ex,g,c){
 if(c.energy==='low'||c.soreness&&c.soreness!=='none'||c.painToday)return w;
 const meta=replacementMeta(ex);
 if(!['horizontal_push','vertical_push','horizontal_pull','vertical_pull','knee_dominant','elbow_flexion'].includes(meta.pattern)||/knee.*push|push.*knee|supported|incline/i.test(ex.name))return w;
 const candidates=state.history.filter(s=>finalized(s)&&s.gymProfileSnapshot?.id===g.id&&s.feedback?.pain!=='yes'&&s.feedback?.difficulty!=='too_hard').sort((a,b)=>(b.completedAt||b.endedAt)-(a.completedAt||a.endedAt)).filter(s=>Date.now()-(s.completedAt||s.endedAt)<90*86400000).slice(0,40).flatMap(s=>Object.values(s.blocks).flat().map(prior=>({s,prior,source:findExercise(prior.exerciseId)}))).filter(x=>x.source&&x.source.id!==ex.id&&replacementMeta(x.source).pattern===meta.pattern&&x.source.position===ex.position&&relatedEquipmentCompatible(x.source,ex)&&relatedDifficultyCompatible(x.source,ex)&&!/knee.*push|push.*knee|supported|incline/i.test(x.source.name)&&!x.prior.targetDurationSec&&x.prior.actualSets.filter(a=>a.completed&&!a.skipped&&a.actualReps>0).length>=2);
 const first=candidates[0];if(!first)return w;
 const logs=first.prior.actualSets.filter(a=>a.completed&&!a.skipped&&a.actualReps>0);
 if(ex.perSide!==!!first.prior.perSide)return w;
 const kg=logs.at(-1).actualWeightKg;
 // Transfer a conservative starting dose only, never merge identities or mark it performed.
 if(ex.equipmentRequired.includes('fixed_dumbbells')&&kg>0){const next=g.dumbbellWeightsKg.filter(n=>n<=kg*.85).sort((a,b)=>b-a)[0];if(next>w.suggestedWeightKg){w.suggestedWeightKg=w.entryWeightKg=next;w.suggestedWeightText=next+' kg per dumbbell · cautious related-movement start';}}
 else if(ex.equipmentRequired.every(id=>['bodyweight','exercise_mat'].includes(id))&&w.targetReps){const target=Math.ceil(Math.min(...logs.map(a=>a.actualReps))*.8);if(target>w.targetReps)w.targetReps=w.entryReps=target;}
 w.startingEvidence={model:'related-movement-1',sourceExerciseId:first.source.id,sourceSessionId:first.s.id,confidence:'cautious',note:'Different variant: a starting estimate, not an equivalent performance record'};
 return w;
}
function applyWorkingProgression(w,ex,g,c){
 let observed=progressRows(ex,g,c,w);const capabilityRows=observed.filter(x=>!x.s.returnContext);if(capabilityRows.length)observed=capabilityRows;if(!observed.length)return cautiousVariantBaseline(w,ex,g,c);
 const ordinary=observed.filter(x=>x.s.dailyCheckIn?.energy!=='low'&&x.s.feedback?.difficulty!=='too_hard');
 const rows=observed[0].s.feedback?.difficulty==='too_hard'?observed:(ordinary.length?ordinary:observed);
 const {s,logs,w:prior}=rows[0],recent=rows.slice(0,3),last=logs.at(-1);
 const amount=a=>w.targetDurationSec?a.actualDurationSec/(ex.perSide?2:1):a.actualReps;
 // The lower median preserves repeatable work without inventing unperformed reps.
 const observedLevel=x=>{const values=x.logs.map(amount).sort((a,b)=>a-b);return values[Math.floor((values.length-1)/2)];};
 // A single low day must not erase a repeated working level (same equipment and load).
 const repeated=recent.filter(x=>x.logs.length>=2&&x.logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg)).map(observedLevel).sort((a,b)=>b-a);
 const baseline=recent.slice(1).filter(x=>x.logs.every(l=>(l.actualWeightKg??0)===(last.actualWeightKg??0))).map(observedLevel);
 const spike=!w.targetDurationSec&&logs.length===1&&baseline.length&&observedLevel(rows[0])>1.5*Math.max(...baseline);
 if(spike){
  w.entryReps=w.targetReps=Math.min(w.targetReps,baseline[0]);
  w.progression={model:'working-level-3',samples:recent.length,workingTarget:w.targetReps,workingSets:prior.targetSets,reason:'Unconfirmed single-set increase',priorSession:s.id};
  return w;
 }
 const latest=observedLevel(rows[0]);
 const poor=s.dailyCheckIn?.restQuality==='poor';
 // One reduced day does not erase capability. A second reduction or an
 // adverse signal requires fresh evidence instead of searching past it.
 const normal=poor&&rows[1]?.s.dailyCheckIn?.restQuality!=='poor'?rows[1]:null;
 const prescribed=prior.targetDurationSec??prior.targetReps;
 const complete=x=>!x.w.setChanges?.some(change=>change.action==='manual_remove_set')&&x.logs.length>=Math.max(1,x.w.originalPrescription?.targetSets??x.w.targetSets)&&x.logs.every(l=>amount(l)>=(x.w.targetDurationSec??x.w.targetReps));
 const compatible=x=>x&&x.w.exerciseId===prior.exerciseId&&Date.now()-(x.s.completedAt??x.s.endedAt)<=90*86400000&&x.s.dailyCheckIn?.seaState===s.dailyCheckIn?.seaState&&x.s.feedback?.difficulty!=='too_hard'&&x.s.feedback?.pain!=='yes'&&!x.s.feedback?.interrupted&&x.logs.every(l=>(l.actualWeightKg??0)===(last.actualWeightKg??0));
 const hold=compatible(normal)&&compatible(rows[0])&&normal.logs.length>=2&&complete(normal)&&prescribed>0&&prescribed<observedLevel(normal);
 const carried=prior.progression?.retainedWorkingLevel;
 const carriedSource=carried&&rows.slice(1).find(x=>x.s.id===carried.sessionId);
 const restore=!poor&&compatible(carriedSource)&&complete(carriedSource)&&carriedSource.logs.length>=2&&carried.target===observedLevel(carriedSource)&&complete(rows[0])&&compatible(rows[0])&&Date.now()-carried.at<=90*86400000&&carried.seaState===c.seaState&&carried.weightKg===(last.actualWeightKg??0)&&carried.target>latest;
 const achieved=hold?observedLevel(normal):restore?carried.target:poor?latest:repeated.length>=3?Math.max(latest,repeated[1]):latest;
 if(!Number.isFinite(achieved)||achieved<=0)return w;
 const sore=c.soreness&&c.soreness!=='none'&&(c.soreness==='full_body'||(c.soreness==='upper_body'?['chest','back','shoulders','arms','upper_back','biceps','triceps'].includes(ex.muscleGroup):c.soreness==='lower_body'?['legs','glutes','quads','hamstrings','calves'].includes(ex.muscleGroup):ex.muscleGroup===c.soreness));
 const tired=observed.slice(0,2).length===2&&observed.slice(0,2).every(x=>x.s.feedback?.difficulty==='too_hard')||c.energy==='low'||c.restQuality==='poor'||c.painToday||sore;
 const sameLoad=logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg);
 const allPrescribed=!(prior.setChanges||[]).some(x=>x.action==='manual_remove_set')&&logs.length>=Math.max(1,prior.originalPrescription?.targetSets??prior.targetSets)&&logs.every(l=>amount(l)>=(w.targetDurationSec?(l.targetDurationSec??prior.targetDurationSec??achieved):(l.targetReps??prior.targetReps??achieved)));
 const stable=recent.length>=2&&recent.slice(0,2).every(x=>x.logs.length>=Math.max(1,x.w.targetSets)&&x.s.feedback?.difficulty!=='too_hard'&&x.logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg)&&Math.min(...x.logs.map(amount))>=achieved);
 // Clock classification is not evidence of muscular failure. Manual/reported work is valid.
 const comparable=x=>x.s.dailyCheckIn?.seaState===c.seaState&&x.s.feedback?.difficulty!=='too_hard'&&(x.s.feedback?.seaChange??'same')==='same'&&x.logs.length>=x.w.targetSets&&x.logs.every(l=>l.actualWeightKg===last.actualWeightKg&&amount(l)>=achieved);
 const supportedRep=c.seaState==='slight'&&w.targetReps&&!w.targetDurationSec&&
   ['floor','seated','lying','supine'].includes(ex.position)&&
   !['vertical_push','vertical_pull'].includes(replacementMeta(ex).pattern)&&
   !ex.perSide&&comparable(rows[0])&&rows.filter(comparable).length>=2;
 const motionReady=!c.seaState||c.seaState==='calm'||(rows.length>=3&&rows.slice(0,3).every(comparable));
 const ready=!poor&&!restore&&motionReady&&!tired&&c.restQuality!=='interrupted'&&s.feedback?.difficulty!=='too_hard'&&sameLoad&&(s.feedback?.seaChange??'same')==='same',easy=s.feedback?.difficulty==='too_easy'&&(s.feedback?.difficultyPercent==null||s.feedback.difficultyPercent<=20);
 let target=hold&&!complete(rows[0])?Math.min(achieved,prescribed):achieved,reason=hold&&!complete(rows[0])?'Repeat the reduced prescription; prior working level is retained':hold||restore?'Repeat the working level before reduced recovery work':'Use your recorded working level; no extra progression step';
 if(!poor&&!motionReady&&supportedRep&&allPrescribed&&!tired&&c.restQuality!=='interrupted'&&sameLoad){
  target++;reason='One more repetition after comparable supported work';
 }
 if(ready&&allPrescribed){
  const step=w.targetDurationSec?(ex.id==='deck_jog'&&stable?Math.min(30,Math.max(5,5*Math.floor(target/25))):5):(easy&&state.profile.fitnessLevel!=='beginner'?2:1);
  target+=step;reason='Progress from your recorded working level';
 }
 if(tired){target=Math.max(w.targetDurationSec?5:1,Math.floor(achieved*.8));reason='Lighter session; your working level is retained';}
 if(ex.movementPattern==='mobility'||ex.category==='mobility'||ex.catalog?.pattern==='mobility'||/Open Book/i.test(ex.name)){target=Math.min(target,ex.perSide?10:12);reason='Controlled mobility range; no automatic strength rep progression';}
 if(w.targetReps){w.targetReps=Math.min(1000,Math.round(target));w.entryReps=w.targetReps;}else if(w.targetDurationSec)w.targetDurationSec=Math.min(3600,Math.round(target));
 const priorComplete=observed.slice(1).find(x=>complete(x)&&x.logs.length>=2&&x.logs.every(l=>(l.actualWeightKg??0)===(last.actualWeightKg??0)));
 let workingSets=Math.max(1,logs.length);
 if(!allPrescribed&&s.feedback?.difficulty!=='too_hard'&&priorComplete)workingSets=Math.max(workingSets,priorComplete.logs.length);
 // Add a set at a stable rep ceiling, rather than increasing reps without limit.
 if(ready&&stable&&allPrescribed&&!w.targetDurationSec&&achieved>=20&&workingSets<4){workingSets++;w.targetReps=w.entryReps=achieved;reason='Add a set at your recorded working level';}
 if(ready&&stable&&allPrescribed&&last.actualWeightKg>0&&ex.equipmentRequired.includes('fixed_dumbbells')){
  const next=g.dumbbellWeightsKg.filter(n=>n>last.actualWeightKg&&n<=last.actualWeightKg*1.15).sort((a,b)=>a-b)[0];
  // Use the earliest repeatable working load rather than a single trial set.
  const weights=rows.slice().reverse().filter(x=>x.logs.length>=2).map(x=>x.logs.at(-1).actualWeightKg).filter(k=>k>0);
  const base=weights.find((k,i)=>weights[i+1]===k)||last.actualWeightKg;
  const confirmations=Math.min(5,2+Math.floor(Math.max(0,last.actualWeightKg/base-1)*2));
  if(next&&rows.length>=confirmations&&(confirmations===2||rows.slice(0,confirmations).every(comparable))){w.suggestedWeightKg=w.entryWeightKg=next;w.suggestedWeightText=`${next} kg per dumbbell · next confirmed size`;w.targetReps=w.entryReps=Math.max(4,Math.round(achieved));reason='Next confirmed weight; keep your recorded reps';}
 }
 const stackStep=g.machineStepsKg?.[ex.id];
 if(stackStep>0&&ready&&stable&&allPrescribed&&sameLoad&&last.actualWeightKg>0&&achieved>=12){
  const next=Math.round((last.actualWeightKg+stackStep)*100)/100;
  w.suggestedWeightKg=w.entryWeightKg=next;w.targetReps=w.entryReps=achieved;reason='Next available confirmed stack position';
 }
 if(ex.id==='SG-0338'&&ready&&stable&&allPrescribed&&Number.isFinite(last.actualWeightKg)&&last.actualWeightKg>=0&&achieved>=12){
  const cap=last.actualWeightKg===0?2.5:last.actualWeightKg+Math.max(1.25,last.actualWeightKg*.15);
  const next=[...(g.dumbbellWeightsKg||[]),...(g.plates||[]).filter(p=>p.count>0).map(p=>p.kg)].filter(kg=>kg>last.actualWeightKg&&kg<=cap).sort((a,b)=>a-b)[0];
  if(next!=null){w.suggestedWeightKg=w.entryWeightKg=next;w.suggestedWeightText=next+' kg additional TOTAL';w.targetReps=w.entryReps=achieved;reason='Small additional-load step after repeated completed work';}
 }

 w.progression={model:'working-level-3',samples:recent.length,workingTarget:achieved,workingSets,workingWeightKg:last.actualWeightKg??null,...(s.feedback?.difficultyPercent!=null?{feedbackPercent:s.feedback.difficultyPercent}:{}),reason,priorSession:s.id,fullPrescription:allPrescribed,...(hold&&!complete(rows[0])?{retainedWorkingLevel:{sessionId:normal.s.id,target:achieved,sets:normal.logs.length,weightKg:last.actualWeightKg??0,seaState:s.dailyCheckIn?.seaState,at:normal.s.completedAt??normal.s.endedAt}}:{})};return w;
}
export function durationTrend(c,g){
 const rows=state.history.filter(s=>(s.finished||s.completed)&&/^0\.(?:0\.(?:1[2-9]|[2-9]\d)|[1-9]\d*\.\d+)(?:\.\d+)?$/.test(s.version||'')&&s.gymProfileSnapshot?.id===g.id&&s.dailyCheckIn?.energy===c.energy&&s.profileSnapshot?.goal===state.profile.goal&&s.feedback?.pain!=='yes'&&!s.feedback?.interrupted&&s.elapsedSec>0&&s.initialPrediction?.totalSec>0&&Object.values(s.blocks).flat().every(w=>w.origin!=='manual_addition'&&!w.skipped&&!w.replacedBy&&w.actualSets.length>=w.targetSets)).sort((a,b)=>(b.endedAt||0)-(a.endedAt||0)).slice(0,6);
 if(rows.length<5)return {factor:1,samples:rows.length};const ratios=rows.map(s=>s.elapsedSec/s.initialPrediction.totalSec).sort((a,b)=>a-b),mid=ratios[Math.floor(ratios.length/2)];
 if(ratios.every(n=>n>1.12)||ratios.every(n=>n<.88))return {factor:Math.max(.9,Math.min(1.1,1/mid)),samples:rows.length};return {factor:1,samples:rows.length};
}

export function applyProgression(w,ex,g,c){
 const result=applyWorkingProgression(w,ex,g,c);
 if(state.profile?.performanceSettings?.adaptiveEnabled===false){delete result.performanceInsight;return result;}
 if(result.targetDurationSec)return result;
 const insight=exerciseTimingInsight(state.history,ex.id,{gymId:g.id});result.performanceInsight=insight;
 if(insight.canHoldProgression&&result.progression){
  result.performanceHold=true;
  const prior=state.history.find(s=>s.id===result.progression.priorSession);
  const priorWork=Object.values(prior?.blocks||{}).flat().find(w=>w.exerciseId===ex.id);
  if(priorWork&&(retainedPrescription(priorWork)||result.progression.reason==='Add a set at your recorded working level')){
   const completedSets=Math.max(1,priorWork.actualSets.filter(a=>a.completed&&!a.skipped).length);
   result.targetSets=Math.min(result.targetSets,completedSets);
   if(result.progression.reason==='Add a set at your recorded working level')result.progression.workingSets=Math.min(result.progression.workingSets,completedSets);
  }
  result.targetReps=result.entryReps=Math.min(result.targetReps,result.progression.workingTarget);
  const last=result.lastResult?.actualWeightKg;
  if(last>0&&result.suggestedWeightKg>last){result.suggestedWeightKg=result.entryWeightKg=last;result.suggestedWeightText=last+' kg per dumbbell · retain recorded working load';}
  result.progression.reason=insight.reason;
 }
 return result;
}
