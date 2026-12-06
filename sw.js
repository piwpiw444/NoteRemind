const C = 'noteremind-v5';
const ASSETS = ['./', 'index.html', 'style.css', 'script.js', 'features.js', 'docs.js', 'stickers.js', 'personalize.js', 'extras.js', 'themes.css', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(
    caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));

// Jaringan dulu (selalu versi terbaru), cache sebagai cadangan saat offline
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    e.respondWith(fetch(e.request).then(r => {
        if (new URL(e.request.url).origin === location.origin) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
        return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

self.addEventListener('notificationclick', e => {
    e.notification.close();
    e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : clients.openWindow('./')));
});

// Siap menerima Web Push dari server (opsional, untuk pengingat saat aplikasi ditutup)
self.addEventListener('push', e => {
    let d = {};
    try { d = e.data.json(); } catch (err) { /* kosong */ }
    e.waitUntil(self.registration.showNotification(d.title || 'NoteRemind', { body: d.body || '', icon: 'icons/icon-192.png', tag: d.tag, vibrate: [200, 100, 200] }));
});
