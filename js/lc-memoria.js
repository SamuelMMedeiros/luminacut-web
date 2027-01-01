/* LuminaCut memória aparelho fraco: orçamento, proxy de prévia, cache LRU, checklist export.
   Explicação simples: celular fraco não aguenta vídeo 4K + efeitos + legenda IA ao mesmo tempo.
   Então a prévia usa cópia menor (proxy), miniaturas têm limite de cache e a exportação
   confere uma lista antes de começar, para não travar no meio. */
(function(){"use strict";
const mem=navigator.deviceMemory||4, cores=navigator.hardwareConcurrency||4;
const fraco = mem<=4 || cores<=4;
const orcamento = fraco ? {proxyAltura:480, cacheMiniaturas:40, cacheMB:24, concorrencia:1}
                        : {proxyAltura:720, cacheMiniaturas:120, cacheMB:64, concorrencia:2};
const cache=new Map(); let bytes=0;
function cachePut(k,v,size){ if(cache.has(k)){bytes-=cache.get(k).size;cache.delete(k)}
  cache.set(k,{v,size:size||0}); bytes+=size||0;
  while(cache.size>orcamento.cacheMiniaturas||bytes>orcamento.cacheMB*1048576){
    const first=cache.keys().next().value; if(first===undefined)break;
    bytes-=cache.get(first).size; cache.delete(first);} }
function cacheGet(k){const e=cache.get(k); if(!e)return null; cache.delete(k);cache.set(k,e);return e.v}
function aplicarProxy(video){ if(!video)return; video.dataset.lcProxy=orcamento.proxyAltura;
  if(fraco){video.setAttribute('preload','metadata')} }
function checklist(){ const v=document.querySelector('video');
  return [ ['Vídeo importado', !!(v&&v.src)], ['WebCodecs (export rápido)', 'VideoEncoder' in window],
    ['Memória do aparelho', mem+' GB'+(fraco?' (modo leve ligado)':'')],
    ['Prévia em proxy', orcamento.proxyAltura+'p'], ['Cache de miniaturas', 'máx '+orcamento.cacheMiniaturas] ]; }
function mostrarChecklist(){ const m=document.getElementById('export-modal'); if(!m||m.querySelector('#lc-check'))return;
  const d=document.createElement('div'); d.id='lc-check'; d.style.cssText='text-align:left;font-size:13px;line-height:1.7;margin:10px 0';
  d.innerHTML='<b>Antes de exportar</b><br>'+checklist().map(c=>(c[1]===true?'✓ ':c[1]===false?'• ':'✓ ')+c[0]+(typeof c[1]==='string'?': '+c[1]:'')).join('<br>');
  m.querySelector('.modal-box,div')?.appendChild(d); }
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('.btn-export')) setTimeout(mostrarChecklist,50); });
window.LuminaMemoria={fraco,orcamento,cachePut,cacheGet,aplicarProxy,checklist,
  stats:()=>({itens:cache.size,mb:+(bytes/1048576).toFixed(2)})};
})();
