/*
 * Black Silo app helper. Always asks the website first, so every update arrives the moment the app
 * is opened online; the saved copy is used only when there is no connection. Only this site's own
 * files are kept (never sign-in or online-battle traffic).
 */
const CACHE = 'black-silo-v1'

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
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req)
      if (fresh.ok && fresh.type === 'basic') {
        const copy = fresh.clone()
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})
      }
      return fresh
    } catch (err) {
      const saved = await caches.match(req, { ignoreSearch: req.mode === 'navigate' })
      if (saved) return saved
      throw err
    }
  })())
})
