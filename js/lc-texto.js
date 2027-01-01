/* LuminaCut: texto/legenda do player como elemento de verdade.
   A legenda (inclusive segmentos sincronizados) tem caixa própria
   {x,y,w,h,rot} em % do quadro: toque seleciona, arrastar move,
   alças laterais/cantos mudam largura/altura, alça de cima gira.
   A mesma caixa é desenhada na exportação (drawCaptionBox). */
(function(){"use strict";
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const r1=v=>Math.round(v*10)/10;

function box(){
 if(typeof caption==="undefined")return{x:50,y:82,w:84,h:12,rot:0};
 if(!caption.box||typeof caption.box!=="object")
  caption.box={x:50,y:caption.pos||82,w:84,h:12,rot:0};
 const b=caption.box;
 b.x=clamp(+b.x||50,0,100);b.y=clamp(+b.y||82,0,100);
 b.w=clamp(+b.w||84,12,100);b.h=clamp(+b.h||12,5,80);
 b.rot=clamp(+b.rot||0,-180,180);
 caption.pos=b.y; /* compat: posição vertical antiga = centro Y */
 return b;
}
function aplicarGeometria(){
 const c=$("preview-caption");if(!c)return;
 const b=box(),escala=(typeof layer!=="undefined"&&layer.scale)||100;
 c.style.left=b.x+"%";c.style.top=b.y+"%";c.style.right="auto";c.style.bottom="auto";
 c.style.width=b.w+"%";c.style.minHeight=b.h+"%";
 c.style.display="flex";c.style.alignItems="center";c.style.justifyContent="center";
 c.style.boxSizing="border-box";c.style.overflowWrap="break-word";
 c.style.transform="translate(-50%,-50%) rotate("+b.rot+"deg) scale("+(escala/100)+")";
 let visivel=!!(caption.text&&(typeof layer==="undefined"||layer.showText));
 if(visivel&&caption.start!=null){
  const t=(window.LuminaPro&&LuminaPro.clips&&LuminaPro.clips.length)
   ?LuminaPro.globalTime():((document.getElementById("real-video")||{}).currentTime||0);
  visivel=t>=caption.start&&(caption.end==null||t<=caption.end);
 }
 c.style.visibility=visivel?"":"hidden";
 sincronizarAlcas(visivel);
}

/* ---------- alças de seleção sobre o player ---------- */
let sel=false,overlay=null;
const css=document.createElement("style");
css.textContent=`
#preview-caption{pointer-events:none}
#lc-cap-box{position:absolute;z-index:12;touch-action:none;cursor:grab;box-sizing:border-box}
#lc-cap-box.sel{outline:2px dashed #facc15;outline-offset:2px}
#lc-cap-box .lc-h{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;
 background:#facc15;color:#111;font-size:14px;font-weight:900;display:none;align-items:center;
 justify-content:center;touch-action:none;box-shadow:0 2px 8px rgba(0,0,0,.55);z-index:2}
#lc-cap-box.sel .lc-h{display:flex}
#lc-cap-box .lc-h[data-h="rot"]{left:50%;top:-30px;margin-top:-14px}
#lc-cap-box .lc-h[data-h="n"]{left:50%;top:0;cursor:ns-resize}
#lc-cap-box .lc-h[data-h="s"]{left:50%;top:100%;cursor:ns-resize}
#lc-cap-box .lc-h[data-h="w"]{left:0;top:50%;cursor:ew-resize}
#lc-cap-box .lc-h[data-h="e"]{left:100%;top:50%;cursor:ew-resize}
#lc-cap-box .lc-h[data-h="nw"]{left:0;top:0;cursor:nwse-resize}
#lc-cap-box .lc-h[data-h="ne"]{left:100%;top:0;cursor:nesw-resize}
#lc-cap-box .lc-h[data-h="sw"]{left:0;top:100%;cursor:nesw-resize}
#lc-cap-box .lc-h[data-h="se"]{left:100%;top:100%;cursor:nwse-resize}`;
document.head.appendChild(css);

function montarOverlay(){
 if(overlay)return overlay;
 const palco=$("video-canvas");if(!palco)return null;
 overlay=document.createElement("div");
 overlay.id="lc-cap-box";
 overlay.setAttribute("role","button");overlay.tabIndex=0;
 overlay.setAttribute("aria-label","Legenda no player: toque para selecionar, arraste para mover, alças mudam largura, altura e giro");
 overlay.innerHTML='<span class="lc-h" data-h="rot" aria-hidden="true">↻</span>'
  +["nw","n","ne","w","e","sw","s","se"].map(h=>
   '<span class="lc-h" data-h="'+h+'" aria-hidden="true">⤡</span>').join("");
 palco.appendChild(overlay);
 overlay.addEventListener("pointerdown",iniciarArrasto);
 overlay.addEventListener("keydown",e=>{
  const b=box(),passo=e.shiftKey?5:1;let usado=true;
  if(e.key==="ArrowLeft")b.x=clamp(b.x-passo,0,100);
  else if(e.key==="ArrowRight")b.x=clamp(b.x+passo,0,100);
  else if(e.key==="ArrowUp")b.y=clamp(b.y-passo,0,100);
  else if(e.key==="ArrowDown")b.y=clamp(b.y+passo,0,100);
  else if(e.key==="Enter"||e.key===" "){selecionar(true)}
  else usado=false;
  if(usado){e.preventDefault();aplicarGeometria();if(window.saveLocal)saveLocal();atualizarInspetor();}
 });
 /* tocar fora da legenda desseleciona */
 palco.addEventListener("pointerdown",e=>{
  if(sel&&!overlay.contains(e.target)&&!e.target.closest(".ov-el"))selecionar(false);
 });
 return overlay;
}
function sincronizarAlcas(visivel){
 const o=montarOverlay();if(!o)return;
 const b=box();
 o.style.display=visivel?"block":"none";
 o.style.left=(b.x-b.w/2)+"%";o.style.top=(b.y-b.h/2)+"%";
 o.style.width=b.w+"%";o.style.height=b.h+"%";
 o.style.transform="rotate("+b.rot+"deg)";
 o.classList.toggle("sel",sel);
 o.setAttribute("aria-pressed",String(sel));
}
function selecionar(v){
 sel=v;sincronizarAlcas(!!(typeof caption!=="undefined"&&caption.text));
 if(v)abrirInspetor();
}
function iniciarArrasto(e){
 e.preventDefault();e.stopPropagation();
 const palco=$("video-canvas"),rect=palco.getBoundingClientRect();
 const modo=(e.target.dataset&&e.target.dataset.h)||"move";
 if(!sel)selecionar(true);
 const b=box(),orig={...b},sx=e.clientX,sy=e.clientY;
 const cx=rect.left+b.x/100*rect.width,cy=rect.top+b.y/100*rect.height;
 const a0=Math.atan2(sy-cy,sx-cx)*180/Math.PI;
 const rad=-orig.rot*Math.PI/180;
 function mover(ev){
  /* deslocamento no eixo da caixa (respeita o giro) */
  const dx=(ev.clientX-sx)/rect.width*100,dy=(ev.clientY-sy)/rect.height*100;
  const lx=dx*Math.cos(rad)-dy*Math.sin(rad),ly=dx*Math.sin(rad)+dy*Math.cos(rad);
  if(modo==="move"){b.x=clamp(orig.x+dx,0,100);b.y=clamp(orig.y+dy,0,100)}
  else if(modo==="rot"){
   b.rot=Math.round(clamp(orig.rot+(Math.atan2(ev.clientY-cy,ev.clientX-cx)*180/Math.PI-a0),-180,180));
  }else{
   /* borda oposta fica fixa: centro anda metade do que a caixa cresce */
   if(modo.includes("e")){b.w=clamp(orig.w+lx,12,100);b.x=clamp(orig.x+(b.w-orig.w)/2,0,100)}
   if(modo.includes("w")){b.w=clamp(orig.w-lx,12,100);b.x=clamp(orig.x-(b.w-orig.w)/2,0,100)}
   if(modo.includes("s")){b.h=clamp(orig.h+ly,5,80);b.y=clamp(orig.y+(b.h-orig.h)/2,0,100)}
   if(modo.includes("n")){b.h=clamp(orig.h-ly,5,80);b.y=clamp(orig.y-(b.h-orig.h)/2,0,100)}
  }
  b.x=r1(b.x);b.y=r1(b.y);b.w=r1(b.w);b.h=r1(b.h);
  aplicarGeometria();atualizarInspetor();
 }
 function soltar(){
  removeEventListener("pointermove",mover);removeEventListener("pointerup",soltar);
  if(window.saveLocal)saveLocal();
 }
 addEventListener("pointermove",mover);addEventListener("pointerup",soltar);
}

/* ---------- inspetor da legenda-elemento ---------- */
function abrirInspetor(){
 const titulo=$("tool-panel-title"),corpo=$("tool-panel-body"),folha=$("tool-sheet");
 if(!titulo||!corpo||!folha)return;
 const b=box();
 titulo.textContent="Legenda no player";
 const slider=(id,rotulo,min,max,val,un)=>
  '<label>'+rotulo+'<input id="'+id+'" type="range" min="'+min+'" max="'+max
  +'" step="0.5" value="'+val+'" data-unit="'+un+'"></label>';
 corpo.innerHTML='<div class="controls">'
  +'<p class="sheet-note">Selecionada no player: arraste para mover, alças laterais mudam largura/altura, cantos mudam os dois, ↻ gira. Vale para a legenda e para os segmentos sincronizados, na prévia e na exportação.</p>'
  +slider("lc-cap-x","Posição X (centro)",0,100,b.x,"%")
  +slider("lc-cap-y","Posição Y (centro)",0,100,b.y,"%")
  +slider("lc-cap-w","Largura da caixa",12,100,b.w,"%")
  +slider("lc-cap-h","Altura da caixa",5,80,b.h,"%")
  +slider("lc-cap-rot","Giro",-180,180,b.rot,"°")
  +slider("lc-cap-size","Tamanho da letra",14,40,caption.size||22,"px")
  +'<div class="row"><button class="sheet-chip" id="lc-cap-centro">Centralizar</button>'
  +'<button class="sheet-chip" id="lc-cap-padrao">Caixa padrão</button>'
  +'<button class="sheet-chip" onclick="selectTool(\'captions\')">Estilo / gerar legenda</button></div></div>';
 folha.classList.remove("hidden");
 const ligar=(id,fn)=>{const n=$(id);if(n)n.addEventListener("input",()=>{fn(+n.value);aplicarGeometria();if(window.saveLocal)saveLocal();})};
 ligar("lc-cap-x",v=>box().x=v);ligar("lc-cap-y",v=>box().y=v);
 ligar("lc-cap-w",v=>box().w=v);ligar("lc-cap-h",v=>box().h=v);
 ligar("lc-cap-rot",v=>box().rot=v);
 ligar("lc-cap-size",v=>{caption.size=v;if(window.applyCaption)applyCaption();});
 const bc=$("lc-cap-centro");if(bc)bc.onclick=()=>{const bb=box();bb.x=50;bb.y=82;bb.rot=0;aplicarGeometria();abrirInspetor();if(window.saveLocal)saveLocal();};
 const bp=$("lc-cap-padrao");if(bp)bp.onclick=()=>{caption.box={x:50,y:82,w:84,h:12,rot:0};aplicarGeometria();abrirInspetor();if(window.saveLocal)saveLocal();};
}
function atualizarInspetor(){
 const b=box(),mapa={"lc-cap-x":b.x,"lc-cap-y":b.y,"lc-cap-w":b.w,"lc-cap-h":b.h,"lc-cap-rot":b.rot};
 Object.entries(mapa).forEach(([id,v])=>{const n=$(id);if(n&&document.activeElement!==n){
  n.value=v;n.dispatchEvent(new Event("input",{bubbles:true}));}});
}

/* ---------- desenho na exportação: mesma caixa da prévia ---------- */
function quebrarLinhas(ctx,texto,larguraMax){
 const palavras=String(texto||"").split(/\s+/).filter(Boolean),linhas=[];
 let linha="";
 for(const p of palavras){
  const teste=linha?linha+" "+p:p;
  if(ctx.measureText(teste).width<=larguraMax||!linha)linha=teste;
  else{linhas.push(linha);linha=p;}
 }
 if(linha)linhas.push(linha);
 return linhas.length?linhas:[""];
}
window.drawCaptionBox=function(ctx,W,H,texto){
 if(!texto||typeof caption==="undefined")return;
 if(typeof layer!=="undefined"&&!layer.showText)return;
 const b=box(),escala=((typeof layer!=="undefined"&&layer.scale)||100)/100;
 const bw=b.w/100*W,bh=b.h/100*H;
 ctx.save();
 ctx.translate(b.x/100*W,b.y/100*H);ctx.rotate(b.rot*Math.PI/180);ctx.scale(escala,escala);
 ctx.fillStyle=caption.bg||"rgba(0,0,0,.55)";
 const raio=caption.preset==="Caixa"?10:Math.min(28,bh/2);
 ctx.beginPath();
 if(ctx.roundRect)ctx.roundRect(-bw/2,-bh/2,bw,bh,raio);else ctx.rect(-bw/2,-bh/2,bw,bh);
 ctx.fill();
 const fonte=Math.max(10,(caption.size||22)*H/640);
 ctx.font="800 "+fonte+"px "+(caption.font||"system-ui");
 ctx.fillStyle=caption.color||"#fff";
 ctx.textAlign="center";ctx.textBaseline="middle";
 if(caption.outline){ctx.strokeStyle="#000";ctx.lineWidth=caption.outline*H/320;}
 const linhas=quebrarLinhas(ctx,texto,bw*.92);
 const lh=fonte*1.25,y0=-(linhas.length-1)*lh/2;
 linhas.forEach((l,i)=>{
  if(caption.outline)ctx.strokeText(l,0,y0+i*lh);
  ctx.fillText(l,0,y0+i*lh,bw*.92);
 });
 ctx.restore();
};
window.quebrarLinhasTexto=quebrarLinhas;

/* applyCaption continua dono do estilo; a geometria é daqui */
if(window.applyCaption&&!window.__lcTextoApply){
 window.__lcTextoApply=true;
 const original=window.applyCaption;
 window.applyCaption=function(){original();aplicarGeometria();};
}
montarOverlay();aplicarGeometria();
/* segmentos ligam/desligam o texto fora do applyCaption: mantém alças em dia */
setInterval(()=>{if(typeof caption!=="undefined")aplicarGeometria();},400);
window.LuminaTexto={box,aplicarGeometria,selecionar,abrirInspetor,
 get selecionada(){return sel}};
})();
