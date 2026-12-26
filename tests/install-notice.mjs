import assert from 'node:assert/strict';
import fs from 'node:fs';
const info=JSON.parse(fs.readFileSync('dist/build-info.json'));
const load=name=>import('../dist/'+info.assets.find(x=>x.includes('/'+name+'.')));
const events={},registration={active:true,update:async()=>{},addEventListener:(...args)=>on(...args)};
function element(){return {nodes:[],append(x){this.nodes.push(x)},appendChild(x){this.append(x)},replaceChildren(...xs){this.nodes=xs},setAttribute(){},querySelectorAll(){return this.nodes.filter(x=>x.type==='button')},get textContent(){return this.txt||this.nodes.map(x=>x.textContent).join(' ')},set textContent(t){this.txt=t}}}
const app=element(),host=element(),on=(k,v)=>events[k]=v;
globalThis.window={addEventListener:on};
globalThis.document={addEventListener:on,getElementById:k=>k==='app'?app:host,createElement:element,visibilityState:'visible'};
globalThis.localStorage={getItem:()=>null,setItem(){}};
Object.defineProperty(globalThis,'navigator',{value:{onLine:true,locks:{request:async(k,o,cb)=>cb(null)},serviceWorker:{register:async()=>registration,addEventListener:on}}});
const {setLocale}=await load('core-i18n');
const mainPath='../dist/'+info.assets.find(x=>x.includes('/main.'));
for(const [lang,close,retry,save] of [['ru','Закройте','Повторить','сохраните'],['uk','Закрийте','Повторити','збережіть'],['en','Close','Retry','save']]){
 setLocale(lang);
 await import(mainPath+'?'+lang);
 assert(app.textContent.includes(close)&&app.textContent.includes(retry),app.textContent);
 const client=await import('../dist/'+info.assets.find(x=>x.includes('/pwa-client.'))+'?'+lang);
 if(lang==='ru')(await load('bootstrap')).initializeApplication();
 const {state}=await load('core-index');state.session=null;
 await client.registerPWA();
 assert(!host.textContent.includes(close));
 registration.waiting={};
 events.beforeinstallprompt({preventDefault(){}});
 const buttons=()=>host.querySelectorAll('button');
 assert.equal(buttons().length,1);
 assert.equal(buttons()[0].textContent,{ru:'Установить',uk:'Встановити',en:'Install'}[lang]);
 assert(host.textContent.includes({ru:'Доступно обновление',uk:'Доступне оновлення',en:'Update available'}[lang]));
 state.session={};events.visibilitychange();assert.equal(buttons().length,0);
 state.session=null;registration.waiting=null;
 events.appinstalled();events.visibilitychange();
 assert(host.textContent.includes(close),host.textContent);
 state.session={};events.visibilitychange();assert(host.textContent.includes(save),host.textContent);
 console.log('PASS',lang);
}
let callback,reloads=0,busy=true;
window.setTimeout=fn=>{callback=fn};
window.location={reload(){reloads++}};
navigator.locks.request=async(name,options,fn)=>{
 assert.equal(name,'seagym-writer');assert(options.ifAvailable);
 return fn(busy?null:{});
};
await import(mainPath+'?blocked-launch');
await callback();assert.equal(reloads,0);
busy=false;await callback();assert.equal(reloads,1);
console.log('PASS blocked launch waits, then retries via startup');
