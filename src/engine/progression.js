import { finalized, interruptionHeavy } from './index.js';
import { state, zoneEquipment } from '../core/index.js';
import { EXERCISES } from '../exercises/index.js';
function progressRows(ex,g,c){
 const matching=state.history.filter(s=>finalized(s)&&s.feedback?.pain!=='yes'&&s.gymProfileSnapshot?.id===g.id&&s.dailyCheckIn?.zone===c.zone).sort((a,b)=>(b.completedAt||b.endedAt||Date.parse(b.date))-(a.completedAt||a.endedAt||Date.parse(a.date)));
 return matching.flatMap(s=>Object.values(s.blocks).flat().filter(w=>w.exerciseId===ex.id&&!w.replacedBy).map(w=>{
  const logs=w.actualSets.filter(a=>a.completed===true&&a.skipped!==true&&(w.targetDurationSec?a.actualDurationSec>0&&(!ex.perSide||a.countScope==='both_sides_total_seconds'&&a.sidesCompleted!==1):a.actualReps>0)).map(a=>{
   if(ex.perSide&&!w.targetDurationSec&&a.countScope==='total'&&ex.legacyPerSide===false)return {...a,actualReps:a.actualReps/2,targetReps:(a.targetReps??w.targetReps)/2,countScope:'reps_per_side'};
   return a;
  }).filter(a=>!a.countScope||a.countScope===(ex.perSide?(w.targetDurationSec?'both_sides_total_seconds':'reps_per_side'):'total'));
  return {s,w,logs};
 })).filter(x=>x.logs.length);
}
export function applyProgression(w,ex,g,c){
 const observed=progressRows(ex,g,c);if(!observed.length)return w;
 const ordinary=observed.filter(x=>x.s.dailyCheckIn?.energy!=='low'&&x.s.feedback?.difficulty!=='too_hard');
 const rows=ordinary.length?ordinary:observed;
 const {s,logs,w:prior}=rows[0],recent=rows.slice(0,3),last=logs.at(-1);
 const amount=a=>w.targetDurationSec?a.actualDurationSec/(ex.perSide?2:1):a.actualReps;
 const achieved=Math.min(...logs.map(amount));if(!Number.isFinite(achieved)||achieved<=0)return w;
 const sore=c.soreness&&c.soreness!=='none'&&(c.soreness==='full_body'||(c.soreness==='upper_body'?['chest','back','shoulders','arms','upper_back','biceps','triceps'].includes(ex.muscleGroup):c.soreness==='lower_body'?['legs','glutes','quads','hamstrings','calves'].includes(ex.muscleGroup):ex.muscleGroup===c.soreness));
 const tired=observed[0].s.feedback?.difficulty==='too_hard'||c.energy==='low'||c.painToday||sore;
 const sameLoad=logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg);
 const allPrescribed=logs.length>=Math.max(1,prior.targetSets)&&logs.every(l=>amount(l)>=(w.targetDurationSec?(l.targetDurationSec??prior.targetDurationSec??achieved):(l.targetReps??prior.targetReps??achieved)));
 const stable=recent.length>=2&&recent.slice(0,2).every(x=>x.logs.length>=Math.max(1,x.w.targetSets)&&x.s.feedback?.difficulty!=='too_hard'&&x.logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg)&&Math.min(...x.logs.map(amount))>=achieved);
 // Clock classification is not evidence of muscular failure. Manual/reported work is valid.
 const ready=!tired&&sameLoad&&(s.feedback?.seaChange??'same')==='same',easy=s.feedback?.difficulty==='too_easy';
 let target=achieved,reason='Repeat your recorded working level';
 if(ready&&(allPrescribed||stable)){
  const step=w.targetDurationSec?5:(easy&&state.profile.fitnessLevel!=='beginner'?2:1);
  target+=step;reason='Progress from your recorded working level';
 }
 if(tired){target=Math.max(w.targetDurationSec?5:1,Math.floor(achieved*.8));reason='Lighter session; your working level is retained';}
 if(w.targetReps){w.targetReps=Math.min(1000,Math.round(target));w.entryReps=w.targetReps;}else if(w.targetDurationSec)w.targetDurationSec=Math.min(3600,Math.round(target));
 let workingSets=Math.max(1,logs.length);
 // Add a set at a stable rep ceiling, rather than increasing reps without limit.
 if(ready&&stable&&allPrescribed&&!w.targetDurationSec&&achieved>=20&&workingSets<4){workingSets++;w.targetReps=w.entryReps=achieved;reason='Add a set at your recorded working level';}
 if(ready&&stable&&allPrescribed&&last.actualWeightKg>0&&ex.equipmentRequired.includes('fixed_dumbbells')){
  const next=g.dumbbellWeightsKg.filter(n=>n>last.actualWeightKg&&n<=last.actualWeightKg*1.15).sort((a,b)=>a-b)[0];
  if(next){w.suggestedWeightKg=w.entryWeightKg=next;w.suggestedWeightText=`${next} kg per dumbbell · next confirmed size`;w.targetReps=w.entryReps=Math.max(4,Math.round(achieved));reason='Next confirmed weight; keep your recorded reps';}
 }
 const rests=recent.flatMap(x=>(x.s.timing?.segments||[]).filter(t=>t.kind==='rest_sets'&&t.exerciseId===ex.id&&['completed','skipped'].includes(t.restEnd)).map(t=>(t.toMs-t.fromMs)/1000)).filter(n=>n>=20&&n<=180);
 if(!tired&&rests.length>=3){rests.sort((a,b)=>a-b);const mid=rests[Math.floor(rests.length/2)];if(rests.filter(n=>Math.abs(n-mid)<=10).length>=3)w.restBetweenSetsSec=Math.round(mid);}
 w.progression={model:'working-level-2',samples:recent.length,workingTarget:achieved,workingSets,reason,priorSession:s.id,fullPrescription:allPrescribed};return w;
}
export function durationTrend(c,g){
 const rows=state.history.filter(s=>(s.finished||s.completed)&&['0.0.12','0.0.12.1','0.0.13','0.0.13.1','0.0.14','0.0.15'].includes(s.version)&&s.gymProfileSnapshot?.id===g.id&&s.dailyCheckIn?.zone===c.zone&&s.dailyCheckIn?.energy===c.energy&&s.profileSnapshot?.goal===state.profile.goal&&s.feedback?.pain==='no'&&!s.feedback?.interrupted&&s.elapsedSec>0&&s.initialPrediction?.totalSec>0&&Object.values(s.blocks).flat().every(w=>!w.skipped&&!w.replacedBy&&w.actualSets.length>=w.targetSets)).sort((a,b)=>(b.endedAt||0)-(a.endedAt||0)).slice(0,6);
 if(rows.length<5)return {factor:1,samples:rows.length};const ratios=rows.map(s=>s.elapsedSec/s.initialPrediction.totalSec).sort((a,b)=>a-b),mid=ratios[Math.floor(ratios.length/2)];
 if(ratios.every(n=>n>1.12)||ratios.every(n=>n<.88))return {factor:Math.max(.9,Math.min(1.1,1/mid)),samples:rows.length};return {factor:1,samples:rows.length};
}
