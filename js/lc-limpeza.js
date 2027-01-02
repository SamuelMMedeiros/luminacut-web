/* LuminaCut limpeza: apaga título padrão salvo, exclui título, números à
   esquerda + barra de rolagem vertical visível/arrastável da timeline,
   recolher só com setinha (chevron) e tela limpa/player maior. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PADRAO = 'Título da composição';

  /* ---------- 1) migração: título padrão nunca volta ---------- */
  function limparValor(v) {
    if (typeof v === 'string') return v.trim() === PADRAO ? '' : v;
    if (Array.isArray(v)) return v.map(limparValor).filter(function (x) {
      return !(x && typeof x === 'object' && (x.content === '' || x.text === '') && x._padrao);
    });
    if (v && typeof v === 'object') {
      Object.keys(v).forEach(function (k) {
        if ((k === 'title' || k === 'text' || k === 'content') && typeof v[k] === 'string' && v[k].trim() === PADRAO) v[k] = '';
        else v[k] = limparValor(v[k]);
      });
    }
    return v;
  }
  function migrarSalvos() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('luminacut') !== 0) continue;
        var raw = localStorage.getItem(k);
        if (!raw || raw.indexOf(PADRAO) < 0) continue;
        try {
          var obj = JSON.parse(raw);
          localStorage.setItem(k, JSON.stringify(limparValor(obj)));
        } catch (e) {
          localStorage.setItem(k, raw.split(PADRAO).join(''));
        }
      }
    } catch (e) {}
    /* estado vivo */
    try { if (window.caption && caption.text && caption.text.trim() === PADRAO) { caption.text = ''; if (window.applyCaption) applyCaption(); if (window.saveLocal) saveLocal(); } } catch (e) {}
    try { if (window.LuminaGFotos && LuminaGFotos.comp && LuminaGFotos.comp.title.trim() === PADRAO) LuminaGFotos.comp.title = ''; } catch (e) {}
    try {
      var stores = window.LuminaElements && LuminaElements.stores;
      var mudou=false;
      if (stores) Object.keys(stores).forEach(function (s) {
        if (Array.isArray(stores[s])) {
          var antes=stores[s].length;
          stores[s] = stores[s].filter(function (el) {
            return !el || ((el.content || el.text || '').trim() !== PADRAO);
          });
          if(stores[s].length!==antes)mudou=true;
        }
      });
      if (mudou && window.LuminaElements && LuminaElements.render) LuminaElements.render('video');
    } catch (e) {}
    ['gp-comp-title', 'preview-caption'].forEach(function (id) {
      var el = $(id);
      if (el && el.textContent.trim() === PADRAO) { el.textContent = ''; el.style.display = 'none'; }
    });
  }
  migrarSalvos();

  /* ---------- 2) excluir título no painel Composição ---------- */
  function botaoExcluirTitulo() {
    var body = $('tool-panel-body');
    if (!body || $('lc-comp-del')) return;
    var input = body.querySelector('input[placeholder^="Digite o título"]');
    if (!input) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'lc-comp-del'; b.className = 'sheet-chip';
    b.textContent = 'Excluir título';
    b.setAttribute('aria-label', 'Excluir título da composição');
    b.onclick = function () {
      input.value = '';
      if (window.gpComp) gpComp.set('title', '');
      var el = $('gp-comp-title'); if (el) { el.textContent = ''; el.style.display = 'none'; }
      if (window.showToast) showToast('Título excluído');
    };
    input.closest('label') ? input.closest('label').after(b) : body.appendChild(b);
  }

  /* ---------- 3) tela limpa: player maior, menos botões, painéis recolhíveis ---------- */
  var css = document.createElement('style');
  css.id = 'lc-limpeza-css';
  css.textContent = [
    /* some a fileira Adicionar áudio/texto (já está na barra de baixo) */
    '#view-editor .add-row{display:none!important}',
    /* fluxo e topo compactos */
    '#lc-flow{padding:2px 8px!important;gap:2px!important}',
    '#lc-flow button{min-height:36px!important;padding:4px 8px!important;font-size:13px!important}',
    '#view-editor .editor-topbar{padding:4px 10px!important}',
    /* opções: uma fileira só, menor, rolável */
    '#options-strip{padding:3px 8px!important;gap:6px!important}',
    '#options-strip button{min-height:34px!important;padding:4px 10px!important;font-size:13px!important}',
    /* transporte compacto */
    '#view-editor .transport{padding:0 16px!important}',
    '#view-editor .transport .play-btn{width:40px!important;height:40px!important}',
    /* timeline mais baixa = player maior */
    '#view-editor .timeline-scroll{max-height:min(26dvh,180px)!important}',
    '#view-editor .tl-head{padding:0 12px 0 40px!important;font-size:13px}',
    /* painel recolhível e mais baixo */
    '#view-editor .tool-sheet{max-height:30dvh!important}',
    '#view-editor.lc-sheet-min .tool-sheet #tool-panel-body{display:none!important}',
    '#lc-sheet-toggle{width:44px;height:44px;min-width:44px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:#262626;color:#fff;border:1px solid #3a3a3a;cursor:pointer}',
    '#lc-sheet-toggle svg{width:22px;height:22px;transition:transform .18s ease}',
    '#view-editor.lc-sheet-min #lc-sheet-toggle svg{transform:rotate(180deg)}',
    /* barra de rolagem vertical visível da timeline (direita, arrastável) */
    '#lc-tl-vscroll{position:absolute;right:2px;width:20px;z-index:49;display:flex;justify-content:center;touch-action:none;cursor:pointer}',
    '#lc-tl-vscroll .lc-vtrack{position:relative;width:8px;height:100%;border-radius:99px;background:#2b2b2b;border:1px solid #3d3d3d}',
    '#lc-tl-vscroll .lc-vthumb{position:absolute;left:0;width:100%;min-height:36px;border-radius:99px;background:#a3a3a3;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}',
    '#lc-tl-vscroll:active .lc-vthumb,#lc-tl-vscroll:focus-visible .lc-vthumb{background:#facc15}',
    '#lc-tl-vscroll:focus-visible{outline:2px solid #facc15;outline-offset:1px;border-radius:99px}',
    '#view-editor .timeline-scroll{padding-right:24px!important;scrollbar-width:auto!important;scrollbar-color:#737373 #1c1c1c!important}',
    '#view-editor .timeline-scroll::-webkit-scrollbar{width:10px!important;height:10px!important;display:block!important}',
    '#view-editor .timeline-scroll::-webkit-scrollbar-track{background:#1c1c1c;border-radius:99px}',
    '#view-editor .timeline-scroll::-webkit-scrollbar-thumb{background:#737373;border-radius:99px;border:2px solid #1c1c1c}',
    /* barra de ferramentas enxuta */
    '#view-editor .editor-toolbar button{min-height:50px!important}',
    /* números à esquerda da timeline */
    '#lc-tl-gutter{position:absolute;left:0;top:0;bottom:0;width:30px;z-index:48;background:rgba(10,10,10,.92);border-right:1px solid #2a2a2a;overflow:hidden;touch-action:none;cursor:grab}',
    '#lc-tl-gutter:active{cursor:grabbing}',
    '#lc-tl-gutter .lc-num{position:absolute;left:0;width:30px;display:flex;align-items:center;justify-content:center;color:#facc15;font-size:12px;font-weight:900;background:#171717;border-bottom:1px solid #262626;user-select:none;-webkit-user-select:none}',
    '#view-editor .timeline-scroll{padding-left:30px!important;box-sizing:border-box}',
    '#lc-comp-del{margin:6px 0;background:#3f1d1d!important;color:#fecaca!important;border:1px solid #7f1d1d!important}'
  ].join('\n');
  document.head.appendChild(css);

  /* botão recolher painel */
  function togglePainel() {
    var sheet = $('tool-sheet');
    if (!sheet || $('lc-sheet-toggle')) return;
    var h3 = sheet.querySelector('h3');
    if (!h3) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'lc-sheet-toggle';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    b.title = 'Recolher painel';
    b.setAttribute('aria-label', 'Recolher painel da ferramenta');
    b.setAttribute('aria-expanded', 'true');
    b.onclick = function () {
      var ed = $('view-editor');
      ed.classList.toggle('lc-sheet-min');
      var min = ed.classList.contains('lc-sheet-min');
      b.title = min ? 'Mostrar painel' : 'Recolher painel';
      b.setAttribute('aria-label', b.title + ' da ferramenta');
      b.setAttribute('aria-expanded', String(!min));
      if (window.__lcFitLayout) __lcFitLayout();
    };
    h3.appendChild(b);
  }

  /* ---------- 4) números à esquerda = alça de rolagem vertical ---------- */
  var gutter = null, gutterInner = null;
  function montarNumeros() {
    var wrap = $('timeline-wrap'), sc = $('timeline-scroll'), inner = $('timeline-inner');
    if (!wrap || !sc || !inner) return;
    if (!gutter) {
      gutter = document.createElement('div');
      gutter.id = 'lc-tl-gutter';
      gutter.setAttribute('role', 'slider');
      gutter.setAttribute('aria-label', 'Arraste os números para rolar a timeline na vertical');
      gutterInner = document.createElement('div');
      gutterInner.style.cssText = 'position:absolute;left:0;right:0;top:0';
      gutter.appendChild(gutterInner);
      wrap.appendChild(gutter);
      var dragY = null, startTop = 0;
      gutter.addEventListener('pointerdown', function (e) {
        dragY = e.clientY; startTop = sc.scrollTop;
        gutter.setPointerCapture(e.pointerId); e.preventDefault();
      });
      gutter.addEventListener('pointermove', function (e) {
        if (dragY === null) return;
        sc.scrollTop = startTop - (e.clientY - dragY);
      });
      ['pointerup', 'pointercancel'].forEach(function (ev) {
        gutter.addEventListener(ev, function () { dragY = null; });
      });
      gutter.addEventListener('wheel', function (e) { sc.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });
      sc.addEventListener('scroll', sincronizar, { passive: true });
    }
    /* alinha a faixa de números com a área rolável */
    gutter.style.top = sc.offsetTop + 'px';
    gutter.style.height = sc.offsetHeight + 'px';
    var rows = Array.prototype.filter.call(inner.children, function (el) {
      return el.offsetHeight > 0 && getComputedStyle(el).display !== 'none';
    });
    var html = rows.map(function (el, i) {
      return '<div class="lc-num" style="top:' + el.offsetTop + 'px;height:' + el.offsetHeight + 'px">' + (i + 1) + '</div>';
    }).join('');
    if (gutterInner.innerHTML !== html) gutterInner.innerHTML = html;
    sincronizar();
  }
  function sincronizar() {
    var sc = $('timeline-scroll');
    if (sc && gutterInner) gutterInner.style.transform = 'translateY(' + (-sc.scrollTop) + 'px)';
  }

  /* ---------- 5) barra de rolagem vertical visível + drag and drop ---------- */
  var vbar = null, vthumb = null;
  function montarBarraVertical() {
    var wrap = $('timeline-wrap'), sc = $('timeline-scroll');
    if (!wrap || !sc) return;
    if (!vbar) {
      vbar = document.createElement('div');
      vbar.id = 'lc-tl-vscroll';
      vbar.setAttribute('role', 'slider');
      vbar.setAttribute('tabindex', '0');
      vbar.setAttribute('aria-label', 'Rolagem vertical da timeline — arraste para ver mais trilhas');
      vbar.setAttribute('aria-valuemin', '0');
      vbar.setAttribute('aria-valuemax', '100');
      vbar.innerHTML = '<div class="lc-vtrack"><div class="lc-vthumb"></div></div>';
      wrap.appendChild(vbar);
      vthumb = vbar.querySelector('.lc-vthumb');
      var drag = null;
      function irPara(clientY, pegada) {
        var r = vbar.getBoundingClientRect();
        var max = sc.scrollHeight - sc.clientHeight;
        if (max <= 0 || r.height <= 0) return;
        var thumbH = vthumb.offsetHeight;
        var y = Math.min(Math.max(clientY - r.top - pegada, 0), Math.max(0, r.height - thumbH));
        sc.scrollTop = (y / Math.max(1, r.height - thumbH)) * max;
      }
      vbar.addEventListener('pointerdown', function (e) {
        var tr = vthumb.getBoundingClientRect();
        var pegada = (e.clientY >= tr.top && e.clientY <= tr.bottom)
          ? e.clientY - tr.top : vthumb.offsetHeight / 2;
        drag = { id: e.pointerId, pegada: pegada };
        try { vbar.setPointerCapture(e.pointerId); } catch (err) {}
        irPara(e.clientY, pegada);
        e.preventDefault(); e.stopPropagation();
      });
      vbar.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        irPara(e.clientY, drag.pegada);
        e.preventDefault();
      });
      ['pointerup', 'pointercancel'].forEach(function (ev) {
        vbar.addEventListener(ev, function () { drag = null; });
      });
      vbar.addEventListener('wheel', function (e) { sc.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });
      vbar.addEventListener('keydown', function (e) {
        var passo = Math.max(40, sc.clientHeight * 0.8);
        if (e.key === 'ArrowDown' || e.key === 'PageDown') { sc.scrollTop += passo; e.preventDefault(); }
        else if (e.key === 'ArrowUp' || e.key === 'PageUp') { sc.scrollTop -= passo; e.preventDefault(); }
        else if (e.key === 'Home') { sc.scrollTop = 0; e.preventDefault(); }
        else if (e.key === 'End') { sc.scrollTop = sc.scrollHeight; e.preventDefault(); }
      });
      sc.addEventListener('scroll', pintarBarraVertical, { passive: true });
    }
    vbar.style.top = sc.offsetTop + 'px';
    vbar.style.height = sc.offsetHeight + 'px';
    pintarBarraVertical();
  }
  function pintarBarraVertical() {
    var sc = $('timeline-scroll');
    if (!sc || !vbar || !vthumb) return;
    var max = sc.scrollHeight - sc.clientHeight;
    var trilho = vbar.clientHeight || sc.clientHeight;
    /* sempre visível: sem transbordo, o polegar ocupa a trilha toda */
    var thumbH = max > 0 ? Math.max(36, Math.round(trilho * sc.clientHeight / sc.scrollHeight)) : trilho;
    thumbH = Math.min(thumbH, trilho);
    var y = max > 0 ? Math.round((trilho - thumbH) * sc.scrollTop / max) : 0;
    vthumb.style.height = thumbH + 'px';
    vthumb.style.top = y + 'px';
    vbar.setAttribute('aria-valuenow', String(max > 0 ? Math.round(100 * sc.scrollTop / max) : 0));
  }

  function tick() { migrarSalvos(); botaoExcluirTitulo(); togglePainel(); montarNumeros(); montarBarraVertical(); }
  tick();
  setInterval(tick, 900);
  window.LuminaLimpeza = { migrar: migrarSalvos, numeros: montarNumeros, barraVertical: montarBarraVertical };
})();
