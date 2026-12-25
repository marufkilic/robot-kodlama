// Robot Atölyesi çevrimdışı katmanı.
// Aynı adreste (github.io) başka oyunlar da var: yalnızca "robot-atolyesi-" ile başlayan önbelleklere dokun.
const PRE='robot-atolyesi-',CACHE=PRE+'v1',FONTS=PRE+'font';
const FILES=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PRE)&&k!==CACHE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));

// Sayfa: önce internet (yeni sürüm gelsin), 3 saniyede gelmezse ya da internet yoksa kayıtlı kopya.
async function page(e){
 const c=await caches.open(CACHE);
 const net=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put('./',r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 const old=await c.match('./');
 if(!old)return net;
 return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),3000))])}
async function cached(req,name){const c=await caches.open(name),hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r}

self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);
 if(q.mode==='navigate'){e.respondWith(page(e));return}
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(cached(q,FONTS));return}
 if(u.origin===location.origin)e.respondWith(cached(q,CACHE))});
