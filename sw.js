const CACHE = 'astcam-shell-v7';
const SHELL = ['./', './index.html', './css/app.css', './js/main.js', './js/camera.js', './js/burst.js', './js/storage.js', './js/process/decode.js', './js/process/stars.js', './js/process/score.js', './js/process/register.js', './js/process/stack.js', './js/process/background.js', './js/process/stretch.js', './js/process/pipeline.js', './js/process/worker.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('astcam-shell-') && key !== CACHE).map((key) => caches.delete(key))
  )));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
