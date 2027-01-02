/* LuminaCut PWA: cache do shell (rede primeiro) + receber compartilhamento.
   Segurança: só GET same-origin 200 entra no cache; POST de compartilhamento
   guarda no máximo 4 arquivos de vídeo/foto/projeto, só neste aparelho, e a
   página apaga depois de abrir. Nada sai do aparelho. */
const CACHE = 'luminacut-v8';
const SHARE_CACHE = 'luminacut-compartilhado';
const SHARE_MAX = 4;
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== SHARE_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function shareOk(f) {
  if (!f || typeof f !== 'object' || !f.size || f.size > 512 * 1024 * 1024) return false;
  const name = String(f.name || '').toLowerCase();
  return /^video\//.test(f.type) || /^image\//.test(f.type) ||
    name.endsWith('.lcut.json') || f.type === 'application/json';
}
async function receiveShare(request) {
  try {
    const form = await request.formData();
    const files = form.getAll('arquivos').filter(shareOk).slice(0, SHARE_MAX);
    const cache = await caches.open(SHARE_CACHE);
    for (const key of await cache.keys()) await cache.delete(key);
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      await cache.put('/compartilhado/' + i, new Response(f, {
        headers: {
          'Content-Type': f.type || 'application/octet-stream',
          'X-Lumina-Nome': encodeURIComponent(f.name || ('arquivo-' + i))
        }
      }));
    }
    return Response.redirect(new URL('/?compartilhado=' + files.length, self.location.origin).href, 303);
  } catch (err) {
    return Response.redirect(new URL('/?compartilhado=erro', self.location.origin).href, 303);
  }
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/compartilhar') {
    e.respondWith(receiveShare(e.request));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && r.type === 'basic') {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }))
  );
});
