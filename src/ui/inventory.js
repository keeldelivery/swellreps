import { activeGymProfile, state } from '../core/model.js';
import { unitOut, inventoryDraftValues, unitIn, imperialUnits, catalogueWeightIn } from './presentation.js';
import { requestRender } from './refresh.js';
import { esc } from './format.js';
import { persistAll } from '../storage/repository.js';

let EQUIPMENT_UI;
function _initializeUi45() {
  EQUIPMENT_UI = {
    bodyweight: ['◯', 'Always available for bodyweight training'],
    exercise_mat: ['▤', 'Floor training and mobility'],
    fixed_rail: ['≡', 'Fixed steel handrail'],
    low_bar: ['↧', 'Low fixed bar for inclined rows'],
    homemade_equipment: ['⚒', 'Verified welded onboard equipment'],
    resistance_bands: ['≈', 'Optional elastic resistance'],
    pull_up_bar: ['⊓', 'Fixed pull-up bar'],
    dip_bars: ['∩', 'Fixed dip station'],
    fixed_dumbbells: ['◆', 'Measured fixed dumbbells'],
    adjustable_dumbbells: ['◈', 'Adjustable dumbbells'],
    homemade_dumbbells: ['⬡', 'Measured welded dumbbells'],
    barbell: ['━', 'Measured empty bar'],
    weight_plates: ['◎', 'Known plates and quantities'],
    bench: ['▰', 'Flat bench'],
    adjustable_bench: ['▱', 'Adjustable bench'],
    multigym: ['▣', 'Fixed-path strength station'],
    cable_machine: ['⋮', 'Cable resistance station'],
    smith_machine: ['╫', 'Guided barbell machine'],
    treadmill: ['⇄', 'Walking / running station'],
    bike_or_elliptical: ['◍', 'Seated / supported cardio'],
    rowing_machine: ['≋', 'Cardio rowing machine'],
    fixed_step: ['▇', 'Fixed low step'],
    suspension_trainer: ['⌁', 'TRX / Suspension trainer']
  };
}
let INVENTORY_GROUPS;
function _initializeUi46() {
  INVENTORY_GROUPS = [{
    title: 'Bodyweight & support',
    items: ['bodyweight', 'exercise_mat', 'fixed_rail', 'low_bar', 'fixed_step', 'pull_up_bar', 'dip_bars', 'resistance_bands', 'suspension_trainer']
  }, {
    title: 'Free weights',
    items: ['fixed_dumbbells', 'adjustable_dumbbells', 'homemade_dumbbells', 'barbell', 'weight_plates', 'bench', 'adjustable_bench', 'homemade_equipment']
  }, {
    title: 'Machines & cardio',
    items: ['multigym', 'cable_machine', 'smith_machine', 'treadmill', 'stationary_bike', 'elliptical_trainer', 'rowing_machine']
  }];
}
let INVENTORY_PRESETS;
function _initializeUi47() {
  INVENTORY_PRESETS = {
    db: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 7.5, 8, 9, 10, 12, 15, 18, 20, 22, 24, 26, 30],
    bars: [5, 7.5, 10, 12, 15, 18, 20, 24, 25, 30],
    plates: [0.5, 1, 1.25, 2, 2.5, 3, 3.5, 4, 5, 10, 15, 20, 25]
  };
}
function serializePlateText(a) {
  return a.filter(x => x.count > 0).sort((a, b) => a.kg - b.kg).map(x => `${x.kg} x ${x.count}`).join('\n');
}
function compactList(a, empty = 'Not set yet') {
  return a.length ? a.map(x => `${x} kg`).join(' · ') : empty;
}
function compactPlates(a) {
  return a.length ? a.map(x => `${x.kg} kg × ${x.count}`).join(' · ') : 'Not set yet';
}
function ensureWeightDraft() {
  const g = activeGymProfile();
  state.weightDraft ||= {};
  if (!state.weightDraft[g.id]) state.weightDraft[g.id] = {
    db: g.dumbbellWeightsKg.map(n=>unitOut(n)).join(', '),
    bars: g.barbellWeightsKg.map(n=>unitOut(n)).join(', '),
    plates: g.plates.map(p => unitOut(p.kg) + ' x ' + p.count).join('\n')
  };
  return state.weightDraft[g.id];
}
function editorTitle(kind) {
  return {
    db: 'Select Dumbbells',
    bars: 'Select Bars',
    plates: 'Select Weight Plates'
  }[kind] || 'Edit Equipment';
}
function openInventoryEditor(kind) {
  if (!['db', 'bars', 'plates'].includes(kind)) return;
  const d = ensureWeightDraft();
  state.inventoryEditor = kind;
  state.inventoryEditorDraft = {
    type: kind,
    values: inventoryDraftValues(d,kind)
  };
  requestRender();
}
function closeInventoryEditor() {
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  requestRender();
}
function toggleInventoryChoice(n) {
  const sc = document.querySelector('.inventory-modal')?.scrollTop || 0;
  const e = state.inventoryEditorDraft;
  if (!e || !Number.isFinite(n) || n <= 0) return;
  e.values = e.values.includes(n) ? e.values.filter(x => x !== n) : [...e.values, n].sort((a, b) => a - b);
  requestRender();
  const modal = document.querySelector('.inventory-modal');
  if (modal) modal.scrollTop = sc;
}
function stepPlate(kg, delta) {
  const sc = document.querySelector('.inventory-modal')?.scrollTop || 0;
  const e = state.inventoryEditorDraft;
  if (!e || e.type !== 'plates' || !Number.isFinite(kg)) return;
  const a = e.values;
  let entry = a.find(x => x.kg === kg);
  if (!entry && delta > 0) a.push({
    kg,
    count: 1
  });else if (entry) entry.count = Math.min(100, Math.max(0, entry.count + delta));
  e.values = a.filter(x => x.count > 0).sort((a, b) => a.kg - b.kg);
  requestRender();
  const modal = document.querySelector('.inventory-modal');
  if (modal) modal.scrollTop = sc;
}
function addCustomInventoryWeight() {
  const e = state.inventoryEditorDraft;
  if (!e) return;
  const input = document.getElementById('custom-weight'),
    n = unitIn(input?.value);
  if (!Number.isFinite(n) || n <= 0 || n > (e.type === 'plates' ? 100 : 500) || !imperialUnits()&&Math.round(n * 100) !== n * 100) {
    const message = document.getElementById('custom-weight-feedback');
    if (message) message.textContent = 'Enter a valid weight in kg (maximum two decimals).';
    return;
  }
  if (e.type === 'plates') stepPlate(n, 1);else toggleInventoryChoice(n);
}
function applyInventoryEditor() {
  const e = state.inventoryEditorDraft;
  if (!e) return;
  const d = ensureWeightDraft();
  if (e.type === 'db') d.db = e.values.map(n=>unitOut(n)).join(', ');else if (e.type === 'bars') d.bars = e.values.map(n=>unitOut(n)).join(', ');else d.plates = serializePlateText(e.values.map(p=>({...p,kg:unitOut(p.kg)})));
  state.inventoryEditor = null;
  state.inventoryEditorDraft = null;
  requestRender();
}
function equipmentCard(id, label, enabled, locked) {
  const [symbol, desc] = EQUIPMENT_UI[id] || ['◦', 'Equipment'];
  return `<div class="inventory-eq ${locked ? 'locked' : ''}" title="${esc(desc)}">
  <div class="eq-top"><div class="eq-icon" aria-hidden="true">${symbol}</div><div class="eq-name">${esc(label)}</div></div>
  <button type="button" class="eq-toggle ${enabled ? 'active' : ''}" data-eq="${esc(id)}" aria-pressed="${enabled}" aria-label="${enabled ? 'Disable' : 'Enable'} ${esc(label)}" ${locked ? 'disabled' : ''}>${locked ? 'Always' : enabled ? 'Enabled' : 'Off'}</button>
 </div>`;
}
function renderInventoryEditor() {
  const e = state.inventoryEditorDraft;
  if (!e) return '';
  const presets = INVENTORY_PRESETS[e.type];
  let body = '';
  if (e.type === 'plates') {
    const sizes = [...new Set([...presets, ...e.values.map(x => x.kg)])].sort((a, b) => a - b);
    body = `<div class="plate-editor">${sizes.map(kg => {
      const n = e.values.find(x => x.kg === kg)?.count || 0;
      return `<div class="plate-row"><div class="plate-label">${kg} kg<span>individual plates</span></div><button class="stepper" data-action="plate-step" data-kg="${kg}" data-delta="-1" aria-label="Remove one ${kg} kg plate">−</button><div class="plate-count">${n}</div><button class="stepper" data-action="plate-step" data-kg="${kg}" data-delta="1" aria-label="Add one ${kg} kg plate">+</button></div>`;
    }).join('')}</div><div class="inv-selected">${esc(compactPlates(e.values))}</div>`;
  } else {
    const sizes = [...new Set([...presets, ...e.values])].sort((a, b) => a - b);
    body = `<div class="option-grid">${sizes.map(n => `<button class="option-pill ${e.values.includes(n) ? 'active' : ''}" data-action="inventory-toggle" data-value="${n}" aria-pressed="${e.values.includes(n)}">${n} kg ${e.values.includes(n) ? '✓' : ''}</button>`).join('')}</div><div class="inv-selected">${esc(compactList(e.values))}</div>`;
  }
  return `<div class="inventory-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="inventory-title"><div class="inventory-modal">
  <div class="inv-modal-head"><div><div class="section-title" style="margin:0 0 4px">Vessel weight catalogue</div><h3 id="inventory-title">${editorTitle(e.type)}</h3><p class="small">${e.type === 'db' ? 'Weight of ONE dumbbell, not a pair.' : e.type === 'bars' ? 'Only measured empty-bar weights.' : 'Count individual weight plates, not pairs.'}</p></div><button class="inv-close" data-action="close-editor" aria-label="Close selector">×</button></div>
  ${body}
  <div class="inventory-custom"><label for="custom-weight" class="small">Add custom weight (kg)</label><div class="btn-row"><input id="custom-weight" type="number" inputmode="decimal" step="0.25" min="0.25" placeholder="e.g. 17.5" aria-label="Custom weight in kilograms"><button class="btn btn-secondary btn-sm" data-action="custom-weight">＋ Add</button></div><div id="custom-weight-feedback" class="small" role="status"></div></div>
  <div class="inv-actions"><button class="btn btn-ghost" data-action="close-editor">Cancel</button><button class="btn btn-primary" data-action="apply-editor">Apply</button></div>
 </div></div>`;
}
function weightsDraft(g) {
  state.weightDraft ||= {};
  return state.weightDraft[g.id] || {
    db: g.dumbbellWeightsKg.map(n=>unitOut(n)).join(', '),
    bars: g.barbellWeightsKg.map(n=>unitOut(n)).join(', '),
    plates: g.plates.map(p => unitOut(p.kg) + ' x ' + p.count).join('\n')
  };
}
function captureWeights() {
  const g = activeGymProfile();
  if (!document.getElementById('db-weights')) return;
  state.weightDraft ||= {};
  state.weightDraft[g.id] = {
    db: document.getElementById('db-weights').value,
    bars: document.getElementById('bar-weights').value,
    plates: document.getElementById('plates').value
  };
}
function saveWeights() {
  captureWeights();
  const g = activeGymProfile(),
    d = weightsDraft(g);
  try {
    function sizes(s,known) {
      if (!s.trim()) return [];
      const a = s.split(/[,;\n]+/).map(x => {
        if (!/^\s*\d+(\.\d{1,2})?\s*$/.test(x)) throw Error('Use comma-separated sizes and a dot for decimals.');
        return catalogueWeightIn(x,known);
      });
      if (a.length > 40 || a.some(n => n <= 0 || n > 500)) throw Error('Weights must be between 0.01 and 500 kg, with at most 2 decimal places.');
      return [...new Set(a)].sort((a, b) => a - b);
    }
    const db = sizes(d.db,g.dumbbellWeightsKg),
      bars = sizes(d.bars,g.barbellWeightsKg),
      plates = [];
    for (const line of d.plates.split('\n').filter(x => x.trim())) {
      const m = line.trim().match(/^(\d+(?:\.\d{1,2})?)\s*[x×]\s*(\d+)$/i);
      if (!m || +m[1] <= 0 || unitIn(m[1]) > 100 || +m[2] > 100 || +m[2] < 1) throw Error('Plates: enter one size per line, e.g. 2.5 x 4. Count individual plates (1–100).');
      if (plates.some(p => p.kg === catalogueWeightIn(m[1],g.plates.map(x=>x.kg)))) throw Error('Combine duplicate plate sizes into one line.');
      plates.push({
        kg: catalogueWeightIn(m[1],g.plates.map(x=>x.kg)),
        count: +m[2]
      });
    }
    if (plates.length > 30) throw Error('Use at most 30 plate sizes.');
    g.dumbbellWeightsKg = db;
    g.barbellWeightsKg = bars;
    g.plates = plates;
    persistAll();
    state.notice = 'Weight catalogue saved.';
    return true;
  } catch (e) {
    state.notice = e.message;
    requestRender();
    return false;
  }
}
function ezInventoryHTML(g) {
  return `<details class="card"><summary>EZ Curl Bar · independent catalogue</summary><label for="ez-bars">Empty EZ bar weights kg (comma separated)</label><input id="ez-bars" value="${esc((g.ezBarWeightsKg || []).map(n=>unitOut(n)).join(', '))}" placeholder="e.g. 8"><label for="ez-plates">Compatible individual plates only · kg x count</label><textarea id="ez-plates" placeholder="2.5 x 2">${esc((g.ezPlates || []).map(p => unitOut(p.kg) + ' x ' + p.count).join('\n'))}</textarea><button class="btn btn-secondary" data-action="save-ez">Save EZ catalogue</button><p class="small">Straight bar changes belong in Bars → Edit. Historical actual loads are never changed by catalogue edits.</p></details>`;
}
function saveEZ() {
  const g=activeGymProfile();
  try {
    const text = document.getElementById('ez-bars').value,
      weights = text.trim() ? text.split(/[,;\n]/).map(s => catalogueWeightIn(s.trim(),g.ezBarWeightsKg||[])) : [];
    if (weights.length > 40 || weights.some(n => !Number.isFinite(n) || n <= 0 || n > 500)) throw Error('Use actual empty EZ bar weights from 0.01 to 500 kg.');
    const plates = document.getElementById('ez-plates').value.split('\n').filter(s => s.trim()).map(s => {
      const m = s.trim().match(/^(\d+(?:\.\d{1,2})?)\s*[x×]\s*(\d+)$/i);
      if (!m || +m[1] <= 0 || unitIn(m[1]) > 100 || +m[2] < 1 || +m[2] > 100) throw Error('Plates use kg x individual count.');
      return {
        kg: catalogueWeightIn(m[1],(g.ezPlates||[]).map(x=>x.kg)),
        count: +m[2]
      };
    });
    if (plates.length > 30 || new Set(plates.map(p => p.kg)).size !== plates.length) throw Error('Use unique plate sizes.');
    activeGymProfile().ezBarWeightsKg = [...new Set(weights)].sort((a, b) => a - b);
    activeGymProfile().ezPlates = plates;
    state.notice = 'EZ catalogue saved.';
    persistAll();
    requestRender();
  } catch (e) {
    state.notice = e.message;
    requestRender();
  }
}

export { EQUIPMENT_UI, _initializeUi45, INVENTORY_GROUPS, _initializeUi46, INVENTORY_PRESETS, _initializeUi47, serializePlateText, compactList, compactPlates, ensureWeightDraft, editorTitle, openInventoryEditor, closeInventoryEditor, toggleInventoryChoice, stepPlate, addCustomInventoryWeight, applyInventoryEditor, equipmentCard, renderInventoryEditor, weightsDraft, captureWeights, saveWeights, ezInventoryHTML, saveEZ };
