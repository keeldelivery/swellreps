import { recentLoad } from '../engine/rules.js';
import { state } from '../core/model.js';
import { translateText } from '../core/i18n.js';
// Local vector artwork: shared silhouette and mirrored muscle regions, no remote assets.
function muscleFigure(back,colour){
 const region=(key,path)=>`<path fill="${colour(key)}" d="${path}"/>`;
 const mirror=(key,path)=>region(key,path)+`<g transform="translate(200 0) scale(-1 1)">${region(key,path)}</g>`;
 // Reference proportions: calf belly remains substantial below the knee;
 // the taper is confined to the distal shin, not the entire lower leg.
 const leftLeg=back
  ? 'Q62 184 61 204 C58 228 60 249 65 267 Q67 278 65 289 C60 301 58 316 61 332 C63 346 68 358 68 370 L67 378 C65 384 58 388 54 392 Q51 396 58 398 Q68 400 79 396 Q82 394 81 389 L80 376 C80 364 81 353 85 340 C90 325 91 311 87 298 Q84 289 86 279 C90 260 95 239 98 224 L100 219'
  : 'Q62 184 61 204 C58 228 60 249 65 267 Q67 278 65 289 C61 303 59 317 62 333 C65 348 68 358 68 370 L67 378 C65 384 58 388 53 392 Q50 396 57 398 Q68 400 79 396 Q82 394 81 389 L80 376 C80 364 82 353 86 339 C90 324 90 310 87 298 Q84 289 86 279 C90 260 95 239 98 224 L100 219';
 const rightLeg=back
  ? 'L102 224 C105 239 110 260 114 279 Q116 289 113 298 C109 311 110 325 115 340 C119 353 120 364 120 376 L119 389 Q118 394 121 396 Q132 400 142 398 Q149 396 146 392 C142 388 135 384 133 378 L132 370 C132 358 137 346 139 332 C142 316 140 301 135 289 Q133 278 135 267 C140 249 142 228 139 204 Q138 184 132 166'
  : 'L102 224 C105 239 110 260 114 279 Q116 289 113 298 C110 310 110 324 114 339 C118 353 120 364 120 376 L119 389 Q118 394 121 396 Q132 400 143 398 Q150 396 147 392 C142 388 135 384 133 378 L132 370 C132 358 135 348 138 333 C141 317 139 303 135 289 Q133 278 135 267 C140 249 142 228 139 204 Q138 184 132 166';
 const lowerBody=leftLeg+' '+rightLeg;
 const silhouette=`M88 54 L87 65 Q80 69 65 72 Q48 74 43 91 L34 133 Q30 144 29 156 L20 190 L17 211 Q16 218 20 218 L24 207 L26 214 Q29 217 31 211 L34 198 L42 177 Q49 156 52 140 L60 111 Q62 129 66 145 L68 166 ${lowerBody} L134 145 Q138 129 140 111 L148 140 Q151 156 158 177 L166 198 L169 211 Q171 217 174 214 L176 207 L180 218 Q184 218 183 211 L180 190 L171 156 Q170 144 166 133 L157 91 Q152 74 135 72 Q120 69 113 65 L112 54Z`;
 const shoulder='M64 76 Q49 77 46 93 L42 111 Q51 114 60 105 L68 79Z';
 const upperArm=back?'M42 115 Q50 119 58 109 L52 138 Q48 151 42 158 L33 155Z':'M42 115 Q50 119 58 109 L53 137 Q49 150 42 156 L34 153Z';
 const forearm='M33 160 Q39 163 42 161 L34 184 L29 199 L23 202 L25 187Z';
 const thigh=back
  ? 'M64 225 Q80 233 95 224 C91 244 86 261 83 274 Q79 281 70 276 C66 262 62 243 64 225Z'
  : 'M64 197 Q74 191 82 197 C78 211 77 228 77 247 Q77 263 72 270 C66 258 61 229 64 197Z M85 199 Q91 202 95 217 C92 240 86 255 84 267 Q86 278 80 282 Q75 281 75 274 C81 255 79 222 85 199Z';
 const calf=back
  ? 'M67 300 C62 309 62 325 66 338 Q70 349 73 355 C75 341 76 326 75 311 Q73 301 71 298Z M79 300 C88 309 87 326 82 337 Q79 344 76 348 L77 318Z'
  : 'M65 302 C61 319 66 339 71 351 Q75 362 75 370 C78 354 76 337 72 323 Q68 315 65 302Z M83 303 C88 316 85 334 80 343 Q79 325 80 315Z';
 return `<svg viewBox="0 0 200 410" role="img" aria-label="${translateText(back?'Back muscle load':'Front muscle load')}"><g class="map-base"><path d="M82 22 Q82 6 100 6 Q118 6 118 22 L116 40 Q113 55 100 59 Q87 55 84 40Z"/><path d="${silhouette}"/></g><g class="map-muscles">${mirror('shoulders',shoulder)}${mirror('arms',upperArm)}${mirror('arms',forearm)}${back?mirror('back','M72 78 L87 68 L98 88 L98 118 L68 141 L64 113Z M69 145 L98 124 L98 184 L69 190 L72 168Z')+mirror('glutes','M69 193 Q80 188 97 192 L98 219 Q81 231 65 220 L65 207Z'):mirror('chest','M71 81 Q85 82 98 91 L98 118 Q81 126 64 116 L64 103Z')+mirror('core','M84 128 L98 128 L98 145 L84 143Z M84 148 L98 149 L98 165 L84 162Z M85 168 L98 170 L98 188 L91 197 L85 183Z M68 127 L79 132 L80 167 L74 183 L69 162Z')}${mirror('legs',thigh)}${mirror('legs',back?'M69 283 Q77 287 83 283 L83 294 Q76 298 68 293Z':'M69 284 Q77 280 83 284 Q86 291 81 296 Q74 301 68 293Z')}${mirror('calves',calf)}</g></svg>`;
}
function renderMuscleMap(){
 const load=recentLoad(state.checkinDraft).muscles||{};
 const colour=k=>{const n=Math.max(0,load[k]||0),alpha=Math.min(.9,n/10);return n?`rgba(238,83,99,${.15+alpha*.8})`:'#505a69';};
 return `<section class="card muscle-map"><h3>${translateText('Recent muscle load')}</h3><div class="map-side">${muscleFigure(false,colour)}<p class="map-caption">${translateText('Front')}</p></div><div class="map-side">${muscleFigure(true,colour)}<p class="map-caption">${translateText('Back')}</p></div><p class="small">${translateText('Recent load · fades with time')}</p></section>`;
}
export { renderMuscleMap, muscleFigure };
