import { state } from '../core/model.js';
import { finalized } from './history-utils.js';
function swimIntervals(duration,reduced){
 const budget=Math.max(1,Math.floor((duration*60-240)/(reduced?165:180)));
 const latest=state.history.filter(s=>finalized(s)&&s.dailyCheckIn?.poolMode==='swim'&&s.dailyCheckIn.zone==='pool')
  .sort((a,b)=>b.endedAt-a.endedAt)[0];
 const start=Math.min(5,budget);
 if(!latest)return start;
 const confirmed=latest.blocks.main.filter(w=>w.exerciseId==='sg19_pool_swim')
  .flatMap(w=>w.actualSets).reduce((sum,a)=>sum+(a.completed&&!a.skipped&&a.actualDurationSec>0?Math.min(120,a.actualDurationSec):0),0);
 if(!confirmed)return start;
 const step=!reduced&&['good','too_easy'].includes(latest.feedback?.difficulty)&&latest.feedback?.pain==='no'&&!latest.feedback?.interrupted?1:0;
 return Math.max(1,Math.min(budget,Math.floor((confirmed+step*120)/(reduced?90:120))));
}
import { initTiming } from '../sessions/timing.js';
import { captureLocalContext, watchContext } from '../core/watchkeeping.js';
import { uid } from '../core/model.js';
import { recoveryAssessment } from './rules.js';
import { refreshPrediction } from './timing.js';
function makePoolWorkout(profile,gym,checkin,duration){
 const swimming=checkin.poolMode==='swim',allowed=['calm','slight'].includes(checkin.seaState)&&!checkin.painToday;
 const s={buildId:'__BUILD_ID__',id:uid(),version:'__APP_VERSION__',title:swimming?'Pool · swimming':'Pool · aqua fitness',date:new Date().toISOString(),startedAt:Date.now(),durationTargetMin:duration,durationMode:'target',initialConditions:{zone:'pool',seaState:checkin.seaState},profileSnapshot:{...profile},gymProfileSnapshot:JSON.parse(JSON.stringify(gym)),dailyCheckIn:{...checkin,durationMode:'target',workoutMode:'normal',poolMode:swimming?'swim':'aqua'},workoutMode:'normal',blocks:{warmup:[],main:[],core:[],cooldown:[]},clock:{elapsedMs:0,runningSince:Date.now()},playerIndex:0,rest:null,activeTimer:null,feedbackDraft:{difficulty:null,seaChange:'same',pain:null,notes:''},completed:false,replacements:[],replacementConstraints:{},recovery:{...recoveryAssessment(checkin),model:'readiness-1'}};
 const reduced=s.recovery.level!=='standard'||s.recovery.load.sessions>0&&s.recovery.load.muscles?.shoulders>=4;
 const gentle=reduced||checkin.seaState==='slight';

 const sets=duration<=20?2:duration<=45?4:5,seconds=gentle?45:duration<=20?60:duration<=45?75:90;
 const make=(slug,n,sec,rest=30)=>({instanceId:uid(),exerciseId:'sg19_pool_'+slug,perSide:false,targetSets:n,targetReps:null,targetDurationSec:sec,restBetweenSetsSec:rest,restBetweenExercisesSec:45,suggestedWeightKg:null,suggestedWeightText:'',loadPlan:null,actualSets:[],drafts:{},skipped:false,doseMode:'dynamic_timed'});
 if(allowed){if(swimming){s.blocks.warmup=[make('swim',1,120,60)];s.blocks.main=[make('swim',swimIntervals(duration,reduced),reduced?90:120,reduced?75:60)];}else{s.blocks.warmup=[make('rail_march',1,90)];
 const order=gentle?['curl','knees','open','cycle','flutter']:profile.goal==='weight_loss'?['cycle','open','flutter','curl','ski']:['knees','curl','ski','open','flutter'];
 s.blocks.main=order.map(slug=>make('rail_'+slug,sets,seconds,gentle?45:30));}}
 // Cooldown is intentionally outside the main volume used by swimIntervals.
 if(allowed)s.blocks.cooldown=[make(swimming?'swim':'rail_march',1,60)];
 refreshPrediction(s);
 if(s.prediction.totalSec>duration*60){
  let guard=0;
  while(s.prediction.totalSec>duration*60&&guard++<100){
   const row=s.blocks.main.find(w=>w.targetSets>1);
   if(row)row.targetSets--;else{const timed=s.blocks.main.find(w=>w.targetDurationSec>30);if(!timed)break;timed.targetDurationSec-=5;}
   refreshPrediction(s);
  }
 }
 // Aqua low keeps the gentler interval and recovery, but can use more short
 // rounds. Initial swimming distance remains evidence-limited, independently
 // of a chosen time budget.
 const lowOnly=checkin.energy==='low'&&recoveryAssessment(checkin).score===2;
 if(allowed&&!swimming&&(s.recovery.level==='standard'||lowOnly)&&!(s.recovery.load.muscles?.shoulders>=4)){
  const cap=Math.ceil(duration/7.5);let guard=0;
  while(s.prediction.totalSec<duration*54&&guard++<60){
   let grew=false;
   for(const row of [...s.blocks.main].sort((a,b)=>a.targetSets-b.targetSets)){
    if(row.targetSets>=cap)continue;
    row.targetSets++;refreshPrediction(s);
    if(s.prediction.totalSec<=duration*60){grew=true;break;}
    row.targetSets--;refreshPrediction(s);
   }
   if(!grew)break;
  }
 }
 if(s.prediction.totalSec<duration*50)s.recovery.reasons.push(swimming?'Swimming volume is based on confirmed intervals; the selected time is an upper planning guide.':'Shorter pool plan: current recovery or available supported work limits the session.');
 s.initialPrediction=JSON.parse(JSON.stringify(s.prediction));
 s.durationFit={fits:s.prediction.totalSec<=duration*60,limitSec:duration*60,adjustments:[]};
 s.localContext=captureLocalContext(s.startedAt);s.watchContext=watchContext(profile.performanceSettings,s.localContext);initTiming(s);
 return s;
}
export { makePoolWorkout };
