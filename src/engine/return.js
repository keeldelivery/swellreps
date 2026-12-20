import { state } from '../core/index.js';
import { finalized, hasLearningWork } from './history-utils.js';
import { retainedPrescription } from './work-dose.js';
import { findExercise, replacementMeta } from '../exercises/index.js';
const RETURN_DAY = 86400000;
const returnRows = s => Object.entries(s.blocks || {}).filter(([kind]) => ['main', 'core'].includes(kind)).flatMap(([, rows]) => rows);
// Product defaults. Evidence is recomputed from logs, not a hidden phase counter.
export function returnAssessment(history = state.history, now = Date.now(), pattern = null, gymId = null) {
  const matches = w => !pattern || replacementMeta(findExercise(w.exerciseId)).pattern === pattern;
  const rows = history.filter(s => finalized(s) && hasLearningWork(s) && (!gymId || s.gymProfileSnapshot?.id === gymId) && returnRows(s).some(w => matches(w) && w.actualSets?.some(a => a.completed && !a.skipped))).filter(s => (s.endedAt || s.completedAt) <= now).sort((a, b) => (b.endedAt || b.completedAt) - (a.endedAt || a.completedAt));
  if (!rows.length) return null;
  const latest = rows[0],
    prior = pattern ? returnRows(latest).find(w => matches(w) && w.returnDose)?.returnDose : latest.returnContext;
  let anchor = latest.endedAt || latest.completedAt,
    gapDays = (now - anchor) / RETURN_DAY,
    stage = 0;
  if (prior?.model === 'return-1' && gapDays < 14) {
    anchor = prior.anchor;
    gapDays = prior.gapDays;
    const returned = new Map();
    for (const session of rows) {
      const plans = returnRows(session).filter(w => matches(w) && (pattern ? w.returnDose?.anchor : session.returnContext?.anchor) === anchor);
      if (plans.length && session.feedback?.difficulty !== 'too_hard' && session.feedback?.pain !== 'yes' && !session.feedback?.interrupted && plans.every(retainedPrescription)) returned.set(session.id, session);
    }
    stage = returned.size;
    if (stage >= 3) return null;
  }
  if (gapDays < 14) return null;
  // An established infrequent rhythm does not imply a new return each time.
  const dates = rows.filter(s => !s.returnContext).slice(0, 5).map(s => s.endedAt || s.completedAt),
    intervals = dates.slice(0, -1).map((d, i) => (d - dates[i + 1]) / RETURN_DAY).sort((a, b) => a - b);
  const usual = intervals.length >= 3 ? intervals[Math.floor(intervals.length / 2)] : 0;
  if (stage === 0 && usual >= 10 && gapDays <= usual * 1.5 && gapDays < 28) return null;
  const base = gapDays >= 90 ? .7 : gapDays >= 28 ? .85 : 1;
  return {
    model: 'return-1',
    anchor,
    gapDays: Math.floor(gapDays),
    stage,
    factor: Math.min(1, base + stage * (1 - base) / 2),
    mode: gapDays >= 90 ? 'recalibrate' : gapDays >= 28 ? 'rebuild' : 'repeat',
    noNewRecord: true,
    pattern
  };
}
export function applyReturnDose(plan, context, restoreWeight = true) {
  if (!context || !plan.progression?.workingTarget || plan.doseMode === 'warmup_continuous' || plan.origin === 'manual_addition') return plan;
  const capability = plan.progression.workingTarget;
  if (plan.targetReps) plan.targetReps = Math.min(plan.targetReps, Math.max(1, Math.floor(capability * context.factor)));
  if (plan.targetDurationSec) plan.targetDurationSec = Math.min(plan.targetDurationSec, Math.max(5, Math.floor(capability * context.factor / 5) * 5));
  if (plan.progression.workingWeightKg != null) {
    const weight = plan.progression.workingWeightKg;
    plan.entryWeightKg = plan.suggestedWeightKg = restoreWeight ? weight : Math.min(plan.suggestedWeightKg ?? Infinity, weight);
  }
  const referenceSets = plan.progression.workingSets;
  if (referenceSets) plan.targetSets = Math.min(plan.targetSets, referenceSets);
  plan.returnDose = {
    ...context,
    capability,
    workingWeightKg: plan.progression.workingWeightKg ?? null
  };
  return plan;
}
