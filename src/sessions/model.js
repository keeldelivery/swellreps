import { findExercise } from '../exercises/index.js';

function flatSequence(s) {
  return s ? ['warmup', 'main', 'core', 'cooldown'].flatMap(block => (s.blocks?.[block] || []).map(we => ({
    block,
    we,
    ex: exerciseForPlan(we)
  }))) : [];
}
function exerciseForPlan(we) {
  const ex=findExercise(we.exerciseId);
  return ex ? {...ex,continuousWarmup:we.doseMode==='warmup_continuous',perSide:we.perSide ?? ex.legacyPerSide ?? ex.perSide,defaultDurationSec:we.doseMode==='dynamic_timed'?we.targetDurationSec:ex.defaultDurationSec} : ex;
}
function statusOf(we) {
  if (we.replacedBy) return 'replaced';
  if (we.skipped) return 'skipped';
  let n = we.actualSets.length;
  const partialSide = !!we.targetDurationSec && exerciseForPlan(we)?.perSide && we.actualSets.some(l => l.sidesCompleted === 1);
  return n >= we.targetSets ? partialSide ? 'partial' : 'completed' : n ? 'partial' : 'pending';
}
function currentSet(we) {
  if (we.replacedBy) return null;
  if (we.selectedSet && !we.actualSets.some(x => x.setNumber === we.selectedSet)) return we.selectedSet;
  return Array.from({
    length: we.targetSets
  }, (_, i) => i + 1).find(n => !we.actualSets.some(x => x.setNumber === n)) || null;
}

export { flatSequence, exerciseForPlan, statusOf, currentSet };
