import { initializeCalisthenics } from './calisthenics.js';
import { initializeConditioning } from './conditioning.js';
import { initializeMasterCatalog } from './catalog.js';
import { muscleWeights } from '../engine/rules.js';
import { EXERCISES, REPLACEMENT_META, EQUIPMENT_LIST } from './index.js';
export function initializeEnvironmentMetadata(){
  if(!EQUIPMENT_LIST.some(([id])=>id==='hang_support'))EQUIPMENT_LIST.push(['hang_support','Suitable support for hanging (not necessarily pull-ups)']);
  initializeMasterCatalog();
  initializeConditioning();
  initializeCalisthenics();
  if(!EXERCISES.some(e=>e.id==='deck_jacks')){
    EXERCISES.push({id:'deck_jacks',name:'Jumping Jacks',muscleGroup:'legs',movementPattern:'cardio',category:'main',equipmentRequired:['bodyweight'],seaStateAllowed:['calm'],position:'standing',safetyLevel:'high',defaultSets:2,defaultReps:15,defaultDurationSec:null,defaultRestSec:45,technique:'In a clear authorized deck area, jump feet apart while raising arms, then return feet and arms to the start. One out-and-back is one total rep. Land softly and keep a small range; use step jacks manually when impact is unsuitable.',breathing:'Breathe steadily; do not hold the breath.',mistakes:'Hard landings, locked knees or insufficient side/overhead clearance.',shipSafety:'Calm stable motion and dry non-slip footing; stop when conditions change.',source:'SeaGym v0.0.11 maritime library'});
    REPLACEMENT_META.set('deck_jacks',{pattern:'cardio',difficulty:3,variant:'jumping_jacks'});
  }
  for(const id of ['SG-0229','deck_jacks']){
    const jack=EXERCISES.find(e=>e.id===id);
    if(jack){jack.trainingZones=['gym','cabin','bridge','deck'];jack.seaStateAllowed=['calm','slight','moderate'];if(jack.catalog)jack.catalog.setting='Gym/Cabin/Deck';}
  }
  if(!EXERCISES.some(e=>e.id==='plank_hip_rotation')){
    EXERCISES.push({id:'plank_hip_rotation',name:'Forearm Plank Hip Rotations',muscleGroup:'core',movementPattern:'trunk_rotation',category:'core',position:'floor',trainingZones:['gym','cabin','deck'],equipmentRequired:['bodyweight'],seaStateAllowed:['calm'],manualOnly:true,defaultSets:2,defaultReps:8,defaultDurationSec:null,defaultRestSec:45,perSide:false,safetyLevel:'medium',instructions:{setup:'Support yourself on both forearms and toes, elbows under shoulders.',steps:['Rotate the pelvis slowly to lower one hip, return to centre and alternate sides.'],cues:['Keep both forearms down and use a comfortable range.'],counting:'One rotation to one side is one repetition. Returning to centre is not another repetition.',breathing:'Breathe continuously.'},technique:'Place both forearms on the floor with elbows under shoulders. Support yourself on both forearms and toes. Slowly turn the pelvis to lower one hip toward the floor, then return to the centre. Alternate sides without lifting either forearm. Use a small comfortable range.',breathing:'Breathe continuously; exhale as you turn.',mistakes:'Dropping the lower back, twisting through discomfort or lifting an elbow.',shipSafety:'Manual selection in calm conditions on a dry non-slip surface. Stop if footing or vessel motion changes.',source:'SwellReps owner-confirmed movement and counting, 2026-12-30'});
    REPLACEMENT_META.set('plank_hip_rotation',{pattern:'trunk_rotation',difficulty:3,variant:'forearm_plank_hip_rotation'});
  }
  const burpee=EXERCISES.find(e=>e.id==='SG-0218');
  if(burpee){burpee.equipmentRequired=['bodyweight'];burpee.defaultDurationSec=null;burpee.defaultReps=6;burpee.defaultSets=3;burpee.impactVariant=true;}
  const dip=EXERCISES.find(e=>e.id==='SG-0071');
  if(dip){dip.equipmentRequired=['bodyweight'];dip.equipmentAlternatives=[];dip.technique='Use a firm ship support such as a step, seat or bed edge. Place hands beside hips, move hips just clear of the edge, bend elbows through a comfortable range, then press up. Keep the back close to the support.';}
  for(const ex of EXERCISES){
    const meta=REPLACEMENT_META.get(ex.id)||{pattern:ex.movementPattern},high=ex.impactVariant||['SG-0247','deck_jump','deck_burpee','deck_run','deck_jacks'].includes(ex.id),route=['deck_walk','deck_jog','deck_run'].includes(ex.id),floor=ex.position==='floor',overhead=ex.id==='SG-0247'||ex.id==='deck_jacks'||meta.pattern==='vertical_push'||ex.position==='hanging';
    const deckScores={'SG-0218':24,'SG-0247':35,deck_walk:10,deck_jog:25,deck_run:18,deck_jump:16,deck_burpee:18,deck_pushup:20,deck_stairs:25,deck_core:18,deck_hinge:12,deck_calf:12,deck_jacks:22,cabin_march:-20};
    ex.environment={space:route?'route':high?'clearance':'compact',overheadClearanceM:overhead?3:floor?1:2.1,impact:high?'high':'low',noise:high?'audible':'quiet',locomotion:route?'route':'stationary',zoneSuitability:{deck:deckScores[ex.id]??(floor||/plank/i.test(ex.name)?-100:ex.equipmentRequired.includes('fixed_rail')?15:0),cabin:ex.id==='cabin_march'?25:ex.id.startsWith('deck_')||ex.id==='SG-0247'?-100:floor||meta.pattern==='mobility'?6:0,bridge:ex.id==='cabin_march'?20:high?-100:0,gym:0},compatibleShipStructures:ex.equipmentRequired.filter(q=>['fixed_rail','fixed_step','low_bar','dip_bars','pull_up_bar','band_anchor'].includes(q)),movementPattern:meta.pattern,muscleTargets:Object.keys(muscleWeights(ex))};
  }
}
