import { EXERCISE_INSTRUCTIONS_EN } from './instructions.en.js';
function applyExerciseInstructions(exercises) {
 for(const ex of exercises){const content=EXERCISE_INSTRUCTIONS_EN[ex.id];if(!content)continue;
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
