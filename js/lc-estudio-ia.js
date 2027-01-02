/* LuminaCut Estúdio IA (02/01/2027)
   Referência funcional: Open Higgsfield (synvia-corp/Open-Higgsfield, MIT,
   verificado 02/01/2027) — método/organização apenas, nenhum código copiado.
   O que lá exige chave paga de provedor ou GPU própria (difusão, vídeo por
   modelo, lip sync, face swap, clone de voz) NÃO roda no celular: aqui entra
   o equivalente local honesto (procedural, TTS do aparelho, foto animada,
   música sintetizada) e o limite é declarado na tela. Sem chave, sem envio. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { if (window.showToast) showToast(m); };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(d)); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function saveHistory(kind, title) {
    const h = store.get('luminacut-estudio-historico', []);
    h.unshift({ kind, title: String(title).slice(0, 120), at: new Date().toISOString() });
    store.set('luminacut-estudio-historico', h.slice(0, 80));
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function seedRand(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000; }; }

  const style = document.createElement('style');
  style.textContent = `
#lc-ia-panel{position:fixed;left:0;right:0;bottom:0;z-index:330;background:#14171c;color:#f1f5f9;border-radius:20px 20px 0 0;padding:16px;max-height:78dvh;overflow:auto;display:none;box-shadow:0 -12px 40px rgba(0,0,0,.55)}
#lc-ia-panel.on{display:block}
#lc-ia-panel h3{font-size:18px;margin:0 0 4px}
#lc-ia-panel .note{color:#a3a3a3;font-size:13px;line-height:1.5;margin:6px 0}
#lc-ia-panel .row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center}
#lc-ia-panel button.chip{min-height:48px;padding:10px 14px;border-radius:999px;background:#23272f;color:#f1f5f9;border:1px solid #3a4048;font-weight:700}
#lc-ia-panel button.chip.on{background:#facc15;color:#111;border-color:#facc15}
#lc-ia-panel input[type=text],#lc-ia-panel textarea,#lc-ia-panel select{background:#23272f;color:#f1f5f9;border:1px solid #3a4048;border-radius:12px;padding:12px;min-height:48px;font-size:15px}
#lc-ia-panel textarea{width:100%;min-height:64px}
#lc-ia-panel label{font-size:13px;color:#cbd5e1;display:flex;flex-direction:column;gap:4px}
#lc-ia-out img{width:150px;border-radius:12px;margin:4px}
#lc-ia-out video{width:220px;border-radius:12px;margin:4px}
@keyframes lcIaDolly{from{transform:scale(1)}to{transform:scale(1.25)}}
@keyframes lcIaOrbit{0%{transform:scale(1.12) translateX(-3%)}50%{transform:scale(1.12) translateY(-2%)}100%{transform:scale(1.12) translateX(3%)}}
@keyframes lcIaCrash{0%{transform:scale(1)}70%{transform:scale(1.05)}100%{transform:scale(1.6)}}
@keyframes lcIaPan{from{transform:scale(1.15) translateX(4%)}to{transform:scale(1.15) translateX(-4%)}}
@keyframes lcIaTilt{from{transform:scale(1.15) translateY(4%)}to{transform:scale(1.15) translateY(-4%)}}
.lc-ia-motion-dolly{animation:lcIaDolly 4s ease-in-out infinite alternate}
.lc-ia-motion-orbit{animation:lcIaOrbit 6s ease-in-out infinite alternate}
.lc-ia-motion-crash{animation:lcIaCrash 1.2s ease-in infinite alternate}
.lc-ia-motion-pan{animation:lcIaPan 5s ease-in-out infinite alternate}
.lc-ia-motion-tilt{animation:lcIaTilt 5s ease-in-out infinite alternate}`;
  document.head.appendChild(style);

  const panel = document.createElement('section');
  panel.id = 'lc-ia-panel'; panel.setAttribute('aria-label', 'Estúdio IA local');
  document.body.appendChild(panel);
  let tab = 'criar';

  function promptFinal() {
    const p = panel.querySelector('#ia-prompt').value.trim() || 'cena criativa';
    const cam = panel.querySelector('#ia-camera').value;
    const lens = panel.querySelector('#ia-lens').value;
    const focal = panel.querySelector('#ia-focal').value;
    const ap = panel.querySelector('#ia-aperture').value;
    const estilo = panel.querySelector('#ia-style').value;
    return p + ', estilo ' + estilo + ', câmera ' + cam + ', lente ' + lens + ', ' + focal + ', abertura ' + ap;
  }

  function poster(prompt, variant) {
    const r = seedRand(prompt + variant);
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280;
    const c = cv.getContext('2d');
    const hues = [Math.floor(r() * 360), Math.floor(r() * 360), Math.floor(r() * 360)];
    const g = c.createLinearGradient(0, 0, 720, 1280);
    g.addColorStop(0, 'hsl(' + hues[0] + ',75%,22%)'); g.addColorStop(1, 'hsl(' + hues[1] + ',80%,45%)');
    c.fillStyle = g; c.fillRect(0, 0, 720, 1280);
    for (let i = 0; i < 26; i++) {
      c.beginPath(); c.fillStyle = 'hsla(' + hues[i % 3] + ',90%,70%,' + (0.12 + r() * 0.35) + ')';
      c.arc(r() * 720, r() * 1280, 24 + r() * 150, 0, 7); c.fill();
    }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 58px system-ui';
    const words = prompt.split(/\s+/); let line = '', y = 560;
    words.forEach(w => { if ((line + ' ' + w).length > 15) { c.fillText(line, 360, y); y += 70; line = w; } else line = line ? line + ' ' + w : w; });
    c.fillText(line, 360, y);
    c.font = '600 26px system-ui'; c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillText('arte procedural no aparelho', 360, 1210);
    return cv;
  }

  async function clipFromImages(imgs, seconds, motion) {
    const cv = document.createElement('canvas'); cv.width = 540; cv.height = 960;
    const c = cv.getContext('2d');
    const stream = cv.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
    const chunks = []; rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(res => rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })));
    rec.start(200);
    const t0 = performance.now(), dur = seconds * 1000;
    await new Promise(res => {
      (function frame(now) {
        const t = Math.min(1, (now - t0) / dur);
        c.fillStyle = '#000'; c.fillRect(0, 0, 540, 960);
        const draw = (img, alpha, scale, dx, dy) => {
          const s = Math.max(540 / img.width, 960 / img.height) * scale;
          c.globalAlpha = alpha;
          c.drawImage(img, (540 - img.width * s) / 2 + dx, (960 - img.height * s) / 2 + dy, img.width * s, img.height * s);
          c.globalAlpha = 1;
        };
        if (imgs.length > 1) { draw(imgs[0], 1, 1.05 + t * 0.08, 0, 0); draw(imgs[1], t, 1.13 - t * 0.08, 0, 0); }
        else if (motion === 'pan') draw(imgs[0], 1, 1.2, 40 - t * 80, 0);
        else if (motion === 'crash') draw(imgs[0], 1, 1 + Math.pow(t, 3) * 0.7, 0, 0);
        else draw(imgs[0], 1, 1.02 + t * 0.22, 0, 0);
        if (t < 1) requestAnimationFrame(frame); else res();
      })(performance.now());
    });
    rec.stop();
    return done;
  }
  const loadImg = file => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });

  function wavBlob(buffer) {
    const ch = buffer.numberOfChannels, len = buffer.length * ch * 2 + 44;
    const ab = new ArrayBuffer(len), v = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, len - 8, true); ws(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, buffer.sampleRate, true);
    v.setUint32(28, buffer.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, len - 44, true);
    const chans = []; for (let i = 0; i < ch; i++) chans.push(buffer.getChannelData(i));
    let o = 44;
    for (let i = 0; i < buffer.length; i++) for (let i2 = 0; i2 < ch; i2++) {
      const s = Math.max(-1, Math.min(1, chans[i2][i])); v.setInt16(o, s * 32767, true); o += 2;
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  const TABS = [['criar', 'Criar'], ['video', 'Vídeo'], ['voz', 'Voz e música'], ['estudios', 'Estúdios'], ['fluxos', 'Fluxos'], ['acervo', 'Acervo']];
  function render() {
    let h = '<h3>✦ Estúdio IA</h3><p class="note">Imagem, vídeo, voz e legenda no aparelho, sem chave e sem enviar nada. Modelo de difusão/vídeo por IA (Open Higgsfield e afins) exige chave paga do provedor ou GPU própria com GBs de modelo, não roda neste celular; aqui fica o equivalente local, declarado.</p>';
    h += '<div class="row" role="tablist">' + TABS.map(t => '<button type="button" class="chip' + (tab === t[0] ? ' on' : '') + '" data-ia-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>').join('') + '<button type="button" class="chip" id="lc-ia-close">Fechar</button></div>';
    if (tab === 'criar') {
      h += '<label>Descreva a imagem<textarea id="ia-prompt" placeholder="Ex.: buraco negro dourado no espaço"></textarea></label>'
        + '<div class="row"><label>Estilo<select id="ia-style"><option>Poster</option><option>Neon</option><option>Cinema</option><option>Galáxia</option><option>Minimalista</option><option>Retrô</option></select></label>'
        + '<label>Câmera<select id="ia-camera"><option>cinema digital</option><option>filme 35mm</option><option>drone</option><option>celular</option></select></label>'
        + '<label>Lente<select id="ia-lens"><option>anamórfica</option><option>grande angular</option><option>telefoto</option><option>macro</option></select></label>'
        + '<label>Distância focal<select id="ia-focal"><option>24mm</option><option>35mm</option><option selected>50mm</option><option>85mm</option></select></label>'
        + '<label>Abertura<select id="ia-aperture"><option>f/1.4</option><option selected>f/2.8</option><option>f/8</option></select></label></div>'
        + '<div class="row"><button type="button" class="chip" id="ia-gen">Gerar 4 variações</button>'
        + '<button type="button" class="chip" id="ia-copy-prompt">Copiar prompt completo</button></div>'
        + '<p class="note">Referência: edite uma foto sua com filtro e amplie 2x no aparelho (upscale local, sem inventar detalhe de IA).</p>'
        + '<div class="row"><label>Foto de referência<input type="file" id="ia-ref" accept="image/*"></label>'
        + '<label>Filtro<select id="ia-ref-filter"><option value="">Original</option><option value="saturate(1.5) contrast(1.1)">Vivo</option><option value="sepia(.5)">Retrô</option><option value="grayscale(1) contrast(1.2)">Noir</option><option value="hue-rotate(40deg) saturate(1.6)">Neon</option></select></label>'
        + '<button type="button" class="chip" id="ia-ref-go">Aplicar e ampliar 2x</button></div>';
    }
    if (tab === 'video') {
      h += '<p class="note">Movimento de câmera no player (prévia; entra como animação visual, não como modelo de vídeo).</p>'
        + '<div class="row">' + [['', 'Nenhum'], ['dolly', 'Dolly in'], ['orbit', 'Órbita'], ['crash', 'Crash zoom'], ['pan', 'Panorâmica'], ['tilt', 'Tilt']].map(m => '<button type="button" class="chip" data-ia-motion="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>'
        + '<p class="note">Foto vira clipe animado, ou duas fotos (início e fim) viram transição. Baixa WebM pronto pra importar de volta.</p>'
        + '<div class="row"><label>Foto início<input type="file" id="ia-img1" accept="image/*"></label>'
        + '<label>Foto fim (opcional)<input type="file" id="ia-img2" accept="image/*"></label>'
        + '<label>Movimento<select id="ia-clip-motion"><option value="zoom">Zoom lento</option><option value="pan">Panorâmica</option><option value="crash">Crash zoom</option></select></label>'
        + '<button type="button" class="chip" id="ia-clip">Gerar clipe 4s</button></div>'
        + '<p class="note">Cortes inteligentes: usa os segmentos de legenda já gerados (Whisper) e sugere os trechos mais fortes pra virar Shorts.</p>'
        + '<div class="row"><button type="button" class="chip" id="ia-clipping">Sugerir cortes da legenda</button></div><div id="ia-clips"></div>';
    }
    if (tab === 'voz') {
      h += '<label>Texto pra narrar<textarea id="ia-tts" placeholder="Escreva a narração"></textarea></label>'
        + '<div class="row"><label>Voz do aparelho<select id="ia-voice"></select></label>'
        + '<label>Velocidade<input type="range" id="ia-rate" min="0.6" max="1.6" step="0.05" value="1"></label>'
        + '<label>Tom<input type="range" id="ia-pitch" min="0.5" max="1.8" step="0.05" value="1"></label>'
        + '<button type="button" class="chip" id="ia-speak">Ouvir narração</button>'
        + '<button type="button" class="chip" id="ia-speak-cap">Usar como legenda</button></div>'
        + '<p class="note">Música de fundo sintetizada no aparelho (acordes, sem direitos de terceiros).</p>'
        + '<div class="row"><label>Clima<select id="ia-music"><option value="calma">Calma</option><option value="energia">Energia</option><option value="cinema">Cinema</option></select></label>'
        + '<button type="button" class="chip" id="ia-music-go">Gerar música 12s (WAV)</button></div>'
        + '<p class="note">Trocar a voz de uma gravação sua: efeito local de tom/filtro. Clone de voz de outra pessoa não entra, por direito de imagem/voz e por exigir serviço pago.</p>'
        + '<div class="row"><label>Gravação<input type="file" id="ia-voice-file" accept="audio/*"></label>'
        + '<label>Efeito<select id="ia-voice-fx"><option value="grave">Mais grave</option><option value="aguda">Mais aguda</option><option value="telefone">Telefone</option><option value="robo">Robô</option></select></label>'
        + '<button type="button" class="chip" id="ia-voice-go">Aplicar e baixar</button></div>';
    }
    if (tab === 'estudios') {
      const presets = [
        ['Shorts', 'gancho forte nos 2 primeiros segundos, legenda grande, chamada pra comentar'],
        ['Anúncio', 'produto em destaque, benefício claro, preço e chamada pra ação'],
        ['Marketing', 'conteúdo pronto pra postar: dor, solução, prova e chamada'],
        ['Sem aparecer', 'narração com arte de fundo, legenda palavra a palavra, sem mostrar o rosto']
      ];
      h += '<label>Tema<textarea id="ia-studio-theme" placeholder="Ex.: troca de tela de celular em Patos de Minas"></textarea></label>'
        + '<div class="row">' + presets.map(p => '<button type="button" class="chip" data-ia-studio="' + esc(p[0]) + '" data-ia-desc="' + esc(p[1]) + '">' + p[0] + '</button>').join('') + '</div>'
        + '<div id="ia-studio-out"></div>';
    }
    if (tab === 'fluxos') {
      const flows = store.get('luminacut-fluxos', []);
      h += '<p class="note">Fluxo salvo: escreva os passos com {{ideia}} e rode de novo quando quiser. Roda aqui, passo a passo, sem custo.</p>'
        + '<label>Nome do fluxo<input type="text" id="ia-flow-name" placeholder="Ex.: Short do dia"></label>'
        + '<label>Passos (um por linha)<textarea id="ia-flow-steps" placeholder="Legenda: {{ideia}}&#10;Arte: {{ideia}} em neon&#10;Chamada: comenta EU QUERO"></textarea></label>'
        + '<div class="row"><button type="button" class="chip" id="ia-flow-save">Salvar fluxo</button></div>'
        + '<label>Valor de {{ideia}}<input type="text" id="ia-flow-idea" placeholder="tema de hoje"></label>'
        + '<div class="row">' + flows.map((f, i) => '<button type="button" class="chip" data-ia-flow="' + i + '">Rodar: ' + esc(f.name) + '</button>').join('') + '</div>'
        + '<div id="ia-flow-out"></div>';
    }
    if (tab === 'acervo') {
      const hist = store.get('luminacut-estudio-historico', []);
      h += '<label>Buscar no acervo<input type="text" id="ia-search" placeholder="arte, clipe, música..."></label>'
        + '<div id="ia-hist">' + (hist.length ? hist.map(x => '<p class="note">' + esc(x.kind) + ' · ' + esc(x.title) + ' · ' + esc(String(x.at).slice(0, 10)) + '</p>').join('') : '<p class="note">Nada gerado ainda neste aparelho.</p>') + '</div>'
        + '<div class="row"><button type="button" class="chip" id="ia-hist-clear">Limpar acervo</button></div>';
    }
    h += '<div id="lc-ia-out"></div>';
    panel.innerHTML = h;
    wire();
  }

  function wire() {
    panel.querySelectorAll('[data-ia-tab]').forEach(b => b.onclick = () => { tab = b.dataset.iaTab; render(); });
    const close = panel.querySelector('#lc-ia-close');
    if (close) close.onclick = () => panel.classList.remove('on');
    const out = panel.querySelector('#lc-ia-out');

    const gen = panel.querySelector('#ia-gen');
    if (gen) gen.onclick = () => {
      const p = promptFinal(); out.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        const cv = poster(p, i);
        const img = document.createElement('img'); img.alt = 'Variação ' + (i + 1) + ': ' + p; img.src = cv.toDataURL('image/png');
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'chip'; btn.textContent = 'Baixar ' + (i + 1);
        btn.onclick = () => cv.toBlob(b => download(b, 'luminacut-arte-' + (i + 1) + '.png'), 'image/png');
        out.append(img, btn);
      }
      saveHistory('arte', p); toast('4 variações geradas no aparelho');
    };
    const copy = panel.querySelector('#ia-copy-prompt');
    if (copy) copy.onclick = async () => { await navigator.clipboard.writeText(promptFinal()).catch(() => {}); toast('Prompt completo copiado'); };
    const refGo = panel.querySelector('#ia-ref-go');
    if (refGo) refGo.onclick = async () => {
      const f = panel.querySelector('#ia-ref').files[0];
      if (!f) return toast('Escolha a foto de referência');
      const img = await loadImg(f);
      const cv = document.createElement('canvas');
      cv.width = Math.min(4096, img.width * 2); cv.height = Math.min(4096, img.height * 2);
      const c = cv.getContext('2d'); c.filter = panel.querySelector('#ia-ref-filter').value || 'none';
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(b => download(b, 'luminacut-foto-2x.png'), 'image/png');
      saveHistory('foto 2x', f.name); toast('Foto ampliada 2x e baixada');
    };

    panel.querySelectorAll('[data-ia-motion]').forEach(b => b.onclick = () => {
      const v = document.getElementById('real-video'); if (!v) return;
      v.className = v.className.replace(/lc-ia-motion-\w+/g, '').trim();
      if (b.dataset.iaMotion) v.classList.add('lc-ia-motion-' + b.dataset.iaMotion);
      toast(b.dataset.iaMotion ? 'Movimento aplicado no player' : 'Movimento removido');
    });
    const clip = panel.querySelector('#ia-clip');
    if (clip) clip.onclick = async () => {
      const f1 = panel.querySelector('#ia-img1').files[0], f2 = panel.querySelector('#ia-img2').files[0];
      if (!f1) return toast('Escolha a foto de início');
      clip.disabled = true; clip.textContent = 'Gerando clipe...';
      try {
        const imgs = [await loadImg(f1)]; if (f2) imgs.push(await loadImg(f2));
        const blob = await clipFromImages(imgs, 4, panel.querySelector('#ia-clip-motion').value);
        const url = URL.createObjectURL(blob);
        out.innerHTML = '<video controls playsinline src="' + url + '"></video>';
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'chip'; btn.textContent = 'Baixar clipe WebM';
        btn.onclick = () => download(blob, 'luminacut-clipe.webm'); out.appendChild(btn);
        saveHistory('clipe', f1.name); toast('Clipe pronto');
      } catch (e) { toast('Não consegui gerar o clipe neste aparelho'); }
      clip.disabled = false; clip.textContent = 'Gerar clipe 4s';
    };
    const clipping = panel.querySelector('#ia-clipping');
    if (clipping) clipping.onclick = () => {
      const segs = (window.LuminaPro && LuminaPro.segs) || store.get('luminacut-segs', []);
      const box = panel.querySelector('#ia-clips');
      if (!segs.length) { box.innerHTML = '<p class="note">Sem legenda ainda. Gere a legenda do áudio do vídeo (Whisper local) e volte aqui.</p>'; return; }
      const scored = segs.map(s => ({ s, score: (s.text.match(/[!?]/g) || []).length * 3 + Math.min(6, s.text.split(/\s+/).length / 3) }))
        .sort((a, b) => b.score - a.score).slice(0, 5);
      box.innerHTML = scored.map(x => '<p class="note">' + x.s.start.toFixed(1) + 's a ' + x.s.end.toFixed(1) + 's · ' + esc(x.s.text.slice(0, 90)) + '</p>').join('');
      saveHistory('cortes sugeridos', scored.length + ' trechos');
    };

    const voiceSel = panel.querySelector('#ia-voice');
    if (voiceSel && 'speechSynthesis' in window) {
      const fill = () => {
        const vs = speechSynthesis.getVoices();
        voiceSel.innerHTML = vs.map((v, i) => '<option value="' + i + '">' + esc(v.name) + ' (' + esc(v.lang) + ')</option>').join('') || '<option value="">Voz padrão</option>';
        const pt = vs.findIndex(v => /^pt/i.test(v.lang)); if (pt >= 0) voiceSel.value = String(pt);
      };
      fill(); speechSynthesis.onvoiceschanged = fill;
    }
    const speak = panel.querySelector('#ia-speak');
    if (speak) speak.onclick = () => {
      if (!('speechSynthesis' in window)) return toast('Voz não suportada neste navegador');
      const u = new SpeechSynthesisUtterance(panel.querySelector('#ia-tts').value || 'Olá');
      const vs = speechSynthesis.getVoices(); const v = vs[Number(voiceSel.value)];
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'pt-BR';
      u.rate = Number(panel.querySelector('#ia-rate').value);
      u.pitch = Number(panel.querySelector('#ia-pitch').value);
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      saveHistory('narração', u.text.slice(0, 60));
    };
    const speakCap = panel.querySelector('#ia-speak-cap');
    if (speakCap) speakCap.onclick = () => {
      const t = panel.querySelector('#ia-tts').value.trim(); if (!t) return toast('Escreva o texto primeiro');
      if (window.setCaptionText) setCaptionText(t); toast('Texto aplicado na legenda');
    };
    const music = panel.querySelector('#ia-music-go');
    if (music) music.onclick = async () => {
      const clima = panel.querySelector('#ia-music').value;
      const chords = { calma: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]],
        energia: [[329.6, 415.3, 493.9], [293.7, 370, 440], [261.6, 329.6, 392], [246.9, 311.1, 370]],
        cinema: [[130.8, 196, 261.6], [110, 164.8, 220], [87.3, 130.8, 174.6], [98, 146.8, 196]] }[clima];
      const ctx = new OfflineAudioContext(2, 44100 * 12, 44100);
      chords.forEach((ch, i) => ch.forEach(f => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = clima === 'energia' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, i * 3); g.gain.linearRampToValueAtTime(0.12, i * 3 + 0.4);
        g.gain.linearRampToValueAtTime(0, i * 3 + 3);
        o.connect(g).connect(ctx.destination); o.start(i * 3); o.stop(i * 3 + 3);
      }));
      const buf = await ctx.startRendering();
      download(wavBlob(buf), 'luminacut-musica-' + clima + '.wav');
      saveHistory('música', clima); toast('Música baixada em WAV');
    };
    const vfx = panel.querySelector('#ia-voice-go');
    if (vfx) vfx.onclick = async () => {
      const f = panel.querySelector('#ia-voice-file').files[0];
      if (!f) return toast('Escolha a gravação');
      const fx = panel.querySelector('#ia-voice-fx').value;
      const ac = new AudioContext();
      const buf = await ac.decodeAudioData(await f.arrayBuffer());
      const src = ac.createBufferSource(); src.buffer = buf;
      src.playbackRate.value = fx === 'grave' ? 0.8 : fx === 'aguda' ? 1.25 : 1;
      const filter = ac.createBiquadFilter();
      filter.type = fx === 'telefone' ? 'bandpass' : 'lowpass';
      filter.frequency.value = fx === 'telefone' ? 1200 : 12000;
      const dest = ac.createMediaStreamDestination();
      src.connect(filter).connect(dest); filter.connect(ac.destination);
      const rec = new MediaRecorder(dest.stream); const chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { download(new Blob(chunks, { type: rec.mimeType }), 'luminacut-voz-' + fx + '.webm'); ac.close(); };
      rec.start(); src.start(); src.onended = () => setTimeout(() => rec.stop(), 150);
      saveHistory('voz efeito', fx); toast('Aplicando efeito e baixando');
    };

    panel.querySelectorAll('[data-ia-studio]').forEach(b => b.onclick = () => {
      const tema = panel.querySelector('#ia-studio-theme').value.trim() || 'seu tema';
      const nome = b.dataset.iaStudio, desc = b.dataset.iaDesc;
      const roteiro = 'Gancho: ' + tema + ' sem enrolação. Meio: mostre o antes e o depois. Fim: chamada pra comentar e salvar.';
      panel.querySelector('#ia-studio-out').innerHTML =
        '<p class="note"><b>' + esc(nome) + '</b> · ' + esc(desc) + '</p><p class="note">' + esc(roteiro) + '</p>'
        + '<div class="row"><button type="button" class="chip" id="ia-studio-cap">Aplicar gancho na legenda</button>'
        + '<button type="button" class="chip" id="ia-studio-art">Gerar arte do tema</button></div>';
      panel.querySelector('#ia-studio-cap').onclick = () => { if (window.setCaptionText) setCaptionText(tema); toast('Gancho aplicado na legenda'); };
      panel.querySelector('#ia-studio-art').onclick = () => {
        const cv = poster(tema, nome.length);
        out.innerHTML = ''; const img = document.createElement('img'); img.alt = 'Arte ' + nome; img.src = cv.toDataURL('image/png'); out.appendChild(img);
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'chip'; btn.textContent = 'Baixar arte';
        btn.onclick = () => cv.toBlob(x => download(x, 'luminacut-' + nome.toLowerCase() + '.png'), 'image/png'); out.appendChild(btn);
      };
      saveHistory('estúdio ' + nome, tema);
    });

    const flowSave = panel.querySelector('#ia-flow-save');
    if (flowSave) flowSave.onclick = () => {
      const name = panel.querySelector('#ia-flow-name').value.trim();
      const steps = panel.querySelector('#ia-flow-steps').value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!name || !steps.length) return toast('Dê nome e escreva os passos');
      const flows = store.get('luminacut-fluxos', []); flows.push({ name, steps });
      store.set('luminacut-fluxos', flows.slice(-20)); render(); toast('Fluxo salvo neste aparelho');
    };
    panel.querySelectorAll('[data-ia-flow]').forEach(b => b.onclick = () => {
      const flows = store.get('luminacut-fluxos', []); const f = flows[Number(b.dataset.iaFlow)]; if (!f) return;
      const ideia = panel.querySelector('#ia-flow-idea').value.trim() || 'tema';
      const lines = f.steps.map(s => s.replace(/\{\{ideia\}\}/g, ideia));
      panel.querySelector('#ia-flow-out').innerHTML = lines.map((l, i) => '<p class="note">' + (i + 1) + '. ' + esc(l) + '</p>').join('')
        + '<div class="row"><button type="button" class="chip" id="ia-flow-cap">Aplicar 1º passo na legenda</button></div>';
      panel.querySelector('#ia-flow-cap').onclick = () => { if (window.setCaptionText) setCaptionText(lines[0].replace(/^[^:]+:\s*/, '')); toast('Passo aplicado na legenda'); };
      saveHistory('fluxo', f.name + ': ' + ideia);
    });

    const search = panel.querySelector('#ia-search');
    if (search) search.oninput = () => {
      const q = search.value.toLowerCase();
      const hist = store.get('luminacut-estudio-historico', []).filter(x => (x.kind + ' ' + x.title).toLowerCase().includes(q));
      panel.querySelector('#ia-hist').innerHTML = hist.length
        ? hist.map(x => '<p class="note">' + esc(x.kind) + ' · ' + esc(x.title) + '</p>').join('')
        : '<p class="note">Nada encontrado.</p>';
    };
    const clear = panel.querySelector('#ia-hist-clear');
    if (clear) clear.onclick = () => { store.set('luminacut-estudio-historico', []); render(); };
  }

  function open() { render(); panel.classList.add('on'); }
  const lab = document.getElementById('pane-lab');
  if (lab) {
    const card = document.createElement('div'); card.className = 'model-card';
    card.innerHTML = '<b>Estúdio IA</b><p>Imagem, vídeo, voz, música, estúdios e fluxos no aparelho, sem chave. Modelo pesado de difusão/vídeo exige chave paga ou GPU própria e não roda no celular.</p>';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'chip-btn'; btn.textContent = 'Abrir Estúdio IA';
    btn.onclick = open; card.appendChild(btn); lab.appendChild(card);
  }
  const strip = document.getElementById('options-strip');
  if (strip) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = '✦ Estúdio IA';
    btn.setAttribute('aria-label', 'Estúdio IA local: imagem, vídeo, voz e fluxos');
    btn.onclick = open; strip.appendChild(btn);
  }
  window.LuminaEstudioIA = { open, poster };
})();
