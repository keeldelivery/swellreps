// Pure shared history predicates. No imports from the engine orchestration module.
export function median(values) {
 const a=values.filter(Number.isFinite).sort((a,b)=>a-b);
 return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2:null;
}
export function finalized(s) {
 const at=s.completedAt??s.endedAt;
 return (s.finished===true||s.completed===true)&&Number.isFinite(at)&&at>=s.startedAt&&at<=Date.now()+60000&&Number.isFinite(s.elapsedSec)&&s.elapsedSec>0&&s.elapsedSec<=86400;
}
export function interruptionHeavy(s) {
 return s.timing?.detailsLimited===true||s.feedback?.interrupted===true||!!s.timing&&(s.timing.segments||[]).filter(x=>x.kind==='waiting'&&['interruption','background'].includes(x.context)).reduce((n,x)=>n+x.toMs-x.fromMs,0)/1000>Math.max(180,s.elapsedSec*.25);
}
export function hasLearningWork(s) {
 return Object.values(s.blocks||{}).flat().some(w=>(w.actualSets||[]).some(a=>a.completed&&!a.skipped&&(w.targetDurationSec?a.actualDurationSec>=Math.min(10,w.targetDurationSec*.5):a.actualReps>0)));
}
