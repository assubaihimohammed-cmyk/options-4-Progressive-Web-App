const CACHE_NAME = 'rajhi-transfer-v3';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/favicon.svg',
  '/icon-192.svg',
  '/robots.txt',
];

// ── Message: allow pages to trigger immediate SW activation ──────────────────
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ── Install: pre-cache the app shell ─────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // addAll fails if any request fails – use individual adds so one missing
      // file doesn't abort the whole install
      Promise.allSettled(
        SHELL_ASSETS.map((url) =>
          cache.add(url).catch(() => {})
        )
      )
    ).then(() => self.skipWaiting())
  );
});

// ── Activate: remove stale caches ────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch: Cache-First for assets, Network-First-then-Cache for navigation ───
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET requests on our origin
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Vite serves source modules dynamically in development. Never return cached
  // modules here, or the preview can keep showing an older version of the UI.
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/.vite/')
  ) {
    return;
  }

  // ── Static assets (JS, CSS, images, fonts) ─────────────────────────────
  // Vite generates hashed file names → cache-first is safe: once cached,
  // the file never changes (new deploy = new hash = new filename).
  const isAsset =
    url.pathname.startsWith('/assets/') ||
    /\.(js|css|woff2?|ttf|svg|png|jpg|jpeg|ico|webp)$/.test(url.pathname);

  if (isAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        } catch {
          return cached || new Response('Offline', { status: 503 });
        }
      })
    );
    return;
  }

  // ── Navigation requests (HTML / SPA routes) ─────────────────────────────
  // Try network first so the user always gets the latest page; if offline,
  // serve the cached app shell so the SPA can still boot.
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        } catch {
          const cached =
            (await cache.match(request)) ||
            (await cache.match('/index.html')) ||
            (await cache.match('/'));
          return cached || new Response('Offline', { status: 503 });
        }
      })
    );
    return;
  }

  // ── Everything else: stale-while-revalidate ─────────────────────────────
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      const fetchPromise = fetch(request)
        .then((fresh) => {
          if (fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
