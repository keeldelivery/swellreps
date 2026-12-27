import { SHORT_LABELS, EQUIPMENT_LIST } from '../exercises/index.js';

function esc(x) {
  return String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}
function formatTime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  return `${String(Math.floor(sec / 60)).padStart(2,'0')}:${String(sec % 60).padStart(2, '0')}`;
}
function shortLabel(ex) {
  return ex ? SHORT_LABELS[ex.id] || ex.name : 'Unknown';
}
function equipmentName(id) {
  return EQUIPMENT_LIST.find(e => e[0] === id)?.[1] || id;
}

export { esc, formatTime, shortLabel, equipmentName };
