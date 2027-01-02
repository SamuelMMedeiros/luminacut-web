// Teste de fumaça LuminaCut: sintaxe de todos os scripts, handlers existentes,
// ids sem duplicar, sem pílula Netlify, PWA presente. Rodar: node tests/smoke.mjs
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let fails = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (!ok) fails++; };

const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
check(`scripts encontrados (${scripts.length})`, scripts.length >= 15);
scripts.forEach((s, i) => {
  try { new vm.Script(s); } catch (e) { check(`sintaxe script ${i}: ${e.message}`, false); }
});
check('sintaxe de todos os scripts', fails === 0);

const handlers = new Set([...html.matchAll(/onclick="([A-Za-z_$][\w$]*)\(/g)].map(m => m[1]));
const defs = new Set([
  ...[...html.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]),
  ...[...html.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1]),
]);
const missing = [...handlers].filter(h => !defs.has(h));
check(`handlers onclick existem (faltando: ${missing.join(',') || 'nenhum'})`, missing.length === 0);

const staticHtml = html.slice(0, html.indexOf('<script'));
const ids = [...staticHtml.matchAll(/ id="([a-z][a-z0-9-]*)"/g)].map(m => m[1]);
const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
check(`ids estáticos sem duplicar (${[...new Set(dup)].join(',') || 'ok'})`, dup.length === 0);

check('sem pílula Powered by Netlify', !html.includes('Powered by Netlify'));
check('manifest PWA ligado', html.includes('manifest.webmanifest'));
check('service worker registrado', html.includes('serviceWorker'));
for (const f of ['manifest.webmanifest', 'sw.js', 'icon.svg', 'LICENSE', 'VERDADE.md']) {
  check(`arquivo ${f}`, existsSync(new URL('../' + f, import.meta.url)));
}
check('projeto limpo sem legenda fictícia', !html.includes("caption.text='Criando"));

// Export rápido + fluxo discreto (só o passo selecionado em destaque)
const exp = readFileSync(new URL('../js/lc-export.js', import.meta.url), 'utf8');
const iface = readFileSync(new URL('../js/lc-interface.js', import.meta.url), 'utf8');
try { new vm.Script(exp); check('sintaxe js/lc-export.js', true); }
catch (e) { check('sintaxe js/lc-export.js: ' + e.message, false); }
try { new vm.Script(iface); check('sintaxe js/lc-interface.js', true); }
catch (e) { check('sintaxe js/lc-interface.js: ' + e.message, false); }
check('módulo export ligado no index', html.includes('js/lc-export.js?v=4'));
check('preset rápido 720p é o padrão', html.includes('<option value="720" selected>')
  && exp.includes("rapido:{nome:'Rápido',res:720"));
check('export sequencial sem seek quadro a quadro', exp.includes('sink.samples(c.start,c.end)')
  && !exp.includes('V.currentTime=t'));
check('progresso real com ETA e cancelar', exp.includes('faltam ~')
  && exp.includes('Cancelar exportação') && exp.includes('aria-valuenow'));
check('reserva tempo real declarada', exp.includes('Gravando em tempo real (sem WebCodecs aqui)'));
check('fluxo discreto, destaque só no selecionado',
  iface.includes('#lc-flow button{flex:1 0 auto;min-height:44px;padding:6px 10px;border-radius:999px;border:1px solid transparent;background:transparent;color:#8b93a1')
  && iface.includes('#lc-flow button.on{background:#facc15')
  && iface.includes('passoAtual=i'));

// Texto/legenda como elemento selecionável no player
const texto = readFileSync(new URL('../js/lc-texto.js', import.meta.url), 'utf8');
try { new vm.Script(texto); check('sintaxe js/lc-texto.js', true); }
catch (e) { check('sintaxe js/lc-texto.js: ' + e.message, false); }
check('módulo texto ligado no index', html.includes('js/lc-texto.js?v=1'));
check('legenda tem caixa x/y/largura/altura/giro',
  html.includes("box:{x:50,y:82,w:84,h:12,rot:0}")
  && texto.includes('lc-cap-w') && texto.includes('lc-cap-h')
  && texto.includes('data-h="se"') && texto.includes('data-h="rot"'));
check('export desenha a mesma caixa da legenda',
  exp.includes('drawCaptionBox(ctx,W,H,txt)')
  && texto.includes('window.drawCaptionBox')
  && !exp.includes('H*(caption.pos/100)'));
check('texto-elemento com largura/altura no inspetor e export',
  html.includes('Largura da caixa') && html.includes('tx-w')
  && html.includes('quebrarLinhasTexto(ctx,el.content'));

// Alças da timeline usáveis no dedo
check('alça com área de toque 48px e visual pequeno', html.includes('width:48px;z-index:6')
  && html.includes('.lc-tl-handle::before') && html.includes('width:18px'));
check('borda por proximidade do dedo (30px)', html.includes('const near=Math.min(30,rect.width/2)'));
check('corpo só arrasta se selecionado (sem mover sem querer)',
  html.includes("if(!edge&&!b.classList.contains('sel'))return;"));
check('feedback de arrasto: alça ativa, snap e vibração',
  html.includes('lc-edge-active') && html.includes('encaixou') && html.includes('navigator.vibrate(12)'));
check('toque na alça não abre inspetor; arrasto não abre painel fechado',
  html.includes("else if(dr.mode!=='body'){suppressClick=true")
  && html.includes("!sheet.classList.contains('hidden'))tlSelect"));
check('pointercancel desfaz o arrasto', html.includes("addEventListener('pointercancel'") && html.includes('applyDrag(0)'));

// Export mais rápido + seleção persistente
check('pipeline de encode com backpressure limitado',
  exp.includes('pendentes.push(envio)') && exp.includes('FILA_ENCODE')
  && exp.includes('await Promise.all(pendentes)'));
check('áudio e motor em paralelo + pré-carga no modal',
  exp.includes('Promise.all([carregarMotor()') && exp.includes("closest('.btn-export"));
check('preset Turbo 720p 24fps + hardware preferido',
  exp.includes("turbo:{nome:'Turbo',res:720") && exp.includes('fps:24')
  && exp.includes("hardwareAcceleration:'prefer-hardware'") && exp.includes('keyFrameInterval:p.kf'));
check('seleção persistente timeline/player',
  iface.includes('selTlMem') && iface.includes('aplicarSelTl()')
  && iface.includes('.tl-block.sel{border-color:#facc15!important')
  && iface.includes("closest('#timeline-wrap"));
check('painel export PC não estica a tela toda',
  exp.includes('@media(min-width:900px){#lc-export-status{left:auto'));

// Nome do projeto editável no topo, propagando para todos os lugares
const nomeMod = readFileSync(new URL('../js/lc-nome.js', import.meta.url), 'utf8');
try { new vm.Script(nomeMod); check('sintaxe js/lc-nome.js', true); }
catch (e) { check('sintaxe js/lc-nome.js: ' + e.message, false); }
check('módulo nome ligado no index', html.includes('js/lc-nome.js?v=2'));
check('nome sem loop de MutationObserver (congelamento 01/01)',
  nomeMod.includes('let decorando=false')
  && nomeMod.includes('if(!el||decorando||el.dataset.lcNomeEditando)return')
  && nomeMod.includes('span.textContent!==nome'));
check('nome no topo clicável com lápis (vídeo e foto)',
  nomeMod.includes("ligar('active-project-name','video')")
  && nomeMod.includes("ligar('photo-name','foto')")
  && nomeMod.includes('Toque para renomear'));
check('renomear propaga projeto/estado/versões/home/biblioteca',
  nomeMod.includes('p.state.name=novo')
  && nomeMod.includes("localStorage.getItem('luminacut-versions')")
  && nomeMod.includes('renderProjects()')
  && nomeMod.includes('document.title=novo'));
check('exportados levam o nome do projeto',
  nomeMod.includes('HTMLAnchorElement.prototype.click')
  && exp.includes('LuminaNome.arquivo(r.ext'));
check('importar mídia não apaga nome dado por ele',
  nomeMod.includes('nomeManualVideo') && nomeMod.includes("t.id==='file-input'"));


// Player vazio com importar no centro + navegação com histórico (voltar)
const navMod = readFileSync(new URL('../js/lc-nav.js', import.meta.url), 'utf8');
try { new vm.Script(navMod); check('sintaxe js/lc-nav.js', true); }
catch (e) { check('sintaxe js/lc-nav.js: ' + e.message, false); }
check('módulo navegação ligado no index', html.includes('js/lc-nav.js?v=3'));
check('ícone importar no centro do player vazio, clicável',
  navMod.includes('lc-import-ico') && navMod.includes("decorateEmpty('empty-preview', 'file-input'")
  && navMod.includes("decorateEmpty('photo-empty', 'photo-input'"));
check('voltar usa histórico de telas e __lcBack p/ Android',
  navMod.includes('history.pushState') && navMod.includes('popstate')
  && navMod.includes('window.__lcBack') && navMod.includes("screen === 'home') return false"));


// Sem texto padrao no player + agulha arrastavel + rolagem vertical + compartilhar
check('sem titulo padrao da composicao no player',
  html.includes("let comp={title:'',start:0") && !html.includes("title:'Título da composição'"));
const agulha = readFileSync(new URL('../js/lc-agulha.js', import.meta.url), 'utf8');
try { new vm.Script(agulha); check('sintaxe js/lc-agulha.js', true); }
catch (e) { check('sintaxe js/lc-agulha.js: ' + e.message, false); }
check('modulo agulha ligado no index', html.includes('js/lc-agulha.js?v=1'));
check('agulha arrastavel com balao de tempo',
  agulha.includes("head.addEventListener('pointerdown', startDrag)") === false
  && agulha.includes('[head, ruler].forEach') && agulha.includes('lc-agulha-tip')
  && agulha.includes("role', 'slider'"));
check('inicio/fim/keyframe na agulha',
  agulha.includes('data-agulha="inicio"') && agulha.includes('data-agulha="fim"')
  && agulha.includes('data-agulha="keyframe"') && agulha.includes("e.key === 'i'"));
check('rolagem vertical da timeline',
  agulha.includes('overflow-y:auto!important') && agulha.includes('touch-action:pan-x pan-y!important'));
const share = readFileSync(new URL('../js/lc-share.js', import.meta.url), 'utf8');
try { new vm.Script(share); check('sintaxe js/lc-share.js', true); }
catch (e) { check('sintaxe js/lc-share.js: ' + e.message, false); }
check('compartilhar YouTube/Instagram/TikTok/outros',
  html.includes('js/lc-share.js?v=1') && share.includes('data-alvo="youtube"')
  && share.includes('data-alvo="instagram"') && share.includes('data-alvo="tiktok"')
  && share.includes('navigator.canShare') && share.includes('__lcShareTarget')
  && exp.includes('LuminaShare.oferecer(r.blob,nome)'));


// Limpeza: título padrão apagado/migrado, excluir, números timeline, tela limpa
const limpeza = readFileSync(new URL('../js/lc-limpeza.js', import.meta.url), 'utf8');
try { new vm.Script(limpeza); check('sintaxe js/lc-limpeza.js', true); }
catch (e) { check('sintaxe js/lc-limpeza.js: ' + e.message, false); }
check('módulo limpeza ligado', html.includes('js/lc-limpeza.js?v=2'));
check('migra/apaga título padrão salvo', limpeza.includes("PADRAO = 'Título da composição'") && limpeza.includes('migrarSalvos'));
check('opção excluir título', limpeza.includes('Excluir título'));
check('números esquerda timeline rolagem vertical', limpeza.includes('lc-tl-gutter') && limpeza.includes('sc.scrollTop = startTop'));
check('tela limpa player maior painéis recolhíveis', limpeza.includes('.add-row{display:none') && limpeza.includes('lc-sheet-min'));


// Estudo 02/01/2027: transcricao local, sem whisper-1 hospedado (desliga 26/02/2027)
check('Whisper local sem servico hospedado', html.includes('Whisper local')
  && html.includes('não usa serviço hospedado de transcrição')
  && !html.includes('whisper-1') && !html.includes('api.openai.com'));
check('modelos Whisper locais leve/preciso/maximo', html.includes('Xenova/whisper-tiny')
  && html.includes('Xenova/whisper-base') && html.includes('Xenova/whisper-small'));

console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO OK');

// Instalável (02/01/2027): PNG/maskable/apple, OG/canonical, atalhos,
// capturas, share_target, file_handlers e armazenamento persistente
const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const iconSrcs = manifest.icons.map(i => i.src + ':' + i.purpose);
check('manifest PNG 192/512 + maskable', iconSrcs.includes('icon-192.png:any')
  && iconSrcs.includes('icon-512.png:any') && iconSrcs.includes('icon-maskable-512.png:maskable'));
for (const f of ['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','og-image.png','screenshot-home.png','screenshot-editor.png','js/lc-pwa.js']) {
  check(`arquivo instalável ${f}`, existsSync(new URL('../' + f, import.meta.url)));
}
check('apple-touch-icon 180 no head', html.includes('rel="apple-touch-icon" href="apple-touch-icon.png"'));
check('canonical + og:image absolutos', html.includes('rel="canonical" href="https://luminacut-web.netlify.app/"')
  && html.includes('property="og:image" content="https://luminacut-web.netlify.app/og-image.png"'));
check('atalhos do ícone (3)', Array.isArray(manifest.shortcuts) && manifest.shortcuts.length === 3);
check('capturas no manifest (2 narrow)', Array.isArray(manifest.screenshots)
  && manifest.screenshots.length === 2 && manifest.screenshots.every(s => s.form_factor === 'narrow'));
check('share_target POST multipart', manifest.share_target && manifest.share_target.method === 'POST'
  && manifest.share_target.enctype === 'multipart/form-data');
check('file_handlers .lcut.json', JSON.stringify(manifest.file_handlers).includes('.lcut.json'));
const pwa = readFileSync(new URL('../js/lc-pwa.js', import.meta.url), 'utf8');
try { new vm.Script(pwa); check('sintaxe js/lc-pwa.js', true); }
catch (e) { check('sintaxe js/lc-pwa.js: ' + e.message, false); }
check('botão instalar + persistente + launchQueue', html.includes('id="lc-install-btn"')
  && pwa.includes('beforeinstallprompt') && pwa.includes('storage.persist')
  && pwa.includes('launchQueue') && pwa.includes('compartilhado'));
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
check('SW recebe compartilhamento com trava de tipo', sw.includes('/compartilhar')
  && sw.includes('SHARE_MAX') && sw.includes('tipoShare'));
if (fails) { console.log(`\n${fails} FALHA(S) no bloco instalável`); process.exit(1); }
console.log('BLOCO INSTALÁVEL OK');

// Estúdio IA local (referência Open Higgsfield MIT, sem código copiado)
const estudio = readFileSync(new URL('../js/lc-estudio-ia.js', import.meta.url), 'utf8');
try { new vm.Script(estudio); check('sintaxe js/lc-estudio-ia.js', true); }
catch (e) { check('sintaxe js/lc-estudio-ia.js: ' + e.message, false); }
check('módulo Estúdio IA ligado', html.includes('js/lc-estudio-ia.js?v=1'));
check('Estúdio IA: criar/video/voz/estudios/fluxos/acervo',
  ['criar','video','voz','estudios','fluxos','acervo'].every(t => estudio.includes("'"+t+"'")));
check('Estúdio IA sem chave/envio e limite declarado',
  estudio.includes('sem chave e sem enviar nada') && estudio.includes('não roda neste celular')
  && !estudio.includes('fetch(') && !estudio.includes('api.openai.com'));
check('Estúdio IA camera/lente/focal/abertura no prompt',
  estudio.includes('ia-camera') && estudio.includes('ia-lens') && estudio.includes('ia-focal') && estudio.includes('ia-aperture'));
check('Estúdio IA foto vira clipe e inicio/fim', estudio.includes('clipFromImages') && estudio.includes('ia-img2'));
check('Estúdio IA voz do aparelho e musica WAV', estudio.includes('speechSynthesis') && estudio.includes('OfflineAudioContext') && estudio.includes('audio/wav'));
check('Estúdio IA cortes da legenda Whisper', estudio.includes('ia-clipping') && estudio.includes('LuminaPro.segs'));

// Integridade local (Conselho 02/01/2027): autosave v2, quota, importação,
// abas, SW com aceite e share com trava de tamanho/total/expiração
const integ = readFileSync(new URL('../js/lc-integridade.js', import.meta.url), 'utf8');
try { new vm.Script(integ); check('sintaxe js/lc-integridade.js', true); }
catch (e) { check('sintaxe js/lc-integridade.js: ' + e.message, false); }
check('modulo integridade ligado', html.includes('js/lc-integridade.js?v=2') && html.includes('js/lc-pwa.js?v=3'));
check('autosave vazio nao apaga rascunho', integ.includes('if (!significativo(s)) return')
  && integ.includes('draft-anterior') && integ.includes('draft-'));
check('autosave transacao completa e falha nao marca salvo',
  integ.includes('tx.oncomplete') && integ.includes('falha não marca como salvo'));
check('recuperacao restaura clipes do IndexedDB e descartar apaga',
  integ.includes("idbGet('luminacut', 'media', c.id)") && integ.includes("st.delete('draft')"));
check('quota visivel e localStorage cheio avisa',
  integ.includes('storage.estimate') && integ.includes('Storage.prototype.setItem')
  && integ.includes('Espaço quase cheio'));
check('importacao validada 5MB sem proto',
  integ.includes('PROJECT_MAX = 5 * 1024 * 1024') && integ.includes("'__proto__'")
  && integ.includes('validarProjeto'));
check('concorrencia abas BroadcastChannel + storage + locks',
  integ.includes("BroadcastChannel('luminacut-integridade')") && integ.includes("e.key === 'luminacut-projects'")
  && integ.includes('navigator.locks'));
check('SW atualiza so com aceite', integ.includes('SKIP_WAITING')
  && integ.includes('Nova versão do LuminaCut pronta') && sw.includes("e.data.tipo === 'SKIP_WAITING'")
  && !sw.includes("addEventListener('install', e => { self.skipWaiting()"));
check('SW casca precache e cacheavel sem query estranha',
  sw.includes('CASCA') && sw.includes('cacheavel') && sw.includes("caches.match('/index.html')"));
check('share trava projeto 5MB foto 50MB total e expira',
  sw.includes('projeto: 5 * 1024 * 1024') && sw.includes('imagem: 50 * 1024 * 1024')
  && sw.includes('SHARE_TTL') && sw.includes('sem-espaco') && sw.includes('compartilhado-novo'));
check('share JSON generico nao entra', sw.includes('JSON genérico não entra'));
check('recebido abre um por vez projeto primeiro',
  pwa.includes('abrindo um por vez') && pwa.includes('projeto primeiro'));
if (fails) { console.log(`\n${fails} FALHA(S) no bloco integridade`); process.exit(1); }
console.log('BLOCO INTEGRIDADE OK');


// Estilos prontos nos recursos existentes + home (metodo Open Higgsfield MIT)
const receitas = readFileSync(new URL('../js/lc-receitas.js', import.meta.url), 'utf8');
try { new vm.Script(receitas); check('sintaxe js/lc-receitas.js', true); }
catch (e) { check('sintaxe js/lc-receitas.js: ' + e.message, false); }
check('modulo Estilos ligado e no SW', html.includes('js/lc-receitas.js?v=2') && sw.includes('/js/lc-receitas.js?v=2'));
check('Estilos prontos na home e no editor, sem termo receita', receitas.includes('lc-home-recipes') && receitas.includes('#pane-edit') && receitas.includes('lc-rec-btn') && receitas.includes('Comece por um estilo pronto') && !/receita/i.test(receitas.replace(/luminacut-receita-atual/g,'')));
check('Estilo aplica formato legenda cor foto camera', receitas.includes('setAspect(r.aspect)') && receitas.includes('caption.preset = r.preset') && receitas.includes('photo.filter = r.filter') && receitas.includes('applyMotion(r.motion)'));
check('Texto vira legenda timeline e narracao', receitas.includes('LuminaPro.segs.splice') && receitas.includes('speechSynthesis') && receitas.includes('renderTimelineSelectables'));
check('Fluxos e acervo reusados sem envio', receitas.includes('luminacut-fluxos') && receitas.includes('luminacut-estudio-historico') && !receitas.includes('fetch('));
if (fails) { console.log(`\n${fails} FALHA(S) no bloco receitas`); process.exit(1); }
check('barra vertical timeline visivel e arrastavel', limpeza.includes('lc-tl-vscroll') && limpeza.includes('lc-vthumb') && limpeza.includes('setPointerCapture') && limpeza.includes('Rolagem vertical da timeline'));
check('recolher so setinha chevron', limpeza.includes('lc-sheet-toggle') && limpeza.includes('m6 9 6 6 6-6') && !limpeza.includes("textContent = 'Recolher'") && html.includes('lc-chev-btn') && !html.includes("textContent='Recolher timeline'"));
console.log('BLOCO ESTILOS OK');
const pwaFn = readFileSync(new URL('../netlify/functions/pwa.mjs', import.meta.url), 'utf8');
const toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');
check('manifest/sw/icon servidos por funcao (raiz publicada nao entrega)',
  toml.includes('/.netlify/functions/pwa?nome=manifest') && toml.includes('/.netlify/functions/pwa?nome=sw')
  && pwaFn.includes('Service-Worker-Allowed'));
if (fails) process.exit(1);

// Navegação limpa: painel único, progresso discreto, player maior
const nav = readFileSync(new URL('../js/lc-navegacao.js', import.meta.url), 'utf8');
try { new vm.Script(nav); check('sintaxe js/lc-navegacao.js', true); }
catch (e) { check('sintaxe js/lc-navegacao.js: ' + e.message, false); }
check('módulo navegação ligado no index', html.includes('js/lc-navegacao.js?v=1'));
check('painel único fecha os outros', nav.includes('fecharOutros') && nav.includes("'kap-panel'") && nav.includes("'tool-sheet'"));
check('painel não cobre barra inferior', nav.includes('--lc-toolbar-h') && nav.includes('max-height:min(38dvh,360px)'));
check('progresso discreto sem parágrafo', nav.includes("#lc-status #lc-status-s{display:none!important}") && nav.includes('lc-pct'));
check('barra inferior curta, destaque só selecionado', nav.includes('min-height:50px!important') && nav.includes('button.on'));
