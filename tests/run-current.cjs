const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'results');
const suites=['patch24.cjs','patch23.cjs','patch22.cjs','patch21.cjs','backup21.test.mjs','balance20.cjs','integration20.test.mjs','duration20.cjs','progression20.cjs','patch15.mjs','patch14.mjs','install-notice.mjs','reset13.mjs','dosing13.mjs','restart13.mjs','patch13.mjs','recovery-start.mjs','pool12.mjs','v12-tests.cjs','v13-tests.cjs','v13-1-tests.cjs','v14-tests.cjs','v15-native.test.mjs','v15-1-native.test.mjs','v16-native.test.mjs','v17-native.test.mjs','v18-native.test.mjs','v19-native.test.mjs','v20-native.test.mjs','v21-native.test.mjs','v22-native.test.mjs','v23-native.test.mjs','server-export.test.mjs','web-flows.cjs','native-modules.test.mjs','pwa.test.mjs','v1-native.test.mjs','database.test.mjs','analytics-export.test.mjs','language-packs.test.mjs','source-audit.cjs'];
(async()=>{
 const buildAtStart=JSON.parse(fs.readFileSync(path.join(root,'dist/build-info.json'))).release;
 const reports=[];let failed=false;
 for(const file of suites){
  const startedAt=Date.now();
  const r=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  fs.writeFileSync(path.join(out,file+'.current.log'),(r.stdout||'')+(r.stderr||''));
  if(r.status!==0){failed=true;console.error(`${file}: FAIL`);}
  const name=file.replace(/\.cjs$|\.test\.mjs$/,'');
  const reportName={'v12-tests':'v12-results.json','v13-tests':'v13-results.json','v13-1-tests':'v13-1-results.json','v14-tests':'v14-results.json','v15-native':'v15-native-results.json','v15-1-native':'v15-1-native-results.json','v16-native':'v16-native-results.json','v17-native':'v17-native-results.json','v18-native':'v18-native-results.json','v19-native':'v19-native-results.json','v23-native':'v23-native-results.json','v22-native':'v22-native-results.json','v21-native':'v21-native-results.json','v20-native':'v20-native-results.json','server-export':'server-export-results.json','web-flows':'web-results.json','native-modules':'native-results.json','pwa':'pwa-results.json','v1-native':'v1-native-results.json','database':'database-results.json','analytics-export':'analytics-export-results.json','language-packs':'language-pack-results.json','source-audit':'source-audit.json'}[name];
  const reportPath=path.join(out,reportName||`${name}.json`);
  let report;
  if(fs.existsSync(reportPath)&&fs.statSync(reportPath).mtimeMs>=startedAt-1000)try{report=JSON.parse(fs.readFileSync(reportPath,'utf8'))}catch{}
  if(report?.total!=null){reports.push({suite:file,passed:report.passed,total:report.total,environment:report.environment||'Node simulated DOM/time/storage'});if(report.passed!==report.total)failed=true}
  if(r.status===0)console.log(`${file}: PASS`);
  else if(report?.total==null)reports.push({suite:file,passed:0,total:1,environment:'Suite could not produce a current report; see its log'});
 }
 const buildAtEnd=JSON.parse(fs.readFileSync(path.join(root,'dist/build-info.json'))).release;
 if(buildAtStart!==buildAtEnd){failed=true;console.error('Build changed during regression run');}
 const result={build:buildAtEnd,unchangedBuild:buildAtStart===buildAtEnd,version:JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version,date:new Date().toISOString(),success:!failed,passed:reports.reduce((n,r)=>n+r.passed,0),total:reports.reduce((n,r)=>n+r.total,0),suites:reports,realBrowser:false,physicalAndroid:false,scopeNote:'Current release suite covers active product requirements. The historical tests/run-all.cjs is retained unchanged as test:legacy; several cases assert superseded UI behavior (visible actual-time input, inventory-gated manual selection, checklist confirmations, and old duration options) and are not counted as current release checks.'};
 fs.writeFileSync(path.join(out,'QA_results.json'),JSON.stringify(result,null,2));
 console.log(`${result.passed}/${result.total} current regression groups; ${failed?'FAIL':'PASS'}. Browser viewport evidence is separate; physical Android remains pending.`);
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
