import { EXERCISES, SHORT_LABELS } from '../exercises/index.js';
import { LANGUAGE_PACKS } from './language-registry.js';
const UI_RU=LANGUAGE_PACKS.ru?.messages||{};
const UI_KEYS={"app.tagline": "Onboard Training", "nav.checkin": "Check-In", "nav.history": "History", "nav.profile": "Profile", "home.title": "Quick Start", "home.ready": "Ready for your next workout.", "action.generate": "Generate Workout →", "field.zone": "Training zone", "field.sea": "Sea state", "field.energy": "Energy", "field.duration": "Duration"};
let activeLocale='en';
try{if(Object.hasOwn(LANGUAGE_PACKS,localStorage.getItem('seagym_ui_language')))activeLocale=localStorage.getItem('seagym_ui_language');}catch{}
function locale(){return activeLocale;}
function setLocale(value){activeLocale=Object.hasOwn(LANGUAGE_PACKS,value)?value:'en';try{localStorage.setItem('seagym_ui_language',activeLocale);}catch{}return activeLocale;}
let displayDictionary=null,displayDictionarySize=-1;
function displayTranslations(){
 if(displayDictionary&&displayDictionarySize===EXERCISES.length)return displayDictionary;
 displayDictionarySize=EXERCISES.length;
 const table=new Map(Object.entries(UI_RU));
 for(const ex of EXERCISES){const x=LANGUAGE_PACKS.ru.exercises[ex.id];if(!x)continue;
  table.set(ex.name,x.name);if(SHORT_LABELS?.[ex.id])table.set(SHORT_LABELS[ex.id],x.name);
  table.set(ex.technique,[x.setup,...x.steps,...x.cues].join(' '));table.set(ex.breathing,x.breathing);
  if(ex.mistakes)table.set(ex.mistakes,x.cues.join(' '));
 }
 displayDictionary=[...table].filter(([k])=>k).sort((a,b)=>b[0].length-a[0].length);return displayDictionary;
}
function translateText(value){
 const text=String(value??'');if(activeLocale==='en')return text;
 const body=text.trim(),lead=text.match(/^\s*/)[0],tail=text.match(/\s*$/)[0],messages=LANGUAGE_PACKS[activeLocale]?.messages||{};
 if(!body)return text;if(messages[body])return lead+messages[body]+tail;
 if(activeLocale!=='ru')return text;
 const dictionary=displayTranslations(),exact=dictionary.find(([k])=>k.toLowerCase()===body.toLowerCase());if(exact)return lead+exact[1]+tail;
 // Structured dynamic values are translated before fragments; input values and IDs stay intact.
 const rules=[
 [/^JSON includes profile, equipment, History and the current session[\s\S]*$/,()=> 'JSON содержит профиль, оборудование, историю, текущую тренировку и таймеры. Перед переходом на другой адрес или устройство экспортируйте копию и импортируйте её там. Данные хранятся в этом браузере.'],
 [/^Local recovery ID ([\s\S]*?)\. Recovery works[\s\S]*$/,m=>'Локальная копия '+m[1]+'. Данные хранятся в этом браузере на этом адресе. Перед переходом экспортируйте JSON, затем импортируйте его в новой копии. Другая вкладка не может молча перезаписать несохранённую работу.'],
 [/^(Enable|Disable) (.+)$/,m=>(m[1]==='Enable'?'Включить: ':'Выключить: ')+translateText(m[2])],
 [/^Log set (\d+)$/,m=>'Записать подход '+m[1]],
 [/^Drag (.+) to reorder$/,m=>'Перетащить: '+translateText(m[1])],
 [/^(\d+)-Minute (.+) Workout$/,m=>m[1]+' мин · '+translateText(m[2])],
 [/^Workout Plan · (\d+) exercises$/,m=>'План тренировки · '+m[1]+' упражнений'],
 [/^Rest: (\d+)s between sets · (\d+)s before next exercise$/,m=>'Отдых: '+m[1]+' с между подходами · '+m[2]+' с перед следующим упражнением'],
 [/^Sound countdown: (ON|OFF)(.*)$/,m=>'Звук таймера: '+(m[1]==='ON'?'вкл.':'выкл.')+m[2]],
 [/^More (.+) exercises →$/,m=>'Ещё упражнения: '+translateText(m[1])+' →'],
 [/^Target: ([\d:]+) min\. Actual time[\s\S]*$/,m=>'Цель: '+m[1]+' мин. Фактическое время включает отдых и неразмеченные интервалы, без ручных пауз.'],
 [/^Measured manual pauses: ([\d:]+)\.[\s\S]*$/,m=>'Ручные паузы: '+m[1]+'. Запись вручную не измеряет темп. Окончание таймера не подтверждает выполнение.'],
 [/^(\d+) set observations ·[\s\S]*$/,m=>m[1]+' наблюдений подходов · интервал до записи включает возможную подготовку и задержку нажатия.'],
 [/^Observed timing · ([\d:]+) work on set timers$/,m=>'Измерения таймеров подходов: '+m[1]],
 [/^No reliable personal rep timing yet[\s\S]*$/,()=> 'Пока нет надёжных личных измерений темпа. Используются стандартные оценки упражнения; для удержаний — заданное время. Прогноз приблизительный, паузы исключены.'],
 [/^Standard plan\. Recovery data are limited;[\s\S]*$/,()=> 'Стандартный план с учётом доступной истории. Длительность приблизительная; разминка и обычный отдых сохранены.'],
 [/^Planned watch context: (.+)\. This is not a sleep or fatigue measurement\.$/,m=>'Плановый контекст вахты: '+translateText(m[1])+'. Это не измерение сна или усталости.'],
 [/^Comparable intervals differ around (.+)\. This is an association[\s\S]*$/,m=>'Сопоставимые интервалы различаются в контексте '+translateText(m[1])+'. Связь не доказывает причину или усталость.'],
 [/^(.+) target · ~(.+) estimated$/,m=>'Цель: '+translateText(m[1])+' · прогноз: '+m[2]],
 [/^Different training purpose from (.+)\.$/,m=>'Другая тренировочная задача по сравнению с «'+translateText(m[1])+'».'],
 [/^Large unclassified interval: ([\d:]+)\.[\s\S]*$/,m=>'Большой неразмеченный интервал: '+m[1]+'. Он может включать работу без таймера. Для настройки прогноза используются только подходящие измеренные части.'],
 [/^(\d+) exercise tempo estimate\(s\) cautiously personalized\.[\s\S]*$/,m=>'Осторожная личная оценка темпа: '+m[1]+' упражнений. Удержания используют заданное время; прогноз приблизительный и не включает ручные паузы.'],
 [/^Import failed: (.+)$/,m=>'Импорт не выполнен: '+translateText(m[1])],
 [/^(?:Unexpected (?:token|end)|Expected (?:property|double-quoted)|Bad (?:control|escaped)|Unterminated string)[\s\S]*$/,()=> 'Некорректный синтаксис JSON. Данные не импортированы.'],
 [/^Invalid (.+)\.$/,m=>'Некорректные данные: '+translateText(m[1])+'.'],
 [/^Missing (.+)\.$/,m=>'Отсутствуют данные: '+translateText(m[1])+'.']
 ];
 for(const [pattern,format] of rules){const match=body.match(pattern);if(match)return lead+format(match)+tail;}
 if(body.includes(' · '))return lead+body.split(' · ').map(part=>translateText(part)).join(' · ')+tail;
 let out=body;
 for(const [english,russian] of dictionary){
  if(english.length<2||!out.toLowerCase().includes(english.toLowerCase()))continue;
  const escaped=english.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  out=out.replace(new RegExp('(?<![a-zA-Z])'+escaped+'(?![a-zA-Z])','gi'),()=>russian);
 }
 const units={reps:'повт.',rep:'повтор',sets:'подходов',set:'подход',s:'с',seconds:'секунд',min:'мин',kg:'кг',km:'км',cm:'см',m:'м',side:'сторона',total:'всего',actual:'фактически',planned:'по плану',remaining:'осталось',logged:'записано',pending:'ожидает',completed:'выполнено',partial:'частично',skipped:'пропущено'};
 for(const [key,v] of Object.entries(units))out=out.replace(new RegExp('(?<![a-zA-Z])'+key+'(?![a-zA-Z])','gi'),v);
 return lead+out+tail;
}
function t(key,fallback=key){const english=UI_KEYS[key]??fallback;return translateText(english);}
function localizationInfo(){return {locale:activeLocale,availableLocales:Object.keys(LANGUAGE_PACKS),persistentChoice:true,exerciseLocale:activeLocale};}
function localizeUI(root){
 if(document.documentElement)document.documentElement.lang=activeLocale;
 if(activeLocale==='en'||!root?.querySelectorAll)return;
 const excluded=el=>el.closest?.('[data-no-translate],.exercise-instructions,.history-card .instruction,textarea');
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
