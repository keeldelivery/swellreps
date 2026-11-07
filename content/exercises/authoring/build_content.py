"""Build standalone editorial content artifacts. Does not write application modules or dist."""
from pathlib import Path
import csv,json,hashlib,copy
ROOT=Path(__file__).resolve().parents[1]
rows=list(csv.DictReader((ROOT/'inputs/master-library.csv').open()))
runtime=json.loads((ROOT/'inputs/runtime-exercises.json').read_text())
masters={r['Exercise ID']:r for r in rows}
texts={}
for path in sorted((ROOT/'authoring').glob('*.txt')):
 for line in path.read_text().splitlines():
  if not line.strip():continue
  ident,setup,moves,cue=line.split('|')
  ident='SG-'+ident if ident.isdigit() else ident
  if ident in texts:raise ValueError('duplicate authored id '+ident)
  texts[ident]={'setup':setup,'steps':moves.split('~'),'cues':[cue]}
ALIASES={
'ex_row':133,'ex_db_bench':75,'ex_machine_chest':82,'ex_goblet_squat':10,'ex_bench_row':119,'ex_shoulder_press':91,'ex_rdl':31,'ex_incline_pushup':58,'ex_cable_curl':158,'ex_hammer_curl':153,'ex_cable_fly':86,'ex_bicycle_crunch':191,'ex_plank':172,'ex_dead_bug':178,'ex_bird_dog':181,'ex_glute_bridge':38,'ex_side_plank':176,'ex_treadmill_walk':234,'ex_bw_squat':1,'ex_breathing':295,'ex_catcow':259,'r_deadbug':178,'r_bridge':38,'r_plank':172,'r_crunch':188,'r_catcow':259,'r_wallpush':57,'v9_barbell_rdl':33,'deck_walk':232,'deck_hinge':30,'deck_calf':52,'deck_pushup':60,'bike_easy':237,'elliptical_easy':241,'deck_jacks':229}
for ident,n in ALIASES.items():texts[ident]=copy.deepcopy(texts[f'SG-{n:04}'])
SOURCES=json.loads((ROOT/'research/sources.json').read_text())['sources']
def refs(n):
 if n<=14:return ['ace-squat','navy','nhs-strength']
 if n<=23:return ['ace-lunge','ace-lunge-variants','navy']
 if n<=29:return ['ace-step','nhs-strength']
 if n<=37:return ['ace-deadlift','navy']
 if n<=51:return ['navy','aaos-hip','nhs-strength']
 if n<=55:return ['ace-calf','nhs-strength']
 if n==56:return ['ace-ankle']
 if n<=70:return ['ace-knee-push','navy']
 if n<=72:return ['hammer','ace-machine-chest']
 if n<=81:return ['ace-chest']
 if n<=83:return ['hammer','ace-machine-chest']
 if n<=90:return ['ace-chest','iswan']
 if n<=97:return ['ace-press','navy']
 if n<=102:return ['ace-lateral','navy']
 if n in (104,105):return ['nasm-face']
 if n in (106,107):return ['aaos-shoulder']
 if n<=108:return ['navy','iswan','aaos-shoulder']
 if n==135:return ['iswan']
 if n<=147:return ['ace-row','hammer','navy','ace-back-study']
 if n<=149:return ['ace-press']
 if n<=160:return ['mayo-curl','ace-hammer','ace-curl-variants','iswan']
 if n<=168:return ['ace-triceps','hammer']
 if n<=171:return ['aaos-forearm']
 if n<=177:return ['ace-core','navy']
 if n<=180:return ['ace-deadbug','ace-core']
 if n<=183:return ['ace-bird']
 if n<=187:return ['issa-pallof']
 if n<=201:return ['ace-crunch','ace-core','navy']
 if n<=207:return ['navy','ace-core','ace-knee-push']
 if n<=218:return ['navy','ace-core','ace-knee-push']
 if n==219:return ['army-eight']
 if n<=223:return ['navy']
 if n<=227:return ['nhs-strength','nhs-seated']
 if n==228:return ['army-half']
 if n<=233:return ['navy','nhs-strength','nhs-seated']
 if n<=236:return ['horizon-treadmill','lifefitness-stop','navy']
 if n<=238:return ['concept2-bike']
 if n<=240:return ['concept2']
 if n<=242:return ['3g-elliptical']
 if n==247:return ['ace-rope']
 if n<=250:return ['ace-step','navy']
 if n<=255:return ['navy','ace-deadlift']
 if n<=258:return ['navy']
 if n==259:return ['ace-bird']
 if n==260:return ['ace-child']
 if n==261:return ['ace-cobra']
 if n<=269:return ['aaos-hip','navy']
 if n<=271:return ['nhs-flex','ace-ankle']
 if n<=279:return ['navy','aaos-hip']
 if n<=284:return ['nhs-seated','nhs-flex','navy']
 if n<=286:return ['nhs-flex','nhs-seated']
 if n in (288,289):return ['aaos-forearm']
 if n<=291:return ['nhs-seated','navy']
 if n<=294:return ['cleveland-diaphragm']
 if n==295:return ['cleveland-box']
 if n<=299:return ['cf-muscleup','ace-back-study']
 if n==300:return ['cf-rope']
 if n<=302:return ['cf-handstand']
 if n<=304:return ['ace-squat','ace-lunge']
 if n<=306:return ['nsca-nordic']
 if n<=310:return ['ace-squat','navy']
 if n==311:return ['ace-lunge','ace-press']
 if n==312:return ['strongfirst-getup']
 if n==313:return ['cf-swing']
 if n==314:return ['cf-clean','ace-deadlift']
 if n==315:return ['cf-clean']
 if n==316:return ['cf-jerk']
 if n<=319:return ['ace-squat','navy']
 if n<=326:return ['hammer']
 if n<=329:return ['ace-deadlift','navy']
 if n<=334:return ['navy','aaos-hip']
 if n<=336:return ['aaos-hip','hammer']
 if n<=338:return ['hammer','ace-deadlift']
 if n==339:return ['hammer','ace-row']
 if n==340:return ['hammer']
 if n==341:return ['hammer']
 if n==342:return ['ace-press']
 if n<=344:return ['ace-lateral','navy']
 if n==345:return ['navy']
 return ['iswan']
EXTRA_REFS={'ex_curl':['mayo-curl'],'ex_superman':['navy','ace-cobra'],'ex_cardio_bike':['concept2-bike','3g-elliptical'],'ex_stretch_general':['aaos-hip','nhs-seated'],'r_floor_push':['ace-knee-push'],'r_lowrow':['ace-row','ace-back-study'],'local_preacher_db':['ace-preacher-machine','ace-curl-variants'],'deck_jog':['navy'],'deck_run':['navy'],'deck_jump':['navy'],'deck_burpee':['ace-knee-push','navy'],'deck_stairs':['ace-step'],'deck_core':['nhs-seated','ace-crunch'],'cabin_march':['nhs-strength','nhs-seated']}
# Exact text support is reserved for named exercises actually described by retrieved sources.
DIRECT={169:'aaos-forearm',170:'aaos-forearm',171:'aaos-forearm',288:'aaos-forearm',289:'aaos-forearm',9:'navy',13:'ace-squat',18:'navy',20:'ace-lunge',24:'ace-step',34:'ace-deadlift',38:'navy',39:'navy',41:'navy',47:'aaos-hip',50:'navy',52:'ace-calf',53:'ace-calf',56:'ace-ankle',59:'ace-knee-push',60:'navy',75:'ace-chest',82:'ace-machine-chest',91:'ace-press',96:'navy',99:'ace-lateral',105:'nasm-face',107:'aaos-shoulder',103:'iswan',126:'ace-row',135:'iswan',152:'ace-hammer',154:'ace-curl-variants',155:'ace-curl-variants',172:'navy',174:'ace-core',176:'navy',181:'ace-bird',184:'issa-pallof',188:'ace-crunch',189:'ace-core',192:'navy',202:'navy',204:'navy',206:'navy',212:'navy',219:'army-eight',221:'navy',222:'navy',237:'concept2-bike',239:'concept2',241:'3g-elliptical',247:'ace-rope',256:'navy',260:'ace-child',261:'ace-cobra',262:'aaos-hip',268:'aaos-hip',270:'nhs-flex',283:'nhs-seated',284:'nhs-seated',285:'nhs-flex',286:'nhs-flex',292:'cleveland-diaphragm',294:'cleveland-diaphragm',295:'cleveland-box',297:'cf-muscleup',306:'nsca-nordic',316:'cf-jerk',320:'hammer',322:'hammer',323:'hammer',324:'hammer',325:'hammer',326:'hammer',337:'hammer',341:'hammer',346:'iswan',347:'iswan'}
# Review blockers are content issues only; none modifies saved workout data or generator rules.
REVIEW={
23:('variant','Title combines curtsy and drop-lunge terminology; draft describes a stationary curtsy lunge.'),
44:('variant','Title/equipment allow bench and floor; draft describes bench hip thrust. Floor bridge version needs separate presentation.'),
71:('apparatus','Bench/chair dip shoulder depth and seat stability depend on actual setup; no ship furniture is implicitly rated for exercise.'),
83:('apparatus','Pec-deck may use hands or elbow pads; confirm the actual machine configuration.'),
90:('variant','Standing/half-kneeling combined in metadata; draft gives the standing anchored-band fly.'),
111:('source','Small straight-elbow inverted scapular row is a family adaptation; obtain exact demonstration before final publishing.'),
116:('apparatus','Band-assisted mounting depends on the band maker and user setup; do not infer a universal knot/foot procedure.'),
121:('duplicate','Incline Dumbbell Row overlaps SG-0120 chest-supported row; identity kept, no merge.'),
129:('apparatus','Landmine row grip/attachment varies; draft assumes a fitted row handle, not a bare sleeve or improvised grip.'),
165:('source','Seated no-anchor overhead triceps band setup uses a lower-hand anchor; exact variant needs an additional direct source.'),
180:('variant','Straight-leg dead bug draft uses one opposite arm/leg at a time; confirm intended progression.'),
187:('variant','Pallof hold metadata combines half-kneeling and seated; draft permits either without selecting a new generator variant.'),
199:('variant','V-Sit / V-Up title combines hold and dynamic motion; draft describes a dynamic V-up.'),
217:('variant','Step-back burpee with no jump may include or omit chest lowering; draft includes a controlled push-up.'),
228:('source','Army video located but text description lacks the exact arm sequence. Shoulder-height half-jack draft needs visual/manual confirmation.'),
238:('interval','Current catalogue has no structured work/recovery schedule. Do not imply the set timer schedules interval phases.'),
240:('interval','Rower interval durations are not represented by this content pack; confirm separate work/recovery plan before publishing.'),
242:('interval','Elliptical interval schedule needs a defined work/recovery plan; no schedule or engine behavior added.'),
255:('variant','Hold / Carry title combines static and traveling versions; keep name/ID and resolve mode before integrating.'),
256:('duplicate','Overlaps Open Book SG-0257 but runtime count scope differs; keep both IDs and preserve their own targets.'),
261:('variant','Cobra and prone press-up are related but have different intended ranges; draft keeps a comfortable supported press-up.'),
277:('adaptation','Single-hand supported standing leg-cradle is an adaptation for a handhold, not a verbatim NOFFS two-hand drill.'),
296:('variant','Generic Muscle-Up and Bar Muscle-Up overlap; equipment says bar, so draft describes a bar transition.'),
298:('variant','Butterfly and kipping are different skills. Draft explicitly describes kipping only; do not publish as butterfly instruction.'),
299:('skill','Archer pull-up requires exact skill demonstration; family references are not a full progression lesson.'),
300:('skill','Rope foot-lock and descent cannot be inferred from a generic climbing label; draft assumes a previously learned technique.'),
301:('skill','Handstand entry/exit and wall orientation require learned skill; short text is not a full teaching progression.'),
302:('skill','Draft specifies strict wall-supported handstand push-up; contact pad/entry/exit must match trained setup.'),
305:('unsafe_setup','Unsecured-foot Nordic has no valid Nordic setup. Text deliberately does not teach an unsecured lean; integration blocked.'),
307:('source','Sissy squat exact setup/range needs a direct technique source and review; no automatic selection policy changed.'),
308:('skill','Depth-jump rebound is an advanced landing skill; related jumping principles do not establish individual readiness.'),
311:('skill','Overhead walking lunge combines overhead stability with stepping; specialist technique review still required.'),
312:('skill','Turkish get-up has multiple valid transition styles; draft uses a high-bridge route and is not a full first-time lesson.'),
313:('variant','Draft selects chest-height/Russian swing; linked CrossFit reference includes overhead/American swing context.'),
314:('skill','Dumbbell snatch source support is related clean/hinge mechanics, not an exact dumbbell snatch lesson.'),
315:('skill','Clean article confirms movement identity but not a complete novice catch/return progression.'),
316:('variant','Draft selects push jerk; title also says barbell jerk, which can include a split jerk.'),
317:('apparatus','Battle-rope setup described; suitability of spare mooring lines remains a separate engineering/use discussion, not authorized by this copy.'),
318:('apparatus','Ball must be rated for slams and rebound behavior known; exact ball model unspecified.'),
319:('apparatus','Wall-ball target/ball/landing space unspecified; do not infer every ship bulkhead is an exercise target.'),
328:('apparatus','Loop-band good morning assumes a suitable long loop; a short mini band or damaged band is not interchangeable.'),
332:('variant','Draft chooses a loop around both ankles to avoid inventing an external anchor absent from the catalogue.'),
339:('apparatus','Supported cable row requires a compatible chest-support bench and clear cable path; machine-specific setup review pending.'),
340:('apparatus','Pullover machine pad/lever contact differs by design; no direct model-specific manual retrieved.'),
342:('apparatus','Cable shoulder press assumes two low pulleys and a stable seat; verify real apparatus configuration.'),
344:('variant','Draft chooses seated face-to-pulley crossed handles; confirm intended cable height and arm path.'),
345:('adaptation','Draft anchors a loop under feet; NOFFS band Y wording does not uniquely establish this anchor configuration.')}
EXTRA_REVIEW={
'ex_cardio_bike':('legacy_ambiguity','Legacy ID covers bike OR elliptical. Both branches preserved explicitly; never choose a machine silently.'),
'r_floor_push':('legacy_ambiguity','Legacy title combines knee and incline variants; both described, no extra support added to persistent inventory.'),
'ex_stretch_general':('composite','Preserves the existing three-part stretch sequence rather than substituting a new exercise.'),
'deck_run':('interval','Running/recovery schedule is not stored in this text pack; confirm session plan separately.'),
'deck_core':('variant','Draft uses knee toward opposite elbow, matching user intent; current legacy text says opposite hand. Review before integration.'),
'local_preacher_db':('adaptation','Dumbbell preacher curl uses padded-arm principles; source ACE-184 describes a machine, not this exact dumbbell variant.')}
# Repetition unit is independent of target amount and must not double the saved dose.
UNITS={24:'One full step-up and return to the floor is one rep.',25:'One full step-up and return to the floor is one rep.',26:'One lower-and-rise on the supporting leg is one rep.',41:'Each knee lift and return is one rep.',45:'Each leg lift and return is one rep.',46:'Each knee opening and return is one rep.',50:'Each individual side step is one rep.',51:'Each individual step is one rep.',66:'One complete push-up is one rep; changing hand positions is not an extra rep.',79:'Each single-arm lower-and-press is one rep.',123:'Each single-arm row and return is one rep.',151:'Each arm curl and lower is one rep.',153:'Each cross-body curl and lower is one rep.',178:'One opposite-arm-and-leg extension and return is one rep.',179:'Each heel tap and return is one rep.',180:'One opposite-arm-and-leg lowering and return is one rep.',181:'One opposite-arm-and-leg reach and return is one rep.',182:'Each arm reach and return is one rep.',183:'Each leg reach and return is one rep.',190:'Each reach toward one heel and return is one rep.',191:'Each knee-to-opposite-shoulder action is one rep.',192:'Each leg lower-and-return is one rep.',200:'Each turn from the middle to one side and back is one rep.',201:'Each turn from the middle to one side and back is one rep.',202:'Each arm lift and return is one rep.',203:'Each shoulder tap and hand return is one rep.',204:'Each knee drive and return is one rep.',205:'Each diagonal knee drive and return is one rep.',206:'Each knee drive and return is one rep.',208:'Each opposite-hand-and-foot step is one rep.',209:'Each opposite-hand-and-foot step is one rep.',210:'Each opposite-hand-and-foot step is one rep.',219:'The full eight-count sequence, including two push-ups, is one rep.',220:'Each opposite-arm-and-leg lift and lower is one rep.',224:'Each knee lift and foot return is one rep.',225:'Each knee lift and foot return is one rep.',226:'One sideways step and following tap is one rep.',227:'One side step-out-and-in with the arm movement is one rep.',228:'One feet-out-and-in cycle is one rep.',229:'One feet-out-and-in cycle with both arm movements is one rep.',230:'Each punch and return to guard is one rep.',231:'Each punch and return to guard is one rep.',243:'One complete step-up and return is one rep.',245:'Each side step and controlled weight shift is one rep.',246:'Each side step is one rep.',247:'Each rope pass beneath your feet is one jump.',253:'Each knee lift and foot return is one rep.',257:'One opening and closing of the top arm is one rep.',259:'One rounding-and-returning arch cycle is one rep.',275:'One full change from one side to the other is one rep.',279:'One complete lunge stretch sequence is one rep.',281:'One full arm circle is one rep.',282:'One full shoulder roll is one rep.',287:'One full wrist circle is one rep.',299:'One pull toward a side and return to the hang is one rep.',310:'Each sideways bound and controlled landing is one rep.',311:'Each lunge step and return to upright is one rep.',312:'One complete rise to standing and return to lying is one rep.'}
# A side switch is relevant even when the old application target scope is total.
SIDED=set([15,16,17,18,19,20,21,22,23,24,25,26,28,29,36,37,40,41,45,46,47,48,49,50,51,53,56,66,74,79,107,119,123,131,138,143,151,153,154,166,169,170,171,175,176,177,178,179,180,181,182,183,184,185,186,187,190,191,192,202,203,204,205,206,208,209,210,211,212,220,224,225,227,230,231,243,245,253,254,256,257,258,262,263,264,265,266,267,268,269,270,271,272,273,274,275,276,277,278,279,280,284,285,286,288,289,291,299,303,304,310,311,312,314,331,332,335,336])
EXTRA_UNITS={'deck_stairs':'One step-up and full return to the floor is one rep.','deck_core':'Each knee lift and return is one rep.','deck_jump':'One jump and controlled landing is one rep.','deck_burpee':'One complete floor-and-stand sequence is one rep.','cabin_march':'Each foot lift and return is one step.'}

def counting(ex,n):
 timed=bool(ex.get('defaultDurationSec')) and not bool(ex.get('defaultReps'))
 side=bool(ex.get('perSide'))
 if n in (292,293,294,295):return 'Follow the displayed duration; one complete inhale and exhale is one breath.' if n!=295 else 'Follow the displayed duration; the full inhale-pause-exhale-pause sequence is one cycle.'
 if timed:
  return 'Hold or move for the displayed time on each side.' if side else ('Share the displayed total time across both sides.' if n in SIDED else 'Use the displayed total time; no repetition count is required.')
 unit=EXTRA_UNITS.get(ex['id'],UNITS.get(n,'One complete movement out and back to the starting position is one rep.'))
 if side:return unit+' Complete the displayed reps on each side.'
 if n in SIDED or ex['id'] in ('deck_stairs','deck_core'):return unit+' Count both sides together in the displayed total.'
 return unit

def breathing(n,ex):
 if n in (292,293,294):return 'Breathe gently through the nose on the inhale and let the exhale stay easy; do not strain for a deep breath.'
 if n==295:return 'Keep every phase comfortable; shorten the counts or breathe normally if you feel strained or dizzy.'
 if n>=256 and n<=291 or ex['id'] in ('ex_stretch_general','ex_catcow','r_catcow'):return 'Breathe normally; use a gentle exhale as you ease into the stretch.'
 if n in (172,173,174,175,176,187,196,197,198,207,254) or (ex.get('defaultDurationSec') and not ex.get('defaultReps')):return 'Keep breathing steadily throughout; avoid holding your breath.'
 return 'Breathe out during the harder part and breathe in as you return; keep breathing rather than straining with a held breath.'

locale={'schemaVersion':1,'locale':'en','contentVersion':'1.0.0-draft','labels':{'setup':'Starting position','steps':'How to do it','cues':'Form cues','breathing':'Breathing','counting':'How to count'},'exercises':{}}
manifest={'schemaVersion':1,'contentVersion':'1.0.0-draft','basedOnAppVersion':'0.0.14','applicationStorageSchemaUnchanged':4,'defaultLocale':'en','availableLocales':['en'],'masterCount':len(rows),'runtimeCount':len(runtime),'integration':'not applied to application or Netlify build','entries':{}}
for ex in runtime:
 ident=ex['id'];n=int(ident[3:]) if ident.startswith('SG-') else ALIASES.get(ident,0)
 if ident not in texts:raise ValueError('Missing '+ident)
 item=copy.deepcopy(texts[ident]);item={'name':ex['name'],**item,'breathing':breathing(n,ex),'counting':counting(ex,n)}
 locale['exercises'][ident]=item
 sources=refs(n) if n else EXTRA_REFS[ident]
 review=REVIEW.get(n) if ident.startswith('SG-') else EXTRA_REVIEW.get(ident)
 # Preserve alias-specific editorial identity instead of merging legacy IDs into master IDs.
 if ident in ALIASES and n in REVIEW: review=('inherited_variant',f'Technique is based on SG-{n:04}; '+REVIEW[n][1])
 source_type='direct_reference' if ident.startswith('SG-') and n in DIRECT else 'family_adaptation'
 if ident=='ex_curl':source_type='direct_reference'
 if n==228:source_type='source_located_detail_unconfirmed'
 if ident in ALIASES and n in DIRECT:source_type='same_movement_adaptation'
 manifest['entries'][ident]={'runtimeName':ex['name'],'masterName':masters.get(ident,{}).get('Exercise Name'),'techniqueBasedOnId':f'SG-{n:04}' if ident in ALIASES else None,'measurement':{'mode':'duration' if bool(ex.get('defaultDurationSec')) and not bool(ex.get('defaultReps')) else 'repetitions','sideScope':'per_side' if ex.get('perSide') else 'total','policy':'preserved from v0.0.14; no target amounts changed'},'sourceIds':sources,'sourceSupport':source_type,'directSourceId':DIRECT.get(n) if ident.startswith('SG-') else None,'editorialStatus':'do_not_integrate' if n==305 else 'needs_review' if review else 'reviewed_draft','reviewCategory':review[0] if review else None,'reviewNote':review[1] if review else ''}
STATIC_STRETCH={260,261,262,263,264,265,266,267,268,269,270,271,273,274,276,277,278,288,289,290,291}
for ex in runtime:
 m=manifest['entries'][ex['id']];n=int(ex['id'][3:]) if ex['id'].startswith('SG-') else ALIASES.get(ex['id'],0)
 warnings=[]
 if n in STATIC_STRETCH and m['measurement']['mode']=='repetitions':
  warnings.append('Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import.')
 if ex['id'] in ALIASES:
  original=next(x for x in runtime if x['id']==f'SG-{n:04}')
  if bool(original.get('perSide'))!=bool(ex.get('perSide')):
   warnings.append('Legacy and master versions have different side scopes. Text keeps this ID-specific scope; never reuse counting copy solely by movement name.')
 m['measurementWarnings']=warnings
 if warnings and m['editorialStatus']=='reviewed_draft':m['editorialStatus']='needs_review';m['reviewCategory']='measurement';m['reviewNote']=' '.join(warnings)
for ident,item in manifest['entries'].items():
 for src in item['sourceIds']:
  if src not in SOURCES:raise ValueError('Unknown source '+src)
(ROOT/'locales/en.json').write_text(json.dumps(locale,ensure_ascii=False,indent=2)+'\n')
(ROOT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
compat={ident:' '.join([x['setup'],*x['steps'],*x['cues'],x['counting']]) for ident,x in locale['exercises'].items()}
(ROOT/'technique.en.json').write_text(json.dumps(compat,ensure_ascii=False,indent=2)+'\n')
with (ROOT/'exercises.en.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['Exercise ID','Runtime Name','Setup','Steps','Form Cues','Breathing','Counting','Status','Evidence Level','Source URLs','Review Note'])
 for ident,x in locale['exercises'].items():
  m=manifest['entries'][ident];w.writerow([ident,x['name'],x['setup'],'\n'.join(f'{i}. {s}' for i,s in enumerate(x['steps'],1)),'\n'.join(x['cues']),x['breathing'],x['counting'],m['editorialStatus'],m['sourceSupport'],'\n'.join(SOURCES[s]['url'] for s in m['sourceIds']),m['reviewNote']])
reviewrows=[]
for ident,x in manifest['entries'].items():
 if x['reviewNote']:reviewrows.append([ident,x['runtimeName'],x['editorialStatus'],x['reviewCategory'],x['reviewNote']])
with (ROOT/'review-needed.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['Exercise ID','Runtime Name','Status','Category','Issue']);w.writerows(reviewrows)
# A human-readable, offline review copy of all entries.
md=['# SeaGym v0.0.14 — English exercise instructions','', 'Editorial pack; not installed into the app. All runtime IDs and current target semantics preserved.','']
for ident,x in locale['exercises'].items():
 m=manifest['entries'][ident];md += [f'## {ident} — {x["name"]}','',f'**Setup:** {x["setup"]}','',*[f'{i}. {s}' for i,s in enumerate(x['steps'],1)],'',f'**Form:** {" ".join(x["cues"])}',f'**Breathing:** {x["breathing"]}',f'**Counting:** {x["counting"]}','',f'**Evidence:** {m["sourceSupport"]}. **Status:** {m["editorialStatus"]}.','']
 if m['reviewNote']:md += [f'**Review:** {m["reviewNote"]}','']
 md += ['Sources: '+', '.join(f'[{s}]({SOURCES[s]["url"]})' for s in m['sourceIds']),'']
(ROOT/'Instructions_EN.md').write_text('\n'.join(md)+'\n')
print(f'Built {len(rows)} master / {len(runtime)} runtime English entries; {len(reviewrows)} editorial review flags; {len(SOURCES)} sources.')
print('Longest technique:',max((len(v.split()),k) for k,v in compat.items()))
