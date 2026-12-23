// Keeps the game's files on the device. Every file is asked for with a stamp of its content (?h=...), so a kept copy is never out of date; anything without a stamp goes to the network as usual.
const NAME = 'mumbai-files';
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const stamped = u => u.origin === location.origin && u.searchParams.has('h');
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !stamped(new URL(e.request.url))) return;
  e.respondWith((async () => { let c, hit; try { c = await caches.open(NAME); hit = await c.match(e.request.url); } catch { } if (hit) return hit; const r = await fetch(e.request); if (c && r.status === 200) c.put(e.request.url, r.clone()).catch(() => 0); return r; })());
});
// the page says which files belong to this version: new ones it has already loaded are kept, those of older versions go
self.addEventListener('message', e => { const { keep, have } = e.data || {}; if (!keep) return; e.waitUntil((async () => { const c = await caches.open(NAME), K = new Set(keep), old = await c.keys(), got = new Set(); for (const q of old) K.has(q.url) ? got.add(q.url) : await c.delete(q); for (const u of have || []) if (K.has(u) && !got.has(u)) try { const r = await fetch(u, { cache: 'force-cache' }); if (r.status === 200) await c.put(u, r); } catch { } })().catch(() => 0)); });
