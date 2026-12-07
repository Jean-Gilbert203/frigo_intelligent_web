// Service worker minimal : il rend l'application installable, sans rien mettre en cache.
// L'application a toujours besoin du serveur, et un cache montrerait de vieilles données.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evenement) => evenement.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});