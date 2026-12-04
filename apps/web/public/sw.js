/* eslint-disable no-restricted-globals */
// ============================================================
// Service worker mínimo de Corpoagro.
//
// Solo existe para que el navegador considere la web instalable (Chrome
// exige un `fetch`) y para tolerar un corte de red en la navegación.
// Reglas:
//   · Las llamadas a /api/ NUNCA se cachean (datos de Profit en vivo).
//   · Navegación: network-first; si no hay red, se sirve la última copia.
//   · Estáticos de Next y marca: cache-first con revalidación en segundo plano.
// ============================================================

const CACHE = 'nexo-shell-v1';
const CACHE_PREFIX = 'nexo-';
const PRECACHE = ['/brand/corpoagro-icono-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cached = (await caches.match(request)) || (await caches.match('/'));
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  const cacheable =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/brand/') ||
    url.pathname === '/manifest.webmanifest';

  if (!cacheable) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then(async (response) => {
          if (response.ok) await cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })(),
  );
});
