const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'results');
const suites=['v12-tests.cjs','v13-tests.cjs','v13-1-tests.cjs','v14-tests.cjs','v15-native.test.mjs','web-flows.cjs','native-modules.test.mjs','pwa.test.mjs','source-audit.cjs'];
(async()=>{
 const reports=[];let failed=false;
 for(const file of suites){
  const r=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  fs.writeFileSync(path.join(out,file+'.current.log'),(r.stdout||'')+(r.stderr||''));
  if(r.status!==0){failed=true;console.error(`${file}: FAIL`);continue}
  const name=file.replace(/\.cjs$|\.test\.mjs$/,'');
  const reportName={'v12-tests':'v12-results.json','v13-tests':'v13-results.json','v13-1-tests':'v13-1-results.json','v14-tests':'v14-results.json','v15-native':'v15-native-results.json','web-flows':'web-results.json','native-modules':'native-results.json','pwa':'pwa-results.json','source-audit':'source-audit.json'}[name];
  const reportPath=path.join(out,reportName||`${name}.json`);
  let report;
  if(fs.existsSync(reportPath))try{report=JSON.parse(fs.readFileSync(reportPath,'utf8'))}catch{}
  if(report?.total!=null){reports.push({suite:file,passed:report.passed,total:report.total,environment:report.environment||'Node simulated DOM/time/storage'});if(report.passed!==report.total)failed=true}
  console.log(`${file}: PASS`);
 }
 const result={version:'0.0.15',date:'2026-11-07',success:!failed,passed:reports.reduce((n,r)=>n+r.passed,0),total:reports.reduce((n,r)=>n+r.total,0),suites:reports,realBrowser:false,physicalAndroid:false,scopeNote:'Current release suite covers active product requirements. The historical tests/run-all.cjs is retained unchanged as test:legacy; several cases assert superseded UI behavior (visible actual-time input, inventory-gated manual selection, checklist confirmations, and old duration options) and are not counted as current release checks.'};
 fs.writeFileSync(path.join(out,'QA_results.json'),JSON.stringify(result,null,2));
 console.log(`${result.passed}/${result.total} current regression groups; ${failed?'FAIL':'PASS'}. Real browser and physical Android tests remain pending.`);
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
