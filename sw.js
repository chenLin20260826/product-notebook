/* =====================================================
 * 产品记录工作台 — Service Worker
 * 作用：缓存应用外壳，实现离线可用与快速启动。
 * 数据本身存在 IndexedDB（浏览器本地），不依赖网络。
 * ===================================================== */
const CACHE_NAME = 'product-notebook-v3.4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

// 安装：预缓存应用外壳
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// 激活：清理旧缓存
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// 请求：网络优先（部署更新后立即生效），离线时回退缓存
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 仅处理同源 GET 请求（不拦截图片上传数据、跨域资源）
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        // 只缓存成功的同源响应
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        // 离线：回退缓存
        caches.match(e.request).then((cached) => cached || Promise.reject('offline-no-cache'))
      )
  );
});
