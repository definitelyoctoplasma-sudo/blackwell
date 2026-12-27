// Only cache public, static branding and an offline notice. Never cache account data.
const CACHE="blackwell-public-v1";
const PUBLIC=["/offline.html","/icon-192.png","/icon-512.png","/manifest.webmanifest"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(PUBLIC)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("blackwell-public-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin)return;
  if(req.mode==="navigate"){
    event.respondWith(fetch(req).catch(()=>caches.match("/offline.html")));
  }else if(PUBLIC.includes(url.pathname)&&!url.search){
    event.respondWith(caches.match(req).then(cached=>cached||fetch(req)));
  }
});
