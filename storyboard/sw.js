// ApeChit web app. Network-first so an update arrives when online, cache fallback so a reload still opens offline.
const C = 'apechit-web-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './tokens.css', './sb.css', './sw.js',
  './logic/store.js', './logic/rank.js', './logic/swaptags.js', './logic/whiteboard.js', './logic/progcheck.js',
  './logic/goals.js', './logic/analysis.js', './logic/daymetrics.js', './logic/impact.js', './logic/payoff.js',
  './logic/mapramp.js', './logic/wfatigue.js', './logic/flags14.js', './logic/trim.js', './logic/checkpriority.js',
  './logic/muscledive.js', './logic/freqnotes.js', './logic/templates.js', './logic/progress.js', './logic/progress-view.js',
  './logic/prs.js', './logic/ladder.js', './logic/customex.js', './logic/effort.js', './logic/cxmedia.js',
  './sb.js', './board.js', './fullanalysis.js',
  './assets/logo/icon-orange.png', './assets/mock-ex.js', './assets/musclemap.js', './assets/swaptags.js', './assets/mock-board.js',
  './data/exercises.json', './data/rules.json', './data/targets.json', './data/patterns.json', './data/splits.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
});
