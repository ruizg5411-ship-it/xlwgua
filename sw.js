const CACHE_NAME = 'q11-dual-20261218-acct84'
const CORE_ASSETS = [
  './assets/three-9ff3d7a095dfd460.js',
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/pwa/icon-180.png',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  './assets/pwa/icon-maskable-512.png'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(CORE_ASSETS.map(asset => cache.add(asset))))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

function isCacheable(request, response) {
  return request.method === 'GET' && response && response.ok && response.type !== 'opaque'
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (isCacheable(request, response)) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true })
    if (cached) return cached
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html') || await cache.match('./')
      if (fallback) return fallback
    }
    throw new Error('offline')
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request, { ignoreSearch: false })
  if (cached) return cached
  const response = await fetch(request, { cache: 'no-cache' })
  if (isCacheable(request, response)) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.endsWith('/sw.js')) return
  if (url.pathname === '/api/referral' || url.pathname === '/api/wishes') return

  const destination = request.destination
  const networkFirstTypes = ['document', 'style', 'script', 'worker']
  if (request.mode === 'navigate' || networkFirstTypes.includes(destination)) {
    event.respondWith(networkFirst(request))
    return
  }
  event.respondWith(cacheFirst(request))
})
