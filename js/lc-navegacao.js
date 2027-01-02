/* LuminaCut navegação limpa (reunião 5 agentes de interface + inspiração
   Material 3 Expressive/Google Labs: barra inferior curta, indicador só no
   selecionado, bottom sheet único sem empilhar, progresso discreto).
   Conselho das 6 IAs: externas não consultadas nesta rodada (subagente sem
   navegador logado) — lacuna registrada; Muse arbitrou. */
(function(){"use strict";
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.id='lc-navegacao-css';
css.textContent=`
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
/* player maior: topo/fluxo/transporte enxutos */
#lc-flow{padding:0 6px!important}
#lc-flow button{min-height:34px!important;padding:3px 7px!important;font-size:12px!important}
#view-editor .editor-topbar{padding:2px 10px!important}
#view-editor .transport{padding:0 14px!important}
#view-editor .transport .play-btn{width:38px!important;height:38px!important;min-height:38px!important}
#view-editor .stage{padding:2px 6px!important}
#video-canvas{max-width:min(680px,100%)!important}
/* faixa de opções: uma fileira curta, sem botões gigantes */
#options-strip{padding:2px 6px!important;gap:5px!important}
#options-strip button{min-height:34px!important;padding:4px 10px!important;font-size:12.5px!important;border-radius:999px!important}
/* timeline compacta mas visível */
#view-editor .timeline-wrap{padding:2px 0 4px!important}
#view-editor .timeline-scroll{max-height:min(22dvh,150px)!important}
/* painel único: nunca cobre a barra inferior, altura contida */
#kap-panel,#pro-panel,#plus-panel,#studio-panel,#profinish-panel,
#lc-adv-panel,#lc-fx-panel,#lc-ia-panel,#lc-rec-panel{
 left:8px!important;right:8px!important;width:auto!important;
 bottom:calc(var(--lc-toolbar-h,64px) + 6px)!important;top:auto!important;
 max-height:min(38dvh,360px)!important;overflow:auto!important;
 border-radius:18px!important;z-index:45!important;padding:12px!important}
#view-editor .tool-sheet,#view-photo .tool-sheet{
 max-height:min(28dvh,260px)!important;padding:10px 12px!important;
 border-radius:18px 18px 0 0!important;overflow-y:auto!important}
.tool-sheet h3{margin:0 0 6px!important;font-size:15px!important}
.tool-sheet .controls{gap:8px!important}
.tool-sheet .sheet-note{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px!important;line-height:1.4!important;margin:4px 0!important}
.tool-sheet .sheet-chip{min-height:40px!important;padding:8px 12px!important;font-size:13px!important}
/* barra inferior curta, indicador só no selecionado */
#view-editor .editor-toolbar,#view-photo .editor-toolbar{
 padding:3px 4px calc(3px + env(safe-area-inset-bottom))!important;gap:2px!important;z-index:60!important;position:relative}
#view-editor .editor-toolbar button,#view-photo .editor-toolbar button{
 min-height:50px!important;width:64px!important;padding:4px 2px!important;font-size:11px!important;border-radius:14px!important}
#view-editor .editor-toolbar button.on,#view-photo .editor-toolbar button.on{
 background:#facc15!important;color:#111!important}
/* progresso discreto: pílula fina, uma linha, sem texto longo */
#lc-status{left:10px!important;right:auto!important;max-width:min(78vw,340px)!important;
 bottom:calc(var(--lc-toolbar-h,64px) + 8px)!important;padding:7px 12px!important;
 border-radius:999px!important;z-index:70!important;font-size:12.5px!important}
#lc-status.on{display:flex!important;align-items:center;gap:8px}
#lc-status b{font-size:12.5px!important;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lc-status #lc-status-s{display:none!important}
#lc-status progress{width:72px!important;height:4px!important;flex:none;accent-color:#facc15}
#lc-status .lc-pct{font-variant-numeric:tabular-nums;font-weight:800;color:#facc15;flex:none}
#lc-export-status{left:10px!important;right:10px!important;max-width:420px;margin:0 auto;
 bottom:calc(var(--lc-toolbar-h,64px) + 8px)!important;padding:10px 12px!important;border-radius:16px!important}
#lc-export-status b{font-size:13.5px!important}#lc-exp-pct{font-size:16px!important}
#lc-exp-bar{height:5px!important;margin:6px 0 4px!important}
#lc-exp-detail{font-size:12px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lc-exp-cancel{min-height:40px!important;margin-top:6px!important;font-size:13.5px!important}
#toast{bottom:calc(var(--lc-toolbar-h,64px) + 8px)!important;padding:10px 14px!important;font-size:13px!important}
@media(min-width:900px){
 #kap-panel,#pro-panel,#plus-panel,#studio-panel,#profinish-panel,
 #lc-adv-panel,#lc-fx-panel,#lc-ia-panel,#lc-rec-panel{
  left:auto!important;right:14px!important;width:420px!important;max-height:72dvh!important}
 #lc-status{max-width:360px!important}}
`;
document.head.appendChild(css);

/* mede a barra inferior p/ painel/progresso nunca sobreporem */
function medir(){
 const tb=$('editor-toolbar');
 const h=tb&&tb.offsetHeight?tb.offsetHeight:64;
 document.documentElement.style.setProperty('--lc-toolbar-h',h+'px');
}
medir();addEventListener('resize',medir);

/* painel único: abrir um fecha os outros (sem empilhar janelas) */
const PAINEIS=['kap-panel','pro-panel','plus-panel','studio-panel',
 'profinish-panel','lc-adv-panel','lc-fx-panel','lc-ia-panel','lc-rec-panel'];
let fechando=false;
function aberto(el){
 if(!el)return false;
 if(el.id==='tool-sheet'||el.id==='photo-sheet')
  return !el.classList.contains('hidden');
 return el.classList.contains('on')||
  (el.id==='kap-panel'&&document.body.classList.contains('show-kap'))||
  (el.id==='pro-panel'&&document.body.classList.contains('show-pro'));
}
function fechar(id){
 const el=$(id);if(!el)return;
 el.classList.remove('on');
 if(id==='kap-panel')document.body.classList.remove('show-kap','kap-on');
 if(id==='pro-panel')document.body.classList.remove('show-pro','pro-on');
 if(id==='tool-sheet'||id==='photo-sheet')el.classList.add('hidden');
}
function fecharOutros(exceto){
 if(fechando)return;fechando=true;
 try{
  PAINEIS.forEach(id=>{if(id!==exceto)fechar(id)});
  if(exceto!=='tool-sheet'&&exceto!=='photo-sheet'){
   fechar('tool-sheet');fechar('photo-sheet');
   document.querySelectorAll('#editor-toolbar button.on,#photo-toolbar button.on')
    .forEach(b=>b.classList.remove('on'));
  }
 }finally{fechando=false}
}
function vigiar(){
 [...PAINEIS,'tool-sheet','photo-sheet'].forEach(id=>{
  const el=$(id);if(!el||el.dataset.lcNav)return;el.dataset.lcNav='1';
  new MutationObserver(()=>{
   if(fechando||!aberto(el))return;
   fecharOutros(id);medir();
  }).observe(el,{attributes:true,attributeFilter:['class']});
 });
 /* kap/pro abrem via classe no body */
 new MutationObserver(()=>{
  if(fechando)return;
  if(document.body.classList.contains('show-kap'))fecharOutros('kap-panel');
  else if(document.body.classList.contains('show-pro'))fecharOutros('pro-panel');
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
}
vigiar();
let pend=false;
new MutationObserver(()=>{if(pend)return;pend=true;
 requestAnimationFrame(()=>{pend=false;vigiar();medir();})})
 .observe(document.body,{childList:true,subtree:true});

/* progresso discreto: título curto + % (sem parágrafo) */
function progressoDiscreto(){
 const box=$('lc-status');if(!box)return;
 let pct=box.querySelector('.lc-pct');
 if(!pct){pct=document.createElement('span');pct.className='lc-pct';
  pct.textContent='0%';box.appendChild(pct);}
 const t=$('lc-status-t'),p=$('lc-status-p');
 if(t)t.textContent=t.textContent.replace(/ local transcrevendo| local/i,'').trim()||'Processando';
 if(p)pct.textContent=Math.round(p.value||0)+'%';
}
setInterval(()=>{const b=$('lc-status');
 if(b&&b.classList.contains('on'))progressoDiscreto();},400);

window.LuminaNavegacao={fecharOutros,medir,progressoDiscreto,PAINEIS};
})();
