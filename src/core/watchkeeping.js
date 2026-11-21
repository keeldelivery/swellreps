/* Optional planned-watch context. Never infers sleep, actual attendance or fatigue. */
const WATCH_PRESETS={none:[],first:[[0,240],[720,960]],second:[[240,480],[960,1200]],third:[[480,720],[1200,1440]],day:[],irregular:[],custom:[]};
function validateWatchProfile(p){
 if(p==null)return;
 if(typeof p!=='object'||Array.isArray(p)||typeof p.adaptiveEnabled!=='boolean'||typeof p.watchEnabled!=='boolean'||!Object.hasOwn(WATCH_PRESETS,p.preset)||!Array.isArray(p.periods)||p.periods.length>12)throw Error('Invalid performance/watch settings.');
 const occupied=new Set();for(const pair of p.periods){if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isInteger)||pair[0]<0||pair[0]>=1440||pair[1]<0||pair[1]>1440||pair[0]===pair[1])throw Error('Invalid watch period.');let duration=(pair[1]-pair[0]+1440)%1440;if(!duration)duration=1440;for(let i=0;i<duration;i++){const minute=(pair[0]+i)%1440;if(occupied.has(minute))throw Error('Overlapping watch periods.');occupied.add(minute);}}
}
function parseWatchPeriods(text){
 if(!String(text).trim())return [];
 const periods=String(text).split(/[;\n]+/).filter(x=>x.trim()).map(x=>{const m=x.trim().match(/^(\d{1,2}):([0-5]\d)\s*[-–—]\s*(\d{1,2}):([0-5]\d)$/);if(!m)throw Error('Use watch periods such as 00:00-04:00; 12:00-16:00.');const from=+m[1]*60+(+m[2]),to=+m[3]*60+(+m[4]);if(+m[1]>23||+m[3]>24||+m[3]===24&&+m[4]!==0)throw Error('Invalid watch time.');return [from,to];});validateWatchProfile({adaptiveEnabled:true,watchEnabled:true,preset:'custom',periods});return periods;
}
function formatWatchPeriods(periods){return periods.map(p=>p.map(n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')).join('-')).join('; ');}
function captureLocalContext(at=Date.now()){
 const date=new Date(at);let zone=null;try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||null;}catch{}
 return {version:1,absoluteMs:at,localDate:date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0'),localMinute:date.getHours()*60+date.getMinutes(),offsetMinutes:-date.getTimezoneOffset(),timeZone:zone};
}
function watchContext(p,time){
 if(!p?.watchEnabled||!time)return {kind:'unknown',planned:true};
 const periods=p.preset==='custom'?p.periods:WATCH_PRESETS[p.preset]||[];
 if(!periods.length)return {kind:p.preset==='irregular'?'irregular':'unknown',planned:true};
 const minute=time.localMinute;let since=1440,until=1440;
 for(const [start,endRaw]of periods){const end=endRaw%1440,duration=(endRaw-start+1440)%1440||1440;if((minute-start+1440)%1440<duration)return {kind:'during_watch',planned:true,sinceWatchEndMin:null,untilWatchStartMin:0};since=Math.min(since,(minute-end+1440)%1440);until=Math.min(until,(start-minute+1440)%1440);}
 return {kind:since<=until?'after_watch':'before_watch',planned:true,sinceWatchEndMin:since,untilWatchStartMin:until};
}
function validatePerformanceExtensions(raw){
 const data=raw?.data;if(!data)return;validateWatchProfile(data.profile?.performanceSettings);
 const number=(x,max=8640000000000000)=>Number.isFinite(x)&&x>=0&&x<=max;
 for(const s of [...(data.history||[]),...(data.session?[data.session]:[])]){
  validateWatchProfile(s.profileSnapshot?.performanceSettings);
  if(s.localContext!=null){const t=s.localContext;if(t.version!==1||!number(t.absoluteMs)||!Number.isInteger(t.localMinute)||t.localMinute<0||t.localMinute>=1440||!Number.isInteger(t.offsetMinutes)||Math.abs(t.offsetMinutes)>840||typeof t.localDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(t.localDate)||t.timeZone!=null&&(typeof t.timeZone!=='string'||t.timeZone.length>100))throw Error('Invalid local clock context.');}
  if(s.watchContext!=null){const w=s.watchContext;if(w.planned!==true||!['unknown','irregular','during_watch','after_watch','before_watch'].includes(w.kind)||['sinceWatchEndMin','untilWatchStartMin'].some(k=>w[k]!=null&&(!Number.isFinite(w[k])||w[k]<0||w[k]>1440)))throw Error('Invalid watch context.');}
  if(s.performanceWindow!=null){const w=s.performanceWindow;if(typeof w.instanceId!=='string'||w.instanceId.length>100||!Number.isInteger(w.setNumber)||w.setNumber<1||w.setNumber>20||!number(w.wallMs)||!number(w.elapsedMs)||w.monotonicMs!=null&&!number(w.monotonicMs)||w.timeOrigin!=null&&!number(w.timeOrigin)||!['rest_to_log','exercise_open_to_log'].includes(w.source)||typeof w.interrupted!=='boolean')throw Error('Invalid performance window.');}
  for(const w of Object.values(s.blocks||{}).flat())for(const a of w.actualSets||[]){const o=a.performance;if(o==null)continue;if(o.version!==1||o.confidence==='measured'&&(o.source!=='set_timer'||a.timing?.precision!=='measured'||!(a.timing.activeSec>0)||!(o.intervalSec>0)||Math.abs(o.intervalSec-a.timing.activeSec)>1)||!['measured','estimated','interrupted','unknown'].includes(o.confidence)||!['set_timer','rest_to_log','exercise_open_to_log','unavailable'].includes(o.source)||o.intervalSec!=null&&!number(o.intervalSec,86400)||o.editingSec!==null||o.loggingDelaySec!==null||!Array.isArray(o.reasons)||o.reasons.length>12||o.reasons.some(x=>typeof x!=='string'||x.length>120))throw Error('Invalid performance observation.');}
 }
}
export { WATCH_PRESETS, validateWatchProfile, parseWatchPeriods, formatWatchPeriods, captureLocalContext, watchContext, validatePerformanceExtensions };
