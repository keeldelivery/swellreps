import { EXTRA_FIELDS, REPLACEMENT_META } from './index.js';
import { EXERCISE_INSTRUCTIONS_EN } from './instructions.en.js';
function applyExerciseInstructions(exercises) {
 const legacy=exercises.find(ex=>ex.id==='SG-0165');
 if(legacy&&!exercises.some(ex=>ex.id==='sr21_band_triceps_one_arm')){
  legacy.manualOnly=true;
  exercises.push({...legacy,id:'sr21_band_triceps_one_arm',name:'Seated One-Arm Band Triceps Extension',manualOnly:false,perSide:true,legacyPerSide:true,
   defaultReps:8,defaultDurationSec:null,defaultSets:2,catalog:{...legacy.catalog,setting:'Cabin/Gym',status:'Secondary'}});
  REPLACEMENT_META.set('sr21_band_triceps_one_arm',{...REPLACEMENT_META.get(legacy.id),variant:'one_arm_band_triceps_sided'});
 }
 if(!exercises.some(ex=>ex.id==='deck_ladder_climb')){
  exercises.push({id:'deck_ladder_climb',name:'Vertical Ladder Ascent and Descent',muscleGroup:'legs',movementPattern:'step',category:'main',
   equipmentRequired:['bodyweight','fixed_vertical_ladder'],seaStateAllowed:['calm'],manualOnly:true,position:'standing',perSide:false,
   defaultSets:1,defaultReps:3,defaultDurationSec:null,defaultRestSec:90,climbRungs:4,trainingZones:['deck'],
   source:'SwellReps 0.2.1 owner-requested ship ladder variant',
   technique:'Climb one rung at a time to the chosen level, then return to the starting position. Keep secure hand contact; reaching or releasing a hand is not required.',
   breathing:'Breathe steadily.',mistakes:'Rushing, jumping down, or changing the climb height between repetitions.',
   shipSafety:'Use an authorized fixed ladder in calm conditions with clear footing. Stop before grip or control deteriorates.',
   environment:{space:'compact',overheadClearanceM:3,impact:'low',noise:'quiet',locomotion:'stationary',zoneSuitability:{deck:0,cabin:-100,bridge:-100,gym:0},compatibleShipStructures:['fixed_vertical_ladder'],movementPattern:'step',muscleTargets:['legs','glutes','back','arms','core']}});
  REPLACEMENT_META.set('deck_ladder_climb',{pattern:'step',difficulty:3,variant:'vertical_ladder_cycle'});
 }
 for(const ex of exercises){
  if(ex.id==='SG-0264'){ex.category='mobility';ex.movementPattern='mobility';ex.defaultReps=null;ex.defaultDurationSec=20;REPLACEMENT_META.set(ex.id,{...REPLACEMENT_META.get(ex.id),pattern:'mobility'});}
  if(ex.id==='SG-0065')ex.name='Narrow-Hand Push-Up (Triangle Hands)';
  if(ex.equipmentRequired.includes('stationary_bike')||['bike_easy','ex_cardio_bike'].includes(ex.id))EXTRA_FIELDS[ex.id]=[{key:'resistanceLevel',label:'Resistance level',step:1},{key:'distanceKm',label:'Distance (km)',step:0.01}];
 }
 EXTRA_FIELDS.deck_ladder_climb=[{key:'climbRungs',label:'Rungs per ascent',step:1,default:4}];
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
