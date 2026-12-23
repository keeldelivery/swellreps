// Commit elapsed time at phase boundaries. A checkpoint is never a completed set.
const poolCheckpointKey='seagym_pool_checkpoint';
export function markPoolClock(s,now=Date.now()){
 const c=s.clock,p=s.poolRun;
 if(c.runningSince==null||p.paused)return;
 c.elapsedMs+=Math.max(0,now-c.runningSince);
 c.runningSince=now;
 p.knownLeft=Math.max(0,p.until-now);
}
export function savePoolCheckpoint(s,now=Date.now()){
 const p=s.poolRun,c=s.clock;
 if(c.runningSince==null||p.paused||now-c.runningSince<5000)return;
 markPoolClock(s,now);
 try{localStorage.setItem(poolCheckpointKey,JSON.stringify({id:s.id,at:p.at,until:p.until,elapsed:c.elapsedMs,left:p.knownLeft}));}catch{}
}
export function clearPoolCheckpoint(){
 try{localStorage.removeItem(poolCheckpointKey);}catch{}
}
export function interruptPool(s){
 const p=s?.poolRun,item=p?.steps[p.at];
 if(!item||p.paused)return;
 const c=s.clock,limit=item.sec*1000;
 let left=Number.isFinite(p.knownLeft)?Math.min(limit,Math.max(0,p.knownLeft)):limit;
 try{
  const cp=JSON.parse(localStorage.getItem(poolCheckpointKey));
  if(cp?.id===s.id&&cp.at===p.at&&cp.until===p.until&&Number.isFinite(cp.left)&&cp.left>=0&&cp.left<=left&&Number.isFinite(cp.elapsed)&&cp.elapsed>=c.elapsedMs&&Math.abs(cp.elapsed-c.elapsedMs-(left-cp.left))<2){
   c.elapsedMs=cp.elapsed;left=cp.left;
  }
 }catch{}
 c.runningSince=null;
 p.paused=true;
 p.left=left||limit;
 p.uncertain=item.kind==='work';
}
