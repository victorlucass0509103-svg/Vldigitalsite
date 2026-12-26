// Guarda o editor neste aparelho: depois da primeira abertura, ele abre mesmo sem internet.
// Os dados de projeto ficam no armazenamento do próprio navegador (IndexedDB); este arquivo cuida só do site.
const VERSAO = 'editor-iphone-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSAO), guardado = await cache.match(r);
    const rede = fetch(r).then((n) => { if (n.ok && n.type === 'basic') void cache.put(r, n.clone()); return n; }).catch(() => null);
    if (guardado) return guardado; // o que já está no aparelho aparece na hora; a cópia nova entra na próxima abertura
    return (await rede) ?? (await cache.match('./')) ?? Response.error();
  })());
});
