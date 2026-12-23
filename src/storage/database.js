// Immutable history objects + atomic manifest. Unflushed objects remain durable
// in the local journal until IndexedDB commit AND readback verification.
const HEAD = 'seagym_current_snapshot',
  PREFIX = 'seagym_object_',
  FORMAT = 'seagym-objects-1';
const durableKeys = new Set();
let db = null,
  cache = new Map(),
  previous = new Map(),
  blocked = false,
  flushing = null;
const result = req => new Promise((yes, no) => {
  req.onsuccess = () => yes(req.result);
  req.onerror = () => no(req.error || Error('Storage request failed'));
});
const done = tx => new Promise((yes, no) => {
  tx.oncomplete = yes;
  tx.onabort = tx.onerror = () => no(tx.error || Error('Storage transaction failed'));
});
const object = key => {
  const text = localStorage.getItem(PREFIX + key);
  return text == null ? durableKeys.has(key) ? cache.get(key) : undefined : JSON.parse(text);
};
export function expandStoredHead(raw) {
  if (raw?.storageFormat !== FORMAT) return raw;
  let missing=0;
  const history = raw.historyRefs.map(ref => {
    const item = object(ref.key);
    if (!item || item.id !== ref.id) missing++;
    return item;
  });
  if(missing)throw Object.assign(Error('A saved workout is unavailable.'),{missing});
  const {
    storageFormat,
    historyRefs,
    ...envelope
  } = raw;
  return {
    ...envelope,
    data: {
      ...raw.data,
      history
    }
  };
}
async function readObjects(refs) {
  const tx = db.transaction('objects', 'readonly'),
    finished = done(tx);
  try {
    const values = await Promise.all(refs.map(ref => result(tx.objectStore('objects').get(ref.key))));
    await finished;
    return values;
  } catch (error) {
    await finished.catch(() => {});
    throw error;
  }
}
export async function initializeDurableStorage() {
  blocked = false;
  try {
    if (!db && globalThis.indexedDB) {
      const req = indexedDB.open('seagym-history', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('objects');
      db = await result(req);
    }
  } catch {
    db = null;
  }
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(HEAD) || 'null');
  } catch (error) {
    blocked = true;
    throw Error('Saved data could not be read. The original data have been preserved.');
  }
  if (raw?.storageFormat !== FORMAT) return;
  try {
    if (db) {
      const values = await readObjects(raw.historyRefs);
      values.forEach((v, i) => {
        if (v) {
          cache.set(raw.historyRefs[i].key, v);
          durableKeys.add(raw.historyRefs[i].key);
        }
      });
    }
    const expanded = expandStoredHead(raw);
    previous = new Map(expanded.data.history.map((item, i) => [item.id, {
      key: raw.historyRefs[i].key,
      text: JSON.stringify(item)
    }]));
    void flushDurableStorage().catch(() => {});
  } catch (error) {
    blocked = true;
    throw error;
  }
}
export function resetDurableRecovery() {
  blocked = false;
  previous = new Map();
  cache.clear();
  durableKeys.clear();
}
export async function eraseWorkoutDatabase() {
  if (flushing) await flushing.catch(() => {});
  if (!db && globalThis.indexedDB) throw Error('Database unavailable');
  if (db) {
    const tx = db.transaction('objects', 'readwrite');
    const finished = done(tx);
    tx.objectStore('objects').clear();
    await finished;
  }
  resetDurableRecovery();
}
export function commitDurableSnapshot(raw, { replaceBlocked = false, preserveOriginal = false, expectedHead = localStorage.getItem(HEAD), onSaved } = {}) {
  if (blocked && !replaceBlocked) throw Error('History recovery is incomplete; export a backup before making changes.');
  if (blocked || preserveOriginal) {
    // Explicit validated import may recover a broken manifest; retain its exact bytes.
    const original = localStorage.getItem(HEAD);
    if (original != null) {
      const recoveryKey = 'seagym_recovery_invalid_head_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      localStorage.setItem(recoveryKey, original);
      if (localStorage.getItem(recoveryKey) !== original) throw Error('Recovery copy could not be saved.');
    }
  }
  const refs = [],
    staged = [],
    next = new Map();
  try {
    for (const item of raw.data.history) {
      const text = JSON.stringify(item),
        old = previous.get(item.id),
        key = old?.text === text && (durableKeys.has(old.key) || localStorage.getItem(PREFIX + old.key) != null) ? old.key : `${raw.writerId}:${raw.revision}:${item.id}`;
      if (key !== old?.key) {
        localStorage.setItem(PREFIX + key, text);
        staged.push(key);
      }
      refs.push({
        id: item.id,
        key
      });
      next.set(item.id, {
        key,
        text
      });
    }
    const manifest = JSON.stringify({
      ...raw,
      storageFormat: FORMAT,
      historyRefs: refs,
      data: {
        ...raw.data,
        history: []
      }
    });
    if (localStorage.getItem(HEAD) !== expectedHead) throw Error('Another tab changed history');
    localStorage.setItem(HEAD, manifest);
    onSaved?.(manifest);
    previous = next;
    blocked = false;
    void flushDurableStorage().catch(() => {});
    return true;
  } catch (error) {
    for (const key of staged) try {
      localStorage.removeItem(PREFIX + key);
    } catch {}
    throw error;
  }
}
export async function flushDurableStorage() {
  if (!db || localStorage.getItem('seagym_reset_epoch')?.startsWith('pending:')) return;
  if (flushing) {
    await flushing;
    return flushDurableStorage();
  }
  const pending = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) pending.push([key.slice(PREFIX.length), localStorage.getItem(key)]);
  }
  if (!pending.length) return;
  flushing = (async () => {
    const tx = db.transaction('objects', 'readwrite'),
      finished = done(tx);
    for (const [key, text] of pending) tx.objectStore('objects').put(JSON.parse(text), key);
    await finished;
    const values = await readObjects(pending.map(([key]) => ({
      key
    })));
    for (let i = 0; i < pending.length; i++) {
      const [key, text] = pending[i];
      if (JSON.stringify(values[i]) !== text) throw Error('History verification failed');
      cache.set(key, values[i]);
      durableKeys.add(key);
      if (localStorage.getItem(PREFIX + key) === text) localStorage.removeItem(PREFIX + key);
    }
  })();
  try {
    await flushing;
  } finally {
    flushing = null;
  }
}
export async function migrateDurableStorage(raw, legacyKeys, onSaved) {
  const originalHead = localStorage.getItem(HEAD);
  const epoch = localStorage.getItem('seagym_reset_epoch');
  if (epoch?.startsWith('pending:')) return false;
  if (!db || !raw || JSON.parse(localStorage.getItem(HEAD) || 'null')?.storageFormat === FORMAT) return false;
  const refs = raw.data.history.map((item, i) => ({
    id: item.id,
    key: `migration:${raw.lineageId}:${raw.revision}:${i}:${item.id}`
  }));
  const archives = legacyKeys.filter(key => key !== HEAD).map(key => [key, localStorage.getItem(key)]).filter(([, text]) => text);
  const tx = db.transaction('objects', 'readwrite'),
    finished = done(tx);
  tx.objectStore('objects').put(raw, 'migration-backup');
  for (const [key, text] of archives) tx.objectStore('objects').put(text, 'legacy:' + key);
  raw.data.history.forEach((item, i) => tx.objectStore('objects').put(item, refs[i].key));
  await finished;
  const archiveValues = await readObjects(archives.map(([key]) => ({
    key: 'legacy:' + key
  })));
  if (archiveValues.some((text, i) => text !== archives[i][1])) throw Error('Archive verification failed');
  const values = await readObjects(refs);
  if (JSON.stringify(values) !== JSON.stringify(raw.data.history)) throw Error('Migration verification failed');
  values.forEach((v, i) => {
    cache.set(refs[i].key, v);
    durableKeys.add(refs[i].key);
  });
  const manifest = JSON.stringify({
    ...raw,
    storageFormat: FORMAT,
    historyRefs: refs,
    data: {
      ...raw.data,
      history: []
    }
  });
  if (localStorage.getItem('seagym_reset_epoch') !== epoch || localStorage.getItem(HEAD) !== originalHead) throw Error('Another tab changed history during migration');
  localStorage.setItem(HEAD, manifest);
  onSaved?.(manifest);
  previous = new Map(values.map((item, i) => [item.id, {
    key: refs[i].key,
    text: JSON.stringify(item)
  }]));
  for (const key of legacyKeys) {
    if (key === HEAD) continue;
    try {
      const old = JSON.parse(localStorage.getItem(key) || 'null');
      if (old && !old.conflictBranch && old.lineageId === raw.lineageId && archives.some(([saved, text]) => saved === key && text === localStorage.getItem(key))) localStorage.removeItem(key);
    } catch {}
  }
  return true;
}
export function durableStorageInfo() {
  return {
    backend: db ? 'indexeddb' : 'local-journal',
    blocked
  };
}
