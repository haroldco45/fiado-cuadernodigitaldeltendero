/* Fiado: abre sin internet. Con internet siempre trae la versión más nueva. */
const CACHE='fiado-v1', BASE=['./','index.html','licencia.js','manifest.webmanifest','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fiado-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request, u=new URL(r.url);
  if(r.method!=='GET'||u.pathname.includes('activador')) return;
  if(u.origin!==location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  e.respondWith(fetch(r).then(x=>{ if(x.ok||x.type==='opaque'){ const c=x.clone(); e.waitUntil(caches.open(CACHE).then(k=>k.put(r,c))); } return x; })
    .catch(async()=>(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?caches.match('index.html'):Response.error())));
});
