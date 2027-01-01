/* LuminaCut: player vazio com importar no centro + navegação com histórico.
   Voltar (botão do aparelho, gesto, navegador) fecha modal/painel e volta
   de tela em tela; só sai do app estando na tela inicial. */
(function () {
  'use strict';
  if (window.__lcNav) return; window.__lcNav = true;

  /* ---------- Player/foto vazios: ícone de importar no centro ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#empty-preview,#photo-empty{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;cursor:pointer;background:radial-gradient(120% 90% at 50% 38%,#262626 0%,#171717 62%)}',
    '#empty-preview.hidden,#photo-empty.hidden{display:none!important}',
    '.lc-import-ico{width:88px;height:88px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;color:#111;box-shadow:0 10px 30px rgba(0,0,0,.45);transition:transform .15s ease}',
    '#empty-preview:active .lc-import-ico,#photo-empty:active .lc-import-ico{transform:scale(.94)}',
    '.lc-import-ico svg{width:40px;height:40px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '#empty-preview b,#photo-empty b{display:block;font-size:17px;color:#fff;margin:4px 0 0}',
    '#empty-preview p,#photo-empty p{font-size:13px;line-height:1.5;color:#c9c9c9;margin:0;max-width:260px}',
    '#empty-preview button,#photo-empty button{background:#facc15;color:#111;font-weight:800;border:0;border-radius:999px;padding:13px 26px;font-size:14px;min-height:48px;margin-top:6px}',
    '#real-video:not([src]){visibility:hidden}'
  ].join('\n');
  document.head.appendChild(css);

  var ICO = '<span class="lc-import-ico" aria-hidden="true"><svg viewBox="0 0 24 24">' +
    '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span>';

  function decorateEmpty(id, inputId, label) {
    var el = document.getElementById(id);
    if (!el || el.dataset.lcImport) return;
    el.dataset.lcImport = '1';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', label);
    var old = el.querySelector('svg.ic');
    if (old) old.remove();
    el.insertAdjacentHTML('afterbegin', ICO);
    var open = function () { var i = document.getElementById(inputId); if (i) i.click(); };
    el.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') open(); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  }
  decorateEmpty('empty-preview', 'file-input', 'Importar vídeo');
  decorateEmpty('photo-empty', 'photo-input', 'Importar foto');

  /* ---------- Histórico de telas ---------- */
  var applying = false;   /* aplicando popstate: não empilhar de novo */
  var current = 'home';   /* home | pane:<nome> | editor | photo */

  function visible(id) {
    var el = document.getElementById(id);
    return !!el && !el.classList.contains('hidden');
  }
  function screenNow() {
    if (visible('view-editor')) return 'editor';
    if (visible('view-photo')) return 'photo';
    var on = document.querySelector('.section-pane.on');
    return on && on.id !== 'pane-edit' ? 'pane:' + on.id.replace('pane-', '') : 'home';
  }
  function push(screen) {
    if (applying || screen === current) { current = screen; return; }
    current = screen;
    try { history.pushState({ lc: screen }, ''); } catch (e) {}
  }

  var orig = {};
  ['openEditor', 'openPhotoEditor', 'closeEditor', 'closePhotoEditor', 'switchPane'].forEach(function (n) {
    if (typeof window[n] === 'function') orig[n] = window[n];
  });

  if (orig.openEditor) window.openEditor = function () { var r = orig.openEditor.apply(this, arguments); push('editor'); return r; };
  if (orig.openPhotoEditor) window.openPhotoEditor = function () { var r = orig.openPhotoEditor.apply(this, arguments); push('photo'); return r; };
  if (orig.switchPane) window.switchPane = function (pane, btn) {
    var r = orig.switchPane.apply(this, arguments);
    if (!visible('view-editor') && !visible('view-photo')) push(pane === 'edit' ? 'home' : 'pane:' + pane);
    return r;
  };
  /* Seta de voltar dentro do editor: usa o histórico p/ não dessincronizar */
  function closeViaHistory(screen, fn) {
    return function () {
      if (!applying && current === screen && history.state && history.state.lc === screen) { history.back(); return; }
      var r = fn.apply(this, arguments); current = screenNow(); return r;
    };
  }
  if (orig.closeEditor) window.closeEditor = closeViaHistory('editor', orig.closeEditor);
  if (orig.closePhotoEditor) window.closePhotoEditor = closeViaHistory('photo', orig.closePhotoEditor);

  function applyScreen(screen) {
    applying = true;
    try {
      if (screen === 'editor') { if (orig.openEditor) orig.openEditor(); }
      else if (screen === 'photo') { if (orig.openPhotoEditor) orig.openPhotoEditor(); }
      else {
        if (visible('view-editor') && orig.closeEditor) orig.closeEditor();
        if (visible('view-photo') && orig.closePhotoEditor) orig.closePhotoEditor();
        var pane = screen.indexOf('pane:') === 0 ? screen.slice(5) : 'edit';
        var btn = document.querySelector('#bottom-nav button[data-pane="' + pane + '"]') ||
                  document.querySelectorAll('#bottom-nav button')[0];
        if (orig.switchPane) orig.switchPane(pane, btn);
      }
    } finally { applying = false; current = screen; }
  }

  window.addEventListener('popstate', function (e) {
    var screen = (e.state && e.state.lc) || 'home';
    if (screen === current) return;
    applyScreen(screen);
  });
  try { history.replaceState({ lc: 'home' }, ''); } catch (e) {}

  /* ---------- Voltar do aparelho (Android chama isto) ---------- */
  function closeTopLayer() {
    /* modal aberto? */
    var modals = document.querySelectorAll('.modal:not(.hidden),[id$="-modal"]:not(.hidden)');
    for (var i = modals.length - 1; i >= 0; i--) {
      var m = modals[i];
      if (m.offsetParent !== null || getComputedStyle(m).position === 'fixed') {
        if (typeof window.closeModal === 'function' && m.id) { try { window.closeModal(m.id); } catch (e) {} }
        m.classList.add('hidden');
        return true;
      }
    }
    /* painel de ferramenta aberto no editor/foto? */
    var sheet = document.getElementById('tool-sheet');
    if (visible('view-editor') && sheet && !sheet.classList.contains('hidden')) {
      if (typeof window.closeSheet === 'function') window.closeSheet(); else sheet.classList.add('hidden');
      return true;
    }
    return false;
  }

  window.__lcBack = function () {
    if (closeTopLayer()) return true;
    var screen = screenNow();
    if (screen === 'home') return false; /* tela inicial: pode sair */
    if (history.state && history.state.lc === screen) { history.back(); return true; }
    applyScreen('home');
    return true;
  };
})();
