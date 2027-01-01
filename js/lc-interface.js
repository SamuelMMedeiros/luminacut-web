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
/* Fluxo discreto: texto apagado, sem cápsula; só o passo selecionado ganha destaque */
#lc-flow{display:flex;gap:2px;overflow-x:auto;padding:2px 8px;background:transparent;border-bottom:1px solid #1c1c1c;scrollbar-width:none}
#lc-flow::-webkit-scrollbar{display:none}
#lc-flow button{flex:1 0 auto;min-height:44px;padding:6px 10px;border-radius:999px;border:1px solid transparent;background:transparent;color:#8b93a1;font-size:12px;font-weight:600;white-space:nowrap}
#lc-flow button.on{background:#facc15;border-color:#facc15;color:#111;font-weight:800}
#lc-flow button:disabled{opacity:.35}
#lc-flow button b{opacity:.55;margin-right:5px;font-weight:600}
#lc-flow button.on b{opacity:.75}
button[aria-busy="true"]{opacity:.65;pointer-events:none}
button:disabled{cursor:not-allowed}
.empty-note,.empty-preview p{line-height:1.55}
body.kb-open .tool-sheet,body.kb-open #plus-panel,body.kb-open #lc-adv-panel,body.kb-open #lc-fx-panel{max-height:42dvh}
body.kb-open .stage{max-height:34dvh}
input,textarea,select{scroll-margin-bottom:45dvh}
/* Seleção persistente: borda amarela forte não some ao clicar na timeline,
   rolar, abrir painel ou recriar os blocos */
.tl-block.sel{border-color:#facc15!important;box-shadow:0 0 0 2px #facc15 inset,0 0 0 1px #facc15!important;z-index:5}
.ov-el.sel{outline:2px dashed #facc15!important;outline-offset:3px}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
@media (max-width:480px){.tool-label,button{font-size:max(12px,1em)}
 #lc-flow button{padding:6px 8px;font-size:11.5px}
 .tl-head{gap:6px!important;padding:0 10px 4px!important}
 .tl-head b{font-size:12px!important}}
@media(min-width:900px){#lc-flow{justify-content:center;gap:6px}
 #lc-flow button{flex:0 0 auto;padding:6px 16px;font-size:13px}
 .tl-head{max-width:1100px;margin:0 auto;width:100%}}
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
let passoAtual=null; /* null = ainda não escolheu: Mídia sem vídeo, Cortar com vídeo */
function fluxo(){
 const ed=$('view-editor');if(!ed||$('lc-flow'))return;
 const nav=document.createElement('nav');nav.id='lc-flow';
 nav.setAttribute('aria-label','Fluxo de edição');
 PASSOS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';
  b.innerHTML='<b>'+(i+1)+'</b>'+p[0];b.dataset.passo=p[0];
  b.onclick=()=>{passoAtual=i;estadoFluxo();p[1]();};nav.appendChild(b);});
 const top=ed.querySelector('.editor-topbar');
 top?top.after(nav):ed.prepend(nav);
 /* escolher a ferramenta na barra de baixo também move o destaque do fluxo */
 if(window.selectTool&&!window.selectTool.__lcFluxo){
  const original=window.selectTool;
  const mapa={edit:1,captions:2,audio:3,stickers:4,text:4};
  window.selectTool=function(tool){if(tool in mapa){passoAtual=mapa[tool];estadoFluxo();}
   return original.apply(this,arguments);};
  window.selectTool.__lcFluxo=true;
 }
 estadoFluxo();
}
function estadoFluxo(){
 const v=$('real-video'),tem=!!(v&&(v.src||v.currentSrc));
 const atual=passoAtual===null?(tem?1:0):passoAtual;
 document.querySelectorAll('#lc-flow button').forEach((b,i)=>{
  b.classList.toggle('on',i===atual);
  if(i===5)b.disabled=!tem;
  b.setAttribute('aria-current',i===atual?'step':'false');});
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
/* ---------- seleção persistente (timeline + player) ----------
   Clicar na timeline (vazio, rolagem, borda/alça do bloco) não pode apagar
   a borda do elemento selecionado. Guardamos a última seleção e
   reaplicamos se os blocos forem recriados sem ela. */
let selTlMem=null,selElMem=null;
function aplicarSelTl(){
 if(!selTlMem)return;
 const alvo=document.querySelector('.tl-block[data-kind="'+selTlMem.kind+'"][data-index="'+selTlMem.index+'"]');
 if(!alvo)return;
 document.querySelectorAll('.tl-block.sel').forEach(b=>{
  if(b!==alvo){b.classList.remove('sel');b.setAttribute('aria-pressed','false');}});
 alvo.classList.add('sel');alvo.setAttribute('aria-pressed','true');
}
function aplicarSelEl(){
 if(!selElMem||!window.LuminaElements)return;
 const store=LuminaElements.stores.video;
 if(!store.els.some(e=>e.id===selElMem)){selElMem=null;return;}
 if(store.sel&&store.sel!==selElMem)selElMem=store.sel; /* seleção nova legítima vence */
 else if(!store.sel){store.sel=selElMem;LuminaElements.render('video');}
 const n=document.querySelector('#video-elements [data-id="'+selElMem+'"]');
 if(n)n.classList.add('sel');
}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest&&e.target.closest('.tl-block');
 if(b){selTlMem={kind:b.dataset.kind,index:+b.dataset.index};
  /* borda/alça também seleciona na hora (o clique é suprimido no arrasto) */
  aplicarSelTl();}
 const el=e.target.closest&&e.target.closest('#video-elements .ov-el');
 if(el)selElMem=el.dataset.id;
 else if(e.target.id==='video-elements')selElMem=null; /* toque no vazio do player desseleciona de propósito */
},true);
document.addEventListener('click',e=>{
 if(e.target.closest&&e.target.closest('#timeline-wrap,#timeline-scroll,#timeline-inner'))
  setTimeout(()=>{aplicarSelTl();aplicarSelEl();},0);
},true);
const tlScroll=$('timeline-scroll');
if(tlScroll)tlScroll.addEventListener('scroll',()=>{aplicarSelTl();},{passive:true});
let selPendente=false;
new MutationObserver(()=>{
 if(selPendente)return;selPendente=true;
 requestAnimationFrame(()=>{selPendente=false;aplicarSelTl();aplicarSelEl();});
}).observe(document.body,{childList:true,subtree:true});
window.LuminaInterface={rotular,grade,fluxo,estadoFluxo,aplicarSelTl,aplicarSelEl,
 get selTlMem(){return selTlMem}};
})();
