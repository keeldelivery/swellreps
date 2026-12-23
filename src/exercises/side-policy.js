// v15 policy applies only to newly created plans. Existing plans retain legacy scope.
const PER_SIDE_IDS=new Set(["SG-0156","ex_hammer_curl", "SG-0153", "SG-0166", "SG-0184", "SG-0185", "SG-0186", "SG-0187", "SG-0263", "SG-0264", "SG-0265", "SG-0267", "SG-0269", "SG-0270", "SG-0271", "SG-0273", "SG-0274", "SG-0277", "SG-0279", "SG-0288", "SG-0289", "SG-0291", "SG-0332", "SG-0335", "ex_bicycle_crunch", "deck_core", "deck_stairs", "SG-0015", "SG-0017", "SG-0018", "SG-0020", "SG-0021", "SG-0022", "SG-0023", "SG-0024", "SG-0026", "SG-0029", "SG-0041", "SG-0045", "SG-0079", "SG-0107", "SG-0123", "SG-0178", "SG-0180", "SG-0181", "SG-0183", "SG-0191", "SG-0192", "SG-0212", "SG-0220", "SG-0224", "SG-0225", "SG-0226", "SG-0227", "SG-0243", "SG-0245", "SG-0256", "SG-0266", "SG-0275", "SG-0278", "SG-0284", "SG-0285", "SG-0286", "SG-0303", "SG-0311", "SG-0312", "SG-0331"]);
function applySidePolicy(exercises) {
 for(const ex of exercises){
  if(ex.id==='SG-0117'){ex.defaultReps=null;ex.defaultDurationSec=20;ex.defaultSets=2;ex.equipmentRequired=['bodyweight','hang_support'];ex.seaStateAllowed=['calm','slight','moderate'];if(ex.catalog){ex.catalog.setting='Gym/Deck';ex.catalog.seaRules={...ex.catalog.seaRules,calm:'Yes',slight:'Caution',moderate:'Caution',rough:'No'};}ex.shipSafety='Use a suitable fixed hanging support with room to release and land. Actual vessel motion and secure grip matter; stop if control is lost.';if(ex.environment)ex.environment.compatibleShipStructures=['hang_support'];}
  if(ex.id==='SG-0211')PER_SIDE_IDS.add(ex.id);
  if(ex.id==='SG-0177'){ex.defaultDurationSec=null;ex.defaultReps=8;ex.perSide=true;}
  if(ex.id==='SG-0233')ex.generationDisabled=true;
  ex.legacyPerSide=!!ex.perSide;
  if(PER_SIDE_IDS.has(ex.id)){
   ex.perSide=true;
   if(!ex.legacyPerSide&&ex.defaultReps)ex.defaultReps=Math.max(1,Math.ceil(ex.defaultReps/2));
   if(!ex.legacyPerSide&&ex.defaultDurationSec)ex.defaultDurationSec=Math.max(5,Math.floor(ex.defaultDurationSec/2));
  }
 }
}
export { applySidePolicy, PER_SIDE_IDS };
