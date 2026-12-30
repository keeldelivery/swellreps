import { rollingWorkload } from './workload.js';
import { state } from '../core/model.js';
import { replacementMeta, findExercise } from '../exercises/index.js';
import { muscleWeights, localFatigue } from './rules.js';
import { finalized, hasLearningWork } from './history-utils.js';
const ADAPTIVE_ROLES={push:['horizontal_push','vertical_push'],pull:['horizontal_pull','vertical_pull'],squat:['knee_dominant','knee_hold','step'],hinge:['hip_hinge','hip_extension'],core:['anti_extension','anti_rotation','lateral_stability','trunk_flexion','trunk_rotation'],arms:['elbow_flexion','elbow_extension','grip_hang'],cardio:['cardio']};
export function adaptiveRole(ex){if(!ex)return 'other';return Object.keys(ADAPTIVE_ROLES).find(k=>ADAPTIVE_ROLES[k].includes(replacementMeta(ex).pattern))||'other';}
export function adaptivePatterns(pool,c,recovery,goal,seed){
 const weekly=rollingWorkload(state.history);
 const roles=['push','pull','squat','hinge','core','arms'];if(c.zone==='deck'||goal==='weight_loss')roles.push('cardio');
 const past=state.history.filter(s=>finalized(s)&&hasLearningWork(s)&&Date.now()-(s.completedAt||s.endedAt)<=90*86400000).sort((a,b)=>(b.completedAt||b.endedAt||0)-(a.completedAt||a.endedAt||0)).slice(0,4);
 const burden=role=>{
  const choices=pool.filter(ex=>adaptiveRole(ex)===role);if(!choices.length)return Infinity;
  const local=Math.min(...choices.map(ex=>localFatigue(ex,recovery)));
  const covered=past.reduce((sum,s,i)=>sum+Object.values(s.blocks||{}).flat().filter(w=>adaptiveRole(findExercise(w.exerciseId))===role).reduce((n,w)=>n+w.actualSets.filter(a=>a.completed&&!a.skipped).length,0)/(i+1)*Math.pow(.5,Math.max(0,Date.now()-(s.completedAt||s.endedAt))/86400000/7),0);
  // Direct arm work gets a fair slot after several sessions without it; never a fixed sixth slot.
  const rolling=ADAPTIVE_ROLES[role].reduce((n,pattern)=>n+(weekly.windows[7].patterns[pattern]||0)*.5+(weekly.windows[14].patterns[pattern]||0)*.2,0);
  return local*3+covered*.3+rolling+(goal==='weight_loss'&&role==='cardio'?-2:goal==='strength'&&role==='cardio'?6:0);
 };
 const jitter=role=>{let n=seed;for(const ch of role)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return n/4294967296;};
 return roles.filter(r=>Number.isFinite(burden(r))).sort((a,b)=>burden(a)-burden(b)||jitter(a)-jitter(b));
}
export function coreSuitability(ex,profile,recovery){
 const difficulty=replacementMeta(ex).difficulty;
 if(profile.fitnessLevel==='beginner'||recovery.level==='high')return difficulty;
 const knee=/knee.*plank|plank.*knee/i.test(ex.name);
 return Math.abs(difficulty-3)*3+(knee?10:0)+localFatigue(ex,recovery)*3;
}
export function orderMainMovements(rows){
 const outside=w=>{const e=findExercise(w.exerciseId);return !/hang|machine/i.test(e.name)&&e.equipmentRequired.some(k=>['pull_up_bar','dip_bars','parallel_bars'].includes(k));};
 const out=rows.filter(outside),pending=rows.filter(w=>!outside(w));

 const region=w=>{const r=adaptiveRole(findExercise(w.exerciseId));return ['squat','hinge'].includes(r)?'lower':r;};
 while(pending.length){
  const prior=out.length?region(out.at(-1)):null,counts={};
  pending.forEach(w=>{const key=region(w);counts[key]=(counts[key]||0)+1;});
  const choices=pending.map((w,i)=>({i,region:region(w)})).filter(x=>x.region!==prior);
  const isolation=i=>/triceps|kickback/i.test(findExercise(pending[i].exerciseId).name)?1:0;
  choices.sort((a,b)=>isolation(a.i)-isolation(b.i)||counts[b.region]-counts[a.region]||a.i-b.i);
  out.push(pending.splice(choices[0]?.i??0,1)[0]);
 }
 return out;
}
// Equivalence is deliberately narrow: mechanics, supports and load units must match.
export function equivalentWorkingIds(ex){
 const families=[['ex_bw_squat','SG-0001'],['ex_glute_bridge','SG-0038'],['ex_plank','SG-0172']];
 const family=families.find(ids=>ids.includes(ex.id));
 return family||[ex.id];
}

// Recent local work changes today's volume, not the saved working capability.
export function applyRecentWorkDose(plan,ex,checkin){
 if(plan.recentWorkAdjustment||plan.doseMode==='warmup_continuous'||ex.aquatic)return plan;
 const primary=Object.entries(muscleWeights(ex)).filter(([,w])=>w>=.5).map(([m])=>m);
 const supported=e=>/plank|inchworm|mountain climber|push.up|burpee/i.test(e.name);
 let overlap=0;
 for(const session of state.history){
  const age=(Date.now()-(session.endedAt||session.completedAt||Date.parse(session.date)))/3600000;
  if(!finalized(session)||age<0||age>=72)continue;
  for(const prior of Object.values(session.blocks||{}).flat()){
   const other=findExercise(prior.exerciseId);if(!other||other.aquatic)continue;
   const weights=muscleWeights(other),direct=primary.some(m=>(weights[m]||0)>=.5);
   const shareSupport=supported(ex)&&supported(other);
   if(!direct&&!shareSupport)continue;
   const count=prior.actualSets.filter(a=>a.completed&&!a.skipped).length;
   overlap+=count*(direct?Math.max(...primary.map(m=>weights[m]||0)):.4)*Math.pow(.5,age/24)*Math.min(1,(72-age)/24);
  }
 }
 if(overlap>=2){
  if(plan.targetSets>=3)plan.targetSets=Math.max(2,plan.targetSets-(overlap>=6?2:1));
  const blend=Math.min(1,(overlap-2)/4);
  plan.restBetweenSetsSec=Math.round(plan.restBetweenSetsSec+(Math.max(plan.restBetweenSetsSec,90)-plan.restBetweenSetsSec)*blend);
  plan.recentWorkAdjustment={model:'local-overlap-1',overlap,workingSets:plan.progression?.workingSets??null};
 }
 return plan;
}
