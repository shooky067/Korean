/* 품사 마스터 서비스 워커
 * 파일을 고친 뒤 휴대폰에 반영이 안 되면 아래 CACHE_VERSION 숫자를 올려 주세요. */
var CACHE_VERSION = 'pm-v1.0.1';
var FONT_CSS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
var APP_FILES = [
  './', './index.html', './manifest.webmanifest',
  './data-ko-grammar.js', './data-ko-questions.js', './data-en-grammar.js', './data-en-questions.js', './data-compare.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.svg'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE_VERSION).then(function (c) {
    return c.addAll(APP_FILES).then(function () {
      /* 폰트 CSS는 실패해도 설치를 막지 않음 */
      return fetch(FONT_CSS, { mode: 'cors' }).then(function (r) { if (r.ok) return c.put(FONT_CSS, r); }).catch(function () {});
    });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname === 'cdn.jsdelivr.net') {
    /* 폰트(CSS·woff2): 캐시 우선, 없으면 받아서 저장 */
    e.respondWith(caches.open(CACHE_VERSION).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (r) { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(function () { return new Response('', { status: 504 }); });
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (r) {
      if (r.ok) { var cp = r.clone(); caches.open(CACHE_VERSION).then(function (c) { c.put(req, cp); }); }
      return r;
    }).catch(function () { if (req.mode === 'navigate') return caches.match('./index.html'); });
  }));
});
