const NAME='lion-offline-1.1.0',staticFiles=['./','index.html','game.js','style.css','starter.js','engine.js','manifest.webmanifest','192.png','512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(staticFiles)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ids=>Promise.all(ids.filter(k=>k.startsWith('lion-offline-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(c=>c||fetch(e.request)))})
