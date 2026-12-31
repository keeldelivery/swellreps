import { continuousCardio } from './cardio.js';
import { state, uid } from '../core/model.js';
import { flatSequence, exerciseForPlan } from './model.js';
import { actualTimeInputValue } from './time-input.js';
import { EXTRA_FIELDS } from '../exercises/index.js';

function sessionSeconds(s = state.session) {
  return ((s?.clock?.elapsedMs || 0) + (s?.clock?.runningSince != null ? Date.now() - s.clock.runningSince : 0)) / 1000;
}
function pauseClock() {
  const c = state.session?.clock;
  if (c?.runningSince != null) {
    c.elapsedMs += Math.max(0, Date.now() - c.runningSince);
    c.runningSince = null;
  }
}
function activeTimerInfo(s = state.session) {
  const a = s?.activeTimer;
  if (!a) return null;
  const item = flatSequence(s)[a.exerciseIndex];
  return item ? {
    ...a,
    ...item,
    draft: rowDraft(item.we, a.setNumber),
    timer: rowDraft(item.we, a.setNumber).timer
  } : null;
}
function remaining(t) {
  return Math.max(0, t.running ? t.deadline - Date.now() : t.remainingMs);
}
function updateTimerDraft(info) {
  if(!info?.timer)return;
  const t=info.timer,d=info.draft;
  if(t.continuous&&t.reportedSideDurationsSec?.length){
   const prior=(t.sideDurationsMs||[]).reduce((a,b)=>a+b,0)/1000;
   const actual=t.reportedSideDurationsSec.reduce((a,b)=>a+b,0)+(t.reportedSideSec??Math.max(0,Math.floor(timerElapsed(t)/1000)-prior));
   d.seconds=String(actual);d.timeText=actualTimeInputValue(actual);d.actualTimeEdited=true;d.timeEditScope='current_side';
  }else if(!d.actualTimeEdited)d.seconds=String(Math.floor(timerElapsed(t)/1000));
}
let TIMING_KINDS;
function _initializeSessions55() {
  TIMING_KINDS = ['work', 'rest_sets', 'rest_exercises', 'preparation', 'waiting'];
}
function elapsedMsAt(s, wall = Date.now()) {
  return Math.max(0, (s.clock?.elapsedMs || 0) + (s.clock?.runningSince != null ? Math.max(0, wall - s.clock.runningSince) : 0));
}
function initTiming(s) {
  if (!s || s.finished || s.endedAt || s.timing) return;
  const at = elapsedMsAt(s);
  s.timing = {
    version: 1,
    contextModel:'ui-context-1',
    startedElapsedMs: at,
    segments: [],
    current: {
      kind: 'waiting',
      fromMs: at,
      context: 'unclassified'
    },
    pausedWallMs: 0
  };
  if (s.rest) s.rest.measurement = {
    id: uid(),
    kind: s.rest.nextIndex != null ? 'rest_exercises' : 'rest_sets',
    baseRestSec: s.rest.total,
    plannedRestSec: s.rest.total,
    precision: 'partial'
  };
  syncTiming(s);
}
function trackPhase(s, kind, meta = {}, at = elapsedMsAt(s), end = {}) {
  if (!s?.timing || s.finished) return;
  const t = s.timing,
    cur = t.current;
  at = Math.max(cur?.fromMs ?? t.startedElapsedMs, at);
  // Keep the existing evidence intact; reserve the final slot for an explicitly
  // unclassified tail once the detailed timeline budget is exhausted.
  if(t.detailsLimited||t.segments.length>=14998){
    if(!t.detailsLimited){
      if(cur&&at>cur.fromMs)t.segments.push({...cur,toMs:at,...end});
      t.detailsLimited=true;t.current={kind:'waiting',fromMs:at,context:'timing_budget_exceeded',precision:'partial'};
    }
    if(!kind){if(t.current&&at>t.current.fromMs)t.segments.push({...t.current,toMs:at});t.current=null;}
    return;
  }

  if (cur) {
    if (at > cur.fromMs) t.segments.push({
      ...cur,
      toMs: at,
      ...end
    });else if (end.restEnd) {
      const previous = t.segments.at(-1);
      if (previous && cur.restId && previous.restId === cur.restId) previous.restEnd = end.restEnd;
    }
  }
  t.current = kind ? {
    kind,
    fromMs: at,
    ...meta
  } : null;
}
function setTimingMeta(info) {
  return {
    instanceId: info.we.instanceId,
    exerciseId: info.ex.id,
    block: info.block,
    setNumber: info.setNumber,
    attemptId: info.timer?.attemptId,
    precision: info.timer?.measuredFromStart ? 'measured' : 'partial'
  };
}
function phaseEqual(a, b) {
  return a && a.kind === b.kind && a.instanceId === b.instanceId && a.setNumber === b.setNumber && a.attemptId === b.attemptId && a.restId === b.restId && a.context === b.context;
}
function syncTiming(s = state.session) {
  if (!s?.timing || s.endedAt) return;
  let next = {
    kind: 'waiting',
    context: 'unclassified'
  };
  const info = activeTimerInfo(s),
    r = s.rest;
  const run=s.poolRun,step=run?.steps[run.at];
  if(step){
    const prev=run.steps[run.at-1],after=run.steps[run.at+1];
    const row=step.kind==='work'?step:prev;
    const we=row&&flatSequence(s)[row.i]?.we;
    next=run.uncertain?{kind:'waiting',context:'timer_unverified'}:
      step.kind==='prep'?{kind:'preparation',context:'pool'}:
      {kind:step.kind==='work'?'work':prev?.i===after?.i?'rest_sets':'rest_exercises',
       instanceId:we?.instanceId,exerciseId:we?.exerciseId,setNumber:row?.n,context:'pool',precision:'measured'};
  }else if (state.replacementDialog||state.addDialog) next.context = 'library_search';else if (r?.measurement) next = {
    kind: r.measurement.kind,
    ...r.measurement,
    restId: r.measurement.id
  };else if (info?.timer?.running && info.timer.interrupted && !info.timer.countUp) next = {
    kind: 'waiting',
    context: 'timer_unverified'
  };else if (info?.timer?.running && ['prepare', 'work'].includes(info.timer.stage)) next = {
    kind: info.timer.stage === 'prepare' ? 'preparation' : 'work',
    ...setTimingMeta(info)
  };
  if(next.kind==='waiting'&&['unclassified','library_search'].includes(next.context)){
    s.timing.contextModel='ui-context-1';
    if(typeof document!=='undefined'&&document.hidden)next.context='background';
    else if(state.addDialog||state.replacementDialog)next.context='library_search';
    else if(state.route==='exerciseDetail'||(typeof document!=='undefined'&&document.querySelector?.('details.exercise-info[open]')))next.context='instruction';
    else if(state.route==='player'&&state.playerView!=='plan')next.context='exercise_screen';
    const current=flatSequence(s)[s.playerIndex||0];if(current){next.instanceId=current.we.instanceId;next.exerciseId=current.ex.id;}
    next.precision='measured';
  }
  if (!phaseEqual(s.timing.current, next)) trackPhase(s, next.kind, next);
}
function measuredTotals(s) {
  const totals = Object.fromEntries(TIMING_KINDS.map(k => [k, 0]));
  if (!s.timing) return {
    totals,
    unobserved: Math.round(s.elapsedSec ?? sessionSeconds(s)),
    paused: null
  };
  const segments = [...s.timing.segments, ...(s.timing.current ? [{
    ...s.timing.current,
    toMs: elapsedMsAt(s)
  }] : [])];
  for (const x of segments) totals[x.kind] += (x.toMs - x.fromMs) / 1000;
  return {
    totals,
    unobserved: s.timing.startedElapsedMs / 1000,
    paused: s.timing.pausedWallMs / 1000
  };
}
function recordTime(raw) {
  return Number(raw.updatedAt) || Date.parse(raw.exportedAt) || Math.max(0, raw.data?.session?.updatedAt || 0, ...(raw.data?.history || []).map(s => s.completedAt || s.endedAt || 0));
}
function sessionLifecycle(s) {
  if (!s) return 'none';
  if (s.finished) return 'finalized';
  if (s.endedAt) return 'ended · awaiting Save';
  return s.clock?.runningSince == null ? 'paused' : 'active';
}
function timerElapsed(t) {
  if (!t) return 0;
  if(t.countUp)return Math.max(0,t.completedMs+(t.running&&t.startedWallAt!=null?Date.now()-t.startedWallAt:0));
  if (t.continuous) return Math.max(0, t.completedMs + (t.stage === 'work' ? t.segmentMs - remaining(t) + (t.overrunMs || 0) + (t.overrunSince != null && t.running ? Math.max(0, Date.now() - t.overrunSince) : 0) : 0));
  return Math.max(0, Math.min(t.totalMs, t.completedMs + (t.stage === 'work' ? t.segmentMs - remaining(t) : 0)));
}
function pauseWork() {
  const a = activeTimerInfo();
  if (a?.timer?.running) {
    const t = a.timer;
    if(t.countUp){t.completedMs=timerElapsed(t);t.startedWallAt=null;}
    t.remainingMs = remaining(t);
    if (t.overrunSince != null) {
      t.overrunMs = (t.overrunMs || 0) + Math.max(0, Date.now() - t.overrunSince);
      t.overrunSince = null;
    }
    t.running = false;
    updateTimerDraft(a);
    trackPhase(state.session, 'waiting', {
      context: 'unclassified'
    });
  }
}
function rowDraft(we, n) {
  we.drafts ||= {};
  if (!we.drafts[n]) {
    const logged = we.actualSets.find(x => x.setNumber === n),
      previous = we.actualSets.filter(x => x.setNumber < n).at(-1);
    const seed = logged || previous;
    we.drafts[n] = {
      reps: String(seed?.actualReps ?? we.targetReps ?? we.entryReps ?? ''),
      weight: seed?.actualWeightKg != null ? String(seed.actualWeightKg) : we.entryWeightKg != null ? String(we.entryWeightKg) : we.suggestedWeightKg != null ? String(we.suggestedWeightKg) : '',
      seconds: logged?.actualDurationSec != null ? String(logged.actualDurationSec) : we.targetDurationSec ? String(we.targetDurationSec*(exerciseForPlan(we)?.perSide?2:1)) : '',
      extras: {
        ...(we.lastResult?.extras || {}),
        ...(previous ? Object.fromEntries((EXTRA_FIELDS[we.exerciseId] || []).filter(f => previous[f.key] != null).map(f => [f.key, String(previous[f.key])])) : {})
      },
      edited: {}
    };
  }
  return we.drafts[n];
}
function upgradeActiveTimers() {
  (function () {
    const s = state.session;
    if (!s || s.endedAt) return;
    const info = activeTimerInfo(s),
      t = info?.timer;
    if (t?.running && !t.countUp && (!t.lastObservedAt || Date.now() - t.lastObservedAt > 15000)) {
      t.interrupted = true;
      trackPhase(s, 'waiting', {
        context: 'timer_unverified'
      }, elapsedMsAt(s, t.lastObservedAt || s.clock.runningSince || Date.now()));
    }
    if (t && info.we.targetDurationSec && t.stage !== 'ready') {
      t.continuous = true;
      t.overrunMs ||= 0;
      t.overrunSince ??= null;
      t.sideDurationsMs ||= [];
      t.milestoneReached ??= false;
    }
  })();
  const s = state.session;
  if (!s || s.endedAt) return;
  for (const {
    we
  } of flatSequence(s)) {
    if (!we.targetDurationSec) continue;
    for (const [n, d] of Object.entries(we.drafts || {})) {
      if (we.actualSets.some(l => l.setNumber === +n) || !d.timer?.continuous) continue;
      const t = d.timer;
      if ((t.milestoneReached || t.overrunMs > 0 || t.overrunSince != null) && !(t.stage === 'ready' && t.overrunMs === 0 && t.overrunSince == null && t.segmentMs === 0)) {
        const observed = Math.max(Number(d.seconds) || 0, Math.floor(timerElapsed(t) / 1000));
        d.legacyObservedDurationSec = observed;
        s.notice = 'Timer stopped. Confirm the recorded Actual Time before logging.';
        t.running = false;
        t.stage = 'ready';
        t.completedMs = Math.min(observed * 1000, 86400000);
        t.segmentMs = 0;
        t.remainingMs = 0;
        t.overrunSince = null;
        t.overrunMs = 0;
        d.seconds = String(observed);
        if (s.activeTimer?.setNumber === +n && flatSequence(s)[s.activeTimer.exerciseIndex]?.we === we) s.activeTimer = null;
      }
    }
  }
}

export { sessionSeconds, pauseClock, activeTimerInfo, remaining, updateTimerDraft, TIMING_KINDS, _initializeSessions55, elapsedMsAt, initTiming, trackPhase, setTimingMeta, phaseEqual, syncTiming, measuredTotals, recordTime, sessionLifecycle, timerElapsed, pauseWork, rowDraft, upgradeActiveTimers };

// Command evidence is distinct from muscular work and from the saved set result.
function recordTimerEvent(s,action,meta={}){
 if(!s?.timing||s.finished)return;
 const events=s.timing.events ||= [];
 const exercise=meta.instanceId?flatSequence(s).find(x=>x.we.instanceId===meta.instanceId)?.ex:null;
 if(events.length>=100000){s.timing.omittedEvents=(s.timing.omittedEvents||0)+1;return;}
 events.push({sequence:events.length+1,action,elapsedMs:elapsedMsAt(s),...(exercise?{exerciseId:exercise.id}:{}),...meta});
}
function archiveTimerAttempt(s,we,n,t,reason){
 if(!t)return;
 const attemptId=t.attemptId||uid();t.attemptId=attemptId;
 const attempts=we.timerAttempts ||= [];
 if(attempts.length>=10000){we.omittedTimerAttempts=(we.omittedTimerAttempts||0)+1;return;}
 if(!attempts.some(a=>a.attemptId===attemptId))attempts.push({attemptId,setNumber:n,reason,elapsedMs:elapsedMsAt(s),
  measuredSec:Math.floor(timerElapsed(t)/1000),interrupted:!!t.interrupted});
}
export { recordTimerEvent, archiveTimerAttempt };
