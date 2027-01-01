/* LuminaCut — compartilhar o exportado direto para YouTube, Instagram,
   TikTok ou outros apps.
   APK: intent nativa com pacote do app (ponte LuminaCutNative), salva na
   galeria e abre o app escolhido; sem o app instalado, abre a lista.
   Web: Web Share com arquivo (lista do aparelho); sem suporte, baixa o
   arquivo e abre a página de envio do YouTube. */
(function () {
  'use strict';
  if (window.__lcShare) return; window.__lcShare = true;
  const toast = m => window.showToast ? showToast(m) : console.log(m);
  let atual = null; /* {blob, nome} */

  const css = document.createElement('style');
  css.id = 'lc-share-css';
  css.textContent = `
  #lc-share-sheet{position:fixed;left:8px;right:8px;bottom:calc(10px + env(safe-area-inset-bottom));
    z-index:260;background:#14161c;color:#f8fafc;border:1px solid #2e3440;border-radius:22px;
    padding:16px;box-shadow:0 22px 60px rgba(0,0,0,.65);display:none}
  #lc-share-sheet.on{display:block}
  #lc-share-sheet h3{margin:0 0 4px;font-size:16px}
  #lc-share-sheet p{margin:0 0 12px;font-size:12.5px;color:#a8b0bd;line-height:1.5}
  #lc-share-sheet .lc-share-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #lc-share-sheet button{min-height:54px;border-radius:16px;border:1px solid #39414f;background:#20242e;
    color:#fff;font-size:14px;font-weight:800;cursor:pointer;padding:10px}
  #lc-share-sheet button:active{background:#facc15;color:#111}
  #lc-share-sheet button.lc-share-main{background:#facc15;color:#111;border-color:#facc15}
  #lc-share-sheet button.lc-share-x{grid-column:1/-1;min-height:46px;background:transparent}
  @media(min-width:900px){#lc-share-sheet{left:auto;right:18px;width:420px}}`;
  document.head.appendChild(css);

  const sheet = document.createElement('section');
  sheet.id = 'lc-share-sheet';
  sheet.setAttribute('aria-label', 'Compartilhar vídeo exportado');
  sheet.innerHTML =
    '<h3>Vídeo pronto — enviar para onde?</h3>' +
    '<p id="lc-share-nome"></p>' +
    '<div class="lc-share-grid">' +
    '<button type="button" data-alvo="youtube">▶ YouTube</button>' +
    '<button type="button" data-alvo="instagram">◎ Instagram</button>' +
    '<button type="button" data-alvo="tiktok">♪ TikTok</button>' +
    '<button type="button" data-alvo="outros">↗ Outros apps</button>' +
    '<button type="button" data-alvo="baixar" class="lc-share-main">⬇ Só baixar / salvar</button>' +
    '<button type="button" data-alvo="fechar" class="lc-share-x">Fechar</button>' +
    '</div>';
  document.body.appendChild(sheet);

  const noApp = () => !!window.LuminaCutNative;
  function baixar() {
    if (!atual) return;
    window.__lcShareTarget = '';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(atual.blob);
    a.download = atual.nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function enviar(alvo) {
    if (!atual) return;
    sheet.classList.remove('on');
    if (alvo === 'fechar') return;
    if (alvo === 'baixar') { baixar(); toast('Salvando ' + atual.nome); return; }
    if (noApp()) {
      /* APK: salva na galeria e abre direto o app (intent com pacote) */
      window.__lcShareTarget = alvo;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(atual.blob);
      a.download = atual.nome;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      toast('Salvando na galeria e abrindo o app…');
      return;
    }
    const file = new File([atual.blob], atual.nome, { type: atual.blob.type || 'video/mp4' });
    const rotulo = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', outros: 'outro app' }[alvo] || 'outro app';
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: atual.nome, text: 'Vídeo editado no LuminaCut' });
        toast('Escolha o ' + rotulo + ' na lista do aparelho');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    /* sem Web Share de arquivo: baixa e abre o envio do YouTube */
    baixar();
    if (alvo === 'youtube') {
      window.open('https://www.youtube.com/upload', '_blank', 'noopener');
      toast('Arquivo baixado — envie na página do YouTube que abriu');
    } else {
      toast('Arquivo baixado — abra o ' + rotulo + ' e envie da galeria/downloads');
    }
  }
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-alvo]'); if (!b) return;
    enviar(b.dataset.alvo);
  });

  function oferecer(blob, nome) {
    atual = { blob, nome };
    const p = document.getElementById('lc-share-nome');
    if (p) p.textContent = nome + ' · ' + (blob.size / 1048576).toFixed(1).replace('.', ',') + ' MB' +
      (noApp() ? ' · abre direto no app escolhido' : ' · a lista de apps do aparelho abre em seguida');
    sheet.classList.add('on');
  }
  window.LuminaShare = { oferecer, enviar };
})();
