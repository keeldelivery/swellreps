import { initTiming } from '../sessions/index.js';
import { captureLocalContext, watchContext } from '../core/watchkeeping.js';
import { uid } from '../core/index.js';
import { refreshPrediction } from './index.js';
function makePoolWorkout(profile,gym,checkin,duration){
 const swimming=checkin.poolMode==='swim',allowed=checkin.seaState==='calm'&&!checkin.painToday&&(swimming||gym.poolStandingFooting===true);
 const s={buildId:'__BUILD_ID__',id:uid(),version:'__APP_VERSION__',title:swimming?'Pool · swimming':'Pool · aqua fitness',date:new Date().toISOString(),startedAt:Date.now(),durationTargetMin:duration,durationMode:checkin.durationMode||'target',initialConditions:{zone:'pool',seaState:checkin.seaState},profileSnapshot:{...profile},gymProfileSnapshot:JSON.parse(JSON.stringify(gym)),dailyCheckIn:{...checkin,workoutMode:'normal',poolMode:swimming?'swim':'aqua'},workoutMode:'normal',blocks:{warmup:[],main:[],core:[],cooldown:[]},clock:{elapsedMs:0,runningSince:Date.now()},playerIndex:0,rest:null,activeTimer:null,feedbackDraft:{difficulty:null,seaChange:'same',pain:null,notes:''},completed:false,replacements:[],replacementConstraints:{},recovery:{level:'standard',reasons:[],model:'readiness-1'}};
 const sets=duration<=20?2:duration<=45?4:5,seconds=checkin.energy==='low'?45:duration<=20?60:duration<=45?75:90;
 const make=(slug,n,sec,rest=30)=>({instanceId:uid(),exerciseId:'sg19_pool_'+slug,perSide:false,targetSets:n,targetReps:null,targetDurationSec:sec,restBetweenSetsSec:rest,restBetweenExercisesSec:45,suggestedWeightKg:null,suggestedWeightText:'',loadPlan:null,actualSets:[],drafts:{},skipped:false,doseMode:'dynamic_timed'});
 if(allowed){if(swimming){s.blocks.warmup=[make('swim',1,120,60)];s.blocks.main=[make('swim',duration<=20?6:duration<=45?14:19,120,60)];}else{s.blocks.warmup=[make('walk',1,180)];s.blocks.main=['side_step','knee_lift','arm_sweep','hip_extension','heel_raise'].map(slug=>make(slug,sets,seconds));}}
 refreshPrediction(s);s.initialPrediction=JSON.parse(JSON.stringify(s.prediction));
 s.durationFit={fits:s.prediction.totalSec<=duration*60,limitSec:duration*60,adjustments:[]};
 s.localContext=captureLocalContext(s.startedAt);s.watchContext=watchContext(profile.performanceSettings,s.localContext);initTiming(s);
 return s;
}
export { makePoolWorkout };
