// Explicit offline conversion. Does not upload, import or modify the source backup.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const pseudonym=value=>createHash('sha256').update('seagym-analytics-1:'+String(value)).digest('hex');
const fields=(value,keys)=>Object.fromEntries(keys.filter(key=>value?.[key]!=null).map(key=>[key,value[key]]));
export function analyticsExport(raw){
 if(raw?.app!=='SeaGym'||raw.schemaVersion!==4||!Array.isArray(raw.data?.history))throw Error('Expected a SeaGym schema4 backup');
 const group=typeof raw.backupGroupId==='string'&&/^[a-zA-Z0-9_-]{1,200}$/.test(raw.backupGroupId)?raw.backupGroupId:raw.lineageId;
 return {app:'SeaGymAnalytics',schemaVersion:1,pseudonymous:true,participantId:pseudonym(group),sourceVersion:raw.appVersion,
  sessions:raw.data.history.map(session=>{const time=session.endedAt??session.completedAt,week=Number.isFinite(time)?new Date(Math.floor(time/(7*86400000))*7*86400000).toISOString().slice(0,10):null;
   return {id:pseudonym(group+':'+session.id),week,goal:session.profileSnapshot?.goal,fitnessLevel:session.profileSnapshot?.fitnessLevel,conditions:fields(session.dailyCheckIn,['zone','seaState','energy','soreness','restQuality']),feedback:fields(session.feedback,['difficulty','pain','interrupted']),elapsedSec:session.elapsedSec,
    exercises:Object.entries(session.blocks||{}).flatMap(([block,plans])=>plans.map(plan=>({block,...fields(plan,['exerciseId','targetSets','targetReps','targetDurationSec','suggestedWeightKg','perSide','doseMode']),sets:(plan.actualSets||[]).map(log=>({...fields(log,['setNumber','completed','skipped','actualReps','actualDurationSec','actualWeightKg','countScope','sidesCompleted']),performance:fields(log.performance,['confidence','source','intervalSec'])}))}))),
    rests:(session.timing?.segments||[]).filter(x=>['rest_sets','rest_exercises'].includes(x.kind)).map(x=>({kind:x.kind,seconds:Math.max(0,(x.toMs-x.fromMs)/1000),...fields(x,['exerciseId','baseRestSec','restEnd','precision'])}))};})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [source,destination]=process.argv.slice(2);if(!source||!destination)throw Error('Usage: node scripts/analytics-export.mjs input.json[.gz] output.analytics.json');
 if(source===destination)throw Error('Choose a different output file');
 const input=fs.readFileSync(source),raw=JSON.parse((source.endsWith('.gz')?gunzipSync(input,{maxOutputLength:64*1024*1024}):input).toString('utf8'));
 fs.writeFileSync(destination,JSON.stringify(analyticsExport(raw),null,2),{flag:'wx'});console.log('Pseudonymous analytical export written; source unchanged.');
}
