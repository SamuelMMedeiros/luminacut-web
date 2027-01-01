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
check('módulo export ligado no index', html.includes('js/lc-export.js?v=1'));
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
console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO OK');
process.exit(fails ? 1 : 0);
// (checagens extras rodam acima; módulo memória:)
