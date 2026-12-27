import { clearWorkoutUndo } from './undo-state.js';
import { deletedWorkoutUndo, setWorkoutUndo } from './undo-state.js';
import { state } from '../core/model.js';
import { CURRENT_KEY, SNAPSHOT_KEY, TAB_ID, persistAll, retainedData } from './repository.js';

function historyWriteCheckpoint(){return [CURRENT_KEY,SNAPSHOT_KEY,'seagym_branch_'+TAB_ID,'seagym_v0105_journal_a','seagym_v0105_journal_b'].map(key=>[key,localStorage.getItem(key)]);}
function restoreHistoryCheckpoint(checkpoint){for(const [key,value] of checkpoint){try{const current=localStorage.getItem(key);if(current===value)continue;if([CURRENT_KEY,SNAPSHOT_KEY].includes(key)&&current){const record=JSON.parse(current);if(record.writerId!==TAB_ID)continue;}if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}}

function deleteSavedWorkout(id){
 const index=state.history.findIndex(s=>s.id===id);if(index<0||state.session?.id===id)return false;
 const checkpoint=historyWriteCheckpoint();
 const previous=state.history,ids=retainedData.deletedWorkoutIds,record=previous[index];
 state.history=previous.filter(s=>s.id!==id);retainedData.deletedWorkoutIds=[...new Set([...(ids||[]),id])];
 if(!persistAll()){restoreHistoryCheckpoint(checkpoint);state.history=previous;if(ids===undefined)delete retainedData.deletedWorkoutIds;else retainedData.deletedWorkoutIds=ids;return false;}
 setWorkoutUndo({record,index});return true;
}
function undoWorkoutDeletion(){
 if(!deletedWorkoutUndo)return false;const {record,index}=deletedWorkoutUndo;if(state.history.some(s=>s.id===record.id))return false;
 const checkpoint=historyWriteCheckpoint();
 const previous=state.history,ids=retainedData.deletedWorkoutIds;
 state.history=[...previous.slice(0,index),record,...previous.slice(index)];retainedData.deletedWorkoutIds=(ids||[]).filter(id=>id!==record.id);
 if(!persistAll()){restoreHistoryCheckpoint(checkpoint);state.history=previous;retainedData.deletedWorkoutIds=ids;return false;}
 setWorkoutUndo(null);return true;
}

function hasWorkoutUndo(){return !!deletedWorkoutUndo;}
export { deleteSavedWorkout, undoWorkoutDeletion, hasWorkoutUndo };



export { deletedWorkoutUndo, setWorkoutUndo };

export { clearWorkoutUndo };
