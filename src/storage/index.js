import { needsRecovery, prepareDurableStorage, migrateCurrentStorage } from './repository.js';
import { STORE_KEYS, _initializeStorage0, SNAPSHOT_KEY, _initializeStorage1, load, storageError, _initializeStorage31, retainedEnvelope, retainedData, _initializeStorage32, ownSnapshot, legacySnapshot, oldSnapshot, migratingLegacy, _initializeStorage33, backupGroup, snapshot, persistAll, save, applyPersistentData, CURRENT_KEY, _initializeStorage66, SNAPSHOT_KEYS, _initializeStorage67, TAB_ID, _initializeStorage68, dataLineage, dataRevision, dataUpdatedAt, storageConflict, unreadableHead, recovering, recoveryChoices, headStamp, resetKey, resetEpoch, resetting, staleReset, savedManifest, _initializeStorage69, storageKeys, writeSnapshot, pruneRedundantBranches, reloadCurrentData, recoverChoice, storageContextText, resetStorageV5, _initializeStorage70, recoverStorage, sameRecoveryScope, beginImportedState, stableRecordContent, importReviewText, importBackup, resetAllData, clearRecoveryChoices } from './repository.js';
import { exportJSON } from './export.js';
import { validateBaselineImport, copyBackupJSON, mergeValidatedFields, migrateBackup, validateDurationData, validateV5Data, validateImport } from './validation.js';





/* SwellReps v0.0.11 — storage; native ES module. */
























// Portable backup grouping only. Never use it as an access token or a local conflict key.


















































export { STORE_KEYS, _initializeStorage0, SNAPSHOT_KEY, _initializeStorage1, load, storageError, _initializeStorage31, retainedEnvelope, retainedData, _initializeStorage32, ownSnapshot, legacySnapshot, oldSnapshot, migratingLegacy, _initializeStorage33, snapshot, persistAll, save, applyPersistentData, exportJSON, validateBaselineImport, copyBackupJSON, mergeValidatedFields, migrateBackup, validateDurationData, CURRENT_KEY, _initializeStorage66, SNAPSHOT_KEYS, _initializeStorage67, TAB_ID, _initializeStorage68, dataLineage, dataRevision, dataUpdatedAt, storageConflict, recovering, recoveryChoices, headStamp, _initializeStorage69, storageKeys, writeSnapshot, pruneRedundantBranches, reloadCurrentData, recoverChoice, storageContextText, resetStorageV5, _initializeStorage70, recoverStorage, validateV5Data, validateImport, sameRecoveryScope, beginImportedState, stableRecordContent, importReviewText, importBackup, resetAllData, clearRecoveryChoices };




export { unreadableHead, staleReset };

export { backupGroup, resetKey, resetEpoch, resetting, savedManifest };

export { needsRecovery, prepareDurableStorage, migrateCurrentStorage };
