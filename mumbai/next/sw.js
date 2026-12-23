self.addEventListener('install',()=>self.skipWaiting()); self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{ const s=registration.scope; if(!e.request.url.startsWith(s)) return; e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>r.status===404?fetch(e.request.url.replace(s,s.replace(/next\/$/,''))):r)); });
