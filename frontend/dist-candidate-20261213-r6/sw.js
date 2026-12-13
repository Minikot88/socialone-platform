const PUBLIC_CACHE = 'socialone-pwa-public-v1'
const SESSION_PREFIXES = ['socialone-pwa-private-', 'socialone-pwa-session-']
const LOCALES = new Set(['th', 'en', 'zh-hans', 'zh-hant', 'ja', 'ko', 'id', 'ms', 'vi', 'es', 'pt', 'fr', 'de', 'ar'])
const OFFLINE_POLICY = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'sha256-6OX0lOmJJQUTEAVlOx8XfkVPiTmTHXiqyNXNHStvugk='; style-src 'sha256-BppHnWUSfuPDKKZPuNyRlhlr70d4cxVjhlhvtmJfqOs='"
const offlineHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}
const scope = new URL(self.registration.scope)
const offlineUrl = new URL('offline.html', scope).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // The sole cache entry is a fixed, anonymous document served from the build.
    const page = await fetch(offlineUrl, { cache: 'no-store', credentials: 'omit', redirect: 'error' })
    if (page.status !== 200 || !page.headers.get('Content-Type')?.startsWith('text/html')) {
      throw new Error('SocialOne offline page is unavailable')
    }
    const cache = await caches.open(PUBLIC_CACHE)
    // Keep the built markup and its inline-content policy together during worker updates.
    await cache.put(offlineUrl, new Response(page.body, {
      headers: { 'Content-Security-Policy': OFFLINE_POLICY },
    }))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return

  event.respondWith((async () => {
    try {
      return await fetch(request, { cache: 'no-store' })
    } catch {
      const page = await caches.match(offlineUrl, { cacheName: PUBLIC_CACHE }).catch(() => undefined)
      if (page) {
        const segment = url.pathname.slice(scope.pathname.length).split('/')[0].toLowerCase()
        const locale = LOCALES.has(segment) ? segment : 'en'
        const html = (await page.text()).replaceAll('__LOCALE__', locale)
        return new Response(html, {
          status: 503,
          headers: {
            ...offlineHeaders,
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': page.headers.get('Content-Security-Policy') ?? OFFLINE_POLICY,
          },
        })
      }
      return new Response('ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้ / You are offline.', {
        status: 503,
        headers: { ...offlineHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
  })())
})

self.addEventListener('message', event => {
  if (event.source?.type !== 'window') return
  const url = new URL(event.source.url)
  if (url.origin !== scope.origin || (url.pathname !== '/' && !url.pathname.startsWith(scope.pathname))) return

  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting())
  } else if (event.data?.type === 'CLEAR_SESSION_CACHES') {
    event.waitUntil((async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter(key => SESSION_PREFIXES.some(prefix => key.startsWith(prefix)))
        .map(key => caches.delete(key)))
    })())
  }
})

// SocialOne release 256a2e7fd5147c3bac4ee88393d0abcfc224e8498ef6806fe95848d1fde00f50
