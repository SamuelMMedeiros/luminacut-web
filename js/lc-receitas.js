/* LuminaCut Estilos prontos (02/01/2027)
   Método consolidado inspirado no Open Higgsfield (MIT): presets nomeados,
   câmera como parâmetro, workflow reutilizável e acervo — aplicado aos
   recursos que o LuminaCut já tem (legenda, formato, cor, foto, voz,
   timeline), sem copiar código e sem chave/envio. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { if (window.showToast) showToast(m); };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(d)); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const RECIPES = [
    { id: 'shorts', name: 'Shorts que prende', desc: '9:16, legenda grande, zoom vivo', aspect: '9:16', preset: 'Palavra-chave', color: '#ffffff', bg: 'rgba(0,0,0,.72)', size: 30, filter: 'saturate(1.35) contrast(1.12)', bri: 104, con: 112, sat: 128, motion: 'dolly', camera: 'celular, lente grande angular 24mm, f/2.8, movimento dolly in' },
    { id: 'anuncio', name: 'Anúncio direto', desc: 'produto, benefício e chamada', aspect: '4:5', preset: 'Caixa', color: '#ffffff', bg: 'rgba(17,24,39,.88)', size: 27, filter: 'saturate(1.25) contrast(1.08)', bri: 108, con: 108, sat: 122, motion: 'crash', camera: 'cinema digital, lente 50mm, f/4, crash zoom no produto' },
    { id: 'cinema', name: 'Cinema', desc: '16:9, cor filmada, legenda limpa', aspect: '16:9', preset: 'Limpo', color: '#ffffff', bg: 'rgba(0,0,0,.35)', size: 22, filter: 'contrast(1.15) saturate(.85) sepia(.25)', bri: 98, con: 115, sat: 88, motion: 'pan', camera: 'filme 35mm, lente anamórfica 35mm, f/2.8, panorâmica lenta' },
    { id: 'aula', name: 'Aula clara', desc: 'legenda legível, cor neutra', aspect: '16:9', preset: 'Caixa', color: '#ffffff', bg: 'rgba(0,0,0,.78)', size: 26, filter: '', bri: 106, con: 104, sat: 104, motion: '', camera: 'celular, lente 35mm, f/4, câmera fixa no tripé' },
    { id: 'neon', name: 'Neon noite', desc: 'legenda neon, cor saturada', aspect: '9:16', preset: 'Neon', color: '#22d3ee', bg: 'rgba(2,6,23,.72)', size: 28, filter: 'hue-rotate(18deg) saturate(1.55) contrast(1.15)', bri: 100, con: 116, sat: 145, motion: 'orbit', camera: 'cinema digital, lente 24mm, f/1.4, órbita lenta' },
    { id: 'foto', name: 'Foto viva', desc: 'foto 4:5 pronta pra postar', aspect: '4:5', preset: 'Pop', color: '#ffffff', bg: 'rgba(0,0,0,.55)', size: 26, filter: 'saturate(1.4) contrast(1.1)', bri: 107, con: 110, sat: 130, motion: '', camera: 'celular, lente 50mm, f/1.4, retrato com fundo desfocado' }
  ];
  const style = document.createElement('style');
  style.textContent = `
#lc-rec-panel{position:fixed;left:0;right:0;bottom:0;z-index:335;background:#14171c;color:#f1f5f9;border-radius:20px 20px 0 0;padding:16px;max-height:82dvh;overflow:auto;display:none;box-shadow:0 -12px 40px rgba(0,0,0,.55)}
#lc-rec-panel.on{display:block}
#lc-rec-panel h3{font-size:18px;margin:0 0 4px}
#lc-rec-panel .note{color:#a3a3a3;font-size:13px;line-height:1.5;margin:6px 0}
#lc-rec-panel .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}
#lc-rec-panel .card{text-align:left;min-height:76px;padding:12px;border-radius:16px;background:#23272f;color:#f1f5f9;border:1px solid #3a4048}
#lc-rec-panel .card b{display:block;font-size:15px;margin-bottom:4px}
#lc-rec-panel .card span{color:#cbd5e1;font-size:13px;line-height:1.4}
#lc-rec-panel .row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center}
#lc-rec-panel button.chip{min-height:48px;padding:10px 14px;border-radius:999px;background:#23272f;color:#f1f5f9;border:1px solid #3a4048;font-weight:700}
#lc-rec-panel textarea,#lc-rec-panel input[type=text]{width:100%;background:#23272f;color:#f1f5f9;border:1px solid #3a4048;border-radius:12px;padding:12px;min-height:48px;font-size:15px}
#lc-rec-panel label{font-size:13px;color:#cbd5e1;display:flex;flex-direction:column;gap:4px;margin:8px 0}
#lc-home-recipes{margin:14px 0;padding:14px;border-radius:18px;background:#14171c;color:#f1f5f9}
#lc-home-recipes h3{margin:0 0 4px;font-size:17px}
#lc-home-recipes p{margin:0 0 10px;color:#a3a3a3;font-size:13px;line-height:1.45}
#lc-home-recipes .rail{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory}
#lc-home-recipes button{scroll-snap-align:start;flex:0 0 168px;text-align:left;min-height:82px;padding:12px;border-radius:16px;background:#23272f;color:#f1f5f9;border:1px solid #3a4048}
#lc-home-recipes button b{display:block;margin-bottom:4px}
#lc-home-recipes button span{color:#cbd5e1;font-size:13px;line-height:1.4}`;
  document.head.appendChild(style);
  const panel = document.createElement('section');
  panel.id = 'lc-rec-panel'; panel.setAttribute('aria-label', 'Estilos prontos do LuminaCut');
  document.body.appendChild(panel);

  function record(kind, title) {
    const h = store.get('luminacut-estudio-historico', []);
    h.unshift({ kind, title: String(title).slice(0, 120), at: new Date().toISOString() });
    store.set('luminacut-estudio-historico', h.slice(0, 80));
  }
  function applyMotion(motion) {
    const v = document.getElementById('real-video'); if (!v) return;
    v.className = v.className.replace(/lc-ia-motion-\w+/g, '').trim();
    if (motion) v.classList.add('lc-ia-motion-' + motion);
  }
  function applyRecipe(r, open) {
    if (window.setAspect) setAspect(r.aspect);
    try { caption.preset = r.preset; caption.color = r.color; caption.bg = r.bg; caption.size = r.size; applyCaption(); } catch (e) {}
    try { adjust.bri = r.bri; adjust.con = r.con; adjust.sat = r.sat; filterCss = r.filter; applyVisual(); } catch (e) {}
    try { photo.filter = r.filter; photo.bri = r.bri; photo.con = r.con; photo.sat = r.sat; photo.ratio = r.aspect.replace(':', '/'); applyPhoto(); } catch (e) {}
    applyMotion(r.motion);
    store.set('luminacut-receita-atual', r.id);
    record('estilo pronto', r.name + ' · ' + r.camera);
    if (open && window.openEditor) openEditor();
    toast('Estilo “' + r.name + '” aplicado no player');
  }
  function splitCaption(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return toast('Escreva o texto primeiro');
    const segs = []; let t = 0;
    for (let i = 0; i < words.length; i += 5) {
      const chunk = words.slice(i, i + 5).join(' ');
      const dur = Math.max(1.2, chunk.length / 14);
      segs.push({ start: +t.toFixed(2), end: +(t + dur).toFixed(2), text: chunk });
      t += dur;
    }
    if (window.LuminaPro && Array.isArray(LuminaPro.segs)) {
      LuminaPro.segs.splice(0, LuminaPro.segs.length, ...segs);
      if (LuminaPro.persist) LuminaPro.persist();
      if (window.renderTimelineSelectables) renderTimelineSelectables(true);
    }
    try { caption.text = segs[0].text; applyCaption(); } catch (e) {}
    record('legenda por texto', text);
    toast(segs.length + ' trechos de legenda criados na timeline');
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return toast('Voz do aparelho indisponível aqui');
    const u = new SpeechSynthesisUtterance(String(text || ''));
    u.lang = 'pt-BR'; speechSynthesis.cancel(); speechSynthesis.speak(u);
    record('narração', text);
  }
  function render() {
    const flows = store.get('luminacut-fluxos', []);
    const hist = store.get('luminacut-estudio-historico', []).slice(0, 12);
    panel.innerHTML = '<h3>Estilos prontos</h3><p class="note">Preset completo nos recursos que já existem: formato, legenda, cor da foto/vídeo e movimento de câmera. Um toque aplica e fica no acervo pra reusar.</p>'
      + '<div class="grid">' + RECIPES.map(r => '<button type="button" class="card" data-rec="' + r.id + '"><b>' + esc(r.name) + '</b><span>' + esc(r.desc) + '<br>' + esc(r.camera) + '</span></button>').join('') + '</div>'
      + '<label>Texto vira legenda + narração<textarea id="lc-rec-text" placeholder="Cole o roteiro. Eu divido em trechos na timeline e leio com a voz do aparelho."></textarea></label>'
      + '<div class="row"><button type="button" class="chip" id="lc-rec-caption">Criar legenda na timeline</button><button type="button" class="chip" id="lc-rec-speak">Ouvir narração</button><button type="button" class="chip" id="lc-rec-copy">Copiar prompt do estilo atual</button></div>'
      + '<p class="note">Fluxos salvos reusam a mesma ideia em vários passos.</p>'
      + '<div class="row">' + (flows.length ? flows.map((f, i) => '<button type="button" class="chip" data-flow="' + i + '">Rodar: ' + esc(f.name) + '</button>').join('') : '<span class="note">Nenhum fluxo salvo ainda. Crie no Estúdio IA → Fluxos.</span>') + '</div>'
      + '<div id="lc-rec-out"></div>'
      + '<p class="note">Acervo recente</p>' + (hist.length ? hist.map(x => '<p class="note">' + esc(x.kind) + ' · ' + esc(x.title) + '</p>').join('') : '<p class="note">Nada ainda neste aparelho.</p>')
      + '<div class="row"><button type="button" class="chip" id="lc-rec-close">Fechar</button></div>';
    panel.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => applyRecipe(RECIPES.find(r => r.id === b.dataset.rec), false));
    panel.querySelector('#lc-rec-close').onclick = () => panel.classList.remove('on');
    panel.querySelector('#lc-rec-caption').onclick = () => splitCaption(panel.querySelector('#lc-rec-text').value);
    panel.querySelector('#lc-rec-speak').onclick = () => speak(panel.querySelector('#lc-rec-text').value);
    panel.querySelector('#lc-rec-copy').onclick = async () => {
      const r = RECIPES.find(x => x.id === store.get('luminacut-receita-atual', 'shorts')) || RECIPES[0];
      await navigator.clipboard.writeText(r.name + ': ' + r.desc + ', câmera ' + r.camera + ', formato ' + r.aspect).catch(() => {});
      toast('Prompt do estilo copiado');
    };
    panel.querySelectorAll('[data-flow]').forEach(b => b.onclick = () => {
      const f = flows[+b.dataset.flow]; const idea = panel.querySelector('#lc-rec-text').value.trim() || 'tema de hoje';
      const out = (f.steps || []).map(s => String(s).split('{{ideia}}').join(idea));
      panel.querySelector('#lc-rec-out').innerHTML = out.map(s => '<p class="note">' + esc(s) + '</p>').join('');
      if (out[0]) splitCaption(out[0].replace(/^Legenda:\s*/i, ''));
      record('fluxo', f.name + ' · ' + idea);
    });
  }
  function openPanel() { render(); panel.classList.add('on'); }
  function mount() {
    const strip = document.getElementById('options-strip');
    if (strip && !document.getElementById('lc-rec-btn')) {
      const b = document.createElement('button');
      b.id = 'lc-rec-btn'; b.type = 'button'; b.textContent = 'Estilos';
      b.setAttribute('aria-label', 'Estilos prontos: presets completos de formato, legenda, cor e câmera');
      b.onclick = openPanel; strip.appendChild(b);
    }
    if (!document.getElementById('lc-home-recipes')) {
      const host = document.querySelector('#pane-edit') || document.body;
      const box = document.createElement('section');
      box.id = 'lc-home-recipes'; box.setAttribute('aria-label', 'Estilos prontos' );
      box.innerHTML = '<h3>Comece por um estilo pronto</h3><p>Formato, legenda, cor e câmera prontos. Toque e já entra no editor.</p><div class="rail">'
        + RECIPES.map(r => '<button type="button" data-home-rec="' + r.id + '"><b>' + esc(r.name) + '</b><span>' + esc(r.desc) + '</span></button>').join('') + '</div>';
      box.querySelectorAll('[data-home-rec]').forEach(b => b.onclick = () => applyRecipe(RECIPES.find(r => r.id === b.dataset.homeRec), true));
      const anchor = host.querySelector('.tools-grid') || host.firstElementChild;
      if (anchor && anchor.parentNode === host) host.insertBefore(box, anchor); else host.appendChild(box);
    }
  }
  let mounting = false;
  const obs = new MutationObserver(() => { if (mounting) return; mounting = true; requestAnimationFrame(() => { mount(); mounting = false; }); });
  obs.observe(document.body, { childList: true, subtree: false });
  mount();
  window.LuminaEstilos = { recipes: RECIPES, apply: id => applyRecipe(RECIPES.find(r => r.id === id), false), open: openPanel, splitCaption };
})();
