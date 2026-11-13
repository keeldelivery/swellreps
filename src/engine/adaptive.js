import { state } from '../core/index.js';
import { replacementMeta, findExercise } from '../exercises/index.js';
import { finalized, muscleWeights, localFatigue, coreFamily } from './index.js';
const ADAPTIVE_ROLES={push:['horizontal_push','vertical_push'],pull:['horizontal_pull','vertical_pull'],squat:['knee_dominant','knee_hold','step'],hinge:['hip_hinge','hip_extension'],core:['anti_extension','anti_rotation','lateral_stability','trunk_flexion','trunk_rotation'],arms:['elbow_flexion','elbow_extension'],cardio:['cardio']};
export function adaptiveRole(ex){if(!ex)return 'other';return Object.keys(ADAPTIVE_ROLES).find(k=>ADAPTIVE_ROLES[k].includes(replacementMeta(ex).pattern))||'other';}
export function adaptivePatterns(pool,c,recovery,goal,seed){
 const roles=['push','pull','squat','hinge','core','arms'];if(c.zone==='deck'||goal==='weight_loss')roles.push('cardio');
 const past=state.history.filter(finalized).sort((a,b)=>(b.completedAt||b.endedAt||0)-(a.completedAt||a.endedAt||0)).slice(0,4);
 const burden=role=>{
  const choices=pool.filter(ex=>adaptiveRole(ex)===role);if(!choices.length)return Infinity;
  const local=Math.min(...choices.map(ex=>localFatigue(ex,recovery)));
  const covered=past.reduce((sum,s,i)=>sum+Object.values(s.blocks||{}).flat().filter(w=>adaptiveRole(findExercise(w.exerciseId))===role).reduce((n,w)=>n+w.actualSets.filter(a=>a.completed&&!a.skipped).length,0)/(i+1),0);
  // Direct arm work gets a fair slot after several sessions without it; never a fixed sixth slot.
  return local*3+covered*.8+(goal==='weight_loss'&&role==='cardio'?-2:goal==='strength'&&role==='cardio'?6:0);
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
 const pending=[...rows],out=[];
 const region=w=>{const r=adaptiveRole(findExercise(w.exerciseId));return ['squat','hinge'].includes(r)?'lower':r;};
 while(pending.length){
  const prior=out.length?region(out.at(-1)):null,counts={};
  pending.forEach(w=>{const key=region(w);counts[key]=(counts[key]||0)+1;});
  const choices=pending.map((w,i)=>({i,region:region(w)})).filter(x=>x.region!==prior);
  choices.sort((a,b)=>counts[b.region]-counts[a.region]||a.i-b.i);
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
