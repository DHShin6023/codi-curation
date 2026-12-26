// 연결이 끊겨도 옷장이 열리게 한다. 연결되어 있으면 항상 최신 파일을 먼저 받는다.
const CACHE = 'codi-curation-1';
const FILES = ['./', 'index.html', 'privacy.html', 'css/style.css', 'js/body.js', 'js/items.js', 'js/draw.js', 'js/views.js', 'js/engine.js', 'js/share.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard';

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))))); });
// 같은 주소(github.io)의 다른 앱 저장소는 건드리지 않는다
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('codi-curation-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url); if (r.method !== 'GET') return;
  const keep = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); } return res; };
  const saved = () => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: url.origin === location.origin }));
  if (r.url.startsWith(FONT)) e.respondWith(saved().then(hit => hit || fetch(r).then(keep)));
  else if (url.origin === location.origin) e.respondWith(fetch(r, { cache: 'no-cache' }).then(keep).catch(() => saved().then(hit => hit || Response.error())));
});
