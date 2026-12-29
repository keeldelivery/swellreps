/* SeaGym v0.0.11 — exercises; native ES module. */


let EQUIPMENT_LIST;
function _initializeExercises6() {
  EQUIPMENT_LIST = [['fixed_vertical_ladder', 'Fixed Vertical Ladder'], ['fixed_rail', 'Fixed Steel Handrail'], ['low_bar', 'Fixed Low Bar'], ['homemade_equipment', 'Welded / Homemade Gear'], ['bodyweight', 'Bodyweight'], ['exercise_mat', 'Exercise Mat'], ['resistance_bands', 'Resistance Bands'], ['pull_up_bar', 'Pull-Up Bar'], ['dip_bars', 'Dip Bars'], ['fixed_dumbbells', 'Fixed Dumbbells'], ['adjustable_dumbbells', 'Adjustable Dumbbells'], ['homemade_dumbbells', 'Homemade Dumbbells'], ['barbell', 'Barbell'], ['weight_plates', 'Weight Plates'], ['bench', 'Bench'], ['adjustable_bench', 'Adjustable Bench'], ['multigym', 'Multigym'], ['cable_machine', 'Cable Machine'], ['smith_machine', 'Smith Machine'], ['treadmill', 'Treadmill'], ['bike_or_elliptical', 'Bike / Elliptical · legacy type unconfirmed'], ['rowing_machine', 'Rowing Machine'], ['stationary_bike', 'Stationary Bike'], ['elliptical_trainer', 'Elliptical Trainer'], ['preacher_bench', 'Preacher / Scott Bench'], ['machine_shoulder_press', 'Shoulder Press Machine'], ['chest_supported_row_machine', 'Chest-Supported Row Machine'], ['leg_press_machine', 'Leg Press Machine'], ['seated_leg_curl_machine', 'Seated Leg Curl Machine']];
}
let EXERCISES;
function _initializeExercises7() {
  EXERCISES = [{
    id: 'ex_row',
    name: 'Machine or Multigym Row',
    muscleGroup: 'back',
    movementPattern: 'pull',
    equipmentRequired: ['multigym'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Sit tall, brace your core, pull the handle to your torso squeezing your shoulder blades together, then control the return.',
    breathing: 'Exhale as you pull, inhale as you release.',
    mistakes: 'Jerking the weight with momentum instead of a smooth pull; rounding the lower back.',
    shipSafety: 'Machine-based and seated — safe in moderate seas as long as the multigym is properly bolted down.',
    alternativeExerciseId: 'ex_bench_row'
  }, {
    id: 'ex_db_bench',
    name: 'Dumbbell Bench Press',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['fixed_dumbbells', 'bench'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'medium',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 75,
    technique: 'Lie on the bench, press dumbbells up over the chest until arms are extended, then lower with control to chest level.',
    breathing: 'Inhale on the way down, exhale as you press up.',
    mistakes: 'Flaring elbows too wide; letting the dumbbells drift and lose balance.',
    shipSafety: 'Requires a stable, calm-sea bench setup — avoid if the vessel is rolling.',
    alternativeExerciseId: 'ex_machine_chest'
  }, {
    id: 'ex_machine_chest',
    name: 'Machine Chest Press',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['multigym'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 75,
    technique: 'Sit with back flat against the pad, press the handles forward until arms extend, then return under control.',
    breathing: 'Exhale on the press, inhale on the return.',
    mistakes: 'Locking elbows hard at the top; letting the seat height put shoulders out of position.',
    shipSafety: 'Fixed-path machine — a good moderate-sea substitute for free-weight pressing.',
    alternativeExerciseId: 'ex_incline_pushup'
  }, {
    id: 'ex_goblet_squat',
    name: 'Goblet Squat',
    muscleGroup: 'legs',
    movementPattern: 'squat',
    equipmentRequired: ['fixed_dumbbells'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Hold a dumbbell vertically at chest height, sit hips back and down keeping chest tall, then drive back up.',
    breathing: 'Inhale on the descent, exhale as you stand.',
    mistakes: 'Letting knees cave inward; rising onto toes.',
    shipSafety: 'If rolling affects balance, reduce weight or widen your stance for extra stability.',
    alternativeExerciseId: 'ex_bw_squat'
  }, {
    id: 'ex_bench_row',
    name: 'Bench-Supported Dumbbell Row',
    muscleGroup: 'back',
    movementPattern: 'pull',
    equipmentRequired: ['fixed_dumbbells', 'bench'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 2,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Support one knee and hand on the bench, row the dumbbell to your hip keeping the elbow close to the body.',
    breathing: 'Exhale as you row, inhale as you lower.',
    mistakes: 'Twisting the torso to generate momentum; shrugging instead of pulling with the back.',
    shipSafety: 'Three points of contact with the bench make this a stable moderate-sea option.',
    alternativeExerciseId: 'ex_row'
  }, {
    id: 'ex_shoulder_press',
    name: 'Seated Dumbbell Shoulder Press',
    muscleGroup: 'shoulders',
    movementPattern: 'push',
    equipmentRequired: ['fixed_dumbbells', 'bench'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'medium',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Seated with back supported, press dumbbells overhead until arms extend, then lower to ear height.',
    breathing: 'Exhale on the press, inhale on the way down.',
    mistakes: 'Arching the lower back to press; flaring elbows out too far.',
    shipSafety: 'Overhead loading needs a calm, stable deck — skip in any rolling sea.',
    alternativeExerciseId: 'ex_incline_pushup'
  }, {
    id: 'ex_rdl',
    name: 'Romanian Deadlift',
    muscleGroup: 'legs',
    movementPattern: 'hinge',
    equipmentRequired: ['fixed_dumbbells'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'medium',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 75,
    technique: 'Hinge at the hips keeping a soft knee bend, lower dumbbells along your legs until you feel a hamstring stretch, then drive hips forward to stand.',
    breathing: 'Inhale on the way down, exhale as you stand up.',
    mistakes: 'Rounding the lower back; turning it into a squat instead of a hip hinge.',
    shipSafety: 'A hip-hinge under load needs a stable deck — calm seas only.',
    alternativeExerciseId: 'ex_glute_bridge'
  }, {
    id: 'ex_incline_pushup',
    name: 'Incline Push-Up',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['bench'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 9,
    defaultRestSec: 60,
    technique: 'Hands on a raised, stable surface, lower your chest toward it keeping your body in a straight line, then press back up.',
    breathing: 'Inhale down, exhale up.',
    mistakes: 'Letting hips sag or pike; flaring elbows to 90 degrees.',
    shipSafety: 'Bodyweight and low to the ground — one of the safer pressing options in moderate seas.',
    alternativeExerciseId: 'ex_machine_chest'
  }, {
    id: 'ex_curl',
    name: 'Dumbbell Bicep Curl',
    muscleGroup: 'arms',
    movementPattern: 'pull',
    equipmentRequired: ['fixed_dumbbells'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 45,
    technique: 'Elbows pinned to your sides, curl the dumbbells up toward your shoulders, then lower under control.',
    breathing: 'Exhale on the curl, inhale on the lower.',
    mistakes: 'Swinging the torso to sling the weight up; letting elbows drift forward.',
    shipSafety: 'Low, controlled and easy to stabilize — fine in moderate seas.',
    alternativeExerciseId: 'ex_cable_curl'
  }, {
    id: 'ex_cable_curl',
    name: 'Cable Bicep Curl',
    muscleGroup: 'arms',
    movementPattern: 'pull',
    equipmentRequired: ['cable_machine'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 45,
    technique: 'Stand tall, curl the cable handle up toward your shoulders keeping elbows fixed at your sides.',
    breathing: 'Exhale on the curl, inhale on the release.',
    mistakes: 'Leaning back to cheat the weight up.',
    shipSafety: 'Fixed cable path keeps this stable in a moderate sea.',
    alternativeExerciseId: 'ex_curl'
  }, {
    id: 'ex_hammer_curl',
    name: 'Cross Body Hammer Curl',
    muscleGroup: 'arms',
    movementPattern: 'pull',
    equipmentRequired: ['fixed_dumbbells'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 45,
    technique: 'Curl one dumbbell diagonally across your body toward the opposite shoulder, palm facing in throughout.',
    breathing: 'Exhale on the curl, inhale on the lower.',
    mistakes: 'Using shoulder momentum instead of the arm.',
    shipSafety: 'Low-load, single-arm — easy to balance on a moving deck.',
    alternativeExerciseId: 'ex_curl'
  }, {
    id: 'ex_cable_fly',
    name: 'Cable Crossover Fly',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['cable_machine'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'medium',
    category: 'main',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Standing centered between the pulleys, sweep the handles together in front of your chest with a slight elbow bend.',
    breathing: 'Exhale as you bring hands together, inhale as you open back up.',
    mistakes: 'Turning it into a press by bending the elbows too much.',
    shipSafety: 'Wide stance under tension — best kept to calm seas.',
    alternativeExerciseId: 'ex_incline_pushup'
  }, {
    id: 'ex_superman',
    name: 'Superman',
    muscleGroup: 'back',
    movementPattern: 'extension',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'core',
    defaultSets: 3,
    defaultReps: 12,
    defaultRestSec: 30,
    technique: 'Lie face down with forehead toward the mat and arms comfortably extended. Gently tighten the abdomen. Lift your arms, chest and legs just a few centimetres from the floor without forcing a high back arch. Hold briefly, lower with control and keep the neck aligned.',
    breathing: 'Exhale as you lift, inhale as you lower.',
    mistakes: 'Yanking the neck up instead of lifting the whole torso smoothly.',
    shipSafety: 'Floor-based with a low center of gravity — safe across most conditions.',
    alternativeExerciseId: 'ex_bird_dog'
  }, {
    id: 'ex_bicycle_crunch',
    name: 'Bicycle Crunch',
    muscleGroup: 'core',
    movementPattern: 'flexion',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'core',
    defaultSets: 3,
    defaultReps: 16,
    defaultRestSec: 30,
    technique: 'Lying on your back, bring opposite elbow to opposite knee in a smooth pedaling motion.',
    breathing: 'Exhale as you twist toward each knee.',
    mistakes: 'Pulling on the neck with your hands; rushing the tempo.',
    shipSafety: 'Low to the floor — well suited to a moving deck.',
    alternativeExerciseId: 'ex_dead_bug'
  }, {
    id: 'ex_plank',
    name: 'Plank',
    muscleGroup: 'core',
    movementPattern: 'isometric',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'core',
    defaultSets: 3,
    defaultDurationSec: 45,
    defaultRestSec: 30,
    technique: 'Forearms and toes on the mat, body in one straight line from head to heels, brace your core throughout.',
    breathing: 'Steady, controlled breathing — never hold your breath.',
    mistakes: 'Letting hips sag or pike up.',
    shipSafety: 'Low, stable and bodyweight-only — safe even in rougher conditions.',
    alternativeExerciseId: 'ex_dead_bug'
  }, {
    id: 'ex_dead_bug',
    name: 'Dead Bug',
    muscleGroup: 'core',
    movementPattern: 'anti-extension',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'recovery',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 20,
    technique: 'Lying on your back, arms and knees up, slowly extend opposite arm and leg while keeping your lower back pressed into the mat.',
    breathing: 'Exhale as you extend, inhale as you return.',
    mistakes: 'Letting the lower back arch off the mat.',
    shipSafety: 'Fully supported on the floor — the safest option in rough seas.',
    alternativeExerciseId: 'ex_bird_dog'
  }, {
    id: 'ex_bird_dog',
    name: 'Bird Dog',
    muscleGroup: 'core',
    movementPattern: 'anti-rotation',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'recovery',
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSec: 20,
    technique: 'On hands and knees, extend opposite arm and leg until level with your torso, hold briefly, then switch sides.',
    breathing: 'Exhale as you extend, inhale as you return.',
    mistakes: 'Rotating the hips instead of keeping them square to the floor.',
    shipSafety: 'Four points of contact — stable even in rough conditions if performed slowly.',
    alternativeExerciseId: 'ex_dead_bug'
  }, {
    id: 'ex_glute_bridge',
    name: 'Glute Bridge',
    muscleGroup: 'legs',
    movementPattern: 'hinge',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'recovery',
    defaultSets: 3,
    defaultReps: 12,
    defaultRestSec: 20,
    technique: 'Lying on your back with knees bent, drive through your heels to lift your hips until your body forms a straight line, then lower.',
    breathing: 'Exhale as you lift, inhale as you lower.',
    mistakes: 'Overarching the lower back at the top instead of squeezing the glutes.',
    shipSafety: 'Floor-based and very stable — appropriate for rough sea recovery sessions.',
    alternativeExerciseId: 'ex_dead_bug'
  }, {
    id: 'ex_side_plank',
    name: 'Side Plank',
    muscleGroup: 'core',
    movementPattern: 'isometric',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'recovery',
    defaultSets: 2,
    defaultDurationSec: 30,
    defaultRestSec: 20,
    technique: 'Forearm and outer foot on the mat, lift your hips so your body forms a straight line, hold, then switch sides.',
    breathing: 'Steady breathing throughout, avoid holding your breath.',
    mistakes: 'Letting the hips drop toward the floor.',
    shipSafety: 'Low and bodyweight-only — safe in rough conditions if kept brief.',
    alternativeExerciseId: 'ex_dead_bug'
  }, {
    id: 'ex_cardio_bike',
    name: 'Bike / Elliptical Easy Cardio',
    muscleGroup: 'cardio',
    movementPattern: 'cardio',
    equipmentRequired: ['bike_or_elliptical'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'warmup_cardio',
    defaultDurationSec: 600,
    defaultRestSec: 0,
    technique: 'Maintain an easy, conversational pace with a light, steady resistance.',
    breathing: 'Relaxed, rhythmic breathing matched to your pace.',
    mistakes: 'Starting too fast; gripping the handles too tightly.',
    shipSafety: 'Seated and low-impact — the preferred cardio option once seas pick up.',
    alternativeExerciseId: 'ex_treadmill_walk'
  }, {
    id: 'ex_treadmill_walk',
    name: 'Safe Treadmill Walk',
    muscleGroup: 'cardio',
    movementPattern: 'cardio',
    equipmentRequired: ['treadmill'],
    seaStateAllowed: ['calm', 'moderate'],
    safetyLevel: 'low',
    category: 'warmup_cardio',
    defaultDurationSec: 600,
    defaultRestSec: 0,
    technique: 'Walk at a brisk but controlled pace, keeping a hand near the rail for balance if needed.',
    breathing: 'Steady nasal or mixed breathing at a conversational pace.',
    mistakes: 'Jogging or running when the deck is moving — walking pace only underway.',
    shipSafety: 'Walking pace only in any sea beyond calm — never jog or run on a moving deck.',
    alternativeExerciseId: 'ex_cardio_bike'
  }, {
    id: 'ex_bw_squat',
    name: 'Bodyweight Squat',
    muscleGroup: 'legs',
    movementPattern: 'squat',
    equipmentRequired: ['bodyweight'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'warmup_cardio',
    defaultReps: 12,
    defaultRestSec: 20,
    technique: 'Feet shoulder-width apart, sit hips back and down keeping your chest tall, then stand back up.',
    breathing: 'Inhale down, exhale up.',
    mistakes: 'Letting knees cave in; heels lifting off the floor.',
    shipSafety: 'Bodyweight and low-risk — a reliable warm-up in almost any condition.',
    alternativeExerciseId: 'ex_glute_bridge'
  }, {
    id: 'ex_breathing',
    name: 'Box Breathing',
    muscleGroup: 'recovery',
    movementPattern: 'breathing',
    equipmentRequired: ['bodyweight'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'cooldown',
    defaultDurationSec: 120,
    defaultRestSec: 0,
    technique: 'Inhale for 4 counts, hold for 4, exhale for 4, hold for 4. Repeat seated or lying comfortably.',
    breathing: 'This exercise is breathing itself — stay slow and controlled.',
    mistakes: 'Forcing the breath instead of keeping it smooth.',
    shipSafety: 'Can be done anywhere on the vessel, in any sea state.',
    alternativeExerciseId: null
  }, {
    id: 'ex_stretch_general',
    name: 'Gentle Full-Body Stretch',
    muscleGroup: 'recovery',
    movementPattern: 'stretch',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'cooldown',
    defaultDurationSec: 180,
    defaultRestSec: 0,
    technique: 'Move slowly through chest, hip flexor, hamstring and back stretches, holding each for 20-30 seconds.',
    breathing: 'Slow, relaxed breathing into each stretch.',
    mistakes: 'Bouncing into a stretch instead of easing in gradually.',
    shipSafety: 'Low-intensity and grounded — appropriate for any sea state.',
    alternativeExerciseId: null
  }, {
    id: 'ex_catcow',
    name: 'Cat-Cow',
    muscleGroup: 'recovery',
    movementPattern: 'mobility',
    equipmentRequired: ['exercise_mat'],
    seaStateAllowed: ['calm', 'moderate', 'rough'],
    safetyLevel: 'low',
    category: 'recovery',
    defaultReps: 10,
    defaultRestSec: 15,
    technique: 'On hands and knees, alternate slowly between arching your back up and dipping it down, moving with your breath.',
    breathing: 'Inhale as you arch down, exhale as you round up.',
    mistakes: 'Moving too fast instead of flowing gently with the breath.',
    shipSafety: 'Four points of contact and slow tempo make this safe even in rough seas.',
    alternativeExerciseId: 'ex_bird_dog'
  }];
}
let MASTER_SELECTION;
function _initializeExercises8() {
  MASTER_SELECTION = [['SG-0001', 'Bodyweight Squat', 'legs', 'squat', 'bodyweight', 'standing', false, 12], ['SG-0004', 'Wall Sit', 'legs', 'squat', 'bodyweight', 'supported', true, 40], ['SG-0007', 'Wide-Stance / Sumo Squat', 'legs', 'squat', 'bodyweight', 'standing', false, 12], ['SG-0010', 'Goblet Squat', 'legs', 'squat', 'fixed_dumbbells', 'standing', false, 10], ['SG-0016', 'Supported Split Squat', 'legs', 'squat', 'fixed_rail', 'supported', false, 10], ['SG-0019', 'Supported Reverse Lunge', 'legs', 'lunge', 'fixed_rail', 'supported', false, 10], ['SG-0025', 'Supported Step-Up', 'legs', 'step', 'fixed_rail', 'supported', false, 10], ['SG-0031', 'Dumbbell Romanian Deadlift', 'legs', 'hinge', 'fixed_dumbbells', 'standing', false, 10], ['SG-0040', 'Single-Leg Glute Bridge', 'legs', 'hinge', 'exercise_mat', 'floor', false, 10], ['SG-0046', 'Fire Hydrant', 'glutes', 'core', 'exercise_mat', 'floor', false, 12], ['SG-0052', 'Standing Calf Raise', 'calves', 'squat', 'bodyweight', 'standing', false, 15], ['SG-0055', 'Wall Tibialis Raise', 'calves', 'mobility', 'bodyweight', 'supported', false, 12], ['SG-0058', 'Incline Push-Up', 'chest', 'push', 'fixed_rail', 'inclined', false, 10], ['SG-0061', 'Tempo Push-Up', 'chest', 'push', 'bodyweight', 'floor', false, 8], ['SG-0064', 'Close-Grip Push-Up', 'triceps', 'push', 'bodyweight', 'floor', false, 8], ['SG-0067', 'Hand-Release Push-Up', 'chest', 'push', 'exercise_mat', 'floor', false, 8], ['SG-0070', 'Scapular Push-Up', 'shoulders', 'push', 'exercise_mat', 'floor', false, 10], ['SG-0073', 'Dumbbell Floor Press', 'chest', 'push', 'fixed_dumbbells', 'floor', false, 10], ['SG-0082', 'Machine Chest Press', 'chest', 'push', 'multigym', 'seated', false, 10], ['SG-0091', 'Seated Dumbbell Shoulder Press', 'shoulders', 'push', 'fixed_dumbbells', 'seated', false, 10], ['SG-0103', 'Band Pull-Apart', 'shoulders', 'pull', 'resistance_bands', 'seated', false, 12], ['SG-0106', 'Band External Rotation – Elbows by Sides', 'shoulders', 'pull', 'resistance_bands', 'seated', false, 12], ['SG-0109', 'Inverted Row / Australian Row', 'back', 'pull', 'low_bar', 'inclined', false, 10], ['SG-0112', 'Pull-Up', 'back', 'pull', 'pull_up_bar', 'hanging', false, 6], ['SG-0121', 'Incline Dumbbell Row', 'back', 'pull', 'fixed_dumbbells', 'supported', false, 10], ['SG-0130', 'Seated Cable Row', 'back', 'pull', 'cable_machine', 'seated', false, 10], ['SG-0133', 'Machine Row', 'back', 'pull', 'multigym', 'seated', false, 10], ['SG-0136', 'Band Seated Row – Fixed Anchor', 'back', 'pull', 'resistance_bands', 'seated', false, 12], ['SG-0139', 'Lat Pulldown', 'back', 'pull', 'multigym', 'seated', false, 10], ['SG-0145', 'Band Lat Pulldown – Seated', 'back', 'pull', 'resistance_bands', 'seated', false, 12], ['SG-0151', 'Alternating Dumbbell Curl – Seated', 'arms', 'arms', 'fixed_dumbbells', 'seated', false, 10], ['SG-0154', 'Concentration Curl', 'arms', 'arms', 'fixed_dumbbells', 'seated', false, 10], ['SG-0157', 'Band Biceps Curl – Seated', 'arms', 'arms', 'resistance_bands', 'seated', false, 12]];
}
let EXTRA_MASTER;
function _initializeExercises10() {
  EXTRA_MASTER = MASTER_SELECTION.map(([id, name, muscleGroup, movementPattern, eq, position, timed, count]) => ({
    id,
    name,
    muscleGroup,
    movementPattern,
    position,
    equipmentRequired: eq === 'bodyweight' ? ['bodyweight'] : [eq],
    seaStateAllowed: ['calm', 'slight', 'moderate'],
    category: movementPattern === 'core' ? 'core' : 'main',
    safetyLevel: 'review',
    defaultSets: position === 'floor' ? 2 : 3,
    ...(timed ? {
      defaultDurationSec: count
    } : {
      defaultReps: count
    }),
    defaultRestSec: 45,
    technique: 'Move slowly with controlled range of motion; use a stable setup appropriate to the vessel movement.',
    breathing: 'Breathe continuously; avoid breath-holding.',
    mistakes: 'Rushing or losing controlled positioning.',
    shipSafety: 'Review the actual support, clearance and vessel motion before starting.',
    alternativeExerciseId: null,
    source: 'SeaGym Master Library v1 (Google Drive)'
  }));
}
let ROUGH_EXERCISES;
function _initializeExercises11() {
  ROUGH_EXERCISES = [{
    id: 'r_floor_push',
    name: 'Low Incline / Knee Push-Up',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultReps: 8,
    defaultSets: 3,
    defaultRestSec: 40,
    technique: 'Hands and knees or toes on a clear, stable floor. Keep motion small and controlled.'
  }, {
    id: 'r_deadbug',
    name: 'Dead Bug',
    muscleGroup: 'core',
    movementPattern: 'core',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultReps: 8,
    defaultSets: 3,
    defaultRestSec: 25,
    technique: 'Lie on back and slowly extend opposite arm and leg without arching.'
  }, {
    id: 'r_bridge',
    name: 'Glute Bridge',
    muscleGroup: 'legs',
    movementPattern: 'hinge',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultReps: 12,
    defaultSets: 3,
    defaultRestSec: 25,
    technique: 'Lie on back, feet planted, lift hips gently and lower.'
  }, {
    id: 'r_plank',
    name: 'Low Plank',
    muscleGroup: 'core',
    movementPattern: 'core',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultDurationSec: 25,
    defaultSets: 2,
    defaultRestSec: 30,
    technique: 'Keep elbows and toes on the floor, stop when stable form cannot be held.'
  }, {
    id: 'r_crunch',
    name: 'Controlled Crunch',
    muscleGroup: 'core',
    movementPattern: 'core',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultReps: 12,
    defaultSets: 2,
    defaultRestSec: 25,
    technique: 'Small curl up from floor without pulling the neck.'
  }, {
    id: 'r_catcow',
    name: 'Cat-Cow Mobility',
    muscleGroup: 'recovery',
    movementPattern: 'mobility',
    equipmentRequired: ['bodyweight'],
    position: 'floor',
    defaultReps: 10,
    defaultSets: 2,
    defaultRestSec: 20,
    technique: 'Move slowly on hands and knees through a comfortable range.'
  }, {
    id: 'r_lowrow',
    name: 'Low Fixed-Bar Incline Row',
    muscleGroup: 'back',
    movementPattern: 'pull',
    equipmentRequired: ['low_bar'],
    position: 'inclined',
    defaultReps: 8,
    defaultSets: 3,
    defaultRestSec: 45,
    technique: 'Feet stay on deck, body inclined under a low rigid bar. Keep both feet planted and use only a secure fixed structure.'
  }, {
    id: 'r_wallpush',
    name: 'Wall Push-Up',
    muscleGroup: 'chest',
    movementPattern: 'push',
    equipmentRequired: ['bodyweight'],
    position: 'supported',
    defaultReps: 12,
    defaultSets: 2,
    defaultRestSec: 35,
    technique: 'Hands on a fixed bulkhead at comfortable height, controlled small-range push-up.'
  }].map(x => ({
    ...x,
    seaStateAllowed: ['rough'],
    category: x.movementPattern === 'mobility' ? 'recovery' : 'main',
    safetyLevel: 'rough_candidate',
    breathing: 'Keep breathing normally.',
    mistakes: 'Stop if unable to maintain controlled support.',
    shipSafety: 'Bodyweight only. Suitability depends on current vessel movement and available clear space.',
    alternativeExerciseId: null
  }));
}
let CORE_DETAILS;
function _initializeExercises12() {
  CORE_DETAILS = {
    'SG-0204': {
      perSide: true,
      defaultSets: 2,
      defaultRestSec: 50,
      seaStateAllowed: ['calm', 'slight'],
      technique: 'Start in a high plank, hands under shoulders. Brace abdomen and slowly bring one knee toward the chest without bouncing or twisting the hips. Replace that foot, then repeat with the opposite leg. Perform 8 controlled repetitions PER LEG (16 total) for each set.',
      breathing: 'Exhale on the knee drive and inhale as the foot returns.',
      mistakes: 'Running or rocking the hips, sagging lower back, hands slipping.',
      shipSafety: 'Dry nonslip floor; stop if motion disturbs hand or foot support.'
    },
    'SG-0207': {
      defaultSets: 2,
      defaultRestSec: 40,
      seaStateAllowed: ['calm', 'slight'],
      technique: 'Start on hands and knees, wrists under shoulders and knees under hips. Brace abdomen, tuck toes and raise both knees only a few centimetres from the mat. Keep back neutral and pelvis steady. Hold for the target seconds, lower knees under control.',
      breathing: 'Keep breathing naturally throughout the hold.',
      mistakes: 'Rounding or arching the back, shifting onto fingertips, holding the breath.',
      shipSafety: 'Use a clear dry nonslip floor; exclude when sudden vessel motion prevents stable support.'
    }
  };
}
let SHORT_LABELS;
function _initializeExercises15() {
  SHORT_LABELS = {
    ex_row: 'Row',
    ex_db_bench: 'DB Bench',
    ex_machine_chest: 'Chest Press',
    ex_goblet_squat: 'Goblet Squat',
    ex_bench_row: 'Bench Row',
    ex_shoulder_press: 'Shoulder Press',
    ex_rdl: 'RDL',
    ex_incline_pushup: 'Incline Push-Up',
    ex_curl: 'DB Curl',
    ex_cable_curl: 'Cable Curl',
    ex_hammer_curl: 'Hammer Curl',
    ex_cable_fly: 'Cable Fly',
    ex_superman: 'Superman',
    ex_bicycle_crunch: 'Bicycle Crunch',
    ex_plank: 'Plank',
    ex_dead_bug: 'Dead Bug',
    ex_bird_dog: 'Bird Dog',
    ex_glute_bridge: 'Glute Bridge',
    ex_side_plank: 'Side Plank',
    ex_cardio_bike: 'Bike / Elliptical',
    ex_treadmill_walk: 'Treadmill Walk',
    ex_bw_squat: 'BW Squat',
    ex_breathing: 'Breathing',
    ex_stretch_general: 'Stretch',
    ex_catcow: 'Cat-Cow'
  };
}
let EXTRA_FIELDS;
function _initializeExercises16() {
  EXTRA_FIELDS = {
    ex_treadmill_walk: [{
      key: 'inclinePercent',
      label: 'Incline (%)',
      default: 1,
      step: 0.5
    }],
    ex_cardio_bike: [{
      key: 'resistanceLevel',
      label: 'Resistance',
      default: 5,
      step: 1
    }]
  };
}
let TEACHING;
function _initializeExercises18() {
  TEACHING = {
    'SG-0001': 'Stand with feet about shoulder-width, toes slightly out. Keep heels down; bend hips and knees together, sit down between your feet, then press through the whole foot to stand. One down-and-up is one rep.',
    'SG-0004': 'This is a STATIC HOLD, not repeated squats. Place your upper back and pelvis against a fixed wall; keep your natural lower-back curve. Walk feet forward and slide down to a comfortable depth, thighs no lower than parallel to the deck and shins roughly vertical. Keep knees tracking over toes. Hold still and breathe; slide up to finish. A higher position makes it easier.',
    'SG-0007': 'Stand wider than shoulder-width with toes turned slightly out. Bend knees in the direction of the toes and lower hips between your feet; keep heels down and chest tall, then stand. One descent and return is one rep.',
    'SG-0010': 'Hold one dumbbell close to the chest with both hands. With feet shoulder-width and heels down, bend knees and hips, lower as far as you can control, then stand. Keep knees following toes; do not round your back.',
    'SG-0016': 'Hold a fixed rail lightly. Place one foot ahead and one behind, both staying planted. Bend both knees to lower straight down, then push through the front foot to rise. Finish all reps on the first leg, switch legs, and repeat. That is one set.',
    'SG-0019': 'Hold a fixed rail. Step one foot back, bend both knees and lower under control; push through the front foot and return to standing. Complete all reps with one lead leg, then change legs. Keep chest upright and front heel down.',
    'SG-0025': 'Use a fixed, low step and hold the rail. Put the whole lead foot on the step, press through it to stand on the step, then step back down slowly. Complete one leg, then the other. Do not jump or push hard off the trailing foot.',
    'SG-0031': 'Hold dumbbells in front of thighs. Soften knees and push hips back while the weights travel close to the legs. Stop before the back rounds, then squeeze glutes to stand. Keep the spine long; this is a hip hinge, not a squat.',
    'SG-0040': 'Lie on your back with one knee bent and that foot planted; lift the other foot. Press through the planted heel to lift hips until shoulders, hips and knee align, then lower. Keep pelvis level. Complete one leg, then the other.',
    'SG-0046': 'Start on hands and knees: hands below shoulders, knees below hips, spine neutral and eyes on the deck. Keep one knee bent about 90°. Lift it sideways only as far as the pelvis stays level, then lower to the start. Do not rotate the torso or arch the back. Complete one leg, then the other; lifting and lowering once is one rep.',
    'SG-0052': 'Stand with feet hip-width and fingers on a wall for balance. Rise onto both forefeet, pause briefly, then lower both heels slowly. Keep ankles upright. One rise and lower together is one rep.',
    'SG-0055': 'Lean your back against a fixed wall, heels on the deck slightly ahead of you. Keep heels planted, lift both sets of toes toward your shins, then lower them. Keep knees softly bent and movement at the ankles.',
    'SG-0058': 'Grip a fixed rail at a comfortable height, hands slightly wider than shoulders. Step back so head, hips and heels form a line. Bend elbows about 30–45° from your torso, lower chest toward the rail, then press back. Keep hips in line.',
    'SG-0061': 'Place hands just wider than shoulders, fingers forward; use toes or knees for support. Keep head, trunk and hips in a straight line. LOWER your chest for 3 seconds, then PRESS UP for 3 seconds: one full 6-second cycle is one rep. Keep elbows about 30–45° from the torso. The optional tempo timer cues each phase; log the reps you actually finish.',
    'SG-0064': 'Start on toes or knees, hands just inside shoulder-width. Keep elbows close to the ribs, lower chest toward the deck and press up. Keep body straight. A diamond hand position is optional only if wrists and shoulders feel comfortable.',
    'SG-0067': 'Start in a push-up position. Lower chest gently to the deck, briefly lift hands without lifting the chest, replace hands and press up as one unit. Use knees if needed. Do not let hips rise before shoulders.',
    'SG-0070': 'Start in a high plank on toes or knees with straight elbows. Without bending elbows, let chest sink slightly between shoulders as shoulder blades come together, then push the deck away to spread them. Keep trunk still; use a small range.',
    'SG-0073': 'Lie on your back, knees bent and feet down. Hold dumbbells above the chest. Lower with elbows about 30–45° from the torso until upper arms gently touch the deck; press back up. Do not bounce or slam elbows.',
    'SG-0082': 'Adjust the machine seat so handles are at mid-chest height. Sit with back supported and feet planted. Press handles forward without snapping elbows straight, then return slowly until chest stretches comfortably.',
    'SG-0091': 'Sit on a stable bench with back support, feet planted. Hold dumbbells near ear height, wrists above elbows. Press overhead without arching the back, then lower under control. Use a load you can keep steady.',
    'SG-0103': 'Sit upright and hold a band at shoulder height with arms forward and elbows softly bent. Pull hands apart until the band approaches the chest, then return slowly. Keep shoulders down; do not shrug or arch.',
    'SG-0106': 'Sit upright with elbows bent 90° and tucked by your sides, holding a light band between hands. Keep elbows fixed and rotate forearms outward to stretch the band; return slowly. Both arms move together: out and back is one rep.',
    'SG-0109': 'Lie inclined under a fixed low bar with feet planted. Grip just wider than shoulders; keep body straight and pull chest toward the bar, then lower slowly. Bend knees to make it easier. Do not swing or use a hanging position.',
    'SG-0112': 'Grip a fixed pull-up bar slightly wider than shoulders. Start with shoulders engaged; pull until chin clears the bar without swinging, then lower under control. Keep ribs down; use only reps you can control.',
    'SG-0121': 'Lie chest-down on an incline bench, feet firmly planted and dumbbells hanging below shoulders. Pull elbows toward hips and squeeze shoulder blades; lower slowly. Keep chest against the pad and avoid shrugging.',
    'SG-0130': 'Sit at the cable row with feet supported and knees slightly bent. Keep torso upright, pull the handle toward lower ribs, then extend arms slowly. Do not rock the torso or round the lower back.',
    'SG-0133': 'Adjust the row machine so handles are reachable with chest supported. Pull handles toward ribs while keeping shoulders away from ears, then return slowly. Keep chest against the pad.',
    'SG-0136': 'Sit facing a fixed band anchor at torso height, legs comfortably supported. Start with arms forward, pull elbows back toward ribs, then release slowly. Keep torso upright; keep the band clear of your face.',
    'SG-0139': 'Sit facing the lat-pulldown machine, thighs secured under the pad and feet planted. Pull the bar toward upper chest with elbows moving down, then release slowly overhead. Do not pull behind the neck or swing.',
    'SG-0145': 'Sit facing a fixed band anchor above you. With ribs down, pull elbows toward your sides, bringing hands toward upper chest; return slowly. Keep torso steady and band away from face.',
    'SG-0151': 'Sit upright, feet planted, arms beside the torso and palms forward. Curl one dumbbell toward the shoulder without moving the elbow, lower slowly, then change arms. Finish the stated reps on EACH arm.',
    'SG-0154': 'Sit with feet wide, support the back of one upper arm against the inside of that thigh. Curl the dumbbell without swinging, then lower slowly. Finish one arm, then the other.',
    'SG-0157': 'Sit upright on a stable seat with a band secured under both feet. Keep elbows beside the torso, curl both hands toward shoulders, then lower slowly. Both arms together: up and down is one rep.'
  };
}
let SIDE_REPS;
function _initializeExercises19() {
  SIDE_REPS = new Set(['ex_bench_row', 'ex_hammer_curl', 'ex_dead_bug', 'ex_bird_dog', 'SG-0016', 'SG-0019', 'SG-0025', 'SG-0040', 'SG-0046', 'SG-0151', 'SG-0154', 'r_deadbug', 'SG-0204']);
}
let SIDES_TIME;
function _initializeExercises20() {
  SIDES_TIME = new Set(['ex_side_plank']);
}
let EXTRA_TEACHING;
function _initializeExercises21() {
  EXTRA_TEACHING = {
    ex_dead_bug: 'Lie on your back, arms pointing up, hips and knees bent 90°. Keep lower back gently against the deck. Slowly extend one leg and the opposite arm, stop before your back arches, then return. Alternate sides; each extension and return counts as one rep on that side.',
    ex_bird_dog: 'On hands and knees, hands under shoulders and knees under hips, keep back neutral. Reach one arm forward and the opposite leg back to torso height, pause briefly, then return. Alternate sides without twisting hips or arching back. Each reach and return is one rep on that side.',
    ex_side_plank: 'STATIC HOLD. Lie on one side, elbow directly below shoulder. Use stacked feet or bent knees. Lift hips to form a straight line and hold still while breathing. The timer gives the target on the first side, 3 seconds to switch, then the same target on the other side. Both sides make one set.',
    ex_plank: 'STATIC HOLD. Place forearms on the deck, elbows under shoulders, legs extended and toes down. Keep head, hips and heels in one line. Brace gently and breathe; do not move up and down. Use knees for an easier hold.',
    ex_bicycle_crunch: 'Lie on your back with fingers resting lightly at the head. Turn the chest to bring one shoulder toward the opposite bent knee while extending the other leg, then change sides. Do not pull your neck. The stated count is TOTAL alternating movements: half per side.',
    ex_catcow: 'On hands and knees, exhale and round the back gently toward the ceiling, then inhale and return through neutral into a small comfortable arch. Keep elbows straight; do not force the neck. One round-and-arch cycle is one rep.',
    ex_stretch_general: 'Stay seated or on the deck. For the first third of the timer, sit with one leg extended and hinge gently toward it, switching legs halfway. For the second third, lie on your back and gently bring one knee toward the chest, then switch. For the final third, sit tall, clasp hands ahead and reach forward to stretch the upper back. Hold each position without bouncing; use a comfortable range.'
  };
}
function findExercise(id) {
  return EXERCISES.find(e => e.id === id);
}
let REPLACEMENT_META;
function _initializeExercises51() {
  REPLACEMENT_META = new Map();
}
function replacementMeta(ex) {
  return REPLACEMENT_META.get(ex.id) || {
    pattern: ex.movementPattern,
    difficulty: 3,
    variant: ex.id
  };
}
let CURATED_V5;
function _initializeExercises56() {
  CURATED_V5 = [{
    "id": "SG-0030",
    "name": "Bodyweight Hip Hinge",
    "muscleGroup": "legs",
    "movementPattern": "hinge",
    "equipmentRequired": ["bodyweight"],
    "position": "standing",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Stand with feet hip-width and knees soft. Slide your hips back while keeping your back long and weight over mid-foot. Stop when the hamstrings tighten without rounding, then squeeze the glutes to stand. This is a hip movement, not a deep squat.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0030",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 31
    },
    "meta": {
      "pattern": "hip_hinge",
      "variant": "bw_hinge",
      "difficulty": 1
    }
  }, {
    "id": "SG-0047",
    "name": "Side-Lying Hip Abduction",
    "muscleGroup": "glutes",
    "movementPattern": "hinge",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": true,
    "technique": "Lie on your side with the lower knee bent and the top leg straight. Keep hips stacked and toes facing forward. Lift the top leg a small distance without rolling the pelvis back, then lower slowly. Complete the stated reps on each side.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0047",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 48
    },
    "meta": {
      "pattern": "hip_abduction",
      "variant": "side_hip",
      "difficulty": 1
    }
  }, {
    "id": "SG-0048",
    "name": "Clamshell",
    "muscleGroup": "glutes",
    "movementPattern": "hinge",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 12,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": true,
    "technique": "Lie on your side with hips and knees bent and heels together. Keeping the pelvis stacked, open the top knee only as far as the hips stay still, then close it slowly. No band is required. Complete the target on each side.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0048",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 49
    },
    "meta": {
      "pattern": "hip_abduction",
      "variant": "clamshell",
      "difficulty": 1
    }
  }, {
    "id": "SG-0060",
    "name": "Standard Push-Up",
    "muscleGroup": "chest",
    "movementPattern": "push",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 8,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Place hands just wider than shoulders and extend both legs. Brace abdomen and glutes so head, trunk and hips move together. Bend elbows about 30–45 degrees from the torso to lower the chest, then press back up without letting the waist sag. One down-and-up movement is one total rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0060",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 61
    },
    "meta": {
      "pattern": "horizontal_push",
      "variant": "standard_push",
      "difficulty": 3
    }
  }, {
    "id": "SG-0095",
    "name": "Machine Shoulder Press",
    "muscleGroup": "shoulders",
    "movementPattern": "push",
    "equipmentRequired": ["machine_shoulder_press"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Use a secured shoulder-press machine. Adjust the seat so the handles begin near shoulder height. Keep the back against the pad and ribs down. Press upward without locking elbows hard or arching, then lower under control to the comfortable start. Use only the machine's intended handles and adjustments.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0095",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 96
    },
    "meta": {
      "pattern": "vertical_push",
      "variant": "machine_shoulder",
      "difficulty": 2
    }
  }, {
    "id": "SG-0098",
    "name": "Dumbbell Lateral Raise – Seated",
    "muscleGroup": "shoulders",
    "movementPattern": "arms",
    "equipmentRequired": ["fixed_dumbbells", "bench"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Sit tall on a stable bench with light dumbbells at the sides and elbows softly bent. Raise both arms out to the sides to a comfortable height no higher than shoulders. Keep shoulders away from ears; lower slowly without swinging. Both arms moving together count as one rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0098",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 99
    },
    "meta": {
      "pattern": "shoulder_abduction",
      "variant": "seated_lateral",
      "difficulty": 2
    }
  }, {
    "id": "SG-0134",
    "name": "Chest-Supported Machine Row",
    "muscleGroup": "back",
    "movementPattern": "pull",
    "equipmentRequired": ["chest_supported_row_machine"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Adjust the chest-supported row machine so the chest rests comfortably against the pad and both feet are planted. Pull the intended handles toward the lower ribs while keeping the chest on the pad. Pause briefly, then extend the arms without rounding or shrugging.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0134",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 135
    },
    "meta": {
      "pattern": "horizontal_pull",
      "variant": "machine_chest_row",
      "difficulty": 2
    }
  }, {
    "id": "SG-0161",
    "name": "Cable Triceps Pushdown",
    "muscleGroup": "arms",
    "movementPattern": "arms",
    "equipmentRequired": ["cable_machine"],
    "position": "standing",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Use the intended high-pulley bar or rope attachment on a secured cable station. Stand steadily with elbows beside the ribs. Extend the elbows to press down without moving the shoulders or locking hard, then return slowly. Do not lean bodyweight into the cable.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0161",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 162
    },
    "meta": {
      "pattern": "elbow_extension",
      "variant": "cable_pushdown",
      "difficulty": 2
    }
  }, {
    "id": "SG-0168",
    "name": "Close-Grip Dumbbell Floor Press",
    "muscleGroup": "arms",
    "movementPattern": "push",
    "equipmentRequired": ["fixed_dumbbells"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Lie on the floor with knees bent. Hold dumbbells over the chest, palms facing each other, elbows close to the body. Lower until upper arms gently meet the floor, pause without bouncing, then press both weights up. Keep wrists stacked over elbows; one simultaneous press is one rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0168",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 169
    },
    "meta": {
      "pattern": "horizontal_push",
      "variant": "close_db_floor",
      "difficulty": 2
    }
  }, {
    "id": "SG-0174",
    "name": "Knee Plank",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": null,
    "defaultDurationSec": 20,
    "defaultRestSec": 30,
    "perSide": false,
    "technique": "Place forearms on a non-slip floor with elbows below shoulders and knees resting behind the hips. Lift the hips so shoulders, hips and knees form a straight line. Brace the abdomen without holding your breath. Hold still; stop if the lower back sags.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0174",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 175
    },
    "meta": {
      "pattern": "anti_extension",
      "variant": "knee_plank",
      "difficulty": 1
    }
  }, {
    "id": "SG-0175",
    "name": "Side Plank – Knees Bent",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": null,
    "defaultDurationSec": 15,
    "defaultRestSec": 30,
    "perSide": true,
    "technique": "Lie on your side with knees bent. Place the lower elbow directly beneath the shoulder. Lift the hips so shoulder, hip and knee align, keeping the chest facing forward. Hold still, lower carefully, then use Next side to prepare and repeat on the other side.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0175",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 176
    },
    "meta": {
      "pattern": "lateral_stability",
      "variant": "knee_side_plank",
      "difficulty": 1
    }
  }, {
    "id": "SG-0179",
    "name": "Dead Bug – Heel Taps",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": 6,
    "defaultDurationSec": null,
    "defaultRestSec": 30,
    "perSide": true,
    "technique": "Lie on your back with hips and knees bent to about a right angle. Brace gently so the low back stays comfortably controlled. Lower one heel to lightly touch the floor, return it, then alternate. Keep the other leg still. Complete the prescribed reps per side; do not arch to reach farther.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0179",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 180
    },
    "meta": {
      "pattern": "anti_extension",
      "variant": "heel_tap_deadbug",
      "difficulty": 1
    }
  }, {
    "id": "SG-0182",
    "name": "Bird Dog – Arm Only",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": 6,
    "defaultDurationSec": null,
    "defaultRestSec": 30,
    "perSide": true,
    "technique": "Begin on hands and knees with hands under shoulders and knees under hips. Brace the abdomen and keep the pelvis level. Reach one arm forward only as far as the trunk stays still, then return it under the shoulder. Alternate arms; count the stated reps on each side.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0182",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 183
    },
    "meta": {
      "pattern": "anti_rotation",
      "variant": "arm_birddog",
      "difficulty": 1
    }
  }, {
    "id": "SG-0189",
    "name": "Reverse Crunch",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": 8,
    "defaultDurationSec": null,
    "defaultRestSec": 30,
    "perSide": false,
    "technique": "Lie on your back with knees bent and arms resting on the floor. Exhale and curl the pelvis a few centimetres toward the ribs, bringing the knees closer without swinging. Lower the pelvis slowly. Keep neck relaxed; do not throw the legs overhead. One small curl and return is one total rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0189",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 190
    },
    "meta": {
      "pattern": "trunk_flexion",
      "variant": "reverse_crunch",
      "difficulty": 2
    }
  }, {
    "id": "SG-0190",
    "name": "Alternating Heel Touch",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": 6,
    "defaultDurationSec": null,
    "defaultRestSec": 30,
    "perSide": true,
    "technique": "Lie on your back with knees bent and feet planted. Lift the shoulder blades only slightly and keep the neck comfortable. Reach the right hand toward the right heel by a small side bend, return to centre, then reach left. The prescribed count is per side; avoid pulling or twisting the neck.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0190",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 191
    },
    "meta": {
      "pattern": "lateral_stability",
      "variant": "heel_touch",
      "difficulty": 2
    }
  }, {
    "id": "SG-0193",
    "name": "Bent-Knee Leg Lowering",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": 8,
    "defaultDurationSec": null,
    "defaultRestSec": 30,
    "perSide": false,
    "technique": "Lie on your back with hips and knees bent. Brace your abdomen and keep the knees bent while lowering both thighs a small distance away from the body. Return before the lower back begins to arch. Move both legs together: one lower-and-return is one total rep. Use heel taps instead if control is difficult.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0193",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 194
    },
    "meta": {
      "pattern": "anti_extension",
      "variant": "bent_leg_lower",
      "difficulty": 1
    }
  }, {
    "id": "SG-0196",
    "name": "Hollow Body Hold – Bent Knee",
    "muscleGroup": "core",
    "movementPattern": "core",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight"],
    "category": "core",
    "defaultSets": 2,
    "defaultReps": null,
    "defaultDurationSec": 20,
    "defaultRestSec": 30,
    "perSide": false,
    "technique": "Lie on your back with knees bent toward the chest and arms beside the body. Gently lift the shoulder blades and brace to keep the lower back controlled. Hold without rocking or straining the neck. Bring knees closer or rest the head down if you lose position; stop rather than arching.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0196",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 197
    },
    "meta": {
      "pattern": "anti_extension",
      "variant": "bent_hollow",
      "difficulty": 3
    }
  }, {
    "id": "SG-0221",
    "name": "Prone Y Raise",
    "muscleGroup": "shoulders",
    "movementPattern": "pull",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 8,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Lie face down with forehead supported comfortably and arms reaching diagonally forward in a Y, thumbs up. Keeping the ribs and pelvis on the floor, lift both hands just a few centimetres by moving the shoulder blades. Lower slowly without arching the neck or back. Both arms together count as one rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0221",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 222
    },
    "meta": {
      "pattern": "scapular_pull",
      "variant": "prone_y",
      "difficulty": 1
    }
  }, {
    "id": "SG-0257",
    "name": "Open Book Thoracic Rotation",
    "muscleGroup": "back",
    "movementPattern": "mobility",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 1,
    "defaultReps": 5,
    "defaultDurationSec": null,
    "defaultRestSec": 0,
    "perSide": true,
    "technique": "Lie on your side with hips and knees bent and hands together in front. Keep knees stacked on the floor. Slowly open the top arm and turn the upper chest within a comfortable range, then close it again. Do not force the shoulder to the floor. Complete the prescribed reps on each side.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0257",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 258
    },
    "meta": {
      "pattern": "mobility",
      "variant": "open_book",
      "difficulty": 1
    }
  }, {
    "id": "SG-0260",
    "name": "Child's Pose",
    "muscleGroup": "back",
    "movementPattern": "mobility",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 1,
    "defaultReps": null,
    "defaultDurationSec": 20,
    "defaultRestSec": 0,
    "perSide": false,
    "technique": "From hands and knees, move the hips gently toward the heels and reach the hands forward. Keep the stretch mild and breathe easily. Rest the forehead only if comfortable. Reduce the range or skip if knees or shoulders hurt; do not force the hips down.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0260",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 261
    },
    "meta": {
      "pattern": "mobility",
      "variant": "child_pose",
      "difficulty": 1
    }
  }, {
    "id": "SG-0268",
    "name": "Bent-Knee Hamstring Stretch",
    "muscleGroup": "legs",
    "movementPattern": "mobility",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 1,
    "defaultReps": null,
    "defaultDurationSec": 20,
    "defaultRestSec": 0,
    "perSide": true,
    "technique": "Lie on your back with one foot planted. Bring the other thigh toward the body and support behind the thigh with both hands. Slowly straighten that knee until you feel a mild stretch behind the thigh, keeping the knee soft. Hold, release carefully, then switch sides.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0268",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 269
    },
    "meta": {
      "pattern": "mobility",
      "variant": "bent_hamstring",
      "difficulty": 1
    }
  }, {
    "id": "SG-0272",
    "name": "Adductor Rock-Back",
    "muscleGroup": "legs",
    "movementPattern": "mobility",
    "equipmentRequired": ["bodyweight"],
    "position": "floor",
    "seaStateAllowed": ["calm", "slight", "moderate"],
    "category": "main",
    "defaultSets": 1,
    "defaultReps": 6,
    "defaultDurationSec": null,
    "defaultRestSec": 0,
    "perSide": true,
    "technique": "Start on hands and knees. Extend one leg out to the side with the foot supported on the floor. Keep the back long and gently move the hips backward until a mild inner-thigh stretch is felt; return forward. Avoid forcing the range. Repeat the stated reps on each side.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0272",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 273
    },
    "meta": {
      "pattern": "mobility",
      "variant": "adductor_rock",
      "difficulty": 1
    }
  }, {
    "id": "SG-0281",
    "name": "Arm Circles",
    "muscleGroup": "shoulders",
    "movementPattern": "mobility",
    "equipmentRequired": ["bodyweight"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 1,
    "defaultReps": 8,
    "defaultDurationSec": null,
    "defaultRestSec": 0,
    "perSide": false,
    "technique": "Sit upright on a stable seat, or stand only when steady. Extend arms comfortably to the sides and draw small controlled circles with both arms, then reverse direction halfway through the total count. Keep ribs down and shoulders relaxed. One full circle by both arms is one total rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0281",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 282
    },
    "meta": {
      "pattern": "mobility",
      "variant": "arm_circles",
      "difficulty": 1
    }
  }, {
    "id": "SG-0320",
    "name": "Leg Press Machine",
    "muscleGroup": "legs",
    "movementPattern": "squat",
    "equipmentRequired": ["leg_press_machine"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Use a secured leg-press machine with its normal safety stops. Adjust the seat and place both feet on the platform about hip-width. Bend knees only while pelvis and back stay against the pad. Press smoothly without snapping knees straight, then return under control. Follow the actual machine instructions; no improvised loading.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0320",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 321
    },
    "meta": {
      "pattern": "knee_dominant",
      "variant": "leg_press",
      "difficulty": 2
    }
  }, {
    "id": "SG-0323",
    "name": "Seated Leg Curl Machine",
    "muscleGroup": "legs",
    "movementPattern": "hinge",
    "equipmentRequired": ["seated_leg_curl_machine"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": false,
    "technique": "Use a secured seated leg-curl machine. Align the knee joint with its pivot and place pads as shown on the machine, comfortably above the ankles and over the thighs. Curl both heels downward and back without lifting the hips, then straighten slowly without locking hard. Both legs together count as one rep.",
    "breathing": "Exhale through the effort or reach; inhale as you return. Do not hold your breath.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0323",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 324
    },
    "meta": {
      "pattern": "knee_flexion",
      "variant": "seated_leg_curl",
      "difficulty": 2
    }
  }, {
    "id": "SG-0234",
    "name": "Treadmill Walk",
    "muscleGroup": "cardio",
    "movementPattern": "cardio",
    "equipmentRequired": ["treadmill"],
    "position": "standing",
    "seaStateAllowed": ["calm"],
    "category": "warmup_cardio",
    "defaultSets": 1,
    "defaultReps": null,
    "defaultDurationSec": 180,
    "defaultRestSec": 0,
    "perSide": false,
    "technique": "Confirm the treadmill is secured, the walking space is clear and the emergency stop is accessible. Start at a slow walking speed with zero incline. Walk with short steady steps and eyes forward, using handrails for getting on and off. Stop the belt before dismounting. Calm sea only; stop if vessel movement affects balance.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0234",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 235
    },
    "meta": {
      "pattern": "cardio",
      "variant": "walk",
      "difficulty": 1
    }
  }, {
    "id": "SG-0237",
    "name": "Stationary Bike – Steady",
    "muscleGroup": "cardio",
    "movementPattern": "cardio",
    "equipmentRequired": ["stationary_bike"],
    "position": "seated",
    "seaStateAllowed": ["calm", "slight"],
    "category": "warmup_cardio",
    "defaultSets": 1,
    "defaultReps": null,
    "defaultDurationSec": 180,
    "defaultRestSec": 0,
    "perSide": false,
    "technique": "Confirm the stationary bike is stable. Adjust the seat so the knee remains slightly bent at the farthest pedal position. Sit with relaxed shoulders and pedal smoothly at light resistance. Keep feet secure on the pedals and stop pedalling before getting off. This entry is cycling only.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0237",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 238
    },
    "meta": {
      "pattern": "cardio",
      "variant": "stationary_bike",
      "difficulty": 1
    }
  }, {
    "id": "SG-0241",
    "name": "Elliptical – Steady",
    "muscleGroup": "cardio",
    "movementPattern": "cardio",
    "equipmentRequired": ["elliptical_trainer"],
    "position": "standing",
    "seaStateAllowed": ["calm"],
    "category": "warmup_cardio",
    "defaultSets": 1,
    "defaultReps": null,
    "defaultDurationSec": 180,
    "defaultRestSec": 0,
    "perSide": false,
    "technique": "Confirm the elliptical trainer is secured and there is clearance around the moving pedals. Step on while the pedals are still, hold the intended handles and move in a smooth controlled rhythm at light resistance. Keep the torso upright. Slow the pedals to a stop before stepping off. Calm sea only.",
    "breathing": "Breathe continuously and gently during the hold.",
    "mistakes": "Stop if contact, posture or control is lost. Use a shorter comfortable range instead of forcing the movement.",
    "source": {
      "library": "SeaGym Master Library v1",
      "canonicalId": "SG-0241",
      "url": "https://docs.google.com/spreadsheets/d/1sZ3n6LmL2Hjj3XRdhbAutTE5jEBrMw6nkuBN6AWfgRY/edit",
      "row": 242
    },
    "meta": {
      "pattern": "cardio",
      "variant": "elliptical",
      "difficulty": 2
    }
  }, {
    "id": "local_preacher_db",
    "name": "Single-Arm Dumbbell Preacher Curl (Scott Bench)",
    "muscleGroup": "arms",
    "movementPattern": "arms",
    "equipmentRequired": ["fixed_dumbbells", "preacher_bench"],
    "position": "seated",
    "seaStateAllowed": ["calm"],
    "category": "main",
    "defaultSets": 2,
    "defaultReps": 10,
    "defaultDurationSec": null,
    "defaultRestSec": 45,
    "perSide": true,
    "technique": "Use a purpose-built stable preacher bench. Adjust the seat so the upper arm rests fully on the pad with the shoulder relaxed. Hold one light dumbbell palm up. Curl without lifting the upper arm, then lower slowly, stopping before the elbow is forced straight. Do not bounce or lean into the rep. Complete the stated reps on each arm.",
    "breathing": "Exhale while curling; inhale as you lower.",
    "mistakes": "Do not use an unverified machine or improvise a support. Avoid elbow hyperextension and shoulder lifting.",
    "source": {
      "library": "Local reviewed addition; no canonical SG ID claimed",
      "url": "https://www.catalystathletics.com/exercise/889/Single-Arm-Dumbbell-Preacher-Curl/"
    },
    "meta": {
      "pattern": "elbow_flexion",
      "variant": "preacher_db",
      "difficulty": 2
    }
  }];
}
let DECK_EXERCISES;
function _initializeExercises87() {
  DECK_EXERCISES = [['deck_walk', 'Deck Brisk Walk', 'cardio', 'legs', 'warmup_cardio', null, 60, 1, 'Walk at a comfortable brisk pace along a clear authorized route. Shorten steps for turns and stop if vessel motion or footing changes.'], ['deck_hinge', 'Standing Hip Hinge', 'hip_hinge', 'legs', 'main', 12, null, 2, 'With feet stable and knees soft, push hips back a little and return to standing. Keep the back neutral, use a short controlled range and do not reach toward the deck.'], ['deck_calf', 'Controlled Heel Raise', 'calf', 'legs', 'main', 12, null, 2, 'Stand near a reachable fixed support. Raise both heels slowly, then lower quietly. Keep the range small and stop if balance becomes uncertain.'], ['deck_jog', 'Deck Jogging', 'cardio', 'legs', 'warmup_cardio', null, 60, 2, 'Jog easily along a clear, dry, authorized route. Use short steps; slow to a walk before turns. No running near working areas, edges or obstructions.'], ['deck_run', 'Deck Running Intervals', 'cardio', 'legs', 'main', null, 30, 4, 'Run at a controlled pace on a sufficiently long, clear route. Walk to turn. Stop if footing or vessel motion changes; do not sprint or weave around ship equipment.'], ['deck_jump', 'Low Jumps', 'knee_dominant', 'legs', 'main', 8, null, 3, 'Make small two-foot jumps and land softly with knees relaxed. Keep ample clearance and stop at any unexpected vessel movement.'], ['deck_burpee', 'Controlled Burpee', 'horizontal_push', 'chest', 'main', 6, null, 4, 'Squat, place hands briefly on a clean non-slip surface, step or hop back, return feet and stand. Add a small jump only with stable footing. No prolonged lying on deck.'], ['deck_pushup', 'Deck Push-Up', 'horizontal_push', 'chest', 'main', 10, null, 3, 'On a clean, dry surface, use hands and toes and lower the chest under control. Keep the body aligned. Prefer a fixed rail incline if the surface is unsuitable.'], ['deck_stairs', 'Ship Stair Step-Up', 'step', 'legs', 'main', 8, null, 3, 'Use only the lowest fixed ship stair with a reachable secure handrail. Place the entire foot on the tread, step up and down under control, alternating legs. One up-and-down is one total rep. Keep the stairway clear for others.'], ['deck_core', 'Standing Cross-Body Knee Raise', 'anti_rotation', 'core', 'core', 12, null, 2, 'Stand with feet comfortably apart. Raise one knee toward the opposite hand without twisting or rounding the back; lower and alternate. Count each knee raise as one total rep. Hold fixed support if needed.'], ['cabin_march', 'Quiet Cabin March', 'cardio', 'legs', 'warmup_cardio', null, 60, 1, 'March gently on the spot, placing each foot softly. Keep arms below head height and steps within your clear floor space. Avoid stamping near neighbours.']].map(([id, name, pattern, muscleGroup, category, defaultReps, defaultDurationSec, difficulty, technique]) => {
    const ex = {
      id,
      name,
      movementPattern: pattern,
      muscleGroup,
      category,
      defaultReps,
      defaultDurationSec,
      defaultSets: category === 'warmup_cardio' ? 1 : 2,
      defaultRestSec: 45,
      equipmentRequired: id === 'deck_stairs' ? ['fixed_step', 'fixed_rail'] : ['bodyweight'],
      position: id === 'deck_pushup' ? 'supported' : 'standing',
      seaStateAllowed: id === 'cabin_march' ? ['calm', 'slight'] : ['calm'],
      safetyLevel: difficulty >= 3 ? 'high' : 'low',
      technique,
      breathing: 'Breathe steadily and keep the effort comfortable.',
      mistakes: 'Rushing, hard landings, or continuing as vessel motion changes.',
      shipSafety: id === 'cabin_march' ? 'Quiet, low-impact movement within approximately 2.5 m headroom.' : 'At sea only, authorized area, stable motion and clear non-slip footing. No mooring lines or operational equipment.',
      source: 'SeaGym v0.0.11 maritime content'
    };
    REPLACEMENT_META.set(id, {
      pattern,
      difficulty,
      variant: id
    });
    return ex;
  });
}

export { EQUIPMENT_LIST, _initializeExercises6, EXERCISES, _initializeExercises7, MASTER_SELECTION, _initializeExercises8, EXTRA_MASTER, _initializeExercises10, ROUGH_EXERCISES, _initializeExercises11, CORE_DETAILS, _initializeExercises12, SHORT_LABELS, _initializeExercises15, EXTRA_FIELDS, _initializeExercises16, TEACHING, _initializeExercises18, SIDE_REPS, _initializeExercises19, SIDES_TIME, _initializeExercises20, EXTRA_TEACHING, _initializeExercises21, findExercise, REPLACEMENT_META, _initializeExercises51, replacementMeta, CURATED_V5, _initializeExercises56, DECK_EXERCISES, _initializeExercises87 };
