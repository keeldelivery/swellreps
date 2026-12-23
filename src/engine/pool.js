import { initTiming } from '../sessions/index.js';
import { captureLocalContext, watchContext } from '../core/watchkeeping.js';
import { uid } from '../core/index.js';
import { recoveryAssessment, refreshPrediction } from './index.js';
function makePoolWorkout(profile,gym,checkin,duration){
 const swimming=checkin.poolMode==='swim',allowed=['calm','slight'].includes(checkin.seaState)&&!checkin.painToday;
 const s={buildId:'__BUILD_ID__',id:uid(),version:'__APP_VERSION__',title:swimming?'Pool · swimming':'Pool · aqua fitness',date:new Date().toISOString(),startedAt:Date.now(),durationTargetMin:duration,durationMode:checkin.durationMode||'target',initialConditions:{zone:'pool',seaState:checkin.seaState},profileSnapshot:{...profile},gymProfileSnapshot:JSON.parse(JSON.stringify(gym)),dailyCheckIn:{...checkin,workoutMode:'normal',poolMode:swimming?'swim':'aqua'},workoutMode:'normal',blocks:{warmup:[],main:[],core:[],cooldown:[]},clock:{elapsedMs:0,runningSince:Date.now()},playerIndex:0,rest:null,activeTimer:null,feedbackDraft:{difficulty:null,seaChange:'same',pain:null,notes:''},completed:false,replacements:[],replacementConstraints:{},recovery:{...recoveryAssessment(checkin),model:'readiness-1'}};
 const reduced=s.recovery.level!=='standard'||s.recovery.load.sessions>0&&s.recovery.load.muscles?.shoulders>=4;
 const gentle=reduced||checkin.seaState==='slight';

 const sets=duration<=20?2:duration<=45?4:5,seconds=gentle?45:duration<=20?60:duration<=45?75:90;
 const make=(slug,n,sec,rest=30)=>({instanceId:uid(),exerciseId:'sg19_pool_'+slug,perSide:false,targetSets:n,targetReps:null,targetDurationSec:sec,restBetweenSetsSec:rest,restBetweenExercisesSec:45,suggestedWeightKg:null,suggestedWeightText:'',loadPlan:null,actualSets:[],drafts:{},skipped:false,doseMode:'dynamic_timed'});
 if(allowed){if(swimming){s.blocks.warmup=[make('swim',1,120,60)];s.blocks.main=[make('swim',Math.max(1,Math.floor((duration*60-240)/(reduced?165:180))),reduced?90:120,reduced?75:60)];}else{s.blocks.warmup=[make('rail_march',1,90)];
 const order=gentle?['curl','knees','open','cycle','march']:profile.goal==='weight_loss'?['cycle','open','flutter','curl','ski']:['knees','curl','ski','open','flutter'];
 s.blocks.main=order.map(slug=>make('rail_'+slug,sets,seconds,gentle?45:30));}}
 refreshPrediction(s);
 if(s.durationMode==='strict'){
  let guard=0;
  while(s.prediction.totalSec>duration*60&&guard++<100){
   const row=s.blocks.main.find(w=>w.targetSets>1);
   if(row)row.targetSets--;else{const timed=s.blocks.main.find(w=>w.targetDurationSec>30);if(!timed)break;timed.targetDurationSec-=5;}
   refreshPrediction(s);
  }
 }
 s.initialPrediction=JSON.parse(JSON.stringify(s.prediction));
 s.durationFit={fits:s.prediction.totalSec<=duration*60,limitSec:duration*60,adjustments:[]};
 s.localContext=captureLocalContext(s.startedAt);s.watchContext=watchContext(profile.performanceSettings,s.localContext);initTiming(s);
 return s;
}
export { makePoolWorkout };
