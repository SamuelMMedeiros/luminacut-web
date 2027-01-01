/* LuminaCut — agulha (playhead) arrastável estilo Premiere/After Effects
   + rolagem vertical da timeline.
   A agulha fica no centro; arrastar a agulha (ou a régua) move o tempo,
   com balão de tempo. Botões marcam Início/Fim do trecho e criam keyframe
   exatamente onde a agulha está. Teclas: ←/→ (±1s, Shift ±5s), I/O. */
(function () {
  'use strict';
  if (window.__lcAgulha) return; window.__lcAgulha = true;
  const $ = id => document.getElementById(id);
  const V = $('real-video'), wrap = $('timeline-wrap'), sc = $('timeline-scroll');
  if (!V || !wrap || !sc) return;
  const toast = m => window.showToast ? showToast(m) : console.log(m);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const px = () => +($('tl-zoom') && $('tl-zoom').value) || 28;
  const clips = () => window.LuminaPro ? LuminaPro.clips : [];
  const dur = () => clips().length && window.LuminaPro
    ? Math.max(1, LuminaPro.total())
    : Math.max(1, (V.duration && isFinite(V.duration)) ? V.duration : 15);
  const gTime = () => window.LuminaPro && clips().length ? LuminaPro.globalTime() : (V.currentTime || 0);
  const fmtT = t => {
    t = Math.max(0, t || 0);
    const m = Math.floor(t / 60), s = t - m * 60;
    return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0');
  };

  const css = document.createElement('style');
  css.id = 'lc-agulha-css';
  css.textContent = `
  /* rolagem vertical de verdade: trilhas rolam nos dois eixos */
  #view-editor .timeline-scroll{overflow-x:auto!important;overflow-y:auto!important;
    max-height:min(36dvh,232px);touch-action:pan-x pan-y!important;
    overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#525252 transparent}
  #view-editor .timeline-scroll::-webkit-scrollbar{width:6px;height:6px;display:block}
  #view-editor .timeline-scroll::-webkit-scrollbar-thumb{background:#525252;border-radius:99px}
  #view-editor .timeline-wrap,#view-editor .timeline-inner,
  #view-editor .filmstrip,#view-editor .track-bar{touch-action:pan-x pan-y!important}
  /* agulha pegável: área de toque larga, visual fino */
  #view-editor .playhead{pointer-events:auto!important;cursor:ew-resize;touch-action:none;
    z-index:60!important;width:3px;background:#facc15!important}
  #view-editor .playhead::before{background:#facc15!important;width:16px!important;height:16px!important;
    left:-6.5px!important;border-radius:4px 4px 8px 8px!important;box-shadow:0 2px 8px rgba(0,0,0,.6)}
  #view-editor .playhead::after{content:"";position:absolute;top:0;bottom:0;left:-22px;width:48px}
  #view-editor .playhead:focus-visible{outline:3px solid #fff;outline-offset:2px}
  #view-editor .playhead.lc-dragging{background:#fff!important}
  #view-editor .tl-ruler{cursor:ew-resize;touch-action:none;min-height:18px}
  #lc-agulha-tip{position:fixed;z-index:240;display:none;background:#facc15;color:#111;
    font:800 13px ui-monospace,monospace;padding:7px 12px;border-radius:999px;pointer-events:none;
    transform:translate(-50%,-150%);white-space:nowrap;box-shadow:0 8px 22px rgba(0,0,0,.5)}
  .lc-needle-row{display:flex;align-items:center;gap:8px;padding:2px 12px 6px;flex-wrap:wrap}
  .lc-needle-row button{min-height:40px;padding:8px 14px;border-radius:999px;background:#262626;
    color:#fff;border:1px solid #404040;font-size:12.5px;font-weight:800;cursor:pointer}
  .lc-needle-row button:active{background:#facc15;color:#111}
  .lc-needle-row .lc-needle-time{margin-left:auto;font:700 12px ui-monospace,monospace;color:#facc15}`;
  document.head.appendChild(css);

  const head = wrap.querySelector('.playhead');
  const ruler = $('tl-ruler');
  if (head) {
    head.removeAttribute('aria-hidden');
    head.setAttribute('role', 'slider');
    head.setAttribute('tabindex', '0');
    head.setAttribute('aria-label', 'Agulha da timeline — arraste para definir o ponto; setas movem, I marca início, O marca fim');
    head.setAttribute('aria-valuemin', '0');
  }
  const tip = document.createElement('div');
  tip.id = 'lc-agulha-tip'; document.body.appendChild(tip);

  /* botões Início / Fim / Keyframe na agulha */
  const row = document.createElement('div');
  row.className = 'lc-needle-row';
  row.innerHTML =
    '<button type="button" data-agulha="inicio" title="Marcar início do trecho na agulha (I)">⇤ Início aqui</button>' +
    '<button type="button" data-agulha="fim" title="Marcar fim do trecho na agulha (O)">Fim aqui ⇥</button>' +
    '<button type="button" data-agulha="keyframe" title="Criar keyframe de transformação na agulha">◆ Keyframe aqui</button>' +
    '<span class="lc-needle-time" id="lc-needle-time">00:00.00</span>';
  if (ruler && ruler.parentNode === wrap) ruler.after(row); else wrap.prepend(row);

  function seekTo(t) {
    t = clamp(t, 0, dur());
    const c = clips();
    if (c.length && window.LuminaPro) {
      let acc = 0;
      for (let i = 0; i < c.length; i++) {
        const dd = (c[i].end - c[i].start) / (c[i].speed || 1);
        if (t <= acc + dd || i === c.length - 1) {
          if (LuminaPro.curClip !== i) LuminaPro.loadClip(i);
          const alvo = c[i].start + Math.max(0, t - acc) * (c[i].speed || 1);
          setTimeout(() => { try { V.currentTime = alvo; } catch (e) {} }, 30);
          return t;
        }
        acc += dd;
      }
    } else if (V.src) {
      try { V.currentTime = clamp(t, 0, V.duration || t); } catch (e) {}
    }
    return t;
  }
  function syncScroll(t) {
    const max = sc.scrollWidth - sc.clientWidth;
    if (max > 0) sc.scrollLeft = (t / dur()) * max;
  }
  function paintTime(t) {
    const el = $('lc-needle-time'); if (el) el.textContent = fmtT(t);
    if (head) {
      head.setAttribute('aria-valuemax', String(Math.round(dur() * 100) / 100));
      head.setAttribute('aria-valuenow', String(Math.round(t * 100) / 100));
      head.setAttribute('aria-valuetext', fmtT(t));
    }
  }
  setInterval(() => { if (!drag) paintTime(gTime()); }, 250);
  paintTime(0);

  /* arrastar a agulha / régua: a agulha segue o dedo e o tempo anda junto */
  let drag = null;
  function startDrag(e) {
    if (!V.src && !clips().length) { toast('Importe um vídeo primeiro'); return; }
    e.preventDefault(); e.stopPropagation();
    drag = { id: e.pointerId, x0: e.clientX, t0: gTime(), t: gTime(), wasPlaying: !V.paused };
    if (drag.wasPlaying) V.pause();
    if (head) head.classList.add('lc-dragging');
    tip.style.display = 'block';
    moveDrag(e);
  }
  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    drag.t = seekTo(drag.t0 + dx / px());
    if (head) head.style.left = 'calc(50% + ' + dx + 'px)';
    const r = wrap.getBoundingClientRect();
    tip.style.left = (r.left + r.width / 2 + dx) + 'px';
    tip.style.top = r.top + 'px';
    tip.textContent = fmtT(drag.t);
    paintTime(drag.t);
  }
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const t = drag.t;
    drag = null;
    if (head) { head.classList.remove('lc-dragging'); head.style.left = ''; }
    tip.style.display = 'none';
    syncScroll(t); paintTime(t);
  }
  [head, ruler].forEach(el => {
    if (!el) return;
    el.addEventListener('pointerdown', startDrag);
  });
  addEventListener('pointermove', moveDrag, { passive: false });
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  function mark(which) {
    if (!V.src && !clips().length) { toast('Importe um vídeo primeiro'); return; }
    try {
      if (which === 'inicio') trim.start = Math.min(V.currentTime, (trim.end || V.duration || 0) - 0.05);
      else trim.end = Math.max(V.currentTime, (trim.start || 0) + 0.05);
      if (window.updateTrimMarks) updateTrimMarks();
      if (window.saveLocal) saveLocal();
      if (window.renderTimelineSelectables) renderTimelineSelectables(true);
      toast((which === 'inicio' ? 'Início' : 'Fim') + ' marcado na agulha: ' + fmtT(V.currentTime));
    } catch (err) { toast('Não consegui marcar agora'); }
  }
  function keyframeHere() {
    const b = document.querySelector('[data-kf-add="plus"]');
    if (b) { b.click(); return; }
    toast('Abra a faixa ◆ Keyframes para criar o ponto');
  }
  row.addEventListener('click', e => {
    const b = e.target.closest('[data-agulha]'); if (!b) return;
    if (b.dataset.agulha === 'keyframe') keyframeHere(); else mark(b.dataset.agulha);
  });

  if (head) head.addEventListener('keydown', e => {
    const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft') { e.preventDefault(); const t = seekTo(gTime() - step); syncScroll(t); paintTime(t); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); const t = seekTo(gTime() + step); syncScroll(t); paintTime(t); }
    else if (e.key === 'Home') { e.preventDefault(); seekTo(0); syncScroll(0); }
    else if (e.key === 'End') { e.preventDefault(); seekTo(dur()); syncScroll(dur()); }
  });
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    const ed = $('view-editor');
    if (!ed || ed.classList.contains('hidden')) return;
    if (e.key === 'i' || e.key === 'I') mark('inicio');
    else if (e.key === 'o' || e.key === 'O') mark('fim');
  });

  window.LuminaAgulha = { seekTo, mark, keyframeHere, time: gTime };
})();
