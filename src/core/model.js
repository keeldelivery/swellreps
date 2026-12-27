import { flatSequence } from '../sessions/model.js';
import { roundKg } from '../engine/numbers.js';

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
function initializeState(load, STORE_KEYS) {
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
function bounded(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}
function localDayKey(now=new Date()) { return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
function resetDailyCheckin(force=false) {
 const today=localDayKey();
 if(!force&&state.checkinDraft?.checkinDay===today)return false;
 const prior=state.checkinDraft||{};
 state.checkinDraft={...prior,checkinDay:today,energy:'normal',soreness:'none',painToday:false,restQuality:'not_reported',duration:[20,45,60].includes(state.profile?.preferredDuration)?state.profile.preferredDuration:20};
 state.readinessOpen=false;return true;
}

export { uid, LABELS, _initializeCore2, ZONES, _initializeCore3, DEFAULT_PROFILE, _initializeCore4, STANDARD_SHIP_GYM, _initializeCore5, normalizeGym, state, initializeState, activeGymProfile, zoneEquipment, migrateMetricDrafts, bounded, localDayKey, resetDailyCheckin };
