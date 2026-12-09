var V = 'cf-v27';
var SHELL = ['./', 'index.html', 'shim.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { /* arquivo ausente não impede a instalação */ }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k !== 'cf-notif'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; /* Google e fontes passam direto */
  /* rede primeiro (versão sempre nova), mas se a internet estiver lenta usa o que está guardado depois de 3,5 s */
  var net = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) { var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); } return r; });
  e.respondWith(new Promise(function (ok, bad) {
    var done = false, t = setTimeout(function () { caches.match(e.request).then(function (m) { if (m && !done) { done = true; ok(m); } }); }, 3500);
    net.then(function (r) { clearTimeout(t); if (!done) { done = true; ok(r); } }).catch(function () { clearTimeout(t); caches.match(e.request).then(function (m) { if (done) return; done = true; m ? ok(m) : bad(new Error('offline')); }); });
  }));
});

/* ---------- lembretes sem servidor ----------
   O app guarda a lista de avisos (com data e hora) no cache 'cf-notif'.
   O Android acorda o service worker de tempos em tempos (periodic sync) e ele mostra o que já venceu. */
function lerJson(c, k) { return c.match(k).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); }
function verificarLembretes() {
  return caches.open('cf-notif').then(function (c) {
    return Promise.all([lerJson(c, 'lembretes'), lerJson(c, 'vistos')]).then(function (r) {
      var list = r[0] || [], vistos = r[1] || {}, now = Date.now(), lim = now - 3 * 864e5;
      var due = list.filter(function (x) { return x.at <= now && x.at > lim && !vistos[x.id]; });
      Object.keys(vistos).forEach(function (k) { if (vistos[k] < lim - 30 * 864e5) delete vistos[k]; });
      var jobs = due.slice(0, 5).map(function (x) {
        vistos[x.id] = now;
        return self.registration.showNotification(x.t, { body: x.b, tag: x.id, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { tab: x.tab || 'inicio' } });
      });
      due.slice(5).forEach(function (x) { vistos[x.id] = now; });
      return Promise.all(jobs).then(function () { return c.put('vistos', new Response(JSON.stringify(vistos))); });
    });
  });
}
self.addEventListener('periodicsync', function (e) { if (e.tag === 'cf-lembretes') e.waitUntil(verificarLembretes()); });
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.t === 'teste') e.waitUntil(self.registration.showNotification('Notificações ativadas', { body: d.b || 'Você vai receber os avisos de contas por aqui.', icon: 'icons/icon-192.png', tag: 'cf-teste' }));
  if (d.t === 'verificar') e.waitUntil(verificarLembretes());
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var tab = (e.notification.data || {}).tab || 'inicio';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) { cs[i].postMessage({ t: 'abrir', tab: tab }); return cs[i].focus(); } }
    return self.clients.openWindow('./?aba=' + tab);
  }));
});
