/* SeaGym v0.0.11 — core; native ES module. */
import { CORE_DETAILS, CURATED_V5, DECK_EXERCISES, EQUIPMENT_LIST, EXERCISES, EXTRA_FIELDS, EXTRA_MASTER, EXTRA_TEACHING, MASTER_SELECTION, REPLACEMENT_META, ROUGH_EXERCISES, SIDES_TIME, SIDE_REPS, TEACHING, findExercise } from '../exercises/index.js';
import { STORE_KEYS, applyPersistentData, load, migratingLegacy, oldSnapshot } from '../storage/index.js';
import { REPLACEMENT_GROUPS, REPLACEMENT_SETUP, flatSequence, normalizeSession } from '../sessions/index.js';
import { roundKg } from '../engine/index.js';
import { INVENTORY_GROUPS } from '../ui/index.js';

function uid() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}
let LABELS;
function _initializeCore2() {
  LABELS = {
    role: {
      Master: 'Master',
      ChiefOfficer: 'Chief Officer',
      ChiefEngineer: 'Chief Engineer',
      Crew: 'Crew'
    },
    activityLevel: {
      mostly_sitting: 'Mostly sitting',
      mostly_standing: 'Mostly standing / active watch'
    },
    fitnessLevel: {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced'
    },
    goal: {
      weight_loss: 'Weight loss',
      general_fitness: 'General fitness',
      strength: 'Strength'
    },
    seaState: {
      calm: 'Calm',
      slight: 'Slight',
      moderate: 'Moderate',
      rough: 'Rough'
    },
    energy: {
      low: 'Low',
      normal: 'Normal',
      high: 'High'
    },
    soreness: {
      none: 'None',
      upper_body: 'Upper body',
      lower_body: 'Lower body',
      back: 'Back',
      shoulders: 'Shoulders',
      knees: 'Knees'
    }
  };
}
let ZONES;
function _initializeCore3() {
  ZONES = {
    gym: 'Ship Gym',
    cabin: 'Cabin',
    bridge: 'Bridge',
    deck: 'Deck (at sea)',
    pool: 'Pool'
  };
}
let DEFAULT_PROFILE;
function _initializeCore4() {
  DEFAULT_PROFILE = {
    role: 'Master',
    activityLevel: 'mostly_sitting',
    fitnessLevel: 'beginner',
    goal: 'general_fitness',
    preferredDuration: 20,
    units: 'kg',
    activeGymProfileId: 'standard_ship_gym',
    healthLimitations: 'none'
  };
}
let STANDARD_SHIP_GYM;
function _initializeCore5() {
  STANDARD_SHIP_GYM = {
    id: 'standard_ship_gym',
    name: 'Standard Ship Gym',
    type: 'vessel',
    equipment: ['bodyweight', 'exercise_mat', 'fixed_rail', 'fixed_dumbbells', 'bench', 'multigym', 'treadmill'],
    dumbbellWeightsKg: [4, 6, 8, 10, 12, 15, 18, 20],
    notes: ''
  };
}
function _initializeCore9() {
  MASTER_SELECTION.push(['SG-0204', 'Slow Mountain Climber', 'core', 'core', 'bodyweight', 'floor', false, 8], ['SG-0207', 'Bear Plank Hold', 'core', 'core', 'bodyweight', 'floor', true, 20]);
}
function _initializeCore13() {
  for (const e of EXTRA_MASTER) if (CORE_DETAILS[e.id]) Object.assign(e, CORE_DETAILS[e.id]);
}
function _initializeCore14() {
  EXERCISES.push(...EXTRA_MASTER, ...ROUGH_EXERCISES);
}
function _initializeCore17() {
  EQUIPMENT_LIST.push(['fixed_step', 'Ship stairs / fixed low step'], ['band_anchor', 'Fixed Band Anchor'], ['suspension_trainer', 'TRX / Suspension trainer']);
}
function _initializeCore22() {
  for (const ex of EXERCISES) {
    if (!ex.position) ex.position = {
      ex_goblet_squat: 'standing',
      ex_curl: 'standing',
      ex_hammer_curl: 'standing',
      ex_cable_curl: 'standing',
      ex_cable_fly: 'standing',
      ex_rdl: 'standing',
      ex_shoulder_press: 'seated',
      ex_row: 'seated',
      ex_machine_chest: 'seated',
      ex_treadmill_walk: 'standing',
      ex_cardio_bike: 'seated'
    }[ex.id] || 'floor';
    if (TEACHING[ex.id]) ex.technique = TEACHING[ex.id];
    if (EXTRA_TEACHING[ex.id]) ex.technique = EXTRA_TEACHING[ex.id];
    ex.perSide = SIDE_REPS.has(ex.id) || SIDES_TIME.has(ex.id);
    if (ex.equipmentRequired.includes('exercise_mat')) {
      ex.optionalEquipment = ['exercise_mat'];
      ex.equipmentRequired = ex.equipmentRequired.map(e => e === 'exercise_mat' ? 'bodyweight' : e);
    }
  }
}
function _initializeCore23() {
  for (const [a, b] of [['r_deadbug', 'ex_dead_bug'], ['r_catcow', 'ex_catcow'], ['r_plank', 'ex_plank']]) EXERCISES.find(e => e.id === a).technique = EXERCISES.find(e => e.id === b).technique;
}
function _initializeCore24() {
  for (const id of ['SG-0091', 'SG-0121', 'SG-0151', 'SG-0154', 'SG-0157']) EXERCISES.find(e => e.id === id).equipmentRequired.push(id === 'SG-0121' ? 'adjustable_bench' : 'bench');
}
function _initializeCore25() {
  for (const id of ['SG-0103', 'SG-0106', 'SG-0136', 'SG-0145']) EXERCISES.find(e => e.id === id).equipmentRequired.push('bench');
}
function _initializeCore26() {
  EXERCISES.find(e => e.id === 'SG-0025').equipmentRequired.push('fixed_step');
}
function _initializeCore27() {
  for (const id of ['SG-0136', 'SG-0145']) EXERCISES.find(e => e.id === id).equipmentRequired.push('band_anchor');
}
function _initializeCore28() {
  EXERCISES.push({
    id: 'v9_barbell_rdl',
    name: 'Barbell Romanian Deadlift',
    muscleGroup: 'legs',
    movementPattern: 'hinge',
    equipmentRequired: ['barbell', 'weight_plates'],
    position: 'standing',
    seaStateAllowed: ['calm', 'slight'],
    category: 'main',
    defaultSets: 3,
    defaultReps: 8,
    defaultRestSec: 75,
    technique: 'Start standing with the bar close to your thighs, hands just outside your legs. Soften knees and push hips back, sliding the bar close to your legs. Stop before your back rounds, then drive hips forward to stand. Keep the back long; do not bounce. The shown total includes the selected bar and equal plates on each side.',
    breathing: 'Inhale down; exhale as you stand.',
    mistakes: 'Rounding the back or moving the bar away from the legs.'
  });
}
function _initializeCore29() {
  EXERCISES.find(e => e.id === 'ex_bw_squat').position = 'standing';
}
function _initializeCore30() {
  for (const id of ['r_floor_push', 'r_wallpush']) {
    const e = EXERCISES.find(e => e.id === id);
    e.replacementInQuieterSeas = true;
    e.seaStateAllowed = ['calm', 'slight', 'moderate', 'rough'];
  }
}
function normalizeGym(g) {
  return {
    ...g,
    equipment: [...new Set(['bodyweight', ...(g.equipment || [])])],
    zoneEquipment: {
      gym: [...new Set(['bodyweight', ...(g.zoneEquipment?.gym || g.equipment || [])])],
      cabin: ['bodyweight', ...(g.zoneEquipment?.cabin || []).filter(e => e !== 'bodyweight')],
      bridge: ['bodyweight', ...(g.zoneEquipment?.bridge || []).filter(e => e !== 'bodyweight')],
      deck: ['bodyweight', ...(g.zoneEquipment?.deck || ['fixed_step']).filter(e => e !== 'bodyweight')]
    },
    dumbbellWeightsKg: g.dumbbellWeightsKg || [2, 3, 5, 6, 8, 10, 12, 15, 18, 20],
    barbellWeightsKg: g.barbellWeightsKg || [],
    plates: g.plates || []
  };
}
let state;
function _initializeCore34() {
  state = {
    route: 'checkin',
    profile: load(STORE_KEYS.profile, null),
    gymProfiles: load(STORE_KEYS.gymProfiles, [{
      ...STANDARD_SHIP_GYM,
      dumbbellWeightsKg: [2, 3, 5, 6, 8, 10, 12, 15, 18, 20]
    }]),
    activeGymId: load(STORE_KEYS.activeGym, 'standard_ship_gym'),
    history: load(STORE_KEYS.history, []),
    session: load(STORE_KEYS.session, null),
    onboardDraft: {
      ...DEFAULT_PROFILE
    },
    checkinDraft: {
      seaState: 'calm',
      zone: 'deck',
      energy: 'normal',
      soreness: 'none',
      painToday: false,
      duration: 30
    },
    feedbackDraft: {
      difficulty: 'good',
      seaChange: 'same',
      pain: 'no',
      notes: ''
    },
    inventoryZone: 'gym',
    inventoryEditor: null,
    inventoryEditorDraft: null,
    notice: ''
  };
}
function _initializeCore35() {
  if (oldSnapshot && [1, 2, 3].includes(oldSnapshot.schemaVersion) && oldSnapshot.data) {
    applyPersistentData(oldSnapshot.data);
    if (migratingLegacy) {
      state.notice = 'Your equipment, history and active workout were retained from the earlier version.';
    }
  }
}
function _initializeCore36() {
  state.gymProfiles = state.gymProfiles.map(normalizeGym);
}
function _initializeCore37() {
  migrateMetricDrafts(state);
}
function _initializeCore38() {
  state.session = normalizeSession(state.session, true);
}
function _initializeCore39() {
  state.history = state.history.map(s => normalizeSession(s));
}
function _initializeCore40() {
  if (state.session) state.route = state.session.endedAt ? 'summary' : 'player';else if (['player', 'summary', 'exerciseDetail'].includes(state.route)) state.route = 'checkin';
}
function activeGymProfile() {
  return state.gymProfiles.find(g => g.id === state.activeGymId) || state.gymProfiles[0];
}
function zoneEquipment(g, z) {
  const zones=['cabin','bridge'].includes(z)?['cabin','bridge']:[z];
  const eq=['bodyweight','band_anchor',...zones.flatMap(zone=>g.zoneEquipment[zone]||[])];
  if(eq.includes('pull_up_bar'))eq.push('hang_support');
  return [...new Set(eq)];
}
function migrateMetricDrafts(data) {
  if (!data.profile) return;
  if (data.profile.units === 'lb' && data.profile.unitStorage!=='si-1') for (const s of [...(data.history || []), ...(data.session ? [data.session] : [])]) for (const {
    we
  } of flatSequence(s)) for (const d of Object.values(we.drafts || {})) if (d.weight !== '' && Number.isFinite(Number(d.weight))) d.weight = String(roundKg(Number(d.weight) / 2.20462));
  if(data.profile.unitStorage!=='si-1')data.profile.units = 'kg';
  data.profile.unitStorage='si-1';
}
function _initializeCore52() {
  for (const [pattern, difficulty, variant, ids] of REPLACEMENT_GROUPS) for (const id of ids) REPLACEMENT_META.set(id, {
    pattern,
    difficulty,
    variant
  });
}
function bounded(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}
function _initializeCore57() {
  for (const e of CURATED_V5) {
    EXERCISES.push(e);
    REPLACEMENT_META.set(e.id, e.meta);
  }
}
function _initializeCore58() {
  findExercise('SG-0281').position = 'floor';
}
function _initializeCore59() {
  findExercise('SG-0281').seaStateAllowed = ['calm', 'slight', 'moderate'];
}
function _initializeCore60() {
  findExercise('SG-0281').technique = 'Sit upright on the floor with legs comfortably bent or crossed. Extend arms comfortably to the sides and make small controlled circles with both arms, reversing direction halfway through the total count. Keep ribs down and shoulders relaxed. One circle by both arms is one total rep.';
}
function _initializeCore61() {
  for (const id of ['ex_cardio_bike', 'ex_treadmill_walk']) findExercise(id).generationDisabled = true;
}
function _initializeCore62() {
  EXTRA_FIELDS['SG-0237'] = [{
    key: 'resistanceLevel',
    label: 'Resistance (optional)',
    step: 1
  }, {
    key: 'distanceKm',
    label: 'Distance km (optional)',
    step: .01
  }];
}
function _initializeCore63() {
  EXTRA_FIELDS['SG-0241'] = [{
    key: 'resistanceLevel',
    label: 'Resistance (optional)',
    step: 1
  }, {
    key: 'distanceKm',
    label: 'Distance km (optional)',
    step: .01
  }];
}
function _initializeCore64() {
  EXTRA_FIELDS['SG-0234'] = [{
    key: 'speedKmh',
    label: 'Speed km/h (optional)',
    step: .1
  }, {
    key: 'inclinePercent',
    label: 'Incline % (optional)',
    step: .5
  }, {
    key: 'distanceKm',
    label: 'Distance km (optional)',
    step: .01
  }];
}
function _initializeCore65() {
  INVENTORY_GROUPS.push({
    title: 'Specific machines & supports',
    items: ['preacher_bench', 'machine_shoulder_press', 'chest_supported_row_machine', 'leg_press_machine', 'seated_leg_curl_machine']
  });
}
function _initializeCore76() {
  Object.assign(LABELS.role, {
    DeckOfficer:'Deck / Engine Officer',
    SecondOfficer: 'Second Officer',
    ThirdOfficer: 'Third Officer',
    DeckRating: 'Deck Rating',
    Engineer: 'Engineer',
    EngineRating: 'Engine Rating',
    ETO: 'Electro-Technical Officer',
    Catering: 'Catering / Galley',
    Cadet: 'Cadet',
    Other: 'Other / custom'
  });
}
function _initializeCore77() {
  Object.assign(LABELS.activityLevel, {
    not_reported: 'Not specified',
    mixed: 'Mixed activity',
    physical: 'Physically demanding'
  });
}
function _initializeCore78() {
  EQUIPMENT_LIST.push(['ez_curl_bar', 'EZ Curl Bar'], ['jump_rope', 'Jump Rope']);
}
function _initializeCore79() {
  INVENTORY_GROUPS.push({
    title: 'Additional equipment',
    items: ['ez_curl_bar', 'jump_rope']
  });
}
function _initializeCore80() {
  Object.assign(REPLACEMENT_SETUP, {
    deckSurface: 'Clean, dry, non-slip deck surface',
    operationalClear: 'Authorized space, clear of operational duties',
    jumpClearance: 'Clear overhead and side space for rope',
    motionStable: 'Stable vessel motion, no unexpected movement'
  });
}
function _initializeCore81() {
  EXERCISES.push({
    id: 'SG-0160',
    name: 'Barbell / EZ-Bar Curl',
    muscleGroup: 'arms',
    movementPattern: 'arms',
    equipmentRequired: ['ez_curl_bar', 'weight_plates'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'medium',
    category: 'main',
    position: 'standing',
    defaultSets: 2,
    defaultReps: 10,
    defaultRestSec: 60,
    technique: 'Stand with feet stable, hold a known EZ curl bar at the comfortable angled grips, palms forward. Keep elbows beside your ribs and wrists neutral. Curl toward the shoulders without leaning back, then lower under control. One lift and return is one total rep. Use only plates that fit this bar and collars.',
    breathing: 'Exhale while curling; inhale on the return.',
    mistakes: 'Swinging the torso, bending wrists, or using incompatible plates.',
    shipSafety: 'Calm, stable gym only with clear standing space.',
    source: 'Master Library v1, SG-0160; runtime variant uses EZ bar only.'
  }, {
    id: 'SG-0247',
    name: 'Jump Rope',
    muscleGroup: 'legs',
    movementPattern: 'cardio',
    equipmentRequired: ['jump_rope'],
    seaStateAllowed: ['calm'],
    safetyLevel: 'high',
    category: 'warmup_cardio',
    position: 'standing',
    defaultSets: 1,
    defaultDurationSec: 60,
    defaultRestSec: 45,
    technique: 'In a clear authorized space on a clean, dry, non-slip surface, turn the rope from your wrists and make small controlled two-foot jumps, landing softly with knees relaxed. Keep elbows near your sides. Stop immediately if vessel movement, headroom, footing or rope clearance becomes uncertain.',
    breathing: 'Breathe steadily; keep an easy conversational effort.',
    mistakes: 'High jumps, locked knees, slippery footing or rope near other people.',
    shipSafety: 'Gym or Deck only, Calm and stable motion, with surface and full rope clearance confirmed. Never Cabin or Bridge.',
    source: 'Master Library v1, SG-0247.'
  });
}
function _initializeCore82() {
  REPLACEMENT_META.set('SG-0160', {
    pattern: 'elbow_flexion',
    difficulty: 3,
    variant: 'curl_ez_bar'
  });
}
function _initializeCore83() {
  REPLACEMENT_META.set('SG-0247', {
    pattern: 'cardio',
    difficulty: 4,
    variant: 'jump_rope'
  });
}
function _initializeCore84() {
  EXTRA_FIELDS.ex_treadmill_walk = [...EXTRA_FIELDS.ex_treadmill_walk, {
    key: 'distanceKm',
    label: 'Distance km',
    step: .01
  }, {
    key: 'speedKmh',
    label: 'Legacy speed',
    step: .1
  }];
}
function _initializeCore85() {
  for (const id of ['SG-0234', 'SG-0237', 'SG-0241']) for (const f of EXTRA_FIELDS[id]) f.label = f.key === 'distanceKm' ? 'Distance km' : f.key === 'inclinePercent' ? 'Incline %' : f.key === 'resistanceLevel' ? 'Resistance' : f.label;
}
function _initializeCore88() {
  EXERCISES.push(...DECK_EXERCISES);
}

export { uid, LABELS, _initializeCore2, ZONES, _initializeCore3, DEFAULT_PROFILE, _initializeCore4, STANDARD_SHIP_GYM, _initializeCore5, _initializeCore9, _initializeCore13, _initializeCore14, _initializeCore17, _initializeCore22, _initializeCore23, _initializeCore24, _initializeCore25, _initializeCore26, _initializeCore27, _initializeCore28, _initializeCore29, _initializeCore30, normalizeGym, state, _initializeCore34, _initializeCore35, _initializeCore36, _initializeCore37, _initializeCore38, _initializeCore39, _initializeCore40, activeGymProfile, zoneEquipment, migrateMetricDrafts, _initializeCore52, bounded, _initializeCore57, _initializeCore58, _initializeCore59, _initializeCore60, _initializeCore61, _initializeCore62, _initializeCore63, _initializeCore64, _initializeCore65, _initializeCore76, _initializeCore77, _initializeCore78, _initializeCore79, _initializeCore80, _initializeCore81, _initializeCore82, _initializeCore83, _initializeCore84, _initializeCore85, _initializeCore88 };

function localDayKey(now=new Date()) { return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
function resetDailyCheckin(force=false) {
 const today=localDayKey();
 if(!force&&state.checkinDraft?.checkinDay===today)return false;
 const prior=state.checkinDraft||{};
 state.checkinDraft={...prior,checkinDay:today,energy:'normal',soreness:'none',painToday:false,restQuality:'not_reported',duration:[20,45,60].includes(state.profile?.preferredDuration)?state.profile.preferredDuration:20};
 state.readinessOpen=false;return true;
}
export { localDayKey, resetDailyCheckin };
