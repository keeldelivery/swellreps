import { recentLoad } from '../engine/index.js';
import { state } from '../core/index.js';
import { translateText } from '../core/i18n.js';
// Local vector artwork: shared silhouette and mirrored muscle regions, no remote assets.
function muscleFigure(back,colour){
 const region=(key,path)=>`<path fill="${colour(key)}" d="${path}"/>`;
 const mirror=(key,path)=>region(key,path)+`<g transform="translate(200 0) scale(-1 1)">${region(key,path)}</g>`;
 const silhouette='M88 54 L87 65 Q80 69 65 72 Q48 74 43 91 L34 133 Q30 144 29 156 L20 190 L17 211 Q16 218 20 218 L24 207 L26 214 Q29 217 31 211 L34 198 L42 177 Q49 156 52 140 L60 111 Q62 129 66 145 L68 166 Q64 179 62 195 Q59 220 65 250 L68 280 Q68 293 67 310 L64 354 L63 383 L58 393 Q56 397 61 398 L79 398 Q82 397 80 392 L79 381 L82 352 Q87 325 84 307 L85 288 L92 257 L97 229 L100 218 L103 229 L108 257 L115 288 L116 307 Q113 325 118 352 L121 381 L120 392 Q118 397 121 398 L139 398 Q144 397 142 393 L137 383 L136 354 L133 310 Q132 293 132 280 L135 250 Q141 220 138 195 Q136 179 132 166 L134 145 Q138 129 140 111 L148 140 Q151 156 158 177 L166 198 L169 211 Q171 217 174 214 L176 207 L180 218 Q184 218 183 211 L180 190 L171 156 Q170 144 166 133 L157 91 Q152 74 135 72 Q120 69 113 65 L112 54Z';
 const shoulder='M64 76 Q49 77 46 93 L42 111 Q51 114 60 105 L68 79Z';
 const upperArm=back?'M42 115 Q50 119 58 109 L52 138 Q48 151 42 158 L33 155Z':'M42 115 Q50 119 58 109 L53 137 Q49 150 42 156 L34 153Z';
 const forearm='M33 160 Q39 163 42 161 L34 184 L29 199 L23 202 L25 187Z';
 const thigh=back?'M65 224 Q78 229 95 221 L89 253 L82 281 Q76 287 71 280 L68 253Z':'M65 195 Q76 189 90 200 L95 218 L88 253 L82 277 Q77 282 71 277 L68 249Z';
 const calf=back?'M70 297 Q77 290 83 298 L82 320 Q80 334 75 346 L72 377 L66 377 L68 347 L67 321Z':'M71 296 Q77 292 82 298 L80 324 L74 350 L72 377 L66 377 L68 347 L68 320Z';
 return `<svg viewBox="0 0 200 410" role="img" aria-label="${translateText(back?'Back muscle load':'Front muscle load')}"><g class="map-base"><path d="M82 22 Q82 6 100 6 Q118 6 118 22 L116 40 Q113 55 100 59 Q87 55 84 40Z"/><path d="${silhouette}"/></g><g class="map-muscles">${mirror('shoulders',shoulder)}${mirror('arms',upperArm)}${mirror('arms',forearm)}${back?mirror('back','M72 78 L87 68 L98 88 L98 118 L68 141 L64 113Z M69 145 L98 124 L98 184 L69 190 L72 168Z')+mirror('glutes','M69 193 Q80 188 97 192 L98 219 Q81 231 65 220 L65 207Z'):mirror('chest','M71 81 Q85 82 98 91 L98 118 Q81 126 64 116 L64 103Z')+mirror('core','M84 128 L98 128 L98 145 L84 143Z M84 148 L98 149 L98 165 L84 162Z M85 168 L98 170 L98 188 L91 197 L85 183Z M68 127 L79 132 L80 167 L74 183 L69 162Z')}${mirror('legs',thigh)}${mirror('legs','M72 282 Q78 278 83 284 L83 291 Q77 296 71 291Z')}${mirror('calves',calf)}</g></svg>`;
}
function renderMuscleMap(){
 const load=recentLoad(state.checkinDraft).muscles||{};
 const colour=k=>{const n=Math.max(0,load[k]||0),alpha=Math.min(.9,n/10);return n?`rgba(238,83,99,${.15+alpha*.8})`:'#505a69';};
 return `<section class="card muscle-map"><h3>${translateText('Recent muscle load')}</h3><div class="map-side">${muscleFigure(false,colour)}<p class="map-caption">${translateText('Front')}</p></div><div class="map-side">${muscleFigure(true,colour)}<p class="map-caption">${translateText('Back')}</p></div><p class="small">${translateText('Recent load · fades with time')}</p></section>`;
}
export { renderMuscleMap };
