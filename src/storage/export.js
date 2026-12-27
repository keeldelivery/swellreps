import { unreadableHead, staleReset, persistAll, snapshot } from './repository.js';
import { durableStorageInfo } from './database.js';
import { state } from '../core/model.js';
import { requestRender } from '../ui/refresh.js';
import { settleTimers } from '../sessions/index.js';
import { updateTimerDraft, activeTimerInfo } from '../sessions/timing.js';

function exportJSON() {
  if(unreadableHead||staleReset()||durableStorageInfo().blocked){state.notice='Incomplete history. Full export unavailable.';requestRender();return;}
  settleTimers();
  updateTimerDraft(activeTimerInfo());
  persistAll();
  const blob = new Blob([JSON.stringify(snapshot(), null, 2)], {
      type: 'application/json'
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = 'SwellReps___APP_VERSION___backup_' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  state.notice = 'JSON exported. It includes the active session and all logged workouts.';
  requestRender();
}

export { exportJSON };
