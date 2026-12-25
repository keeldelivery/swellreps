/* Passive rest-end -> Log Set window: an estimate, never muscular work by assertion. */
function observationMonotonic(){try{return {monotonicMs:performance.now(),timeOrigin:performance.timeOrigin};}catch{return {monotonicMs:null,timeOrigin:null};}}
function beginPerformanceWindow(s,item,setNumber,wallMs=Date.now(),elapsedMs=0,source='rest_to_log'){
 if(!s||!item||!Number.isInteger(setNumber)||setNumber<1||setNumber>20)return;
 const same=s.performanceWindow;if(same?.instanceId===item.instanceId&&same.setNumber===setNumber)return;
 const clock=observationMonotonic(),lag=Math.max(0,Date.now()-wallMs);
 s.performanceWindow={instanceId:item.instanceId,setNumber,wallMs,elapsedMs,source,interrupted:false,...clock,monotonicMs:clock.monotonicMs==null?null:Math.max(0,clock.monotonicMs-lag)};
}
function interruptPerformanceWindow(s){if(s?.performanceWindow)s.performanceWindow.interrupted=true;}
function performanceObservation(s,we,n,log,elapsedMs){
 const w=s.performanceWindow,base={version:1,confidence:'unknown',source:'unavailable',intervalSec:null,editingSec:null,loggingDelaySec:null,reasons:[]};
 if(log.timing?.source==='set_timer'&&log.timing.precision==='measured'&&log.timing.activeSec>0&&!we.targetDurationSec)return {...base,confidence:'measured',source:'set_timer',intervalSec:log.timing.activeSec,reasons:['Explicit timer; technique and logging delay are not observed']};
 if(!w||w.instanceId!==we.instanceId||w.setNumber!==n)return base;
 const wall=Date.now()-w.wallMs,active=elapsedMs-w.elapsedMs,clock=observationMonotonic();let drift=clock.timeOrigin!==w.timeOrigin;
 if(clock.timeOrigin===w.timeOrigin&&clock.monotonicMs!=null&&w.monotonicMs!=null)drift=Math.abs(wall-(clock.monotonicMs-w.monotonicMs))>3000;
 const interrupted=w.interrupted||drift||wall<0||active<0||Math.abs(wall-active)>3000;
 return {...base,instanceId:w.instanceId,setNumber:n,startMs:w.elapsedMs,endMs:elapsedMs,source:w.source,confidence:interrupted?'interrupted':'estimated',intervalSec:wall>=0&&wall<=86400000?wall/1000:null,reasons:interrupted?[drift?'Device clock changed or monotonic clock continuity lost':'Paused, backgrounded or interrupted window']:['Includes preparation and possible logging delay; not measured muscular work']};
}
export { beginPerformanceWindow, interruptPerformanceWindow, performanceObservation };
