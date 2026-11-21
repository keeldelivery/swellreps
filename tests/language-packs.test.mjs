// Isolated build probe: never changes the candidate source or production dist.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..'),stage=fs.mkdtempSync(path.join(os.tmpdir(),'seagym-language-')),results=[];
function test(name,fn){try{fn();results.push({name,passed:true})}catch(e){results.push({name,passed:false,error:e.message})}}
try{
 for(const dir of ['src','public','scripts'])fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});for(const file of ['index.html','package-lock.json','package.json'])fs.copyFileSync(path.join(root,file),path.join(stage,file));
 fs.writeFileSync(stage+'/src/locales/xx.json',JSON.stringify({code:'xx',nativeName:'Test language',messages:{History:'Test History'},exercises:{}}));
 const run=()=>spawnSync(process.execPath,['scripts/build.mjs'],{cwd:stage,encoding:'utf8',timeout:30000});let built=run();
 test('New JSON pack is discovered without editing JavaScript registration',()=>{assert.equal(built.status,0,built.stderr);assert(fs.readFileSync(stage+'/src/core/language-registry.js','utf8').includes('Test language'))});
 globalThis.document={documentElement:{}};const i18n=await import(pathToFileURL(stage+'/src/core/i18n.js'));
 test('Discovered locale translates messages and falls back for missing instructions',()=>{assert(i18n.availableLanguages().some(x=>x.code==='xx'));i18n.setLocale('xx');assert.equal(i18n.translateText('History'),'Test History');assert.equal(i18n.translateText('Untranslated message'),'Untranslated message');assert.deepEqual(i18n.localizedInstruction('SG-0060',{setup:'Original'}),{setup:'Original'});assert(i18n.localizationInfo().availableLocales.includes('xx'));const node={nodeType:3,nodeValue:'History'};i18n.localizeUI({querySelectorAll:()=>[{childNodes:[node],closest:()=>false,hasAttribute:()=>false}]});assert.equal(node.nodeValue,'Test History')});
 fs.writeFileSync(stage+'/src/locales/duplicate.json',JSON.stringify({code:'xx',nativeName:'Duplicate',messages:{},exercises:{}}));built=run();test('Duplicate language codes fail the build',()=>{assert.notEqual(built.status,0);assert(built.stderr.includes('Invalid language pack'))});
}finally{fs.rmSync(stage,{recursive:true,force:true})}
const report={version:'0.0.17',environment:'Isolated real Node build and imported locale module; no browser',passed:results.filter(x=>x.passed).length,total:results.length,results};fs.writeFileSync(root+'/tests/results/language-pack-results.json',JSON.stringify(report,null,2));console.log(report.passed+'/'+report.total+' language pack checks');if(report.passed!==report.total)process.exitCode=1;
