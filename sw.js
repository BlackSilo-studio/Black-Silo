/*
 * Black Silo app helper. Always asks the website first, so every update arrives the moment the app
 * is opened online; the saved copy is used only when there is no connection. Only this site's own
 * files are kept (never sign-in or online-battle traffic).
 */
const CACHE = 'black-silo-v2'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // Pages are kept under their address without "?…", so there is only ever one copy of each page:
  // the newest. (An older copy saved under another "?…" could otherwise be shown when offline.)
  const key = req.mode === 'navigate' ? new URL(req.url).origin + new URL(req.url).pathname : req
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : undefined)
      if (fresh.ok && fresh.type === 'basic') {
        const copy = fresh.clone()
        caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {})
      }
      return fresh
    } catch (err) {
      const saved = await caches.match(key)
      if (saved) return saved
      throw err
    }
  })())
})
