// WorkLink service worker
// 1. Makes the site installable (Add to Home screen).
// 2. Opens the app INSTANTLY from the phone's own storage, so you never wait on (or see) Render's
//    "service waking up" page. The page is refreshed from the server quietly in the background.
// Live data (/api, /uploads) is NEVER cached.
const CACHE = 'worklink-v2';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
const HASHED = /-[A-Z0-9]{8}\.(js|css)$/;   // Angular build files: the name changes whenever the content changes

// Only trust a response as "the app" if it really is our index.html (not Render's waking-up page).
const isShell = async (res) => res && res.ok && (await res.clone().text()).includes('<app-root');

async function precacheAssetsFrom(html, cache) {
  const urls = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
    if (m[1].startsWith('http')) continue;                       // skip Google Fonts etc.
    urls.add(new URL(m[1], self.location.origin + '/').pathname);
  }
  await Promise.all([...urls].map((u) => cache.add(u).catch(() => {})));

  // The main bundle names every lazy page chunk: store those too, so every screen opens without the server.
  const lazy = new Set();
  for (const u of urls) {
    if (!u.endsWith('.js')) continue;
    const hit = await cache.match(u);
    if (!hit) continue;
    for (const m of (await hit.text()).matchAll(/chunk-[A-Z0-9]{8}\.js/g)) lazy.add('/' + m[0]);
  }
  await Promise.all([...lazy].filter((u) => !urls.has(u)).map((u) => cache.add(u).catch(() => {})));
}

async function refreshShell() {
  try {
    const res = await fetch('/index.html', { cache: 'no-store' });
    if (!(await isShell(res))) return;
    const cache = await caches.open(CACHE);
    const html = await res.clone().text();
    await precacheAssetsFrom(html, cache);                       // fetch new JS/CSS first,
    await cache.put('/index.html', res.clone());                 // then switch the shell to the new version
    await cache.put('/', res);
  } catch (_) { /* offline or server asleep: keep what we have */ }
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map((u) => cache.add(u).catch(() => {})));
    const idx = await cache.match('/index.html');
    if (idx) await precacheAssetsFrom(await idx.text(), cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;

  // Opening the app / any page: answer from the cache immediately, update in the background.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cached = await caches.match('/index.html');
      if (cached) {
        e.waitUntil(refreshShell());
        return cached;
      }
      try {                                                      // very first visit: no cache yet
        const res = await fetch(req);
        e.waitUntil(refreshShell());
        return res;
      } catch (_) {
        return new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }

  // Versioned JS/CSS: cache first (the name changes when the file changes).
  if (HASHED.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // Everything else (icons, manifest, ...): show the cached copy, refresh it in the background.
  e.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
