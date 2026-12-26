// QDA Studio service worker: oflayn işləmək üçün tətbiq və CDN kitabxanalarını keşləyir
const CACHE = 'qda-studio-v61';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon.svg','./app1.js','./app2.js','./app3.js','./app4.js','./app5.js','./app6.js','./fixes.js','./features.js','./video.js','./extras.js',
  './learn.js', './mode.js', './formats.js', './speak.js', './offline.js', './backup.js'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Tərcümə API-si həmişə şəbəkədən
  if (url.hostname.includes('mymemory.translated.net')) return;

  const sameOrigin = url.origin === self.location.origin;
  const isCdn = CDN_HOSTS.includes(url.hostname);
  if (!sameOrigin && !isCdn) return;

  if (sameOrigin) {
    // Proqram faylları: həmişə əvvəl şəbəkə (yeni versiya dərhal gəlsin), internet yoxdursa keş
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
    return;
  }

  // CDN kitabxanaları: əvvəl keş, sonra şəbəkə
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }))
  );
});
