import { finalized, interruptionHeavy } from './index.js';
import { state, zoneEquipment } from '../core/index.js';
import { EXERCISES } from '../exercises/index.js';
function progressRows(ex,g,c){
 return state.history.filter(s=>finalized(s)&&s.feedback?.pain!=='yes'&&s.gymProfileSnapshot?.id===g.id&&s.dailyCheckIn?.zone===c.zone).sort((a,b)=>(b.completedAt||b.endedAt||Date.parse(b.date))-(a.completedAt||a.endedAt||Date.parse(a.date))).flatMap(s=>Object.values(s.blocks).flat().filter(w=>w.exerciseId===ex.id&&!w.replacedBy).map(w=>({s,w,logs:w.actualSets.filter(a=>a.completed===true&&a.skipped!==true&&(!a.countScope||a.countScope===(ex.perSide?(w.targetDurationSec?'both_sides_total_seconds':'reps_per_side'):'total'))&&(w.targetDurationSec?a.actualDurationSec>0:a.actualReps>0))}))).filter(x=>x.logs.length);
}
export function applyProgression(w,ex,g,c){
 const observed=progressRows(ex,g,c);if(!observed.length)return w;
 const normal=observed.filter(x=>x.s.dailyCheckIn?.energy!=='low'&&x.s.feedback?.difficulty!=='too_hard');
 const rows=normal.length?normal:observed;
 const {s,logs}=rows[0],recent=rows.slice(0,3),last=logs.at(-1),tired=observed[0].s.feedback?.difficulty==='too_hard'||c.energy==='low'||c.painToday||c.soreness&&c.soreness!=='none';
 const amount=a=>w.targetDurationSec?a.actualDurationSec/(ex.perSide?2:1):a.actualReps;
 const achieved=Math.min(...logs.map(amount));if(!Number.isFinite(achieved)||achieved<=0)return w;
 const baseSets=Math.max(1,logs.length),stable=recent.length>=2&&recent.slice(0,2).every(x=>x.logs.length>=2&&!interruptionHeavy(x.s)&&(x.s.feedback?.seaChange??'same')==='same'&&x.s.feedback?.difficulty!=='too_hard'&&x.logs.every(l=>last.actualWeightKg==null||l.actualWeightKg===last.actualWeightKg)&&Math.min(...x.logs.map(amount))>=achieved&&x.logs.every(l=>!l.timing?.interrupted));
 const ready=!tired&&!interruptionHeavy(s)&&(s.feedback?.seaChange??'same')==='same'&&s.feedback?.difficulty!=='too_hard',easy=s.feedback?.difficulty==='too_easy';
 let target=achieved,reason='Repeat your recorded working level';
 if(ready&&(easy||stable)){const step=w.targetDurationSec?5:state.profile.fitnessLevel==='advanced'&&easy?2:1;target+=step;reason='Progress from your recorded working level';}
 if(tired){target=Math.max(w.targetDurationSec?10:3,Math.floor(achieved*.8));reason='Lighter session; your working level is retained';}
 if(w.targetReps){w.targetReps=Math.min(1000,Math.round(target));w.entryReps=w.targetReps;}else if(w.targetDurationSec)w.targetDurationSec=Math.min(3600,Math.round(target));

 // Progress known load only after repeated full work; never invent available increments.
 if(ready&&stable&&easy&&last.actualWeightKg>0&&ex.equipmentRequired.includes('fixed_dumbbells')){
  const next=g.dumbbellWeightsKg.filter(n=>n>last.actualWeightKg&&n<=last.actualWeightKg*1.15).sort((a,b)=>a-b)[0];
  if(next){w.suggestedWeightKg=w.entryWeightKg=next;w.suggestedWeightText=`${next} kg per dumbbell · next confirmed size`;w.targetReps=Math.max(4,achieved);w.entryReps=w.targetReps;reason='Next confirmed weight; keep your recorded reps';}
 }
 // Rest is exercise-specific and based on repeated observed intervals, not one shortcut.
 const rests=recent.flatMap(x=>(x.s.timing?.segments||[]).filter(t=>t.kind==='rest_sets'&&t.exerciseId===ex.id&&['completed','skipped'].includes(t.restEnd)).map(t=>(t.toMs-t.fromMs)/1000)).filter(n=>n>=20&&n<=180);
 if(!tired&&rests.length>=3){rests.sort((a,b)=>a-b);const mid=rests[Math.floor(rests.length/2)];if(rests.filter(n=>Math.abs(n-mid)<=10).length>=3)w.restBetweenSetsSec=Math.round(mid);}
 w.progression={model:'working-level-1',samples:recent.length,workingTarget:achieved,workingSets:baseSets,reason,priorSession:s.id};return w;
}
export function durationTrend(c,g){
 const rows=state.history.filter(s=>(s.finished||s.completed)&&['0.0.12','0.0.12.1','0.0.13'].includes(s.version)&&s.gymProfileSnapshot?.id===g.id&&s.dailyCheckIn?.zone===c.zone&&s.dailyCheckIn?.energy===c.energy&&s.profileSnapshot?.goal===state.profile.goal&&s.feedback?.pain==='no'&&!s.feedback?.interrupted&&s.elapsedSec>0&&s.initialPrediction?.totalSec>0&&Object.values(s.blocks).flat().every(w=>!w.skipped&&!w.replacedBy&&w.actualSets.length>=w.targetSets)).sort((a,b)=>(b.endedAt||0)-(a.endedAt||0)).slice(0,6);
 if(rows.length<5)return {factor:1,samples:rows.length};const ratios=rows.map(s=>s.elapsedSec/s.initialPrediction.totalSec).sort((a,b)=>a-b),mid=ratios[Math.floor(ratios.length/2)];
 if(ratios.every(n=>n>1.12)||ratios.every(n=>n<.88))return {factor:Math.max(.9,Math.min(1.1,1/mid)),samples:rows.length};return {factor:1,samples:rows.length};
}
