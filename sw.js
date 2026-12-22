// Keeps the game on the device, so that it opens at once and plays offline.
//
// The page itself is always asked for first: with a connection, everyone has
// the newest version. The files it loads have a hash of their contents in the
// address (?v=, written by tools/build-shell.mjs), so a kept copy is always
// the right one. When a page has everything it needs, it sends the list of its
// files (keepOffline() in js/app.js). Once all of them are here, that version
// is the one that opens offline, and what only the last one used is dropped.
//
// To take the worker out of use, publish a sw.js that deletes the cache and
// calls registration.unregister().

const CACHE = 'geolinn';
const PAGE = new URL('./', self.location).href;
const PATIENCE = 4000; // how long the page may take before the kept one is used, in ms

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !font) return; // answer counts, Wikipedia
  if (request.mode === 'navigate') {
    if (url.pathname === new URL(PAGE).pathname || url.pathname.endsWith('/index.html')) ev.respondWith(openPage(ev));
  } else if (font || url.searchParams.has('v')) ev.respondWith(fromHere(ev));
  else ev.respondWith(newest(request));
});

async function openPage(ev) {
  // Checked with the server: the browser's own copy may be ten minutes old, and name files that are gone.
  const network = fetch(ev.request.url, { cache: 'no-cache' });
  network.catch(() => {}); // handled below, or no longer waited for
  const kept = await (await caches.open(CACHE)).match(PAGE, { ignoreVary: true });
  if (!kept) return network;
  try {
    const res = await Promise.race([network, new Promise((go) => setTimeout(go, PATIENCE))]);
    return res?.ok ? res : kept;
  } catch {
    return kept;
  }
}

/** A file whose address says which version it is: the kept copy, else fetched and kept. */
async function fromHere(ev) {
  const cache = await caches.open(CACHE);
  const { url } = ev.request;
  const kept = await cache.match(url, { ignoreVary: true });
  if (kept) return kept;
  const res = await fetch(ev.request);
  if (res.ok) ev.waitUntil(keep(cache, url, res.clone()).catch(() => {}));
  return res;
}

/** Anything else on the site: the newest, or the kept copy without a connection. */
async function newest(request) {
  try {
    return await fetch(request);
  } catch (err) {
    const kept = await (await caches.open(CACHE)).match(request.url, { ignoreVary: true });
    if (kept) return kept;
    throw err;
  }
}

/** Keep a file, unless its contents aren't the ones its address names (a page and a file from two versions). */
async function keep(cache, url, res) {
  const { searchParams } = new URL(url);
  const version = searchParams.get('v');
  if (version && !searchParams.has('part')) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));
    const hash = btoa(String.fromCharCode(...digest.slice(0, 6))).replace(/\+/g, '-').replace(/\//g, '_');
    if (hash !== version) return false;
  }
  await cache.put(url, res);
  return true;
}

self.addEventListener('message', (ev) => {
  const { files, build } = ev.data || {};
  if (!files) return;
  ev.waitUntil(keepAll(files, build).catch(() => false).then((kept) => ev.source?.postMessage({ kept, build })));
});

/** Keep a whole version. Resolves to whether every file is here. */
async function keepAll(files, build) {
  const cache = await caches.open(CACHE);
  const have = new Set((await cache.keys()).map((r) => r.url));
  for (const url of files) {
    if (have.has(url)) continue;
    const res = await fetch(url, { credentials: 'omit' });
    if (!res.ok || !(await keep(cache, url, res))) return false; // the next visit tries again
  }
  const page = await fetch(PAGE, { cache: 'no-cache' });
  if (!page.ok || !(await page.clone().text()).includes(`name="build" content="${build}"`)) return false;
  await cache.put(PAGE, page);
  // Kept one by one as they are met: this version's small places and flags, and the fonts.
  const versions = new Set(files.map((f) => new URL(f).searchParams.get('v')));
  const wanted = new Set([PAGE, ...files]);
  for (const { url } of await cache.keys()) {
    const { searchParams, hostname } = new URL(url);
    const met = hostname === 'fonts.gstatic.com' || (searchParams.has('part') && versions.has(searchParams.get('v')));
    if (!wanted.has(url) && !met) await cache.delete(url);
  }
  return true;
}
