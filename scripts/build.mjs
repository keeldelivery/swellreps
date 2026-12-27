import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import { fileURLToPath } from 'node:url';import vm from 'node:vm';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const appVersion=JSON.parse(fs.readFileSync(root+'/package.json','utf8')).version;
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)])}
// One ordered initialization manifest for native modules and the VM test adapter.
const initialization=JSON.parse(fs.readFileSync(root+'/src/initialization.json'));
const domains=[...new Set(initialization.map(x=>x.domain))];
if(new Set(initialization.map(x=>x.name)).size!==initialization.length)throw Error('Duplicate initializer');
fs.writeFileSync(root+'/src/bootstrap.js',domains.map(d=>`import * as ${d} from './${d}/index.js';`).join('\n')+'\nexport function initializeApplication(){\n'+initialization.map(x=>`  ${x.domain}.${x.name}();`).join('\n')+'\n}\n');
const languagePacks={};
for(const file of files(root+'/src/locales').filter(p=>p.endsWith('.json')).sort()){
 const pack=JSON.parse(fs.readFileSync(file,'utf8'));
 if(!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(pack.code)||languagePacks[pack.code]||typeof pack.nativeName!=='string'||pack.nativeName.length>80||!pack.messages||typeof pack.messages!=='object'||Array.isArray(pack.messages)||Object.values(pack.messages).some(x=>typeof x!=='string')||!pack.exercises||typeof pack.exercises!=='object'||Array.isArray(pack.exercises))throw Error('Invalid language pack '+file);
 for(const entry of Object.values(pack.exercises))if(!entry||typeof entry.setup!=='string'||!Array.isArray(entry.steps)||entry.steps.some(x=>typeof x!=='string')||!Array.isArray(entry.cues)||entry.cues.some(x=>typeof x!=='string')||typeof entry.counting!=='string')throw Error('Invalid exercise translation '+file);
 languagePacks[pack.code]=pack;
}
if(!languagePacks.en)throw Error('English fallback missing');
fs.writeFileSync(root+'/src/core/language-registry.js','/* Generated from src/locales; do not hand edit. */\nconst LANGUAGE_PACKS='+JSON.stringify(languagePacks)+';\nexport { LANGUAGE_PACKS };\n');
const sources=files(path.join(root,'src')).filter(p=>/\.(js|css|json)$/.test(p)).sort();
const id=crypto.createHash('sha256').update(sources.map(p=>path.relative(root,p)+'\0'+fs.readFileSync(p)).join('\0')+fs.readFileSync(root+'/index.html')+fs.readFileSync(root+'/package-lock.json')+files(root+'/public').sort().map(p=>path.relative(root,p)+'\0'+fs.readFileSync(p)).join('\0')+fs.readFileSync(root+'/scripts/build.mjs')).digest('hex').slice(0,16);
const out=root+'/dist';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out+'/assets',{recursive:true});
const modules=sources.filter(p=>p.endsWith('.js')&&!p.endsWith('/worker.js'));const names=new Map(modules.map(p=>[p,path.relative(root+'/src',p).replaceAll('/','-').replace(/\.js$/,'.'+id+'.js')]));
for(const file of modules){let code=fs.readFileSync(file,'utf8').replaceAll('__BUILD_ID__',id).replaceAll('__APP_VERSION__',appVersion).replace("new URL('../../sw.js'","new URL('../sw.js'");
 code=code.replace(/(from\s+['"])(\.[^'"]+)(['"])/g,(match,a,ref,b)=>{const target=path.resolve(path.dirname(file),ref);if(!names.has(target))throw Error('Missing module '+ref+' in '+file);return a+'./'+names.get(target)+b});fs.writeFileSync(out+'/assets/'+names.get(file),code)}
const cssName='app.'+id+'.css';fs.writeFileSync(out+'/assets/'+cssName,fs.readFileSync(root+'/src/styles/app.css'));
for(const file of files(root+'/public')){const dest=out+'/'+path.relative(root+'/public',file);fs.mkdirSync(path.dirname(dest),{recursive:true});if(file.endsWith('.webmanifest'))fs.writeFileSync(dest,fs.readFileSync(file,'utf8').replaceAll('__APP_VERSION__',appVersion));else fs.copyFileSync(file,dest)}
let html=fs.readFileSync(root+'/index.html','utf8').replaceAll('__APP_VERSION__',appVersion).replace('./src/main.js','./assets/'+names.get(root+'/src/main.js')).replace('./src/styles/app.css','./assets/'+cssName).replace('<head>','<head>\n<base href="/">');
fs.writeFileSync(out+'/index.html',html);
const shell=['./','./index.html',...files(out).filter(p=>!p.endsWith('/_headers')&&!p.endsWith('/_redirects')&&!p.endsWith('/index.html')).map(p=>'./'+path.relative(out,p).replaceAll('\\','/'))];
const worker=fs.readFileSync(root+'/src/pwa/worker.js','utf8').replaceAll('__BUILD_ID__',id).replaceAll('__APP_VERSION__',appVersion).replace('__PRECACHE__',JSON.stringify(shell));new vm.Script(worker);fs.writeFileSync(out+'/sw.js',worker);
fs.writeFileSync(out+'/build-info.json',JSON.stringify({app:'SwellReps',version:appVersion,release:id,assets:shell,sha256:Object.fromEntries(files(out).map(p=>[path.relative(out,p),crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]))},null,2));
// VM compatibility adapter generated from the same native modules; never deployed.
fs.mkdirSync(root+'/.qa',{recursive:true});const flat=[...modules].sort((a,b)=>Number(b.endsWith('/language-registry.js'))-Number(a.endsWith('/language-registry.js'))).filter(p=>!p.includes('/pwa/')&&!p.endsWith('/main.js')&&!p.endsWith('/bootstrap.js')).map(p=>fs.readFileSync(p,'utf8').replaceAll('__APP_VERSION__',appVersion).replace(/^import .*?;\n/gm,'').replace(/^export \{[^}]+\};?\s*$/gm,'').replace(/^export (?=async function |function |const |let )/gm,'')).join('\n');
const runtime=flat+'\n'+initialization.map(x=>x.name+'();').join('\n')+'\ninitializePoolExercises();initializeEnvironmentMetadata();applySidePolicy(EXERCISES);applyExerciseInstructions(EXERCISES);\nregisterRenderer(render);recoverStorage();initTiming(state.session);persistAll();settleTimers();render();setInterval(heartbeat,200);';new vm.Script(runtime);fs.writeFileSync(root+'/.qa/runtime.js',runtime);fs.writeFileSync(root+'/.qa/runtime.html','<style>'+fs.readFileSync(root+'/src/styles/app.css','utf8')+'</style><script>'+runtime+'</script>');
console.log('SwellReps v'+appVersion+' release '+id+' → dist ('+files(out).length+' files)');
