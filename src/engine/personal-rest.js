import { retainedPrescription } from './work-dose.js';
import { state } from '../core/model.js';
import { findExercise, replacementMeta } from '../exercises/index.js';
import { finalized, interruptionHeavy, median } from './history-utils.js';
// One vote per independent session. No inferred breathlessness or new questionnaire.
function personalRest(plan, ex, c) {
 if(c.painToday||c.restQuality==='poor')return null;
 const sessions=[],seen=new Set();
 const restZone=z=>['cabin','bridge'].includes(z)?'cabin_bridge':z;
 const transferable=ex.equipmentRequired.every(id=>['bodyweight','exercise_mat'].includes(id))&&c.seaState==='calm';
 for(const session of [...state.history].filter(finalized).sort((a,b)=>(b.endedAt||b.completedAt)-(a.endedAt||a.completedAt)).slice(0,40)){
  if(seen.has(session.id))continue;seen.add(session.id);
  if(session.dailyCheckIn?.restQuality==='poor'||session.feedback?.difficulty==='too_hard'||session.gymProfileSnapshot?.id!==state.activeGymId||(restZone(session.dailyCheckIn?.zone)!==restZone(c.zone)&&!(transferable&&session.dailyCheckIn?.zone!=='pool'&&c.zone!=='pool'))||session.dailyCheckIn?.seaState!==c.seaState||session.dailyCheckIn?.energy!==c.energy||session.feedback?.pain==='yes'||session.feedback?.interrupted||session.feedback?.seaChange&&session.feedback.seaChange!=='same'||interruptionHeavy(session)||Date.now()-(session.endedAt||session.completedAt)>90*86400000)continue;
  const works=Object.values(session.blocks||{}).flat().filter(w=>{const source=findExercise(w.exerciseId);return source&&replacementMeta(source).variant===replacementMeta(ex).variant&&source.equipmentRequired.slice().sort().join()===ex.equipmentRequired.slice().sort().join()&&!!w.targetDurationSec===!!plan.targetDurationSec&&Math.abs((w.targetReps||w.targetDurationSec)-(plan.targetReps||plan.targetDurationSec))<=Math.max(2,(plan.targetReps||plan.targetDurationSec)*.25)&&w.actualSets?.some(l=>l.completed&&!l.skipped)&&((median(w.actualSets.filter(l=>l.completed&&!l.skipped).map(l=>l.actualWeightKg??0))??w.suggestedWeightKg??0)===(plan.entryWeightKg??plan.suggestedWeightKg??0));});
  if(!works.length)continue;
  if(ex.id==='deck_stairs'&&(works.some(w=>!retainedPrescription(w))||
    session.blocks.main.some(w=>w.targetReps&&w.actualSets.some(a=>a.skipped||a.actualReps<w.targetReps))))continue;
  const groups=new Map();
  for(const seg of session.timing?.segments||[]){
   if(seg.kind!=='rest_sets'||!seg.restId||seg.precision!=='measured'||!works.some(w=>w.exerciseId===seg.exerciseId&&(!seg.instanceId||seg.instanceId===w.instanceId))||!(seg.toMs>=seg.fromMs))continue;
   const item=groups.get(seg.restId)||{ms:0,base:seg.baseRestSec,end:false};
   item.ms+=seg.toMs-seg.fromMs;item.end||=['completed','skipped'].includes(seg.restEnd);groups.set(seg.restId,item);
  }
  const retainedWork=works.every(w=>!w.returnDose&&retainedPrescription({...w,perSide:w.perSide??findExercise(w.exerciseId)?.perSide}));
  const values=[...groups.values()].filter(x=>x.end&&x.base>0&&x.ms/1000>=20&&x.ms/1000<=240&&(x.ms/1000>=x.base||retainedWork)&&x.ms/1000>=x.base*.25&&x.ms/1000<=x.base*3).map(x=>x.ms/1000);
  if(values.length){sessions.push({id:session.id,seconds:median(values)});if(sessions.length===6)break;}
 }
 const center=median(sessions.map(x=>x.seconds));
 if(sessions.length<3||!center)return null;
 const clean=sessions.filter(x=>Math.abs(x.seconds-center)<=Math.max(10,center*.25));
 if(clean.length<3)return null;
 const typical=median(clean.map(x=>x.seconds)),base=plan.baseRestBetweenSetsSec??plan.restBetweenSetsSec;
 const factor=clean.length>=6?.75:.5;
 const stairs=ex.id==='deck_stairs'&&typical<base&&c.energy!=='low'&&c.restQuality!=='poor'&&c.restQuality!=='interrupted';
 const seconds=stairs?Math.min(base,Math.max(30,base-5*Math.min(3,clean.length-2),Math.ceil(typical/5)*5)):Math.round(Math.max(20,base*.8,Math.min(240,base*(1-factor)+typical*factor)));
 return {model:'personal-rest-2',seconds,typicalSeconds:typical,samples:clean.length,sessionIds:clean.map(x=>x.id),baseline:base};
}
function retainPersonalRest(plan){
 const learning=plan.restLearning;if(!learning)return plan;
 plan.restBetweenSetsSec=learning.seconds;
 plan.restBetweenExercisesSec=Math.max(plan.restBetweenExercisesSec,plan.restBetweenSetsSec+15);
 return plan;
}
export { personalRest, retainPersonalRest };
