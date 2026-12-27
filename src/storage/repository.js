import { expandStoredHead, commitDurableSnapshot, initializeDurableStorage, durableStorageInfo, eraseWorkoutDatabase, migrateDurableStorage } from './database.js';
import { state, uid, normalizeGym, migrateMetricDrafts, STANDARD_SHIP_GYM, DEFAULT_PROFILE } from '../core/model.js';
import { pauseWork, remaining, pauseClock, upgradeActiveTimers, initTiming, recordTime, sessionLifecycle } from '../sessions/timing.js';
import { validateImport, copyBackupJSON } from './validation.js';
import { flatSequence } from '../sessions/model.js';
import { requestRender } from '../ui/refresh.js';
import { translateText } from '../core/i18n.js';
import { normalizeSession } from '../sessions/records.js';
import { clearWorkoutUndo } from './undo-state.js';

let STORE_KEYS;
function _initializeStorage0() {
  STORE_KEYS = {
    profile: 'seagym_userProfile',
    gymProfiles: 'seagym_gymProfiles',
    activeGym: 'seagym_activeGymProfileId',
    history: 'seagym_history',
    session: 'seagym_activeSession'
  };
}
let SNAPSHOT_KEY;
function _initializeStorage1() {
  SNAPSHOT_KEY = 'seagym_v011_snapshot';
}
function load(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    return (key === 'seagym_current_snapshot' ? expandStoredHead(raw) : raw) ?? fallback;
  } catch {
    return fallback;
  }
}
let storageError;
function _initializeStorage31() {
  storageError = '';
}
let retainedEnvelope;
let retainedData;
function _initializeStorage32() {
  retainedEnvelope = {};
  retainedData = {};
}
let ownSnapshot;
let legacySnapshot;
let oldSnapshot;
let migratingLegacy;
function _initializeStorage33() {
  ownSnapshot = null;
  legacySnapshot = null;
  oldSnapshot = null;
  migratingLegacy = false;
}
function backupGroup(raw) {
  return [raw?.backupGroupId,raw?.lineageId].find(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,200}$/.test(id));
}
function snapshot() {
  return {
    ...retainedEnvelope,
    schemaVersion: 4,
    backupGroupId: backupGroup(retainedEnvelope) || dataLineage,
    lineageId: dataLineage,
    revision: dataRevision,
    updatedAt: dataUpdatedAt,
    writerId: TAB_ID,
    app: 'SeaGym',
    appVersion: '__APP_VERSION__', buildId: '__BUILD_ID__',
    exportedAt: new Date().toISOString(),
    data: {
      ...retainedData,
      profile: state.profile,
      gymProfiles: state.gymProfiles,
      activeGymId: state.activeGymId,
      history: state.history,
      session: state.session,
      checkinDraft: state.checkinDraft
    }
  };
}
function persistAll() {
  return writeSnapshot();
}
function save() {
  persistAll();
}
function applyPersistentData(data) {
  for (const key of ['profile', 'gymProfiles', 'activeGymId', 'history', 'session', 'checkinDraft']) if (Object.hasOwn(data, key)) state[key] = data[key];
}
let CURRENT_KEY;
function _initializeStorage66() {
  CURRENT_KEY = 'seagym_current_snapshot';
}
let SNAPSHOT_KEYS;
function _initializeStorage67() {
  SNAPSHOT_KEYS = [CURRENT_KEY, SNAPSHOT_KEY, 'seagym_v0107_fix1_snapshot', 'seagym_v0107_snapshot', 'seagym_v0106_snapshot', 'seagym_v0105_snapshot', 'seagym_v0104_snapshot', 'seagym_v0103_snapshot', 'seagym_v0102_snapshot', 'seagym_v0101_snapshot', 'seagym_v010d_snapshot', 'seagym_v010c_snapshot', 'seagym_v010_snapshot', 'seagym_v009_snapshot', 'seagym_v0105_journal_a', 'seagym_v0105_journal_b'];
}
let TAB_ID;
function _initializeStorage68() {
  TAB_ID = uid();
}
let dataLineage;
let dataRevision;
let dataUpdatedAt;
let storageConflict;
let unreadableHead = false;
function needsRecovery() { return unreadableHead; }
let recovering;
let recoveryChoices;
let headStamp;
const resetKey = 'seagym_reset_epoch';
let resetEpoch, resetting = false;
function staleReset() {
  return resetting || resetEpoch?.startsWith('pending:') || localStorage.getItem(resetKey) !== resetEpoch;
}
function savedManifest(text) { headStamp = text; }
function _initializeStorage69() {
  dataLineage = uid();
  dataRevision = 0;
  dataUpdatedAt = 0;
  storageConflict = false;
  recovering = false;
  recoveryChoices = [];
  headStamp = null;
}
function storageKeys() {
  let current = null;
  try { current = JSON.parse(localStorage.getItem(CURRENT_KEY) || 'null'); } catch {}
  const keys = current?.storageFormat ? [CURRENT_KEY] : [...SNAPSHOT_KEYS];
  try {
    if (typeof localStorage.key === 'function') for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('seagym_branch_')) keys.push(key);
    }
  } catch {}
  return [...new Set(keys)];
}
function writeSnapshot() {
  if (unreadableHead) return false;
  if (recovering) return true;
  // Compare the stored manifest before resolving any IndexedDB references.
  let head;
  try {
    if (staleReset()) {
      storageConflict = true;
      storageError = 'Local reset in progress or completed. Reload this page before continuing.';
      return false;
    }
    const text = localStorage.getItem(CURRENT_KEY);
    head = JSON.parse(text);
    if (text !== headStamp) storageConflict = true;
  } catch {
    storageError = 'Cannot read saved data. Export JSON before reloading.';
    return false;
  }

  const at = Date.now();
  if (storageConflict && state.session) {
    pauseWork();
    const r = state.session.rest;
    if (r?.running) {
      r.remainingMs = remaining(r);
      r.running = false;
    }
    if (state.session.timing && state.session.clock.runningSince != null) state.session.timing.pauseStartedWallAt = at;
    pauseClock();
  }
  if (state.session && !state.session.finished) state.session.updatedAt = at;
  const nextRevision = Math.max(dataRevision, Number(head?.revision) || 0) + 1;
  dataUpdatedAt = at;
  const raw = snapshot();
  raw.revision = nextRevision;
  raw.updatedAt = at;
  raw.writerId = TAB_ID;
  raw.lineageId = dataLineage;
  raw.conflictBranch = storageConflict;
  try {
    validateImport(raw);
    if (storageConflict) {
      localStorage.setItem('seagym_branch_' + TAB_ID, JSON.stringify(raw));
      storageError = 'Another tab saved newer data. This tab is preserved separately. Export it or reload the current saved data before continuing.';
      return false;
    }
    commitDurableSnapshot(raw, {expectedHead: headStamp, onSaved: savedManifest});
    dataRevision = nextRevision;

    pruneRedundantBranches(raw);
    storageError = '';
    return true;
  } catch {
    storageError = 'Browser storage is unavailable or full. Keep this page open and export JSON to preserve the workout.';
    return false;
  }
}
function pruneRedundantBranches(head) {
  const records = new Map([...(head.data.history || []), ...(head.data.session ? [head.data.session] : [])].map(s => [s.id, s]));
  function covered(s) {
    const target = records.get(s.id);
    if (!target) return false;
    const logs = new Map(flatSequence(target).flatMap(({
      we
    }) => we.actualSets.map(l => [we.instanceId + ':' + l.setNumber, JSON.stringify(l)])));
    return flatSequence(s).every(({
      we
    }) => we.actualSets.every(l => logs.get(we.instanceId + ':' + l.setNumber) === JSON.stringify(l)));
  }
  for (const key of storageKeys()) {
    if (!key.startsWith('seagym_branch_') || key === 'seagym_branch_' + TAB_ID) continue;
    try {
      const old = load(key, null);
      if (!old || old.conflictBranch || old.lineageId !== head.lineageId || JSON.stringify(old.data.gymProfiles) !== JSON.stringify(head.data.gymProfiles) || JSON.stringify(old.data.profile) !== JSON.stringify(head.data.profile)) continue;
      if (old.data.history.every(covered) && (!old.data.session || covered(old.data.session))) localStorage.removeItem(key);
    } catch {}
  }
}
async function reloadCurrentData() {
  if (staleReset()) return window.location.reload();
  try { await initializeDurableStorage(); }
  catch (error) {
    state.notice = error.message;
    requestRender();
    return false;
  }
  recoverStorage();
  persistAll();
  requestRender();
}
function recoverChoice(index) {
  if (staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp) return;
  const c = recoveryChoices[index];
  if (!c) return;
  if (!confirm(translateText('Restore this separate unfinished workout? Current work is preserved in a local recovery branch. Export first if you want a portable copy.'))) return;
  const before = snapshot();
  before.conflictBranch = true;
  try {
    localStorage.setItem('seagym_branch_saved_' + uid(), JSON.stringify(before));
  } catch {}
  state.session = normalizeSession(JSON.parse(JSON.stringify(c.data.session)), true);
  state.route = state.session.endedAt ? 'summary' : 'checkin';
  state.replacementDialog = null;
  storageConflict = false;
  const head = load(CURRENT_KEY, null);
  dataRevision = Number(head?.revision) || dataRevision;
  dataLineage = head?.lineageId || dataLineage;
  headStamp = localStorage.getItem(CURRENT_KEY);
  upgradeActiveTimers();
  initTiming(state.session);
  persistAll();
  requestRender();
}
function storageContextText() {
  return `Backup ID ${(backupGroup(retainedEnvelope)||dataLineage).slice(-8)}. JSON keeps this ID. Separate browser storage does not sync. Before switching, export your latest JSON. Import only if needed. It replaces local history.`;
}
function resetStorageV5() {
  for (const key of storageKeys()) try {
    localStorage.removeItem(key);
  } catch {}
  dataLineage = uid();
  dataRevision = 0;
  dataUpdatedAt = 0;
  storageConflict = false;
  recoveryChoices = [];
  headStamp = null;
}
function _initializeStorage70() {
  window.addEventListener('storage', e => {
    if (e.key === CURRENT_KEY || e.key === resetKey || e.key == null) {
      let changed = true;
      try { changed = staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp; } catch {}
      if (changed) {
        storageConflict = true;
        storageError = 'Another tab saved newer data. Export this tab or reload saved data before continuing.';
        requestRender();
      }
    }
  });
}
function recoverStorage() {
  state.addDialog = null;
  state.profileEdit = false;
  return function () {
    recovering = true;
    state.replacementDialog = null;
    state.weightConfirmation = null;
    let initialHead;
    try {
      resetEpoch = localStorage.getItem(resetKey);
      initialHead = localStorage.getItem(CURRENT_KEY);
    } catch {}
    const candidates = [];
    let rejected = 0;
    for (const key of storageKeys()) {
      const raw = load(key, null);
      if (!raw) continue;
      try {
        const data = validateImport(raw);
        candidates.push({
          key,
          raw,
          data,
          time: recordTime(raw)
        });
      } catch {
        rejected++;
        // A damaged active session must not invalidate an otherwise valid history.
        if(raw.data?.session)try {
          const recovered={...raw,data:{...raw.data,session:null}};
          const data=validateImport(recovered);
          candidates.push({key,raw:recovered,data,time:recordTime(raw)});
        } catch {}
      }
    }
    candidates.sort((a, b) => b.time - a.time || (Number(b.raw.revision) || 0) - (Number(a.raw.revision) || 0) || (a.key === CURRENT_KEY ? -1 : b.key === CURRENT_KEY ? 1 : 0));
    const authoritative = candidates.find(x => x.key === CURRENT_KEY)?.raw;
    const winner = candidates.find(x => !x.raw.conflictBranch && sameRecoveryScope(x.raw, authoritative));
    recoveryChoices = [];
    if (winner) {
      retainedEnvelope = winner.raw;
      retainedData = winner.data;
      applyPersistentData(winner.data);
      dataLineage = winner.raw.lineageId || uid();
      dataRevision = Number(winner.raw.revision) || 0;
      dataUpdatedAt = winner.time;
      const deleted=new Set(retainedData.deletedWorkoutIds||[]);
      state.history=state.history.filter(s=>!deleted.has(s.id));
      const seen = new Map(state.history.map(s => [s.id, s]));
      let retained = 0;
      for (const c of candidates) {
        if (!sameRecoveryScope(c.raw, winner.raw)) continue;
        for (const s of c.data.history) {
          if (!seen.has(s.id) && !deleted.has(s.id)) {
            state.history.push(s);
            seen.set(s.id, s);
            retained++;
          }
        }
      }
      if (state.session?.finished) {
        if (!seen.has(state.session.id)) {
          state.history.unshift(state.session);
          seen.set(state.session.id, state.session);
        }
        state.session = null;
      }
      if (state.session && seen.has(state.session.id)) state.session = null;
      if (state.session) {
        const activity = s => Number(s.updatedAt) || Math.max(s.startedAt || 0, ...flatSequence(s).flatMap(x => x.we.actualSets || []).map(l => l.timestamp || 0));
        const active = candidates.filter(c => sameRecoveryScope(c.raw, winner.raw) && c.data.session && !c.data.session.finished && !c.raw.conflictBranch && !seen.has(c.data.session.id) && !(retainedData.discardedSessionIds || []).includes(c.data.session.id)).sort((a, b) => activity(b.data.session) - activity(a.data.session) || b.time - a.time);
        if (active[0]) state.session = active[0].data.session;
      }
      const archived = new Set();
      for (const c of candidates) {
        const s = c.data.session;
        if (!s || s.finished || (retainedData.discardedSessionIds || []).includes(s.id) || seen.has(s.id) || s.id === state.session?.id && !c.raw.conflictBranch) continue;
        const signature = s.id + ':' + c.time;
        if (archived.has(signature)) continue;
        archived.add(signature);
        recoveryChoices.push(c);
      }
      state.gymProfiles = state.gymProfiles.map(normalizeGym);
      state.session = normalizeSession(state.session, true);
      migrateMetricDrafts(state);
      state.route = state.session ? state.session.endedAt ? 'summary' : 'checkin' : 'checkin';
      state.notice = state.session ? 'Recovered ' + sessionLifecycle(state.session) + ' workout · ' + new Date(state.session.updatedAt || winner.time).toLocaleString() + '. Check the session before resuming.' : retained ? `Recovered ${retained} additional saved workout(s) from local snapshots.` : '';
    } else if (rejected) state.notice = 'Some local snapshots could not be validated. Import your latest JSON backup to recover missing data.';
    headStamp = initialHead;
    dataRevision = Math.max(dataRevision, Number(authoritative?.revision) || 0);
    unreadableHead = initialHead === undefined || (initialHead !== null && !authoritative) || durableStorageInfo().blocked;
    storageConflict = unreadableHead;
    recovering = false;
    upgradeActiveTimers();
    initTiming(state.session);
    return !!winner;
  }();
}
function sameRecoveryScope(candidate, authoritative) {
  const boundary = authoritative?.importBoundary?.id;
  return !boundary || candidate?.importBoundary?.id === boundary;
}
function beginImportedState(raw, data = validateImport(raw)) {
  applyPersistentData(data);
  const head = load(CURRENT_KEY, null);
  dataRevision = Number(head?.revision) || dataRevision;
  dataLineage = uid();
  headStamp = localStorage.getItem(CURRENT_KEY);
  storageConflict = false;
  recoveryChoices = [];
  state.addDialog = null;
  state.replacementDialog = null;
  state.profileEdit = false;
  state.weightConfirmation = null;
  state.dismissedWeightOffers = [];
  if (state.session?.finished) {
    if (!state.history.some(s => s.id === state.session.id)) state.history.unshift(state.session);
    state.session = null;
  }
  if (state.session && state.history.some(s => s.id === state.session.id)) state.session = null;
}
function stableRecordContent(value) {
  if (Array.isArray(value)) return value.map(stableRecordContent);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableRecordContent(value[key])]));
  return value;
}
function importReviewText(data) {
  const local = new Map(state.history.map(s => [s.id, s]));
  let changed = 0;
  for (const incoming of data.history) {
    const previous = local.get(incoming.id);
    if (previous && JSON.stringify(stableRecordContent(previous)) !== JSON.stringify(stableRecordContent(incoming))) changed++;
  }
  const missing = state.history.filter(s => !data.history.some(t => t.id === s.id)).length;
  return `Import this SwellReps backup? It contains ${data.history.length} saved workouts, ` + `${data.gymProfiles.length} vessel profiles and ${data.session ? 'one active session' : 'no active session'}. ` + `This replaces the current data; it does not merge workouts. ` + `${changed ? `${changed} same-ID workout(s) differ: the imported records will replace the local records. ` : ''}` + `${missing ? `${missing} local saved workout(s) are absent from this backup and will no longer be in History. ` : ''}` + `${state.session ? 'The current unfinished workout will also be replaced. ' : ''}` + 'Export the current data first if you want to keep a separate copy.';
}
function importBackup(raw, data, reviewedHead) {
  if (unreadableHead && (reviewedHead !== headStamp || !data.profile || !data.history.length && !data.session))
    throw Error('Reload and select a complete backup with a profile and workout data.');
  if (staleReset() || localStorage.getItem(CURRENT_KEY) !== reviewedHead) {
    throw Error('Another tab changed the saved data. Review the current data before importing again.');
  }
  const previous = {
    state: copyBackupJSON(state),
    retainedEnvelope,
    retainedData,
    dataLineage,
    dataRevision,
    dataUpdatedAt,
    headStamp,
    storageConflict,
    recoveryChoices,
    storageError
  };
  let committed;
  try {
    retainedEnvelope = {
      ...copyBackupJSON(raw),
      backupGroupId: backupGroup(raw),
      conflictBranch: false
    };
    retainedData = data;
    beginImportedState(raw, data);
    state.gymProfiles = state.gymProfiles.map(normalizeGym);
    state.session = normalizeSession(state.session, true);
    migrateMetricDrafts(state);
    upgradeActiveTimers();
    initTiming(state.session);
    state.weightDraft = null;
    state.route = state.session ? state.session.endedAt ? 'summary' : 'player' : 'checkin';
    dataUpdatedAt = Date.now();
    dataRevision = Math.max(previous.dataRevision, Number(load(CURRENT_KEY, null)?.revision) || 0) + 1;
    retainedEnvelope.importBoundary = {
      id: uid(),
      lineageId: dataLineage,
      at: dataUpdatedAt
    };
    committed = snapshot();
    committed.conflictBranch = false;
    validateImport(committed);

    if (staleReset() || localStorage.getItem(CURRENT_KEY) !== reviewedHead) {
      throw Error('Another tab changed the saved data. Import was not applied.');
    }
    commitDurableSnapshot(committed, { replaceBlocked: true, preserveOriginal: unreadableHead, expectedHead: reviewedHead, onSaved: savedManifest });
  } catch (error) {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, previous.state);
    retainedEnvelope = previous.retainedEnvelope;
    retainedData = previous.retainedData;
    dataLineage = previous.dataLineage;
    dataRevision = previous.dataRevision;
    dataUpdatedAt = previous.dataUpdatedAt;
    headStamp = previous.headStamp;
    storageConflict = previous.storageConflict;
    recoveryChoices = previous.recoveryChoices;
    storageError = previous.storageError;
    throw Error('Import was not saved; your previous data remain active. ' + (String(error.message).includes('Another tab') ? error.message : 'Browser storage may be unavailable or full. Export your current data before retrying.'));
  }

  storageError = '';
  unreadableHead = false;
  state.notice = 'Backup imported and saved.';
  return true;
}
async function resetAllData() {
  if (resetting) return false;
  resetting = true;
  const token = uid();
  try {
    // Keep the reset fence across reloads on failure. Old tabs must never
    // recreate deleted sessions, even as conflict branches.
    localStorage.setItem(resetKey, 'pending:' + token);
    await eraseWorkoutDatabase();
    if (localStorage.getItem(resetKey) !== 'pending:' + token) throw Error('Concurrent reset');
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith('seagym_') && key !== resetKey) localStorage.removeItem(key);
    }
    localStorage.setItem(resetKey, token);
    resetEpoch = token;
  } catch {
    storageError = 'Reset incomplete. Close other tabs and retry Reset before continuing.';
    resetting = false;
    requestRender();
    return false;
  }
  resetStorageV5();
  clearWorkoutUndo();
  state.addDialog = null;
  state.profileEdit = false;
  state.weightConfirmation = null;
  resetting = false;
  retainedEnvelope = {};
  retainedData = {};
  state.replacementDialog = null;
  state.profile = null;
  state.gymProfiles = [normalizeGym({
    ...STANDARD_SHIP_GYM
  })];
  state.activeGymId = 'standard_ship_gym';
  state.history = [];
  state.session = null;
  state.checkinDraft = {
    seaState: 'calm',
    zone: 'deck',
    energy: 'normal',
    soreness: 'none',
    painToday: false,
    duration: 30
  };
  state.onboardDraft = {
    ...DEFAULT_PROFILE
  };
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  state.weightDraft = null;
  state.inventoryZone = 'gym';
  state.route = 'checkin';
  state.notice = 'All SwellReps data was reset.';
  const saved = persistAll();
  if (!saved) state.notice = storageError;
  requestRender();
  window.scrollTo(0, 0);
  if (saved) window.location?.reload?.();
  return saved;
}
function clearRecoveryChoices() {
  recoveryChoices = [];
}
async function prepareDurableStorage() { await initializeDurableStorage(); }
async function migrateCurrentStorage() {
  const raw = snapshot(); validateImport(raw);
  if (storageConflict || staleReset() || localStorage.getItem(CURRENT_KEY) !== headStamp) return;
  await migrateDurableStorage(raw, storageKeys(), savedManifest);
}

export { STORE_KEYS, _initializeStorage0, SNAPSHOT_KEY, _initializeStorage1, load, storageError, _initializeStorage31, retainedEnvelope, retainedData, _initializeStorage32, ownSnapshot, legacySnapshot, oldSnapshot, migratingLegacy, _initializeStorage33, backupGroup, snapshot, persistAll, save, applyPersistentData, CURRENT_KEY, _initializeStorage66, SNAPSHOT_KEYS, _initializeStorage67, TAB_ID, _initializeStorage68, dataLineage, dataRevision, dataUpdatedAt, storageConflict, unreadableHead, needsRecovery, recovering, recoveryChoices, headStamp, resetKey, resetEpoch, resetting, staleReset, savedManifest, _initializeStorage69, storageKeys, writeSnapshot, pruneRedundantBranches, reloadCurrentData, recoverChoice, storageContextText, resetStorageV5, _initializeStorage70, recoverStorage, sameRecoveryScope, beginImportedState, stableRecordContent, importReviewText, importBackup, resetAllData, clearRecoveryChoices, prepareDurableStorage, migrateCurrentStorage };
