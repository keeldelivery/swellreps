import { state, activeGymProfile } from '../core/model.js';
import { displayUnitValue, canonicalUnitValue } from '../core/units.js';
import { replacementGym, partialActivity } from '../sessions/records.js';
import { EXTRA_FIELDS, findExercise } from '../exercises/index.js';
import { formatTime, esc } from './format.js';
import { locale, localizedInstruction } from '../core/i18n.js';

function imperialUnits(){return state.profile?.units==='lb';}
function unitOut(value,kind='weight'){return displayUnitValue(value,kind,imperialUnits());}
function unitIn(value,kind='weight'){return canonicalUnitValue(value,kind,imperialUnits());}
function catalogueWeightIn(value,known=[]){const n=Number(value);return known.find(kg=>Number(unitOut(kg))===n)??unitIn(value);}
function inventoryDraftValues(d,kind){
 const g=activeGymProfile();
 if(kind==='plates')return d.plates.split('\n').flatMap(line=>{const m=line.trim().match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+)$/i);if(!m)return [];const kg=catalogueWeightIn(m[1],g.plates.map(x=>x.kg));return kg>0&&kg<=100&&+m[2]>=1&&+m[2]<=100?[{kg,count:+m[2]}]:[];});
 const known=kind==='db'?g.dumbbellWeightsKg:g.barbellWeightsKg;
 return [...new Set(String(kind==='db'?d.db:d.bars).split(/[,;\n]+/).map(v=>catalogueWeightIn(v.trim(),known)).filter(n=>Number.isFinite(n)&&n>0&&n<=500))].sort((a,b)=>a-b);
}
function offerUnknownWeight(we, ex, weight) {
  if (!ex.equipmentRequired.includes('fixed_dumbbells') || !(weight > 0)) return;
  const g = replacementGym();
  if (!g.dumbbellWeightsKg.some(x => Math.abs(x - weight) < .001)) state.weightConfirmation = {
    kg: weight,
    gymId: g.id,
    exerciseId: ex.id
  };
}
function visibleExtras(ex) {
  return (EXTRA_FIELDS[ex.id] || []).map(field=>({...field,label:field.key==='distanceKm'?'Distance':/resistance/i.test(field.key)?'Resistance':field.label}));
}
function loggedSummary(log, ex) {
  return `✓ Set ${log.setNumber} · ${log.actualDurationSec != null ? formatTime(log.actualDurationSec) : log.actualReps + ' reps' + (log.countScope === 'reps_per_side' ? ' per side' : ' total')}${log.actualWeightKg != null ? ' · ' + log.actualWeightKg + ' kg' + (ex.equipmentRequired.includes('fixed_dumbbells') ? ' / dumbbell' : ex.equipmentRequired.some(q => ['barbell', 'ez_curl_bar'].includes(q)) ? ' total' : ' stack') : ''}`;
}
function partialHTML(e) {
  return partialActivity(e).map(p => `<p class="small">Interrupted / partially completed: Set ${p.setNumber} · ${formatTime(p.actualDurationSec)}${p.sidesCompleted === 1 && findExercise(e.originalExerciseId)?.perSide ? ' · one side' : ''} · ${esc(p.provenance.precision)} (${esc(p.provenance.source.replaceAll('_', ' '))}). Not logged as a completed set.</p>`).join('');
}
function exerciseDisplayName(ex){
 if(locale()!=='en')return localizedInstruction(ex.id,null)?.name||ex.name;
 if(['SG-0234','SG-0235','ex_treadmill_walk'].includes(ex.id))return 'Treadmill Walk';
 if(ex.equipmentRequired.includes('fixed_dumbbells')&&!/dumbbell/i.test(ex.name))return 'Dumbbell '+ex.name;
 if(ex.equipmentRequired.includes('barbell')&&!/barbell/i.test(ex.name))return 'Barbell '+ex.name;
 return ex.name;
}

export { imperialUnits, unitOut, unitIn, catalogueWeightIn, inventoryDraftValues, offerUnknownWeight, visibleExtras, loggedSummary, partialHTML, exerciseDisplayName };
