/* Interface LuminaCut (Conselho das 3 IAs): sem CTA flutuante duplicado,
   ícones padronizados, grade 8 + Ver todas, fluxo guiado, estados,
   atalhos e teclado virtual sem cobrir o painel. */
(function(){"use strict";
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.textContent=`
:focus-visible{outline:3px solid #facc15!important;outline-offset:2px}
button{min-height:44px}
svg.ic{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
svg.ic.sm{width:16px;height:16px}
#plus-btn{display:none!important}
.tool-tile .tic{width:52px;height:52px;display:grid;place-items:center;border-radius:16px}
.tool-tile .tname{font-size:12px;font-weight:650;line-height:1.25;text-align:center}
.tools-grid .lc-oculto{display:none!important}
#lc-ver-todas{grid-column:1/-1;min-height:48px;border-radius:14px;border:1px solid #d1d5db;background:#f9fafb;font-weight:800;color:#111827}
#lc-flow{display:flex;gap:6px;overflow-x:auto;padding:8px;background:#0a0a0a;border-bottom:1px solid #262626;scrollbar-width:none}
#lc-flow::-webkit-scrollbar{display:none}
#lc-flow button{flex:1 0 auto;min-height:44px;padding:8px 12px;border-radius:999px;border:1px solid #334155;background:#111827;color:#cbd5e1;font-size:12px;font-weight:750;white-space:nowrap}
#lc-flow button.on{background:#facc15;border-color:#facc15;color:#111}
#lc-flow button:disabled{opacity:.45}
#lc-flow button b{opacity:.65;margin-right:5px}
button[aria-busy="true"]{opacity:.65;pointer-events:none}
button:disabled{cursor:not-allowed}
.empty-note,.empty-preview p{line-height:1.55}
body.kb-open .tool-sheet,body.kb-open #plus-panel,body.kb-open #lc-adv-panel,body.kb-open #lc-fx-panel{max-height:42dvh}
body.kb-open .stage{max-height:34dvh}
input,textarea,select{scroll-margin-bottom:45dvh}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
@media (max-width:480px){.tool-label,button{font-size:max(12px,1em)}}
`;
document.head.appendChild(css);

/* Grade da home: 8 ferramentas + Ver todas (nona célula) */
function grade(){
 const g=$('tools-grid');if(!g||g.dataset.lcGrade)return;g.dataset.lcGrade='1';
 const tiles=[...g.querySelectorAll('.tool-tile')];
 tiles.slice(8).forEach(t=>t.classList.add('lc-oculto'));
 const b=document.createElement('button');b.id='lc-ver-todas';b.type='button';
 b.textContent='Ver todas as ferramentas';b.setAttribute('aria-expanded','false');
 b.onclick=()=>{const aberto=b.getAttribute('aria-expanded')==='true';
  tiles.slice(8).forEach(t=>t.classList.toggle('lc-oculto',aberto));
  b.setAttribute('aria-expanded',String(!aberto));
  b.textContent=aberto?'Ver todas as ferramentas':'Mostrar menos';};
 g.appendChild(b);
}

/* Fluxo guiado do editor: Mídia → Cortar → Legendas → Áudio → Elementos → Exportar */
const PASSOS=[['Mídia',()=>$('file-input').click()],
 ['Cortar',()=>window.selectTool&&selectTool('edit')],
 ['Legendas',()=>window.selectTool&&selectTool('captions')],
 ['Áudio',()=>window.selectTool&&selectTool('audio')],
 ['Elementos',()=>window.selectTool&&selectTool('stickers')],
 ['Exportar',()=>window.openModal&&openModal('export-modal')]];
function fluxo(){
 const ed=$('view-editor');if(!ed||$('lc-flow'))return;
 const nav=document.createElement('nav');nav.id='lc-flow';
 nav.setAttribute('aria-label','Fluxo de edição');
 PASSOS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';
  b.innerHTML='<b>'+(i+1)+'</b>'+p[0];b.dataset.passo=p[0];b.onclick=p[1];nav.appendChild(b);});
 const top=ed.querySelector('.editor-topbar');
 top?top.after(nav):ed.prepend(nav);
 estadoFluxo();
}
function estadoFluxo(){
 const v=$('real-video'),tem=!!(v&&(v.src||v.currentSrc));
 document.querySelectorAll('#lc-flow button').forEach((b,i)=>{
  b.classList.toggle('on',i===(tem?1:0));
  if(i===5)b.disabled=!tem;
  b.setAttribute('aria-current',i===(tem?1:0)?'step':'false');});
 const exp=document.querySelector('.btn-export');
 if(exp&&$('view-editor')&&!$('view-editor').classList.contains('hidden'))exp.disabled=!tem;
}

/* Avançado sem flutuante: chip na faixa de opções do editor */
function avancadoNaFaixa(){
 const strip=$('options-strip'),plus=$('plus-btn');
 if(!strip||!plus||$('lc-avancado-chip'))return;
 const b=document.createElement('button');b.id='lc-avancado-chip';b.type='button';
 b.textContent='Avançado';b.setAttribute('aria-label','Abrir recursos avançados');
 b.onclick=()=>plus.click();strip.appendChild(b);
}

/* Rótulos acessíveis automáticos */
function rotular(root){(root||document).querySelectorAll('button').forEach(b=>{
 if(!b.getAttribute('aria-label')){const t=(b.title||b.textContent||'').trim().replace(/\s+/g,' ');
  if(t&&t.length<=60)b.setAttribute('aria-label',t);}})}
function aplicar(){grade();fluxo();avancadoNaFaixa();rotular();estadoFluxo();}
aplicar();
let pendente=false;
new MutationObserver(()=>{if(pendente)return;pendente=true;
 requestAnimationFrame(()=>{pendente=false;aplicar();});})
 .observe(document.body,{childList:true,subtree:true});

/* Teclado virtual: encolhe palco/painel e traz o campo para a vista */
if(window.visualViewport){
 const vv=visualViewport;
 const kb=()=>{const aberto=vv.height<innerHeight*0.75;
  document.body.classList.toggle('kb-open',aberto);
  document.documentElement.style.setProperty('--vv-height',vv.height+'px');};
 vv.addEventListener('resize',kb);kb();
}
document.addEventListener('focusin',e=>{
 if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
  setTimeout(()=>e.target.scrollIntoView({block:'center',behavior:'smooth'}),250);});

/* Atalhos: Espaço play, [ ] início/fim do corte, ? ajuda, Esc fecha */
document.addEventListener('keydown',e=>{
 const digitando=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
 if(e.key==='Escape'){
  document.querySelectorAll('.modal:not(.hidden)').forEach(m=>m.classList.add('hidden'));
  ['plus-panel','lc-adv-panel','lc-fx-panel'].forEach(id=>$(id)?.classList.remove('on'));
  return;}
 if(digitando||e.ctrlKey||e.metaKey||e.altKey)return;
 const ed=$('view-editor'),noEditor=ed&&!ed.classList.contains('hidden');
 if(e.key==='?'&&window.showToast)
  showToast('Atalhos: Espaço reproduz · [ marca início · ] marca fim · Esc fecha painel');
 if(!noEditor)return;
 if(e.code==='Space'){e.preventDefault();window.togglePlay&&togglePlay();}
 if(e.key==='['&&window.markTrim)markTrim('start');
 if(e.key===']'&&window.markTrim)markTrim('end');
});
window.LuminaInterface={rotular,grade,fluxo,estadoFluxo};
})();
