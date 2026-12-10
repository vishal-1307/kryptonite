/* Kryptonite service worker: makes the app work with no internet after one visit.
 *  - App shell (HTML, CSS, JS modules, icons, fonts, code samples) is precached under a versioned cache name.
 *  - HTML: network-first (so a new deploy shows up), falling back to the cached copy offline or on a slow network.
 *  - Everything else precached: cache-first. The version changes whenever any file changes, so a new deploy gets a new cache.
 *  - Pyodide (Python) and the Clang toolchain (C++, from jsDelivr) are NOT precached; they are cached the first time a
 *    user runs code (cache-first, runtime cache), so later runs work offline.
 * The block below is generated: run `node scripts/build-sw.mjs` after changing app files. */
// BEGIN GENERATED (node scripts/build-sw.mjs)
const VERSION = 'e4207428a1';
const PRECACHE = [
  "./",
  "assets/apple-touch-icon.png",
  "assets/fonts/ibm-plex-mono-400-latin.woff2",
  "assets/fonts/ibm-plex-mono-600-latin.woff2",
  "assets/fonts/ibm-plex-sans-var-latin.woff2",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/logo-dark.svg",
  "assets/logo-mark.svg",
  "assets/logo-mono.svg",
  "assets/logo.svg",
  "code/aes128/aes128.cpp",
  "code/aes128/aes128.py",
  "code/aes128/aes128_lib.py",
  "code/base64/base64.cpp",
  "code/base64/base64_demo.py",
  "code/caesar/caesar.cpp",
  "code/caesar/caesar.py",
  "code/diffiehellman/diffiehellman.cpp",
  "code/diffiehellman/diffiehellman.py",
  "code/hill/hill.cpp",
  "code/hill/hill.py",
  "code/make-manifest.mjs",
  "code/manifest.json",
  "code/playfair/playfair.cpp",
  "code/playfair/playfair.py",
  "code/railfence/railfence.cpp",
  "code/railfence/railfence.py",
  "code/rsa/rsa.cpp",
  "code/rsa/rsa.py",
  "code/sha256/sha256.cpp",
  "code/sha256/sha256.py",
  "code/sha256/sha256_lib.py",
  "code/verify.mjs",
  "code/vigenere/vigenere.cpp",
  "code/vigenere/vigenere.py",
  "core/app.js",
  "core/clipboard.js",
  "core/code-manifest.js",
  "core/code-runner.js",
  "core/code-tab.js",
  "core/contract.js",
  "core/dom.js",
  "core/examples.js",
  "core/explain.js",
  "core/form.js",
  "core/groups.js",
  "core/highlight.js",
  "core/icons.js",
  "core/lifecycle.js",
  "core/offline.js",
  "core/player.js",
  "core/python-worker.mjs",
  "core/router.js",
  "core/scrollers.js",
  "core/sidebar.js",
  "core/theme-boot.js",
  "favicon.svg",
  "index.html",
  "lib/math.js",
  "lib/text.js",
  "manifest.webmanifest",
  "methods/aes.js",
  "methods/base64.js",
  "methods/caesar.js",
  "methods/diffiehellman.js",
  "methods/hill.js",
  "methods/playfair.js",
  "methods/railfence.js",
  "methods/rsa.js",
  "methods/sha256.js",
  "methods/vigenere.js",
  "registry.js",
  "styles.css",
  "vendor/clang-in-browser/assets/eh.cpp",
  "vendor/clang-in-browser/clang-worker.mjs",
  "vendor/clang-in-browser/wasi-host.mjs",
  "visuals/anim.js",
  "visuals/bits.js",
  "visuals/byteGrid.js",
  "visuals/digest.js",
  "visuals/enhance.js",
  "visuals/flow.js",
  "visuals/grid.js",
  "visuals/hexDump.js",
  "visuals/index.js",
  "visuals/letterStrip.js",
  "visuals/math.js",
  "visuals/matrix.js",
  "visuals/railFence.js",
  "visuals/table.js",
  "visuals/teach.js",
  "visuals/textRows.js",
  "visuals/wheel.js"
];
// END GENERATED

const PREFIX = 'kryptonite-';
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`;
const RUNTIME_CACHE = `${PREFIX}runtime-v1`;
const NAV_TIMEOUT_MS = 4000;

const scopeUrl = (p) => new URL(p, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // cache: 'reload' bypasses the HTTP cache so the precache is always the fresh deploy.
    await Promise.all(PRECACHE.map(async (p) => {
      const res = await fetch(new Request(scopeUrl(p), { cache: 'reload' }));
      if (!res.ok) throw new Error(`precache ${p}: ${res.status}`);
      await cache.put(scopeUrl(p), res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== SHELL_CACHE && key !== RUNTIME_CACHE) await caches.delete(key);
    }
    await self.clients.claim();
    const all = await self.clients.matchAll({ type: 'window' });
    for (const c of all) c.postMessage({ type: 'offline-ready', version: VERSION });
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'status') event.source?.postMessage({ type: 'offline-ready', version: VERSION });
});

const isRuntimeAsset = (url) =>
  (url.origin === self.location.origin && url.pathname.includes('/vendor/pyodide/'))
  || (url.origin === 'https://cdn.jsdelivr.net' && url.pathname.startsWith('/npm/@yowasp/'));

async function networkFirst(request, cacheName, fallbackKey) {
  const cache = await caches.open(cacheName);
  const net = fetch(request).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; });
  const cached = () => cache.match(request).then((r) => r || (fallbackKey ? cache.match(fallbackKey) : undefined));
  try {
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), NAV_TIMEOUT_MS));
    return await Promise.race([net, timeout]);
  } catch {
    net.catch(() => {}); // keep updating the cache in the background if the network is merely slow
    const hit = await cached();
    if (hit) return hit;
    return net;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: false });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.status === 200 && res.type !== 'opaque') cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (isRuntimeAsset(url)) { event.respondWith(cacheFirst(request, RUNTIME_CACHE)); return; }
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    event.respondWith(networkFirst(request, SHELL_CACHE, scopeUrl('./')));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // The Code tab asks with cache: 'no-cache'; ignore that here, the versioned cache is already current.
    const hit = await cache.match(url.href, { ignoreSearch: true });
    if (hit) return hit;
    return fetch(request);
  })());
});
