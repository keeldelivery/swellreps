import { flatSequence } from './model.js';

export function prescriptionRows(s){return flatSequence(s).map(({we,block})=>({instanceId:we.instanceId,exerciseId:we.exerciseId,block,targetSets:we.targetSets,targetReps:we.targetReps??null,targetDurationSec:we.targetDurationSec??null,weightKg:we.suggestedWeightKg??null,restSetsSec:we.restBetweenSetsSec,restExercisesSec:we.restBetweenExercisesSec,skipped:!!we.skipped,replacedBy:typeof we.replacedBy==='object'?we.replacedBy?.instanceId??null:we.replacedBy??null}));}
export function capturePrescription(s,source='observed',elapsedMs=0){
 if(!s||s.finished||s.endedAt)return;
 const rows=prescriptionRows(s),text=JSON.stringify(rows);
 if(!s.initialPrescription){s.initialPrescription={source,capturedAt:Date.now(),rows};s.prescriptionChanges=[];return;}
 const previous=s.prescriptionChanges?.at(-1)?.rows||s.initialPrescription.rows;
 if(JSON.stringify(previous)===text)return;
 if(s.prescriptionChanges?.length>=10000){s.prescriptionChangesLimited=true;return;}
 (s.prescriptionChanges||=[]).push({source:'plan_edit',capturedAt:Date.now(),elapsedMs,rows});
}
