import { initializePoolExercises } from './exercises/pool.js';
import { applySidePolicy } from './exercises/side-policy.js';
import { applyExerciseInstructions } from './exercises/instructions.js';
import { EXERCISES } from './exercises/index.js';
import { initializeEnvironmentMetadata } from './exercises/environment.js';
import { initializeApplication } from './bootstrap.js';
import { state } from './core/index.js';
import { recoverStorage, persistAll, prepareDurableStorage, migrateCurrentStorage } from './storage/index.js';
import { initTiming, settleTimers, heartbeat } from './sessions/index.js';
import { render } from './ui/index.js';
import { registerPWA } from './pwa/client.js';
initializeApplication();
initializePoolExercises();
initializeEnvironmentMetadata();
applySidePolicy(EXERCISES);applyExerciseInstructions(EXERCISES);
try { await prepareDurableStorage(); } catch (error) { state.notice = error.message; }
recoverStorage();
try { await migrateCurrentStorage(); } catch (error) { state.notice = error.message; }
initTiming(state.session);
persistAll();
settleTimers();
render();
setInterval(heartbeat,200);
registerPWA();
