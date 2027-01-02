/* LuminaCut — integridade local (auditoria Conselho, 02/01/2027).
   Autosave v2 com slots (atual/anterior/por aba), recuperação que restaura
   clipes+legendas de verdade, quota visível, importação validada,
   concorrência entre abas e atualização do service worker só com aceite.
   Tudo neste aparelho; nada sai daqui. */
(function () {
  'use strict';
  if (window.__lcIntegridade) return; window.__lcIntegridade = true;
  var $ = function (id) { return document.getElementById(id); };
  var toast = function (m) { if (window.showToast) window.showToast(m); };
  var tabId = sessionStorage.getItem('lc-tab-id');
  if (!tabId) { tabId = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); try { sessionStorage.setItem('lc-tab-id', tabId); } catch (e) {} }
  var PROJECT_MAX = 5 * 1024 * 1024;

  /* ---------- aviso único, sem empilhar ---------- */
  var bannerEl = null;
  function banner(texto, acoes) {
    if (bannerEl) bannerEl.remove();
    var d = document.createElement('div');
    d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:420;background:#111827;color:#fff;border:1px solid #374151;border-radius:16px;padding:14px;font:600 14px system-ui;display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 18px 50px rgba(0,0,0,.5)';
    var s = document.createElement('span'); s.style.cssText = 'flex:1;min-width:190px;line-height:1.45'; s.textContent = texto; d.appendChild(s);
    (acoes || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = a[0];
      b.style.cssText = 'background:#facc15;color:#111;border:0;border-radius:999px;padding:10px 16px;font-weight:800;min-height:44px;cursor:pointer';
      b.onclick = function () { d.remove(); bannerEl = null; a[1](); }; d.appendChild(b);
    });
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Fechar'; x.setAttribute('aria-label', 'Fechar aviso');
    x.style.cssText = 'background:transparent;color:#fff;border:1px solid #4b5563;border-radius:999px;padding:10px 14px;min-height:44px;cursor:pointer';
    x.onclick = function () { d.remove(); bannerEl = null; }; d.appendChild(x);
    document.body.appendChild(d); bannerEl = d;
    return d;
  }

  /* ---------- quota: nunca falhar em silêncio ---------- */
  var quotaAvisado = 0;
  function fmtMB(n) { return (n / 1048576).toFixed(n >= 104857600 ? 0 : 1).replace('.', ',') + ' MB'; }
  function quotaCheck(motivo) {
    if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
    return navigator.storage.estimate().then(function (e) {
      var uso = e.usage || 0, cota = e.quota || 0, pct = cota ? uso / cota : 0;
      var el = $('lc-persist-status');
      if (el && cota) {
        var base = el.textContent.replace(/ Uso:.*$/, '');
        el.textContent = base + ' Uso: ' + fmtMB(uso) + ' de ' + fmtMB(cota) + ' (' + Math.round(pct * 100) + '%).';
      }
      if (pct >= 0.95 && Date.now() - quotaAvisado > 60000) {
        quotaAvisado = Date.now();
        banner('Espaço quase cheio neste aparelho (' + Math.round(pct * 100) + '%). Baixe o projeto (.lcut.json) ou apague projetos antigos para não perder a edição.', [
          ['Baixar projeto', function () { if (window.LuminaProjects) LuminaProjects.download({ name: ($('active-project-name') || {}).textContent || 'Projeto' }); }]
        ]);
      } else if (pct >= 0.8 && motivo === 'importacao') {
        toast('Espaço em ' + Math.round(pct * 100) + '% neste aparelho — considere baixar o projeto como reserva');
      }
      return { uso: uso, cota: cota, pct: pct };
    }).catch(function () { return null; });
  }
  /* localStorage cheio avisa na hora (antes era catch mudo em todo o app) */
  try {
    var origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      try { return origSet.call(this, k, v); }
      catch (err) {
        if (Date.now() - quotaAvisado > 30000) {
          quotaAvisado = Date.now();
          banner('Não coube salvar neste aparelho (espaço cheio). Baixe o projeto (.lcut.json) agora para não perder a edição.', [
            ['Baixar projeto', function () { if (window.LuminaProjects) LuminaProjects.download({ name: ($('active-project-name') || {}).textContent || 'Projeto' }); }]
          ]);
        }
        throw err;
      }
    };
  } catch (e) {}

  /* ---------- IndexedDB com transação completa (não só request) ---------- */
  function idbOpen(nome, store) {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(nome, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.onblocked = function () { rej(new Error('IndexedDB bloqueado por outra aba')); };
    });
  }
  function idbTx(nome, store, mode, fn) {
    return idbOpen(nome, store).then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(store, mode), out;
        tx.oncomplete = function () { db.close(); res(out); };
        tx.onerror = function () { db.close(); rej(tx.error); };
        tx.onabort = function () { db.close(); rej(tx.error || new Error('transação abortada')); };
        try { out = fn(tx.objectStore(store)); } catch (e) { try { tx.abort(); } catch (_) {} rej(e); }
      });
    });
  }
  function idbGet(nome, store, key) {
    return idbTx(nome, store, 'readonly', function (st) {
      return new Promise(function (res) { var q = st.get(key); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; });
    }).then(function (p) { return p; }).catch(function () { return null; });
  }

  /* ---------- autosave v2: nunca sobrescreve rascunho bom com vazio ---------- */
  var ultimoHash = '', salvando = false, pendente = false, rev = 0;
  function snapshot() {
    var s = null;
    try { s = window.LuminaConsenso && LuminaConsenso.snap ? LuminaConsenso.snap() : null; } catch (e) {}
    if (!s) s = { clips: [], segs: [], caption: null };
    s.at = Date.now(); s.tab = tabId; s.rev = ++rev;
    s.nome = ($('active-project-name') || {}).textContent || '';
    try { s.elementos = window.LuminaElements ? JSON.parse(JSON.stringify(LuminaElements.stores)) : null; } catch (e) { s.elementos = null; }
    return s;
  }
  function significativo(s) {
    return !!s && ((s.clips && s.clips.length) || (s.segs && s.segs.length) ||
      (s.caption && s.caption.text) || (s.elementos && s.elementos.video && s.elementos.video.els && s.elementos.video.els.length));
  }
  function hashDe(s) {
    try { return JSON.stringify([s.clips, s.segs, s.caption, s.trim, s.aspect, s.nome, s.elementos]); } catch (e) { return ''; }
  }
  function gravar(s) {
    var h = hashDe(s);
    if (h === ultimoHash) return Promise.resolve(false);
    var escrever = function () {
      return idbGet('luminacut-autosave-v2', 'kv', 'draft').then(function (atual) {
        return idbTx('luminacut-autosave-v2', 'kv', 'readwrite', function (st) {
          if (atual && significativo(atual)) st.put(atual, 'draft-anterior');
          st.put(s, 'draft');
          st.put(s, 'draft-' + tabId);
        });
      });
    };
    var p = (navigator.locks && navigator.locks.request)
      ? navigator.locks.request('luminacut-autosave', { mode: 'exclusive' }, escrever)
      : escrever();
    return p.then(function () { ultimoHash = h; return true; })
      .catch(function (err) {
        /* falha não marca como salvo: próxima rodada tenta de novo */
        if (/quota/i.test(String(err && err.name || err))) quotaCheck('autosave');
        return false;
      });
  }
  function autosaveV2() {
    var s = snapshot();
    if (!significativo(s)) return Promise.resolve(false); /* vazio nunca apaga rascunho */
    if (salvando) { pendente = true; return Promise.resolve(false); }
    salvando = true;
    return gravar(s).then(function (ok) {
      salvando = false;
      if (pendente) { pendente = false; return autosaveV2(); }
      return ok;
    });
  }
  var saveT = null;
  function queue() { clearTimeout(saveT); saveT = setTimeout(autosaveV2, 800); }
  document.addEventListener('click', queue, true);
  document.addEventListener('input', queue, true);
  document.addEventListener('change', queue, true);
  setInterval(autosaveV2, 15000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) autosaveV2(); });
  window.addEventListener('pagehide', function () { autosaveV2(); });

  /* ---------- recuperação: restaura clipes (mídia do IndexedDB) + legendas ---------- */
  function restaurar(s) {
    var jobs = (s.clips || []).map(function (c) {
      return idbGet('luminacut', 'media', c.id).then(function (blob) {
        return blob ? Object.assign({}, c, { url: URL.createObjectURL(blob) })
          : Object.assign({}, c, { url: '', mediaFaltando: true });
      });
    });
    return Promise.all(jobs).then(function (clips) {
      var ok = clips.filter(function (c) { return c && c.url; });
      if (window.LuminaPro) {
        var cl = LuminaPro.clips, sg = LuminaPro.segs;
        cl.length = 0; clips.forEach(function (c) { cl.push(c); }); /* faltante fica registrado */
        sg.length = 0; (s.segs || []).forEach(function (x) { sg.push(x); });
        if (ok.length) LuminaPro.loadClip(clips.indexOf(ok[0]));
        LuminaPro.persist();
      }
      if (s.caption && window.LuminaPlus) { try { LuminaPlus.applyState({ caption: s.caption, aspect: s.aspect }); } catch (e) {} }
      if (s.elementos && window.LuminaElements) {
        try {
          ['video', 'photo'].forEach(function (k) {
            if (s.elementos[k] && LuminaElements.stores[k]) LuminaElements.stores[k].els = s.elementos[k].els || [];
          });
          LuminaElements.render('video');
        } catch (e) {}
      }
      if (s.nome && $('active-project-name')) $('active-project-name').textContent = s.nome;
      if (window.renderTimelineSelectables) renderTimelineSelectables(true);
      ultimoHash = hashDe(snapshot());
      toast(ok.length === (s.clips || []).length
        ? 'Rascunho restaurado com mídia e legendas'
        : 'Rascunho restaurado: ' + ok.length + ' de ' + (s.clips || []).length + ' clipes tinham mídia neste aparelho; legendas voltaram');
    });
  }
  function oferecerRecuperacao() {
    return Promise.all([
      idbGet('luminacut-autosave-v2', 'kv', 'draft'),
      idbGet('luminacut-autosave-v2', 'kv', 'draft-anterior'),
      idbGet('luminacut-autosave', 'kv', 'draft') /* rascunho da versão anterior migra */
    ]).then(function (r) {
      var candidatos = r.filter(significativo).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      var s = candidatos[0] || null;
      if (!s) return;
      var dispensado = null;
      try { dispensado = localStorage.getItem('lc-draft-dispensado'); } catch (e) {}
      if (dispensado && String(s.at) === dispensado) return;
      /* se a tela já está com esse conteúdo, não oferece */
      if (hashDe(snapshot()) === hashDe(s)) { ultimoHash = hashDe(s); return; }
      var quando = new Date(s.at).toLocaleString('pt-BR');
      banner('Rascunho guardado de ' + quando + ' (' + (s.clips || []).length + ' clipe(s), ' + (s.segs || []).length + ' legenda(s)). Restaurar?', [
        ['Restaurar rascunho', function () { restaurar(s); }],
        ['Descartar', function () {
          try { localStorage.setItem('lc-draft-dispensado', String(s.at)); } catch (e) {}
          idbTx('luminacut-autosave-v2', 'kv', 'readwrite', function (st) { st.delete('draft'); st.delete('draft-anterior'); }).catch(function () {});
          idbTx('luminacut-autosave', 'kv', 'readwrite', function (st) { st.delete('draft'); }).catch(function () {});
        }]
      ]);
    }).catch(function () {});
  }

  /* ---------- concorrência entre abas ---------- */
  var bc = null;
  try { bc = new BroadcastChannel('luminacut-integridade'); } catch (e) {}
  var outrasAbas = {};
  function anunciar() {
    if (!bc) return;
    var editando = $('view-editor') && !$('view-editor').classList.contains('hidden');
    bc.postMessage({ tipo: 'presenca', tab: tabId, nome: ($('active-project-name') || {}).textContent || '', editando: !!editando, at: Date.now() });
  }
  if (bc) {
    bc.onmessage = function (e) {
      var d = e.data || {};
      if (d.tipo !== 'presenca' || d.tab === tabId) return;
      outrasAbas[d.tab] = d;
      var meuNome = ($('active-project-name') || {}).textContent || '';
      var euEditando = $('view-editor') && !$('view-editor').classList.contains('hidden');
      if (d.editando && euEditando && d.nome && d.nome === meuNome) {
        banner('O mesmo projeto está aberto em outra aba. Para não perder nada, edite em uma aba só — cada aba guarda o próprio rascunho, mas a lista de projetos é compartilhada.');
      }
    };
    setInterval(anunciar, 5000);
    document.addEventListener('visibilitychange', anunciar);
  }
  window.addEventListener('storage', function (e) {
    if (e.key === 'luminacut-projects' && e.newValue !== e.oldValue) {
      banner('A lista de projetos mudou em outra aba. Recarregue esta aba antes de continuar editando para não sobrescrever.', [
        ['Recarregar agora', function () { autosaveV2().then(function () { location.reload(); }); }]
      ]);
    }
  });

  /* ---------- importação .lcut.json validada ---------- */
  function limpar(obj, profundidade) {
    if (profundidade > 12 || obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.slice(0, 2000).map(function (x) { return limpar(x, profundidade + 1); });
    var out = {};
    Object.keys(obj).slice(0, 300).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      out[k] = limpar(obj[k], profundidade + 1);
    });
    return out;
  }
  function validarProjeto(st) {
    if (!st || typeof st !== 'object' || Array.isArray(st)) return 'Arquivo sem edição reconhecível do LuminaCut';
    if (!st.caption && !st.segs && !st.clips && !st.elements) return 'Arquivo sem edição reconhecível do LuminaCut';
    if (st.segs && !Array.isArray(st.segs)) return 'Legendas do arquivo estão quebradas';
    if (st.clips && !Array.isArray(st.clips)) return 'Clipes do arquivo estão quebrados';
    if ((st.segs || []).length > 5000 || (st.clips || []).length > 500) return 'Projeto grande demais para importar com segurança';
    if (st.caption && (typeof st.caption !== 'object' || Array.isArray(st.caption))) return 'Legenda do arquivo está quebrada';
    if (st.audioAdv && (typeof st.audioAdv !== 'object' || Array.isArray(st.audioAdv))) return 'Áudio do arquivo está quebrado';
    var segRuim = (st.segs || []).some(function (x) { return !x || typeof x !== 'object' || !isFinite(+x.start) || !isFinite(+x.end) || typeof x.text !== 'string'; });
    if (segRuim) return 'Segmentos de legenda do arquivo estão quebrados';
    var clipRuim = (st.clips || []).some(function (x) { return !x || typeof x !== 'object' || !isFinite(+x.start) || !isFinite(+x.end); });
    if (clipRuim) return 'Clipes do arquivo estão quebrados';
    return null;
  }
  function envolverImportador() {
    if (!window.LuminaProjects || !LuminaProjects.importFile || LuminaProjects.__lcGuard) return;
    var orig = LuminaProjects.importFile;
    LuminaProjects.importFile = function (file) {
      if (!file) return;
      if (file.size > PROJECT_MAX) { toast('Projeto grande demais (' + fmtMB(file.size) + '). Arquivo .lcut.json válido tem no máximo 5 MB — a mídia não vai embutida'); return; }
      if (!/\.lcut\.json$/i.test(file.name || '') && file.type !== 'application/json') { toast('Isso não é um projeto .lcut.json'); return; }
      file.text().then(function (t) {
        var st; try { st = JSON.parse(t); } catch (e) { toast('Arquivo inválido: não é um projeto LuminaCut (.lcut.json)'); return; }
        st = limpar(st, 0);
        var erro = validarProjeto(st);
        if (erro) { toast(erro); return; }
        st.name = String(st.name || file.name.replace(/\.lcut\.json$/i, '') || 'Projeto importado')
          .replace(/[<>"'`\\/\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Projeto importado';
        /* guarda o que está aberto antes de aplicar o importado por cima */
        autosaveV2().then(function () {
          var blob = new Blob([JSON.stringify(st)], { type: 'application/json' });
          orig(new File([blob], st.name + '.lcut.json', { type: 'application/json' }));
          /* timeline/elementos do arquivo entram de verdade (mídia faltante marcada) */
          setTimeout(function () {
            restaurar({ clips: st.clips || [], segs: st.segs || [], caption: st.caption || null,
              aspect: st.aspect, elementos: st.elements || null, nome: st.name, at: Date.now() });
            window.__lcProjetoRecebido = { nome: st.name, ate: Date.now() + 30000 };
          }, 250);
          quotaCheck('importacao');
        });
      }).catch(function () { toast('Não consegui ler o arquivo do projeto'); });
    };
    LuminaProjects.__lcGuard = true;
  }

  /* ---------- prévia de espaço ao importar mídia ---------- */
  var fiAssoc = $('file-input');
  if (fiAssoc) fiAssoc.addEventListener('change', function () {
    var rec = window.__lcProjetoRecebido;
    if (!rec || Date.now() > rec.ate) return;
    setTimeout(function () {
      try {
        if (typeof projects !== 'undefined' && Array.isArray(projects)) {
          var dup = projects.findIndex(function (x) { return x.name !== rec.nome && !x.state && !x.id; });
          if (dup >= 0) projects.splice(dup, 1);
          if (typeof saveLocal === 'function') saveLocal();
          if (typeof renderProjects === 'function') renderProjects();
        }
      } catch (e) {}
      if ($('active-project-name')) $('active-project-name').textContent = rec.nome;
      window.__lcProjetoRecebido = null;
    }, 900);
  });
  ['file-input', 'photo-input', 'audio-input'].forEach(function (id) {
    var input = $(id); if (!input) return;
    input.addEventListener('change', function () {
      var f = input.files && input.files[0]; if (!f) return;
      quotaCheck('importacao').then(function (q) {
        if (q && q.cota && f.size > (q.cota - q.uso) * 0.9) {
          banner('Este arquivo (' + fmtMB(f.size) + ') pode não caber no espaço livre deste aparelho (' + fmtMB(Math.max(0, q.cota - q.uso)) + '). Se a mídia não guardar, baixe o projeto e libere espaço.');
        }
      });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    }, true);
  });

  /* ---------- atualização do service worker só com aceite ---------- */
  function vigiarSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      function oferecer(worker) {
        if (!worker || !navigator.serviceWorker.controller) return;
        banner('Nova versão do LuminaCut pronta. Seu rascunho é guardado antes de atualizar.', [
          ['Atualizar agora', function () {
            autosaveV2().then(function () {
              try { sessionStorage.setItem('lc-sw-atualizando', '1'); } catch (e) {}
              worker.postMessage({ tipo: 'SKIP_WAITING' });
            });
          }]
        ]);
      }
      if (reg.waiting) oferecer(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var novo = reg.installing;
        if (!novo) return;
        novo.addEventListener('statechange', function () {
          if (novo.state === 'installed') oferecer(novo);
        });
      });
      setInterval(function () { reg.update().catch(function () {}); }, 30 * 60 * 1000);
    }).catch(function () {});
    var recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      var aceitou = false;
      try { aceitou = sessionStorage.getItem('lc-sw-atualizando') === '1'; sessionStorage.removeItem('lc-sw-atualizando'); } catch (e) {}
      if (aceitou && !recarregou) { recarregou = true; location.reload(); }
    });
  }

  function iniciar() {
    envolverImportador();
    quotaCheck('abertura');
    vigiarSW();
    anunciar();
    /* espera a tela montar para não oferecer rascunho por cima de importação;
       o aviso antigo de recuperação sai: o v2 é a autoridade */
    [400, 1200, 2000].forEach(function (t) {
      setTimeout(function () { var velho = $('lc-recover'); if (velho) velho.remove(); }, t);
    });
    setTimeout(oferecerRecuperacao, 1600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  window.LuminaIntegridade = {
    autosave: autosaveV2, snapshot: snapshot, restaurar: restaurar,
    quota: quotaCheck, validarProjeto: validarProjeto, tabId: tabId
  };
})();
