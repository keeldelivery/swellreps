// A finalized workout in History is safe; an unsaved session (even on Review) is not.
export function hasUnfinishedWork(state) { return Boolean(state.session); }
export function canInstallUpdate(state, persistenceOK = true) {
  return !hasUnfinishedWork(state) && !state.updateLocked && persistenceOK;
}
