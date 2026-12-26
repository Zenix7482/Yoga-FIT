const prefix='yogafit:'+self.registration.scope+'|',cacheName=prefix+'d0886e8da09d15';
const files=[
  "./",
  "index.html",
  "manifest.webmanifest",
  "style.css",
  "athlete.webp",
  "icon.svg",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "src/app.js",
  "src/catalog.js",
  "src/core.js",
  "src/exchange.js",
  "src/extras.js",
  "src/insights.js",
  "src/nutrition.js",
  "src/profile.js",
  "src/storage.js",
  "src/ui.js",
  "src/workouts.js"
];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(files.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})));
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for(const name of await caches.keys()) if(name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const match = await cache.match(event.request, {ignoreSearch:true});
    return match || fetch(event.request);
  })());
});
