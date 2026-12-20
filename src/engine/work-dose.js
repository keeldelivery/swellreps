// Canonical completion predicate; side holds store the combined duration.
export function completedDose(plan, log) {
  if (!log?.completed || log.skipped) return false;
  const weight=plan.originalPrescription?.suggestedWeightKg??plan.suggestedWeightKg??plan.entryWeightKg;
  if(weight>0&&!(log.actualWeightKg>=weight*.9))return false;
  if (plan.targetDurationSec) {
    const perSide = !!plan.perSide;
    if (perSide && (log.sidesCompleted !== 2 || log.countScope !== 'both_sides_total_seconds')) return false;
    return log.actualDurationSec >= (log.targetDurationSec ?? plan.targetDurationSec) * (perSide ? 2 : 1) * .9;
  }
  if (plan.perSide && log.countScope && log.countScope !== 'reps_per_side') return false;
  return log.actualReps >= (log.targetReps ?? plan.targetReps) * .9;
}
export function retainedPrescription(plan) {
  const logs = (plan.actualSets || []).filter(log => log.completed && !log.skipped);
  const sets = plan.originalPrescription?.targetSets ?? plan.targetSets ?? logs.length;
  return logs.length >= sets && !(plan.setChanges || []).some(x => x.action === 'manual_remove_set') && logs.every(log => completedDose(plan, log));
}
