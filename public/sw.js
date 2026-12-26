// Só avisos: não guarda telas nem dados do app.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data.json(); } catch { /* aviso sem corpo */ }
  e.waitUntil(self.registration.showNotification(n.title || 'PYRE', { body: n.body || '', tag: n.tag, renotify: !!n.tag, icon: '/pyre.png', badge: '/pyre.png', data: { url: n.url } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // Só caminho interno: o aviso nunca leva para outro site.
  const path = e.notification.data?.url;
  const url = new URL(typeof path === 'string' && /^\/(?![/\\])/.test(path) ? path : '/avisos', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (all) => {
    const open = all.find((c) => 'focus' in c);
    if (!open) return self.clients.openWindow(url);
    await open.focus();
    open.postMessage({ open: new URL(url).pathname });
  }));
});
