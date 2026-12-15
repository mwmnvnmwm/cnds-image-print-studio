const VERSION="1e2d5bc3642b410ec1bd";
const ENTRIES=[{"path":"assets/index-BkYjIQPq.js","integrity":"sha256-v6o/G6DLWAhX/LZiCyiOHncHPD5DYpriw4wNJwTlKdM="},{"path":"assets/index-DFsElUFR.css","integrity":"sha256-qFDvU/ySJnG4ySahXHMnHa9EH/GKe86XP0DWw9lvL7Q="},{"path":"icon-192.png","integrity":"sha256-3N1tuIDnDWZOP4T827M0B+eaDWWpqQm8zATk2+6TiZ4="},{"path":"icon-512.png","integrity":"sha256-5+LCmldG7oKwwwsrt/8Efe9C2lCgzxnuY4wGBw84tpU="},{"path":"icon.svg","integrity":"sha256-udLj6auTS28jNk8IyrM2rqTu/zaxHo1FIwoxLak2s5M="},{"path":"index.html","integrity":"sha256-rzquL3WbaefBoig7KuZXmqCo/z/gB7UAe1wJicFFTN4="},{"path":"manifest.webmanifest","integrity":"sha256-XxlQXxggBvMNpUsFHW4lbOATaMrNxmqYiBftyIUmZ80="}];
// This file is completed by scripts/offline-build.ts, never served as source.
const ROOT=self.registration.scope;
const PREFIX=`cnds-shell:${encodeURIComponent(ROOT)}:`;
const CACHE=PREFIX+VERSION;
const FILES=new Map(ENTRIES.map(entry=>[new URL(entry.path,ROOT).href,entry.integrity]));
const HOME=new URL('index.html',ROOT).href;
async function precache(){
  const cache=await caches.open(CACHE);
  await cache.addAll([...FILES].map(([url,integrity])=>new Request(url,{cache:'reload',credentials:'same-origin',integrity})));
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    try {
      // addAll is atomic; integrity rejects a partially deployed/mismatched build.
      await precache();
    } catch(error){await caches.delete(CACHE);throw error;}
    // Do not skipWaiting: open projects must keep running the version they loaded.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url),base=new URL(ROOT);
  if(url.origin!==base.origin)return;
  const home=request.mode==='navigate'&&(url.pathname===base.pathname||url.pathname===new URL(HOME).pathname);
  const key=home?HOME:request.url;
  if(!home&&!FILES.has(key))return;
  event.respondWith((async()=>{
    const cached=await (await caches.open(CACHE)).match(key);
    if(cached)return cached;
    // Storage may have been evicted; do not mix new HTML with old assets or persist user files.
    return fetch(request);
  })());
});
self.addEventListener('message',event=>{
  if(!['CNDS_OFFLINE_STATUS','CNDS_REPAIR_CACHE'].includes(event.data?.type)||!event.ports[0])return;
  event.waitUntil((async()=>{
    try{if(event.data.type==='CNDS_REPAIR_CACHE')await precache();const cache=await caches.open(CACHE);const ready=(await Promise.all([...FILES.keys()].map(url=>cache.match(url)))).every(Boolean);event.ports[0].postMessage({ready,version:VERSION});}
    catch{event.ports[0].postMessage({ready:false,version:VERSION});}
  })());
});
