/* LuminaCut PWA v10: casca pré-guardada, atualização só com aceite da
   página (sem trocar o chão no meio da edição) e receber compartilhamento
   com trava de tipo/tamanho/total e expiração. Nada sai do aparelho. */
const CACHE = 'luminacut-v14';
const SHARE_CACHE = 'luminacut-compartilhado';
const SHARE_MAX = 4;
const SHARE_TTL = 24 * 60 * 60 * 1000;
const LIMITES = { projeto: 5 * 1024 * 1024, imagem: 50 * 1024 * 1024, video: 512 * 1024 * 1024 };
const CASCA = [
  '/', '/index.html', '/manifest.webmanifest', '/icon.svg',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png',
  '/js/lc-memoria.js?v=1', '/js/lc-interface.js?v=4', '/js/lc-texto.js?v=1',
  '/js/lc-export.js?v=4', '/js/lc-nome.js?v=2', '/js/lc-nav.js?v=3',
  '/js/lc-agulha.js?v=1', '/js/lc-share.js?v=1', '/js/lc-limpeza.js?v=2',
  '/js/lc-pwa.js?v=3', '/js/lc-integridade.js?v=2', '/js/lc-estudio-ia.js?v=1', '/js/lc-receitas.js?v=2', '/js/lc-navegacao.js?v=1'
];

self.addEventListener('install', e => {
  /* sem skipWaiting: a página oferece a atualização e guarda o rascunho antes */
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(CASCA.map(u => c.add(u).catch(() => {})))));
});

self.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'SKIP_WAITING') self.skipWaiting();
});

async function limparCompartilhadoVelho() {
  try {
    const cache = await caches.open(SHARE_CACHE);
    for (const key of await cache.keys()) {
      const res = await cache.match(key);
      const at = Number(res && res.headers.get('X-Lumina-Recebido-Em') || 0);
      if (!at || Date.now() - at > SHARE_TTL) await cache.delete(key);
    }
  } catch (err) {}
}

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== SHARE_CACHE && !/whisper|transformers/i.test(k)).map(k => caches.delete(k))))
    .then(limparCompartilhadoVelho)
    .then(() => self.clients.claim()));
});

function tipoShare(f) {
  if (!f || typeof f !== 'object' || !f.size) return null;
  const name = String(f.name || '').toLowerCase();
  if (name.endsWith('.lcut.json')) return f.size <= LIMITES.projeto ? 'projeto' : null;
  if (/^video\//.test(f.type)) return f.size <= LIMITES.video ? 'video' : null;
  if (/^image\//.test(f.type)) return f.size <= LIMITES.imagem ? 'imagem' : null;
  return null; /* JSON genérico não entra: projeto é .lcut.json */
}

async function receiveShare(request) {
  const destino = n => Response.redirect(new URL('/?compartilhado=' + n, self.location.origin).href, 303);
  try {
    const form = await request.formData();
    const recebidos = form.getAll('arquivos');
    const files = recebidos.filter(f => tipoShare(f)).slice(0, SHARE_MAX);
    const recusados = recebidos.length - files.length;
    if (!files.length) return destino('erro');
    const total = files.reduce((s, f) => s + f.size, 0);
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate().catch(() => null);
      if (e && e.quota && total > (e.quota - (e.usage || 0)) * 0.9) return destino('sem-espaco');
    }
    const cache = await caches.open(SHARE_CACHE);
    /* grava em chaves temporárias primeiro: falha não apaga o anterior */
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      await cache.put('/compartilhado-novo/' + i, new Response(f, {
        headers: {
          'Content-Type': f.type || 'application/octet-stream',
          'X-Lumina-Nome': encodeURIComponent(f.name || ('arquivo-' + i)),
          'X-Lumina-Recebido-Em': String(Date.now())
        }
      }));
    }
    for (const key of await cache.keys()) {
      if (!new URL(key.url).pathname.startsWith('/compartilhado-novo/')) await cache.delete(key);
    }
    for (let i = 0; i < files.length; i++) {
      const res = await cache.match('/compartilhado-novo/' + i);
      if (res) await cache.put('/compartilhado/' + i, res.clone());
      await cache.delete('/compartilhado-novo/' + i);
    }
    return destino(files.length + (recusados ? '&recusados=' + recusados : ''));
  } catch (err) {
    try {
      const cache = await caches.open(SHARE_CACHE);
      for (const key of await cache.keys()) {
        if (new URL(key.url).pathname.startsWith('/compartilhado-novo/')) await cache.delete(key);
      }
    } catch (e) {}
    return destino('erro');
  }
}

function cacheavel(url, request) {
  if (url.pathname === '/compartilhar' || url.pathname.startsWith('/compartilhado')) return false;
  /* só a casca e assets versionados; query estranha não envenena o cache */
  if (url.search && !/^\?v=\d+$/.test(url.search)) return false;
  return true;
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/compartilhar') {
    e.respondWith(receiveShare(e.request));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (e.request.mode === 'navigate') {
    /* rede primeiro; offline cai na casca guardada, nunca em página velha com query */
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok && r.type === 'basic' && !url.search) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put('/index.html', copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match('/index.html')));
    return;
  }

  if (!cacheavel(url, e.request)) return;
  const versionado = /^\?v=\d+$/.test(url.search);
  if (versionado) {
    /* asset versionado: cache primeiro (endereço novo = arquivo novo) */
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok && r.type === 'basic') {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return r;
    })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && r.type === 'basic') {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request)));
});
