/**
 * F9 — Minimal service worker (ADR 003). Served as /sw.js by src/pages/sw.js.ts, which
 * replaces the CONFIG line below with the build version and the precache list.
 *
 * - Precache, in the background after the first visit: the same essential pages and data
 *   for everyone (urgent help, needs, questionnaire data, search index), plus the hashed
 *   assets they use.
 * - Pages and data: stale-while-revalidate, but a copy older than 24 h is only used when
 *   the network fails (contacts must not be stale when there is a connection).
 * - /_astro/*: cache-first (immutable, hashed names).
 * - A new deploy means a new version: old caches are deleted on activation.
 * - Pages that name a sensitive subject are never added by browsing (only what everyone gets).
 */
// Replaced at build time with the real version, precache list and the codes and slugs of the
// sensitive needs, taken from data/taxonomy.yaml (see src/pages/sw.js.ts).
const CONFIG = { version: 'dev', precache: ['/'], sensitive: ['a4', 'contactos-protecao'] };

/** One cache per deploy, so a new version starts clean. */
const CACHE = `gu-${CONFIG.version}`;
/** Pages and data older than this are only used when the network fails. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** Header added to cached copies with the time they were stored. */
const STAMP = 'x-gu-cached-at';
/** Shown when a page is not cached and there is no connection. */
const OFFLINE_PAGE = '/sem-ligacao';
/** After this, a slow network counts as no network and the cached copy is used. */
const NETWORK_TIMEOUT_MS = 8000;
/** Neutral addresses of records in a sensitive category (/recurso/c-1a2b3c4d). */
const SENSITIVE_RECORD = /^\/(recurso|apoios)\/c-[0-9a-f]{8}$/;
/** Hashed asset URLs (scripts, styles, fonts) inside a page's HTML. */
const ASSET = /\/_astro\/[^"'\s)<>]+/g;
const CHUNK = /["'](\.\/[\w.-]+\.js)["']/g; // imports between bundled modules

/** Copy of a response with the time it was stored (also drops the "redirected" flag). */
async function stamped(response) {
  const headers = new Headers(response.headers);
  headers.set(STAMP, String(Date.now()));
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** True when a cached copy is younger than MAX_AGE_MS. */
function isFresh(response) {
  const at = Number(response.headers.get(STAMP));
  return at > 0 && Date.now() - at < MAX_AGE_MS;
}

/** fetch() that gives up after NETWORK_TIMEOUT_MS. */
async function fetchWithTimeout(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Stores the essential pages and every asset they use, so they work offline. */
async function precache() {
  const cache = await caches.open(CACHE);
  // Assets found in the precached pages.
  const assets = new Set();
  await Promise.allSettled(
    CONFIG.precache.map(async (path) => {
      const response = await fetch(path, { cache: 'no-cache' });
      if (!response.ok) return;
      if ((response.headers.get('content-type') ?? '').includes('text/html')) {
        const html = await response.clone().text();
        for (const [asset] of html.matchAll(ASSET)) assets.add(asset);
      }
      await cache.put(path, await stamped(response));
    }),
  );
  // Fetch each asset once, following the imports between JavaScript chunks.
  const queue = [...assets];
  const seen = new Set(queue);
  while (queue.length) {
    const batch = queue.splice(0);
    await Promise.allSettled(
      batch.map(async (asset) => {
        let response = await cache.match(asset);
        if (!response) {
          response = await fetch(asset);
          if (!response.ok) return;
          await cache.put(asset, response.clone());
        }
        if (!asset.endsWith('.js')) return;
        for (const [, rel] of (await response.text()).matchAll(CHUNK)) {
          const next = new URL(rel, self.location.origin + asset).pathname;
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }),
    );
  }
}

// New version: precache, then take over without waiting for old tabs to close.
self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

// Delete the caches of older versions, then control the open pages.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/**
 * True when an address names a sensitive subject: a sensitive record, or a sensitive need as
 * a path segment (/r/1317/a4, /en/r/1317/a4, /encontrar-ajuda/a4, /ajuda/contactos-protecao)
 * or as a query value (/resultados?c=a4&l=1317, which the server rewrites without the browser
 * seeing a new address).
 */
function isSensitive(url) {
  const named = (value) => CONFIG.sensitive.includes(value);
  return (
    SENSITIVE_RECORD.test(url.pathname) ||
    url.pathname.split('/').some(named) ||
    [...url.searchParams.values()].some(named)
  );
}

/** True when a page may be cached: a precached page (the same for everyone), or one not sensitive. */
function mayStore(url) {
  return CONFIG.precache.includes(url.pathname) || !isSensitive(url);
}

/** Pages and data: a fresh cached copy at once (refreshed behind it), else the network. */
async function pageOrData(event, url) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request);
  // Fetches from the network and keeps a stamped copy when allowed.
  const update = async () => {
    const response = await fetchWithTimeout(event.request);
    if (response.ok && mayStore(url))
      await cache.put(event.request, await stamped(response.clone()));
    return response;
  };
  if (cached && isFresh(cached)) {
    event.waitUntil(update().catch(() => {}));
    return cached;
  }
  try {
    return await update();
  } catch {
    if (cached) return cached;
    if (event.request.mode === 'navigate') {
      const offline = await cache.match(OFFLINE_PAGE);
      if (offline) return offline;
    }
    return Response.error();
  }
}

/** Hashed assets never change: the cached copy first, the network only once. */
async function asset(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request);
  if (cached) return cached;
  const response = await fetch(event.request);
  if (response.ok) await cache.put(event.request, response.clone());
  return response;
}

// Only same-origin GET requests are handled; everything else goes straight to the network.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === '/sw.js') return;
  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(asset(event));
    return;
  }
  const accept = request.headers.get('accept') ?? '';
  if (
    request.mode === 'navigate' ||
    accept.includes('text/html') ||
    url.pathname.startsWith('/d/')
  ) {
    event.respondWith(pageOrData(event, url));
  }
});
