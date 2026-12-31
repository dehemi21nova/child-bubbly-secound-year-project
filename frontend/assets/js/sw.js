// Retirement worker for legacy offline caching. School records must stay online.
const LEGACY_CACHES = [
    'cubby-education-v1.0.0',
    'cubby-static-v1.0.0',
    'cubby-dynamic-v1.0.0'
];
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        await Promise.all(LEGACY_CACHES.map(name => caches.delete(name)));
        await self.registration.unregister();
    })());
});
// Deliberately no fetch or background sync handlers.
