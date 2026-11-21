import { LANGUAGE_PACKS } from './language-registry.js';
const UI_RU=LANGUAGE_PACKS.ru?.messages||{};
const UI_KEYS={"app.tagline": "Onboard Training", "nav.checkin": "Check-In", "nav.history": "History", "nav.profile": "Profile", "home.title": "Quick Start", "home.ready": "Ready for your next workout.", "action.generate": "Generate Workout →", "field.zone": "Training zone", "field.sea": "Sea state", "field.energy": "Energy", "field.duration": "Duration"};
let activeLocale='en';
try{if(Object.hasOwn(LANGUAGE_PACKS,localStorage.getItem('seagym_ui_language')))activeLocale=localStorage.getItem('seagym_ui_language');}catch{}
function locale(){return activeLocale;}
function setLocale(value){activeLocale=Object.hasOwn(LANGUAGE_PACKS,value)?value:'en';try{localStorage.setItem('seagym_ui_language',activeLocale);}catch{}return activeLocale;}
function translateText(value){
 const text=String(value??'');if(activeLocale!=='ru')return LANGUAGE_PACKS[activeLocale]?.messages?.[text.trim()]||text;
 const body=text.trim(),lead=text.match(/^\s*/)[0],tail=text.match(/\s*$/)[0];
 if(UI_RU[body])return lead+UI_RU[body]+tail;
 const insensitive=Object.keys(UI_RU).find(key=>key.toLowerCase()===body.toLowerCase());if(insensitive)return lead+UI_RU[insensitive]+tail;
 let out=body;
 const patterns=[
 [/^Next set (\d+)\/(\d+)$/,'Следующий подход $1/$2'],[/^✓ Set (\d+)\/(\d+)$/,'✓ Подход $1/$2'],[/^Calm sea$/,'Штиль'],[/^Slight sea$/,'Небольшое волнение'],[/^Moderate sea$/,'Умеренное волнение'],[/^Rough sea$/,'Сильное волнение'],
 [/^Enable (.+)$/,'Включить: $1'],[/^Disable (.+)$/,'Выключить: $1'],[/^Set (\d+)\/(\d+)$/, 'Подход $1/$2'],[/^Log set (\d+)$/,'Записать подход $1'],
 [/^Workout Plan · (\d+) exercises$/,'План тренировки · $1 упражнений'],
 [/^Work with control · side (\d+) of 2$/,'Выполняйте подконтрольно · сторона $1 из 2'],
 [/^Rest: (\d+)s between sets · (\d+)s before next exercise$/,'Отдых: $1 с между подходами · $2 с перед следующим упражнением'],
 [/^Sound countdown: /,'Звук таймера: '], [/^(\d+) minutes$/,'$1 минут'],[/^(\d+) min$/,'$1 мин'],
 [/^More (.+) exercises →$/,'Ещё упражнения: $1 →'],[/^After (.+)$/,'После: $1'],
 [/^Target per side \(MM:SS\)$/,'Цель на сторону (ММ:СС)'],[/^Target \(MM:SS\)$/,'Цель (ММ:СС)'],
 [/^JSON includes profile, equipment, History and the current session[\s\S]*$/,'JSON содержит профиль, оборудование, историю, текущую тренировку и таймеры. Перед переходом на другой адрес сайта или устройство экспортируйте резервную копию, затем импортируйте её. Данные хранятся в этом браузере.'],
 [/^Rest complete · ready for the next (exercise|set)\. Start when ready\.$/,'Отдых завершён. Начинайте следующий подход или упражнение, когда готовы.'],
 [/^(.+) target · ~(.+) estimated$/,'Цель: $1 · прогноз: $2'],
 [/^Sound countdown: ON /,'Звук таймера: вкл. '], [/^Sound countdown: OFF /,'Звук таймера: выкл. ']
 ];
 for(const [pattern,replacement] of patterns)out=out.replace(pattern,replacement);
 if(out===body){
 if(body.includes(' · '))return lead+body.split(' · ').map(part=>translateText(part)).join(' · ')+tail;
 if(body.startsWith('· '))return lead+'· '+translateText(body.slice(2))+tail;
 }
 // Fixed UI tokens inside measured values; names and authored instruction nodes are excluded by localizeUI.
 const tokens={'per dumbbell':'на гантель','total, including bar':'всего, включая гриф','per side':'на сторону','both sides total':'всего на обе стороны','Actual reps':'Выполнено повторений','Recorded time':'Записанное время','Completed time':'Выполненное время','Current set':'Текущий подход','Planned':'План','reps':'повт.','total':'всего','pending':'ожидает','completed':'выполнено','partial':'частично','skipped':'пропущено','logged':'записано','MM:SS':'ММ:СС','per set':'на подход','set':'подход','sets':'подходов','remaining':'осталось','min':'мин'};
 for(const [from,to] of Object.entries(tokens))out=out.replace(new RegExp('\\b'+from+'\\b','g'),to);
 return lead+out+tail;
}
function t(key,fallback=key){const english=UI_KEYS[key]??fallback;return translateText(english);}
function localizationInfo(){return {locale:activeLocale,availableLocales:Object.keys(LANGUAGE_PACKS),persistentChoice:true,exerciseLocale:'en'};}
function localizeUI(root){
 if(document.documentElement)document.documentElement.lang=activeLocale;
 if(activeLocale==='en'||!root?.querySelectorAll)return;
 const excluded=el=>el.closest?.('[data-no-translate],.ex-name,.plan-open b,.library-exercise-row b,.tl-step,.exercise-instructions,.history-card .instruction,[lang="en"],textarea');
 // Translate text nodes only: never rewrite markup, data attributes, field values or user-entered notes.
 for(const el of root.querySelectorAll('*')){
  if(excluded(el))continue;
  for(const node of el.childNodes||[])if(node.nodeType===3)node.nodeValue=translateText(node.nodeValue);
  for(const attr of ['aria-label','title','placeholder'])if(el.hasAttribute?.(attr))el.setAttribute(attr,translateText(el.getAttribute(attr)));
 }
}
export { t, locale, setLocale, translateText, localizeUI, localizationInfo };

function availableLanguages(){return Object.values(LANGUAGE_PACKS).map(p=>({code:p.code,nativeName:p.nativeName}));}
function localizedInstruction(id,fallback){return LANGUAGE_PACKS[activeLocale]?.exercises?.[id]||fallback;}
export { availableLanguages, localizedInstruction };
