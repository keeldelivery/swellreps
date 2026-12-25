import { EXERCISES, SHORT_LABELS } from '../exercises/index.js';
import { LANGUAGE_PACKS } from './language-registry.js';
const UI_KEYS={"app.tagline": "Onboard Training", "nav.checkin": "Check-In", "nav.history": "History", "nav.profile": "Profile", "home.title": "Quick Start", "home.ready": "Ready for your next workout.", "action.generate": "Generate Workout →", "field.zone": "Training zone", "field.sea": "Sea state", "field.energy": "Energy", "field.duration": "Duration"};
let activeLocale='en';
try{if(Object.hasOwn(LANGUAGE_PACKS,localStorage.getItem('seagym_ui_language')))activeLocale=localStorage.getItem('seagym_ui_language');}catch{}
function locale(){return activeLocale;}
function setLocale(value){activeLocale=Object.hasOwn(LANGUAGE_PACKS,value)?value:'en';try{localStorage.setItem('seagym_ui_language',activeLocale);}catch{}return activeLocale;}
let displayDictionary=null,displayDictionarySize=-1,displayDictionaryLocale=null;
function displayTranslations(){
 if(displayDictionary&&displayDictionarySize===EXERCISES.length&&displayDictionaryLocale===activeLocale)return displayDictionary;
 displayDictionarySize=EXERCISES.length;displayDictionaryLocale=activeLocale;
 const table=new Map(Object.entries(LANGUAGE_PACKS[activeLocale]?.messages||{}));
 for(const ex of EXERCISES){const x=LANGUAGE_PACKS[activeLocale]?.exercises?.[ex.id];if(!x)continue;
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
 const dictionary=displayTranslations(),exact=dictionary.find(([k])=>k.toLowerCase()===body.toLowerCase());if(exact)return lead+exact[1]+tail;
 // Structured dynamic values are translated before fragments; input values and IDs stay intact.
 const format=(key,values={})=>Object.entries(values).reduce((out,[k,v])=>out.replaceAll('{'+k+'}',String(v)),messages[key]||key);
 const rules=[
 [/^JSON includes profile, equipment, History and the current session[\s\S]*$/,()=>format('backup.explanation')],
 [/^Backup ID ([\s\S]*?)\. JSON keeps[\s\S]*$/,m=>format('recovery.explanation',{id:m[1]})],
 [/^(Enable|Disable) (.+)$/,m=>format(m[1]+' {name}',{name:translateText(m[2])})],
 [/^Log set (\d+)$/,m=>format('Log set {n}',{n:m[1]})],
 [/^Drag (.+) to reorder$/,m=>format('Drag {name} to reorder',{name:translateText(m[1])})],
 [/^(\d+)-Minute (.+) Workout$/,m=>format('{n}-Minute {name} Workout',{n:m[1],name:translateText(m[2])})],
 [/^Workout Plan · (\d+) exercises$/,m=>format('Workout Plan · {n} exercises',{n:m[1]})],
 [/^Rest: (\d+)s between sets · (\d+)s before next exercise$/,m=>format('Rest: {sets}s between sets · {next}s before next exercise',{sets:m[1],next:m[2]})],
 [/^Sound countdown: (ON|OFF)(.*)$/,m=>format('Sound countdown: {state}',{state:translateText(m[1])})+m[2]],
 [/^More (.+) exercises →$/,m=>format('More {name} exercises →',{name:translateText(m[1])})],
 [/^Target: ([\d:]+) min\. Actual time[\s\S]*$/,m=>format('target.explanation',{n:m[1]})],
 [/^Measured manual pauses: ([\d:]+)\.[\s\S]*$/,m=>format('pauses.explanation',{n:m[1]})],
 [/^(\d+) set observations ·[\s\S]*$/,m=>format('observations.explanation',{n:m[1]})],
 [/^Observed timing · ([\d:]+) work on set timers$/,m=>format('Observed timing · {n} work on set timers',{n:m[1]})],
 [/^No reliable personal rep timing yet[\s\S]*$/,()=>format('timing.explanation')],
 [/^Standard plan\. Recovery data are limited;[\s\S]*$/,()=>format('recovery.standard')],
 [/^Planned watch context: (.+)\. This is not a sleep or fatigue measurement\.$/,m=>format('watch.explanation',{name:translateText(m[1])})],
 [/^Comparable intervals differ around (.+)\. This is an association[\s\S]*$/,m=>format('watch.association',{name:translateText(m[1])})],
 [/^(.+) target · ~(.+) estimated$/,m=>format('{name} target · ~{n} estimated',{name:translateText(m[1]),n:m[2]})],
 [/^Different training purpose from (.+)\.$/,m=>format('Different training purpose from {name}.',{name:translateText(m[1])})],
 [/^Large unclassified interval: ([\d:]+)\.[\s\S]*$/,m=>format('unclassified.explanation',{n:m[1]})],
 [/^(\d+) exercise tempo estimate\(s\) cautiously personalized\.[\s\S]*$/,m=>format('tempo.explanation',{n:m[1]})],
 [/^Import failed: (.+)$/,m=>format('Import failed: {name}',{name:translateText(m[1])})],
 [/^(?:Unexpected (?:token|end)|Expected (?:property|double-quoted)|Bad (?:control|escaped)|Unterminated string)[\s\S]*$/,()=>format('json.invalid')],
 [/^Invalid (.+)\.$/,m=>format('Invalid {name}.',{name:translateText(m[1])})],
 [/^Missing (.+)\.$/,m=>format('Missing {name}.',{name:translateText(m[1])})]
 ];
 for(const [pattern,format] of rules){const match=body.match(pattern);if(match)return lead+format(match)+tail;}
 if(body.includes(' · '))return lead+body.split(' · ').map(part=>translateText(part)).join(' · ')+tail;
 let out=body;
 for(const [english,russian] of dictionary){
  if(english.length<2||!out.toLowerCase().includes(english.toLowerCase()))continue;
  const escaped=english.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  out=out.replace(new RegExp('(?<![a-zA-Z])'+escaped+'(?![a-zA-Z])','gi'),()=>russian);
 }
 const units=LANGUAGE_PACKS[activeLocale]?.units||{};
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
  const skipText=excluded(el);
  if(!skipText)for(const node of el.childNodes||[])if(node.nodeType===3)node.nodeValue=translateText(node.nodeValue);
  for(const attr of ['aria-label','title','placeholder'])if(el.hasAttribute?.(attr))el.setAttribute(attr,translateText(el.getAttribute(attr)));
 }
}
export { t, locale, setLocale, translateText, localizeUI, localizationInfo };

function availableLanguages(){const nav=globalThis.navigator;
 const preferred=[...(nav?.languages||[]),nav?.language].filter(Boolean).map(x=>x.toLowerCase().split('-')[0]).find(x=>Object.hasOwn(LANGUAGE_PACKS,x));
 const rank=x=>x.code==='en'?0:x.code===preferred?1:2;
 return Object.values(LANGUAGE_PACKS).sort((a,b)=>rank(a)-rank(b)||a.nativeName.localeCompare(b.nativeName)).map(p=>({code:p.code,nativeName:p.nativeName}));}
function localizedInstruction(id,fallback){return LANGUAGE_PACKS[activeLocale]?.exercises?.[id]||fallback;}
export { availableLanguages, localizedInstruction };
