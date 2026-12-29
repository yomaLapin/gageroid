'use strict';
const CACHE_PREFIX = 'gageroid-cache-';
const CACHE_NAME = CACHE_PREFIX + 'v2-202612002';
const ROOT = new URL('./', self.location.href);
const CORE = ['index.html', 'manifest.webmanifest'];
const OPTIONAL = ['icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
const url = path => new URL(path, ROOT).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 업데이트된 프로그램을 HTTP 캐시가 아닌 네트워크에서 확보한다.
    await cache.addAll(CORE.map(path => new Request(url(path), {cache:'reload'})));
    await Promise.allSettled(OPTIONAL.map(path => cache.add(new Request(url(path), {cache:'reload'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request, requested = new URL(request.url);
  if (request.method !== 'GET' || requested.origin !== ROOT.origin || !requested.pathname.startsWith(ROOT.pathname)) return;
  // 앱의 화면은 설치 시 저장한 동일 버전 index.html을 사용하여 코드 불일치를 방지한다.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match(url('index.html')) || await fetch(request);
    })());
    return;
  }
  const allowed = [...CORE,...OPTIONAL].map(url);
  if (!allowed.includes(requested.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(request) || await fetch(request);
  })());
});
