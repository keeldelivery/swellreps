import { findExercise, replacementMeta } from '../exercises/index.js';
import { finalized, hasLearningWork } from './history-utils.js';
// Dose units are a selection heuristic, not effective sets or measured fatigue.
export function rollingWorkload(history, now = Date.now(), gymId = null) {
  const windows = {
    7: {
      patterns: {},
      sessions: 0,
      cardioMinutes: 0, warmupMinutes:0, conditioningMinutes:0
    },
    14: {
      patterns: {},
      sessions: 0,
      cardioMinutes: 0, warmupMinutes:0, conditioningMinutes:0
    }
  };
  // 28 days is descriptive context only; selection still uses the existing 7/14-day windows.
  windows[28]={patterns:{},sessions:0,cardioMinutes:0,warmupMinutes:0,conditioningMinutes:0};
  const seen = new Set();
  for (const session of history) {
    const age = (now - (session.endedAt || session.completedAt)) / 86400000;
    if (seen.has(session.id) || !finalized(session) || !hasLearningWork(session) || age < 0 || age > 28 || gymId && session.gymProfileSnapshot?.id !== gymId) continue;
    seen.add(session.id);
    for (const days of [7, 14, 28]) {
      if (age > days) continue;
      const window = windows[days];
      window.sessions++;
      for (const [block, plans] of Object.entries(session.blocks || {})) for (const plan of plans) {
        const ex = findExercise(plan.exerciseId);
        if (!ex) continue;
        const pattern = replacementMeta(ex).pattern;
        for (const log of plan.actualSets || []) {
          if (!log.completed || log.skipped) continue;
          const expected = plan.targetDurationSec ? plan.targetDurationSec * (plan.perSide ? 2 : 1) : plan.targetReps;
          const amount = plan.targetDurationSec ? log.actualDurationSec : log.actualReps;
          if (!(amount > 0 && expected > 0)) continue;
          const cardio = pattern === 'cardio' || plan.doseMode === 'warmup_continuous';
          if(log.actualDurationSec>0){if(block==='warmup')window.warmupMinutes+=log.actualDurationSec/60;if(pattern==='cardio'){window.cardioMinutes+=log.actualDurationSec/60;if(block!=='warmup')window.conditioningMinutes+=log.actualDurationSec/60;}}
          // Do not count rail intervals as strength sets on land.
          if(ex.aquatic&&pattern!=='cardio')continue;
          const dose = Math.min(1.5, amount / expected) * (cardio ? Math.min(1, amount / 180) : 1) * (block === 'warmup' ? .25 : block === 'cooldown' ? .15 : 1);
          window.patterns[pattern] = (window.patterns[pattern] || 0) + dose;
        }
      }
    }
  }
  return {
    model: 'rolling-dose-1',
    windows
  };
}
