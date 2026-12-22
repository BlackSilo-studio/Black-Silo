/*
 * Black Silo app helper: makes the game installable, quick to open and playable without a connection.
 *
 * - Pages and sounds: the website is asked first, so every update arrives the moment the app is
 *   opened online; the saved copy is used only when there is no connection.
 * - Program files with a fingerprint in their name (play/src/c-….js) never change, so a saved copy is
 *   used straight away and nothing is downloaded twice.
 * - Files left behind by older versions are cleared out, so the app does not grow with each update.
 * Only this site's own files are kept (never sign-in or online-battle traffic).
 */
const CACHE = 'black-silo-v3'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
    await self.clients.claim()
  })())
})

const FINGERPRINTED = /\/play\/src\/c-[A-Za-z0-9_-]+\.js$/

async function save(key, response) {
  if (response.ok && response.type === 'basic' && response.status === 200) {
    const copy = response.clone()
    try { await (await caches.open(CACHE)).put(key, copy) } catch { /* storage full: carry on without */ }
  }
}

/** Drop program files that the current version no longer lists. */
async function tidy() {
  try {
    const list = await fetch(new URL('play/files.json', self.registration.scope), { cache: 'no-cache' })
    if (!list.ok) return
    const now = new Set(await list.json())
    const cache = await caches.open(CACHE)
    for (const req of await cache.keys()) {
      const path = new URL(req.url).pathname
      if (!/\/play\/src\/[^/]+\.js$/.test(path)) continue
      if (!now.has(path.split('/').pop()) || (path.endsWith('/main.js') && !req.url.includes(await currentMain(cache)))) await cache.delete(req)
    }
  } catch { /* offline: nothing to tidy against */ }
}

/** The "main.js?v=…" the saved game page points to (older ones can go). */
let mainName = null
async function currentMain(cache) {
  if (mainName !== null) return mainName
  const page = await cache.match(new URL('play/', self.registration.scope).href)
  const found = page && (await page.text()).match(/main\.js\?v=\d+/)
  mainName = found ? found[0] : 'main.js'
  return mainName
}

self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return
  // Pages are kept under their address without "?…", so there is only ever one copy of each page:
  // the newest. (An older copy saved under another "?…" could otherwise be shown when offline.)
  const page = req.mode === 'navigate'
  const key = page ? url.origin + url.pathname : req
  event.respondWith((async () => {
    if (FINGERPRINTED.test(url.pathname)) {
      const kept = await caches.match(req)
      if (kept) return kept
    }
    try {
      const fresh = await fetch(req, page ? { cache: 'no-cache' } : undefined)
      event.waitUntil(save(key, fresh.clone()))
      if (page && url.pathname.endsWith('/play/')) {
        mainName = null
        event.waitUntil(new Promise(done => setTimeout(done, 20000)).then(tidy))
      }
      return fresh
    } catch (err) {
      const saved = await caches.match(key)
      if (saved) return saved
      throw err
    }
  })())
})
