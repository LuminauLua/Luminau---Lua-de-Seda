/* Luminau — service worker: jogo sempre atualizado quando há internet, e funciona offline com a última cópia. */
const CACHE = 'luminau-v89';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(u)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const net = (r, ms) => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('timeout')), ms);
  fetch(r).then(x => { clearTimeout(t); ok(x); }, er => { clearTimeout(t); no(er); });
});
const keep = (r, res) => { if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(net(r, 4000).then(res => keep(r, res)).catch(() =>
      caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./')).then(m => m || caches.match('index.html'))
        .then(m => m || new Response('Sem conexão. Abra o Luminau com internet uma vez para jogar offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
    return;
  }
  e.respondWith(caches.match(r).then(m => {
    const f = fetch(r).then(res => keep(r, res)).catch(() => m);
    return m || f;
  }));
});
