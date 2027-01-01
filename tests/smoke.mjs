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
console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO OK');
process.exit(fails ? 1 : 0);
