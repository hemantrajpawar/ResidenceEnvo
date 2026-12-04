// Retire service workers installed by earlier versions of the site.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    caches.delete('offline-hotel-v2'),
    self.registration.unregister(),
  ]));
});
