/* Six user-requested core variations from reference screenshots (provisional technique labels).
 * Keep the existing 347-row Master Library and historical exercise IDs intact.
 * These are distinct variants, not replacements of SG-0188/0189/0199.
 */
import { EXERCISES, REPLACEMENT_META } from './index.js';

const VARIATIONS = [
  {
    id: 'core_wall_alternating_steps', name: 'Wall-Assisted Alternating Leg Steps',
    equipmentRequired: ['bodyweight'], defaultReps: 12, difficulty: 2, pattern: 'trunk_flexion',
    technique: 'Lie supine on a mat near a firm wall, with the legs elevated. Make small alternating, controlled leg steps toward and away from the wall without swinging the pelvis or arching the lower back. Keep the head relaxed and breathe continuously. Exact foot contact with the wall is to be verified from the full source video.',
    mistakes: 'Jerking the legs, losing abdominal control, or pushing against an unstable surface.',
    shipSafety: 'Use only a stable, unobstructed wall and a non-slip floor; keep clear of moving furniture.'
  },
  {
    id: 'core_legs_up_reach_through_crunch', name: 'Legs-Up Reach-Through Crunch',
    equipmentRequired: ['bodyweight'], defaultReps: 10, difficulty: 2, pattern: 'trunk_flexion',
    technique: 'Lie supine with both legs raised and comfortably apart. Exhale and curl the shoulder blades a short distance from the mat while reaching both hands between the legs. Lower slowly without pulling on the neck; do not force the lower back.',
    mistakes: 'Throwing the arms, pulling the head forward, or using momentum to sit fully upright.',
    shipSafety: 'Stable non-slip mat and enough overhead and leg clearance are required.'
  },
  {
    id: 'core_alternating_inside_outside_reach', name: 'Alternating Inside-Outside Leg Reach Crunch',
    equipmentRequired: ['bodyweight'], defaultReps: 10, difficulty: 3, pattern: 'trunk_rotation',
    technique: 'Lie supine with legs elevated and slightly apart. Curl the shoulders up with a small controlled rotation, reaching one arm between the legs and the other outside a leg. Lower with control and alternate sides. One reach to each side is one complete repetition.',
    mistakes: 'Twisting abruptly, pulling at the neck, or letting the legs swing.',
    shipSafety: 'Use a non-slip mat and a stable floor; stop if vessel movement disrupts body control.'
  },
  {
    id: 'core_db_bent_knee_crunch', name: 'Dumbbell Bent-Knee Crunch',
    equipmentRequired: ['fixed_dumbbells'], defaultReps: 8, difficulty: 3, pattern: 'trunk_flexion',
    technique: 'Lie supine with knees bent and feet off the floor. Hold one light dumbbell securely in both hands. Exhale while curling the upper trunk and drawing the bent knees toward the torso in a controlled, comfortable range. Return slowly while maintaining a secure two-hand grip.',
    mistakes: 'Swinging the dumbbell, yanking the knees, or moving the weight over the face without control.',
    shipSafety: 'Calm, stable indoor gym only; use a light verified dumbbell, secure grip and clear space.'
  },
  {
    id: 'core_db_straight_leg_toe_reach', name: 'Dumbbell Straight-Leg Toe-Reach Crunch',
    equipmentRequired: ['fixed_dumbbells'], defaultReps: 8, difficulty: 4, pattern: 'trunk_flexion',
    technique: 'Lie supine, lift the legs toward vertical without locking the knees, and hold one light dumbbell securely in both hands. Curl the shoulder blades gently from the floor and reach the weight toward the lower legs without forcing contact or swinging. Lower slowly.',
    mistakes: 'Snapping the torso upward, using a heavy dumbbell or losing control near the face.',
    shipSafety: 'Calm stable indoor gym, non-slip mat and secure light weight; discontinue if coordination is affected.'
  },
  {
    id: 'core_db_static_arm_vup', name: 'Dumbbell-Hold V-Up (Fixed Arms)',
    equipmentRequired: ['fixed_dumbbells'], defaultReps: 8, difficulty: 4, pattern: 'trunk_flexion',
    technique: 'Lie supine holding one light dumbbell securely with both hands and maintain the arms in a controlled fixed position relative to the torso. Raise the legs and upper trunk toward a shallow V shape without using the dumbbell as momentum. Lower slowly, controlling the lower back and avoiding swinging.',
    mistakes: 'Using arm movement to propel the trunk, dropping the weight toward the face, or forcing the lower back.',
    shipSafety: 'Calm stable indoor gym only with sufficient floor space and a verified light dumbbell.'
  }
];

export function registerRequestedCoreVariations() {
  for (const row of VARIATIONS) {
    if (EXERCISES.some(ex => ex.id === row.id)) continue;
    const {difficulty, pattern, ...fields} = row;
    EXERCISES.push({
      ...fields, muscleGroup: 'core', movementPattern: 'core', category: 'core',
      position: 'floor', safetyLevel: difficulty >= 4 ? 'high' : 'medium',
      seaStateAllowed: ['calm', 'slight'], defaultSets: 2,
      defaultDurationSec: null, defaultRestSec: 45,
      breathing: 'Exhale on the crunch or reach; inhale as you return. Do not hold your breath.',
      perSide: row.id === 'core_alternating_inside_outside_reach',
      source: 'User-provided fitness video screenshots; technique subject to full-video review.',
      catalog: {
        imported: true, status: 'Manual Review', setting: 'gym cabin',
        space: 'Mat-sized clear floor', bodyPosition: 'Supine', impact: 0,
        source: 'User screenshots (November 2026)', loadKind: row.equipmentRequired.includes('fixed_dumbbells') ? 'dumbbell' : null
      }
    });
    REPLACEMENT_META.set(row.id, {
      pattern, difficulty, variant: row.id
    });
  }
}
