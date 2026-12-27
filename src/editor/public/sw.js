/* Precache list is injected by vite.config.pages.ts after the Pages build. */
const CACHE = 'pali-zen-editor-__CACHE_VERSION__'
const PRECACHE = __PRECACHE__
const MATCH = { ignoreSearch: true }

function scopeUrl(path) {
  return new URL(path, self.registration.scope).href
}

function isHashedAsset(url) {
  return url.pathname.includes('/assets/')
}

async function precache() {
  const cache = await caches.open(CACHE)
  await cache.addAll(PRECACHE.map(scopeUrl))
}

async function cachedResponse(cache, request) {
  const direct = await cache.match(request, MATCH)
  if (direct)
    return direct

  const url = new URL(request.url)
  if (request.mode === 'navigate' || url.pathname.endsWith('/')) {
    return await cache.match(scopeUrl('./index.html'), MATCH)
      || await cache.match(scopeUrl('./'), MATCH)
  }
  return undefined
}

async function fromNetwork(cache, request) {
  const fresh = await fetch(request)
  if (fresh.ok)
    cache.put(request, fresh.clone())
  return fresh
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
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

    if (isHashedAsset(url)) {
      const cached = await cache.match(request, MATCH)
      if (cached)
        return cached
      try {
        return await fromNetwork(cache, request)
      }
      catch (err) {
        const fallback = await cachedResponse(cache, request)
        if (fallback)
          return fallback
        throw err
      }
    }

    try {
      return await fromNetwork(cache, request)
    }
    catch (err) {
      const fallback = await cachedResponse(cache, request)
      if (fallback)
        return fallback
      throw err
    }
  })())
})
