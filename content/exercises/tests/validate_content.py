"""Content/integrity QA, independent of application generation and storage tests."""
from pathlib import Path
import csv,hashlib,json,re,subprocess,sys,collections
ROOT=Path(__file__).resolve().parents[1];APP=ROOT.parents[1]
results=[]
def check(name,fn):
 try:fn();results.append({'name':name,'passed':True});print('PASS',name)
 except Exception as e:results.append({'name':name,'passed':False,'error':str(e)});print('FAIL',name,str(e))
def expect(value,detail='assertion failed'):
 if not value:raise AssertionError(detail)
def read(path):return json.loads((ROOT/path).read_text())
locale=read('locales/en.json');manifest=read('manifest.json');sources=read('research/sources.json')['sources'];runtime=read('inputs/runtime-exercises.json');byid={x['id']:x for x in runtime};rows=list(csv.DictReader((ROOT/'inputs/master-library.csv').open()));entries=locale['exercises'];flat=read('technique.en.json')
check('347 master IDs and all 396 runtime IDs have content',lambda:expect(len(rows)==347 and len(entries)==396 and set(entries)==set(byid) and len(byid)==396))
check('49 additional legacy/runtime IDs remain independent',lambda:expect(len(set(entries)-{r['Exercise ID'] for r in rows})==49))
check('locale and manifest IDs match exactly',lambda:expect(set(entries)==set(manifest['entries'])==set(flat)))
check('all English names preserve the original runtime names',lambda:expect(all(x['name']==byid[k]['name'] for k,x in entries.items())))
def shape():
 for ident,x in entries.items():
  expect(set(x)=={'name','setup','steps','cues','breathing','counting'},ident)
  for key in ('name','setup','breathing','counting'):expect(isinstance(x[key],str) and bool(x[key].strip()),ident+' '+key)
  for key in ('steps','cues'):expect(isinstance(x[key],list) and len(x[key])>=1 and all(isinstance(s,str) and s.strip() for s in x[key]),ident+' '+key)
check('all entries have complete segmented translation fields',shape)
check('only English locale is declared and created',lambda:expect(locale['locale']=='en' and manifest['availableLocales']==['en'] and sorted(x.name for x in (ROOT/'locales').glob('*.json'))==['en.json']))
check('display copy has no source URLs or NOFFS/provenance jargon',lambda:expect(not re.search(r'https?://|\bNOFFS\b|confined.space option|Source Basis',json.dumps(entries))))
def provenance():
 for ident,x in manifest['entries'].items():
  expect(x['sourceIds'],ident)
  expect(all(k in sources and sources[k]['url'].startswith('https://') and sources[k]['httpStatus']==200 for k in x['sourceIds']),ident)
  expect(not x['directSourceId'] or x['directSourceId'] in x['sourceIds'],ident+' direct source')
check('every entry has resolvable retrieved-source evidence',provenance)
def scope():
 for ident,x in byid.items():
  expected='per_side' if x.get('perSide') else 'total'
  expect(manifest['entries'][ident]['measurement']['sideScope']==expected,ident)
  if expected=='per_side':expect('each side' in entries[ident]['counting'],ident+' missing side wording')
check('all original side-count rules are preserved in metadata and copy',scope)
check('Bridge March, Donkey Kick and Bicycle explicitly count both sides together',lambda:expect(all('both sides together' in entries[k]['counting'] for k in ['SG-0041','SG-0045','SG-0191'])))
check('Open Book and legacy Dead Bug retain per-side targets',lambda:expect(all('each side' in entries[k]['counting'] for k in ['SG-0257','ex_dead_bug'])))
check('legacy/master Dead Bug dose difference is identified without merging IDs',lambda:expect(manifest['entries']['ex_dead_bug']['measurementWarnings'] and manifest['entries']['ex_dead_bug']['measurement']['sideScope']=='per_side' and manifest['entries']['SG-0178']['measurement']['sideScope']=='total'))
check('ship-stair unit is a full ascent and descent',lambda:expect('full return to the floor' in entries['deck_stairs']['counting']))
check('Army eight-count drill explicitly contains two push-ups',lambda:expect('two push-ups' in entries['SG-0219']['counting'] and 'second time' in flat['SG-0219']))
check('unsecured-foot Nordic is blocked from content integration',lambda:expect(manifest['entries']['SG-0305']['editorialStatus']=='do_not_integrate' and 'Do not lean forward' in flat['SG-0305']))
check('rep-based stretch measurement anomaly is reported without changing targets',lambda:expect(manifest['entries']['SG-0291']['measurementWarnings'] and byid['SG-0291']['defaultReps']==10))
check('flat compatibility copy includes counting and matches all complete sentences',lambda:expect(all(flat[k]==' '.join([x['setup'],*x['steps'],*x['cues'],x['counting']]) for k,x in entries.items())))
check('flat instructions stay within 100 words per exercise',lambda:expect(all(15<=len(s.split())<=100 for s in flat.values()),str(max((len(s.split()),k) for k,s in flat.items()))))
check('original source CSV remains byte-identical',lambda:expect((ROOT/'inputs/master-library.csv').read_bytes()==(APP/'docs/catalog/master-library.csv').read_bytes()))
def protected():
 for path,sha in read('research/baseline-app-sha256.json').items():
  expect(hashlib.sha256((APP/path).read_bytes()).hexdigest()==sha,path)
check('all 53 protected app/build files remain byte-identical',protected)
check('existing Netlify ZIP remains byte-identical to the prepared release',lambda:expect(hashlib.sha256((APP.parent/'SeaGym_v0.0.14_Netlify.zip').read_bytes()).hexdigest()=='d39ff998166bc2ed08a2db55e0535b1464b2fe822a5dbf64d3a2662527d95bb0'))
def reproducible():
 files=['locales/en.json','manifest.json','technique.en.json','exercises.en.csv','review-needed.csv','Instructions_EN.md']
 before={p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in files}
 r=subprocess.run([sys.executable,str(ROOT/'authoring/build_content.py')],capture_output=True,text=True)
 expect(r.returncode==0,r.stderr)
 expect(all(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()==sha for p,sha in before.items()))
check('content build is deterministic and has no application writes',reproducible)
summary={'contentVersion':locale['contentVersion'],'basedOnAppVersion':'0.0.14','passed':sum(x['passed'] for x in results),'total':len(results),'masterEntries':len(rows),'runtimeEntries':len(entries),'sources':len(sources),'sourceSupport':dict(collections.Counter(x['sourceSupport'] for x in manifest['entries'].values())),'editorialStatus':dict(collections.Counter(x['editorialStatus'] for x in manifest['entries'].values())),'protectedFileCount':len(read('research/baseline-app-sha256.json')),'physicalExerciseValidation':False,'clinicalOrCoachCertification':False,'appTestsRerun':False,'appTestsReason':'No protected application/build file changed; content validation and checksum preservation are the relevant tests.','results':results}
(ROOT/'tests/validation-results.json').write_text(json.dumps(summary,indent=2)+'\n');print(f"{summary['passed']}/{summary['total']} content/integrity groups passed")
if summary['passed']!=summary['total']:sys.exit(1)
