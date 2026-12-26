const CACHE = 'pali-zen-editor-v2'
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './favicon-128x128.png',
  './icon-192.png',
  './icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET')
    return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin)
    return

  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    try {
      const fresh = await fetch(request)
      if (fresh.ok)
        cache.put(request, fresh.clone())
      return fresh
    }
    catch (err) {
      const cached = await cache.match(request)
      if (cached)
        return cached
      if (request.mode === 'navigate') {
        const fallback = await cache.match('./') || await cache.match('./index.html')
        if (fallback)
          return fallback
      }
      throw err
    }
  })())
})
