// Muelle 77: guarda la app en el teléfono para que abra rápido y sin señal.
const CACHE = "m77personal-v1";
const FILES = ['./', './index.html', './manifest.webmanifest',
  '/muelle77/img/hero_orilla.jpg', '/muelle77/img/orilla.jpg', '/muelle77/img/m77_mono_trim.png', '/muelle77/img/muelle77_icono_color-fondo-oscuro.png',
  '/muelle77/img/icon-personal-192.png', '/muelle77/img/icon-personal-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// borra solo las copias viejas de esta misma app: las tres apps (clientes, personal, socios) comparten el sitio
const PREFIJO = CACHE.replace(/-v\d+$/, '-v');
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf(PREFIJO) === 0).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

// avisos al celular (socios y clientes): el servidor manda un aviso sin datos; aquí se pide el texto con la
// dirección de este celular y se muestra. Si no hay señal, se muestra un texto general.
const GENERICO = { t: 'Muelle 77', b: 'Tienes un aviso nuevo. Abre la app para verlo.', u: './' };
function textoAviso() {
  return self.registration.pushManager.getSubscription().then(sb => caches.open('m77-cfg').then(c => c.match('./_api')).then(r => r ? r.text() : '').then(api => {
    if (!sb || !api) return GENERICO;
    return fetch(api, { method: 'POST', credentials: 'omit', body: JSON.stringify({ accion: 'avisoTexto', d: { endpoint: sb.endpoint } }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' })
      .then(r => r.json()).then(r => r && r.ok && r.t ? r : GENERICO);
  })).catch(() => GENERICO);
}
self.addEventListener('push', e => {
  e.waitUntil(textoAviso().then(m => self.registration.showNotification(m.t, {
    body: m.b, icon: '/muelle77/img/icon-personal-192.png', badge: '/muelle77/img/icon-personal-192.png', tag: 'm77-' + (String(m.u || '').includes('panel') ? 'panel' : 'cliente'), renotify: true, data: { url: m.u || './' }
  })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) { w.navigate && w.navigate(e.notification.data.url).catch(() => {}); return w.focus(); } }
    return self.clients.openWindow(e.notification.data.url);
  }));
});
