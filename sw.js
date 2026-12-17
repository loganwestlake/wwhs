// WWHS Hub service worker: keeps the app itself available offline and fast, and shows push notifications.
// Only the page and its icons are cached. Firebase data always comes live from the network.
const CACHE = 'wwhs-hub-v2'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  // Network first, so updates show up right away; fall back to the cached copy when offline.
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  )
})

// Push notifications sent by moderators (see api/notify.js). They show even when the app is closed.
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { title: 'WWHS Hub', body: e.data ? e.data.text() : '' } }
  const title = d.title || 'WWHS Hub'
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    timestamp: d.at || Date.now(),
    data: { url: d.url || '#/activity' },
  }))
})
// Tapping a notification opens the app on the right page (or focuses it if it's already open).
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const hash = (e.notification.data && e.notification.data.url) || '#/activity'
  const target = new URL(self.registration.scope).href.replace(/#.*$/, '') + hash
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (new URL(w.url).origin !== location.origin) continue
      await w.focus()
      w.postMessage({ type: 'open', url: hash })
      return
    }
    await self.clients.openWindow(target)
  })())
})
