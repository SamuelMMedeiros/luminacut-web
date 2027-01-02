/* LuminaCut instalável: botão Instalar (aba Eu), armazenamento persistente,
   atalhos do ícone, receber vídeo/foto/projeto compartilhado e abrir
   arquivo .lcut.json tocando nele. Tudo local, nada sai do aparelho. */
(function () {
  'use strict';
  var deferredPrompt = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function toast(msg) { if (window.showToast) window.showToast(msg); }
  function $(id) { return document.getElementById(id); }

  /* ---------- armazenamento persistente ---------- */
  function persistStatus() {
    var el = $('lc-persist-status');
    if (!el || !navigator.storage || !navigator.storage.persisted) return;
    navigator.storage.persisted().then(function (yes) {
      el.textContent = yes
        ? 'Projetos protegidos: o navegador não apaga os dados do LuminaCut por falta de espaço.'
        : 'Projetos salvos neste aparelho. Instalar o app ajuda a proteger contra limpeza automática do navegador.';
    }).catch(function () {});
  }
  function askPersist() {
    if (!navigator.storage || !navigator.storage.persist) return Promise.resolve(false);
    return navigator.storage.persist().then(function (yes) {
      persistStatus();
      return yes;
    }).catch(function () { return false; });
  }

  /* ---------- botão Instalar ---------- */
  function refreshInstallCard() {
    var card = $('lc-install-card');
    if (!card) return;
    if (standalone) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    var hint = $('lc-install-hint');
    var btn = $('lc-install-btn');
    if (deferredPrompt) {
      if (hint) hint.textContent = 'Instale para abrir direto no editor, em tela cheia, e compartilhar vídeo/foto da galeria para cá.';
      if (btn) btn.textContent = 'Instalar o LuminaCut';
    } else if (isIOS) {
      if (hint) hint.textContent = 'No iPhone: toque em Compartilhar no Safari e depois em “Adicionar à Tela de Início”.';
      if (btn) btn.textContent = 'Como instalar';
    } else {
      if (hint) hint.textContent = 'Use o menu do navegador (⋮) e toque em “Instalar app” ou “Adicionar à tela inicial”.';
      if (btn) btn.textContent = 'Como instalar';
    }
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    refreshInstallCard();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    standalone = true;
    refreshInstallCard();
    askPersist();
    toast('LuminaCut instalado — abra pelo ícone na tela inicial');
  });
  document.addEventListener('DOMContentLoaded', function () {
    refreshInstallCard();
    persistStatus();
    var btn = $('lc-install-btn');
    if (btn) btn.addEventListener('click', function () {
      if (!deferredPrompt) {
        toast(isIOS
          ? 'No Safari: Compartilhar → Adicionar à Tela de Início'
          : 'Menu do navegador (⋮) → Instalar app');
        return;
      }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') askPersist();
        deferredPrompt = null;
        refreshInstallCard();
      }).catch(function () {});
    });
    var pbtn = $('lc-persist-btn');
    if (pbtn) pbtn.addEventListener('click', function () {
      askPersist().then(function (yes) {
        toast(yes ? 'Armazenamento protegido neste aparelho'
          : 'O navegador não liberou a proteção agora — instalar o app costuma liberar');
      });
    });
    handleShortcut();
    handleShared();
  });
  if (standalone) askPersist();

  /* ---------- abrir arquivo recebido ---------- */
  function feedInput(inputId, file) {
    var input = $(inputId);
    if (!input || !file) return false;
    try {
      var dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (e) { return false; }
  }
  function openReceivedFile(file) {
    if (!file) return;
    var name = String(file.name || '').toLowerCase();
    if (name.endsWith('.lcut.json') || file.type === 'application/json') {
      if (window.LuminaProjects && window.LuminaProjects.importFile) {
        window.LuminaProjects.importFile(file);
      } else toast('Projeto recebido, mas o importador ainda não carregou — tente de novo');
      return;
    }
    if (/^video\//.test(file.type)) {
      if (!feedInput('file-input', file)) toast('Não consegui abrir o vídeo compartilhado');
      return;
    }
    if (/^image\//.test(file.type)) {
      if (!feedInput('photo-input', file)) toast('Não consegui abrir a foto compartilhada');
      return;
    }
    toast('Arquivo não reconhecido pelo LuminaCut: ' + (file.name || 'sem nome'));
  }

  /* compartilhar da galeria/outro app (share_target via service worker) */
  function handleShared() {
    var params = new URLSearchParams(location.search);
    if (!params.has('compartilhado')) return;
    var n = params.get('compartilhado');
    history.replaceState(null, '', location.pathname);
    if (n === 'sem-espaco') {
      toast('Arquivo grande demais para o espaço livre deste aparelho — libere espaço e compartilhe de novo');
      return;
    }
    if (n === 'erro' || !window.caches) {
      toast('Não consegui receber o arquivo compartilhado (tipo ou tamanho não aceito: vídeo até 512 MB, foto até 50 MB, projeto .lcut.json até 5 MB)');
      return;
    }
    var recusados = Number(params.get('recusados') || 0);
    if (recusados) toast(recusados + ' arquivo(s) recusado(s): tipo ou tamanho não aceito (vídeo até 512 MB, foto até 50 MB, projeto .lcut.json até 5 MB)');
    caches.open('luminacut-compartilhado').then(function (cache) {
      return cache.keys().then(function (keys) {
        /* só chaves finais; temporário órfão de falha nunca é importado */
        keys = keys.filter(function (k) { return /^\/compartilhado\/\d+$/.test(new URL(k.url).pathname); })
          .sort(function (a, b) { return a.url.localeCompare(b.url); });
        if (!keys.length) { toast('Nenhum arquivo compartilhado chegou'); return null; }
        return Promise.all(keys.map(function (k) {
          return cache.match(k).then(function (res) {
            if (!res) return null;
            var name = decodeURIComponent(res.headers.get('X-Lumina-Nome') || 'compartilhado');
            return res.blob().then(function (blob) {
              return { file: new File([blob], name, { type: blob.type }), key: k, cache: cache };
            });
          });
        })).then(function (itens) { return itens.filter(Boolean); });
      });
    }).then(function (itens) {
      var files = (itens || []).map(function (i) { return i.file; });
      if (!files || !files.length) return;
      toast(files.length === 1 ? 'Arquivo recebido: ' + files[0].name
        : files.length + ' arquivos recebidos — abrindo um por vez');
      /* projeto primeiro (aplica a edição), mídia depois; um por vez,
         sem corrida de um import sobrescrever o anterior */
      var ordenados = itens.slice().sort(function (a, b) {
        var pa = /\.lcut\.json$/i.test(a.file.name) ? 0 : 1;
        var pb = /\.lcut\.json$/i.test(b.file.name) ? 0 : 1;
        return pa - pb;
      });
      var fila = Promise.resolve();
      ordenados.forEach(function (item) {
        fila = fila.then(function () {
          openReceivedFile(item.file);
          return new Promise(function (r) { setTimeout(r, 1400); })
            .then(function () { return item.cache.delete(item.key); }); /* apaga só depois de abrir */
        });
      });
      return fila;
    }).catch(function () { toast('Não consegui abrir o arquivo compartilhado'); });
  }

  /* tocar num .lcut.json no gerenciador de arquivos (file_handlers) */
  if ('launchQueue' in window && window.launchQueue.setConsumer) {
    window.launchQueue.setConsumer(function (launchParams) {
      if (!launchParams || !launchParams.files || !launchParams.files.length) return;
      var fila = Promise.resolve();
      launchParams.files.forEach(function (handle) {
        fila = fila.then(function () {
          return handle.getFile().then(openReceivedFile)
            .then(function () { return new Promise(function (r) { setTimeout(r, 1400); }); });
        });
      });
      fila.catch(function () { toast('Não consegui abrir o arquivo do projeto'); });
    });
  }

  /* ---------- atalhos do ícone instalado ---------- */
  function handleShortcut() {
    var params = new URLSearchParams(location.search);
    var atalho = params.get('atalho');
    if (!atalho) return;
    history.replaceState(null, '', location.pathname);
    setTimeout(function () {
      if (atalho === 'novo') {
        var fi = $('file-input');
        toast('Escolha o vídeo para o novo projeto');
        if (fi) fi.click();
      } else if (atalho === 'projetos') {
        var btn = document.querySelector('#bottom-nav button[data-pane="library"]');
        if (btn && window.switchPane) window.switchPane('library', btn);
      } else if (atalho === 'legendas') {
        if (window.openEditorTool) window.openEditorTool('captions');
      }
    }, 350);
  }

  window.LuminaPWA = {
    openReceivedFile: openReceivedFile,
    askPersist: askPersist,
    isStandalone: function () { return standalone; }
  };
})();
