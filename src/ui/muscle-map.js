import { recentLoad } from '../engine/index.js';
import { state } from '../core/index.js';
import { translateText } from '../core/i18n.js';
// Reuse the generator's broad muscle groups and time decay. This is load, not pain.
export function renderMuscleMap(){
 const load=recentLoad(state.checkinDraft).muscles||{};
 const colour=k=>{const n=Math.max(0,load[k]||0),alpha=Math.min(.9,n/10);return n?`rgba(238,83,99,${.15+alpha*.8})`:'#505a69';};
 const part=(k,d)=>`<path fill="${colour(k)}" d="${d}"/>`;
 const figure=back=>`<svg viewBox="0 0 180 340" role="img" aria-label="${translateText(back?'Back muscle load':'Front muscle load')}"><g class="map-base"><ellipse cx="90" cy="30" rx="19" ry="25"/><path d="M72 56L108 56 128 70 138 140 153 193 141 200 118 155 112 121 112 177 120 223 112 309 122 324 102 327 91 239 88 239 78 327 58 324 68 309 60 223 68 177 68 121 62 155 39 200 27 193 42 140 52 70Z"/></g>${part('shoulders','M54 72Q64 60 77 62L71 91 49 99Z M126 72Q116 60 103 62L109 91 131 99Z')}${part('arms','M49 102L69 94 61 147 40 188 34 185Z M131 102L111 94 119 147 140 188 146 185Z')}${back?part('back','M76 65L104 65 110 103 103 168 77 168 70 103Z')+part('glutes','M71 172L109 172 116 201 92 211 90 189 88 211 64 201Z'):part('chest','M73 70L89 75 89 108 70 103Z M107 70L91 75 91 108 110 103Z')+part('core','M72 112L108 112 103 171 77 171Z')}${part('legs','M66 211L86 215 84 258 70 265Z M114 211L94 215 96 258 110 265Z')}${part('calves','M69 269L82 263 76 306 69 306Z M111 269L98 263 104 306 111 306Z')}</svg>`;
 return `<section class="card muscle-map"><h3>${translateText('Recent muscle load')}</h3><div class="map-side">${figure(false)}</div><div class="map-side">${figure(true)}</div><p class="small">${translateText('Recent load · fades with time')}</p></section>`;
}
