import { muscleFigure } from './muscle-map.js';
import { muscleWeights } from '../engine/rules.js';
import { locale } from '../core/i18n.js';
import { esc } from './format.js';

const names={chest:['Chest','Груди','Грудь'],back:['Back','Спина','Спина'],shoulders:['Shoulders','Плечі','Плечи'],arms:['Arms','Руки','Руки'],legs:['Legs','Ноги','Ноги'],glutes:['Glutes','Сідниці','Ягодицы'],core:['Core','Кор','Кор'],calves:['Calves','Литки','Икры']};
const copy=(values)=>values[locale()==='uk'?1:locale()==='ru'?2:0];
// Crops share the existing local artwork. Roles come from exercise data, never image recognition.
function thumbnail(key){
 const back=['back','glutes','calves'].includes(key);
 const crop={chest:'32 66 136 95',back:'32 66 136 130',shoulders:'30 62 140 100',arms:'16 75 168 142',core:'48 112 104 104',glutes:'48 168 104 94',legs:'48 180 104 118',calves:'48 279 104 110'}[key];
 return muscleFigure(back,k=>k===key?'var(--muscle-highlight)':'var(--muscle-muted)')
  .replace('viewBox="0 0 200 410"','viewBox="'+crop+'"')
  .replace(/role="img" aria-label="[^"]*"/,'aria-hidden="true" focusable="false"');
}
export function exerciseMuscleRows(ex){
 const weights=muscleWeights(ex),keys=Object.keys(weights).filter(k=>weights[k]>0&&names[k]);
 const primary=keys.includes(ex.muscleGroup)?ex.muscleGroup:keys.slice().sort((a,b)=>weights[b]-weights[a])[0];
 return keys.sort((a,b)=>(a===primary?-1:b===primary?1:weights[b]-weights[a])).map(key=>({key,primary:key===primary,name:copy(names[key])}));
}
export function renderExerciseMuscles(ex){
 const notes={
  'SG-0071':['Triceps; assisting muscles include the anterior deltoid and pectoralis major.','Трицепс; допомагають передня частина дельтоподібного та великий грудний м’яз.','Трицепс; помогают передняя дельта и большая грудная мышца.'],
  'SG-0257':['Thoracic rotation, chest and shoulder mobility','Ротація грудного відділу, рухливість грудей і плечей','Вращение грудного отдела, подвижность груди и плеч'],
  'plank_hip_rotation':['Core, obliques and shoulder stabilizers','Кор, косі м’язи живота та стабілізатори плечей','Кор, косые мышцы живота и стабилизаторы плеч']
 };
 const note=notes[ex.id]?'<p class="instruction" data-no-translate>'+esc(copy(notes[ex.id]))+'</p>':'';
 const rows=exerciseMuscleRows(ex);
 if(!rows.length)return note||'<p>'+copy(['Mobility and movement control','Рухливість і контроль руху','Подвижность и контроль движения'])+'</p>';
 return '<section class="exercise-muscle-card" data-no-translate>'+[true,false].map(primary=>{
  const selected=rows.filter(row=>row.primary===primary);if(!selected.length)return '';
  const title=primary?copy(['Primary muscles','Основні м’язи','Основные мышцы']):copy(['Assisting muscles','Допоміжні м’язи','Вспомогательные мышцы']);
  return '<h4>'+title+'</h4>'+selected.map(row=>'<div class="muscle-row" data-muscle="'+row.key+'"><div class="muscle-thumb">'+thumbnail(row.key)+'</div><span>'+esc(row.name)+'</span></div>').join('');
 }).join('')+note+'</section>';
}
