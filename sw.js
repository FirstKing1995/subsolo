/* Service worker do Subsolo: deixa o jogo abrir sem internet e instalar no celular.
   O número da versão é carimbado por tools/versao.mjs. */
const V = '1.1.0';
const VERSAO = 'subsolo-' + V;
const ARQUIVOS = ['./', './manifest.webmanifest', './icons/icon-192.png',
  ...['css/style.css', 'js/config.js', 'js/api.js', 'js/recompensa.js', 'js/cofre.js', 'js/game.js', 'js/app.js'].map(f => './' + f + '?v=' + V)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('subsolo-') && k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/versao.json')) return;
  // a página vem sempre da rede; a cópia guardada só entra sem internet
  if (req.mode === 'navigate') {
    const raiz = new URL('./', location.href).pathname;
    e.respondWith(fetch(req).catch(() => u.pathname === raiz || u.pathname === raiz + 'index.html' ? caches.match('./') : Response.error()));
    return;
  }
  // os arquivos têm a versão no endereço: se está guardado, é o certo
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
