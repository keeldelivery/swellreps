import { difficultyCategory } from '../core/feedback.js';
import { locale } from '../core/i18n.js';
import { state } from '../core/model.js';
import { persistAll } from '../storage/repository.js';

function feedbackCopy(en,uk,ru){return locale()==='uk'?uk:locale()==='ru'?ru:en;}
// Categories are compatibility buckets, not an invented percentage for old data.
export function difficultySlider(feedback={}){
 const percent=feedback.difficultyPercent;
 const answered=Number.isInteger(percent)&&percent>=0&&percent<=100&&percent%10===0;
 const label=feedbackCopy('How did the load feel?','Як відчувалося навантаження?','Как ощущалась нагрузка?');
 const current=answered?percent+'%':feedback.difficulty?feedbackCopy('Previous rating','Попередня оцінка','Прежняя оценка')+' · '+feedbackCopy({too_easy:'Too easy',good:'Just right',too_hard:'Too hard'}[feedback.difficulty],{too_easy:'Надто легко',good:'Саме так',too_hard:'Надто важко'}[feedback.difficulty],{too_easy:'Слишком легко',good:'В самый раз',too_hard:'Слишком тяжело'}[feedback.difficulty]):feedbackCopy('Not rated','Без оцінки','Без оценки');
 return `<div class="difficulty-feedback" data-no-translate><label for="difficulty-percent" class="section-title">${label}</label><output id="difficulty-value" for="difficulty-percent">${current}</output><input id="difficulty-percent" type="range" min="0" max="100" step="10" value="${answered?percent:50}" aria-label="${label}" aria-valuetext="${current}" data-difficulty-slider><div class="difficulty-anchors"><span>0%<br>${feedbackCopy('Too easy','Надто легко','Слишком легко')}</span><span>50%<br>${feedbackCopy('Just right','Саме так','В самый раз')}</span><span>100%<br>${feedbackCopy('Too hard','Надто важко','Слишком тяжело')}</span></div><button class="btn btn-ghost btn-sm" data-feedback-clear>${feedbackCopy('Clear rating','Очистити оцінку','Убрать оценку')}</button></div>`;
}
export function bindDifficultySliders(){
 const input=document.querySelector('[data-difficulty-slider]');if(!input)return;
 const update=(percent)=>{
  const session=state.session||state.history.find(s=>s.id===state.lastFinishedId);if(!session)return;
  session.feedbackDraft||={difficulty:null,pain:null,seaChange:'same',notes:''};
  if(percent==null){delete session.feedbackDraft.difficultyPercent;session.feedbackDraft.difficulty=null;}
  else{session.feedbackDraft.difficultyPercent=percent;session.feedbackDraft.difficulty=difficultyCategory(percent);}
  if(session.finished)session.feedback={...session.feedbackDraft};
  const text=percent==null?feedbackCopy('Not rated','Без оцінки','Без оценки'):percent+'%';
  document.getElementById('difficulty-value').textContent=text;input.setAttribute('aria-valuetext',text);
  persistAll();
 };
 input.addEventListener('input',()=>update(Number(input.value)));
 input.addEventListener('change',()=>update(Number(input.value)));
 input.addEventListener('pointerup',()=>update(Number(input.value)));
 document.querySelector('[data-feedback-clear]')?.addEventListener('click',()=>{input.value='50';update(null);});
}
