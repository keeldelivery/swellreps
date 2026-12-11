import { EXTRA_FIELDS } from './index.js';
import { EXERCISE_INSTRUCTIONS_EN } from './instructions.en.js';
function applyExerciseInstructions(exercises) {
 const walkingFields=[{key:'speedKmh',label:'Speed (km/h)',step:0.1},{key:'inclinePercent',label:'Incline (%)',step:0.5},{key:'distanceKm',label:'Distance (km)',step:0.01}];
 for(const id of ['SG-0234','SG-0235','ex_treadmill_walk'])EXTRA_FIELDS[id]=walkingFields.map(x=>({...x}));
 for(const ex of exercises){
  if(ex.id==='SG-0338')ex.optionalExternalLoad=true;
  if(ex.id==='SG-0005')ex.tempoPhases=[{label:'LOWER',seconds:3},{label:'STAND',seconds:1}];
  if(ex.id==='SG-0061')ex.tempoPhases=[{label:'LOWER',seconds:3},{label:'PRESS',seconds:3}];const content=EXERCISE_INSTRUCTIONS_EN[ex.id];if(!content)continue;
  if(ex.id==='SG-0071')content.setup='Sit on the edge of a bench or suitable fixed ship support. Place your palms beside your hips with fingers forward and your feet on the deck in front of you.';
  ex.instructions=content;
  ex.technique=[content.setup,...content.steps,...content.cues].join(' ');
  ex.breathing=content.breathing;
 }
}
function instructionContent(ex){
 const content=EXERCISE_INSTRUCTIONS_EN[ex.id]||ex.instructions;if(!content)return null;
 return {...content,counting:ex.continuousWarmup?'Keep alternating sides through the displayed time. This is one continuous interval, not a separate timer for each side.':ex.perSide ? (ex.defaultDurationSec?'The displayed target is for each side. Complete both sides to finish one set.':'The displayed number is for EACH side. Count each complete movement on that side as one rep; complete both sides to finish one set.') : content.counting};
}
export { applyExerciseInstructions, instructionContent };
