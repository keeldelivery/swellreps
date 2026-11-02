/* Compiled at build time. Never reads, rewrites or deletes workout storage. */
const RELEASE='__BUILD_ID__';
const PREFIX='seagym-shell-';
const CACHE=PREFIX+RELEASE;
const SHELL=__PRECACHE__;
const scopeURL=new URL(self.registration.scope);
const url=path=>new URL(path,scopeURL).href;
const METADATA=url('__seagym_release_metadata__');
async function cacheGeneration(cache){try{const record=await cache.match(METADATA);if(!record)return null;const value=await record.json();return Number.isSafeInteger(value.generation)&&value.generation>0?value.generation:null}catch{return null}}
let activation=null,cleanup=null,sequence=0;
const broadcast=async(message)=>{for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true}))client.postMessage(message)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(url));
  let generation=0;for(const name of await caches.keys())if(name.startsWith(PREFIX))generation=Math.max(generation,(await cacheGeneration(await caches.open(name)))||0);
  await cache.put(METADATA,new Response(JSON.stringify({release:RELEASE,generation:generation+1}),{headers:{'Content-Type':'application/json'}}));
  // No skipWaiting here: a newly downloaded release cannot interrupt old clients.
})()));
async function removeObsolete(){
  // An older active worker must never delete a newer installing/waiting cache.
  if(self.registration.installing||self.registration.waiting)return;
  const generation=await cacheGeneration(await caches.open(CACHE));if(generation==null)return;
  for(const name of await caches.keys()){
    if(self.registration.installing||self.registration.waiting)return;
    if(name.startsWith(PREFIX)&&name!==CACHE){const other=await cacheGeneration(await caches.open(name));if(other==null||other<generation)await caches.delete(name);}
  }
}
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(!clients.length)await removeObsolete(); // old pages may still need old hashed modules
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,target=new URL(request.url);
  if(request.method!=='GET'||target.origin!==scopeURL.origin||!target.pathname.startsWith(scopeURL.pathname))return;
  event.respondWith((async()=>{
    const current=await caches.open(CACHE);
    if(request.mode==='navigate'){
      const cached=await current.match(url('index.html'));if(cached)return cached;
      return fetch(request);
    }
    const cached=await current.match(request);if(cached)return cached;
    // Retained release caches keep still-open old module graphs usable after activation.
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE){const old=await(await caches.open(name)).match(request);if(old)return old}
    return fetch(request);
  })());
});
async function beginActivation(){
  if(activation)return activation.done;
  const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(scopeURL.href));
  if(activation)return activation.done;
  if(!clients.length){await self.skipWaiting();return}
  const token=RELEASE+':'+Date.now()+':'+(++sequence);
  let resolve;const done=new Promise(r=>resolve=r);
  activation={token,done,resolve,remaining:new Set(clients.map(c=>c.id)),timer:setTimeout(()=>{if(activation?.token!==token)return;const pending=activation;activation=null;broadcast({type:'UPDATE_BLOCKED'}).finally(()=>pending?.resolve())},5000)};
  for(const client of clients)client.postMessage({type:'CAN_UPDATE',token});
  return done;
}
async function beginCleanup(){
  if(cleanup)return cleanup.done;
  const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(scopeURL.href));
  if(cleanup)return cleanup.done;
  if(!clients.length){await removeObsolete();return}
  const token='cleanup:'+Date.now()+':'+(++sequence);
  let resolve;const done=new Promise(r=>resolve=r);
  cleanup={token,done,resolve,remaining:new Set(clients.map(c=>c.id)),timer:setTimeout(()=>{if(cleanup?.token!==token)return;const pending=cleanup;cleanup=null;pending.resolve()},5000)};
  for(const client of clients)client.postMessage({type:'VERSION_QUERY',token});
  return done;
}
self.addEventListener('message',event=>{
  const m=event.data||{},source=event.source;
  if(!source?.url?.startsWith(scopeURL.href))return;
  if(m.type==='REQUEST_ACTIVATION')event.waitUntil(beginActivation());
  else if(m.type==='UPDATE_VOTE'&&activation?.token===m.token&&activation.remaining.has(source.id)){
    if(!m.allowed){const pending=activation;clearTimeout(pending.timer);activation=null;event.waitUntil(broadcast({type:'UPDATE_BLOCKED'}).finally(()=>pending.resolve()));return}
    activation.remaining.delete(source.id);
    if(!activation.remaining.size){const pending=activation;clearTimeout(pending.timer);activation=null;event.waitUntil(self.skipWaiting().finally(()=>pending.resolve()))}
  }else if(m.type==='RELEASE_READY')event.waitUntil(beginCleanup());
  else if(m.type==='VERSION_REPLY'&&cleanup?.token===m.token&&cleanup.remaining.has(source.id)){
    if(m.release!==RELEASE){const pending=cleanup;clearTimeout(pending.timer);cleanup=null;pending.resolve();return}
    cleanup.remaining.delete(source.id);if(!cleanup.remaining.size){const pending=cleanup;clearTimeout(pending.timer);cleanup=null;event.waitUntil(removeObsolete().finally(()=>pending.resolve()))}
  }
});
