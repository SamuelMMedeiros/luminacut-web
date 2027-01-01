/* LuminaCut export rápido: decodificação sequencial (Mediabunny/WebCodecs),
   progresso real por segundos processados, ETA, cancelamento e preset
   rápido como padrão. Sem WebCodecs, cai para gravação em tempo real
   declarada na tela (dura o tempo do vídeo), também com progresso/cancelar. */
(function(){"use strict";
const $=id=>document.getElementById(id);
const PRESETS={
 turbo:{nome:'Turbo',res:720,qualidade:'low',fps:24,kf:4,nota:'720p · 24 fps · o mais rápido: menos quadros p/ codificar, movimento um pouco menos suave'},
 rapido:{nome:'Rápido',res:720,qualidade:'medium',fps:30,kf:4,nota:'720p · até 30 fps · MP4 + AAC, sem acelerar o áudio'},
 qualidade:{nome:'Qualidade',res:1080,qualidade:'high',fps:30,kf:2,nota:'1080p · até 30 fps · MP4 + AAC em qualidade alta'},
 leve:{nome:'Leve',res:480,qualidade:'medium',fps:24,kf:4,nota:'480p · 24 fps · arquivo menor, exporta mais rápido'}};
/* Fila de encode em pipeline: o CanvasSource captura o canvas na hora do
   add() e codifica assíncrono; esperar cada quadro serializa decodificar →
   desenhar → codificar. Com 2–4 em voo, o hardware codifica o quadro N
   enquanto decodificamos/desenhamos o N+1 (backpressure limitado, memória
   sob controle em aparelho fraco). */
const FILA_ENCODE=(navigator.deviceMemory&&navigator.deviceMemory<=4)||
 (navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)?2:4;
let preset=localStorage.getItem('luminacut-export-preset')||'rapido';
if(!PRESETS[preset])preset='rapido';
let cancelado=false,exportando=false,wake=null;
let mbPromise=null;
const carregarMotor=()=>mbPromise||(mbPromise=
 import('https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/+esm')
 .catch(e=>{mbPromise=null;throw e}));

/* ---------- painel de progresso (real, com ETA e cancelar) ---------- */
const css=document.createElement('style');
css.textContent=`
#lc-export-status{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:400;background:#111827;color:#f8fafc;border:1px solid #374151;border-radius:16px;padding:14px;display:none;box-shadow:0 14px 40px rgba(0,0,0,.55)}
#lc-export-status.on{display:block}
#lc-export-status .linha{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
#lc-export-status b{font-size:15px}#lc-exp-pct{font-size:20px;font-weight:850;font-variant-numeric:tabular-nums}
#lc-exp-bar{height:10px;background:#1f2937;border-radius:999px;overflow:hidden;margin:10px 0 8px}
#lc-exp-fill{height:100%;width:0%;background:#facc15;border-radius:999px;transition:width .25s linear}
#lc-exp-detail{font-size:13px;color:#cbd5e1;line-height:1.45;font-variant-numeric:tabular-nums}
#lc-exp-cancel{margin-top:10px;min-height:48px;width:100%;border-radius:999px;border:1px solid #7f1d1d;background:#450a0a;color:#fecaca;font-weight:800;font-size:15px}
#export-preset{width:100%;min-height:48px;border-radius:12px;padding:10px;font-size:15px;margin:4px 0 8px}
#export-preset-note{font-size:13px;line-height:1.45;opacity:.82;margin:0 0 10px}
@media(min-width:900px){#lc-export-status{left:auto;right:18px;width:440px;bottom:18px}}`;
document.head.appendChild(css);
const box=document.createElement('div');
box.id='lc-export-status';box.setAttribute('role','status');box.setAttribute('aria-live','polite');
box.innerHTML='<div class="linha"><b id="lc-exp-title">Exportando</b><span id="lc-exp-pct">0%</span></div>'
 +'<div id="lc-exp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="lc-exp-fill"></div></div>'
 +'<div id="lc-exp-detail">Preparando…</div>'
 +'<button id="lc-exp-cancel" type="button">Cancelar exportação</button>';
document.body.appendChild(box);
$('lc-exp-cancel').onclick=()=>{cancelado=true;
 $('lc-exp-detail').textContent='Cancelando…';$('lc-exp-cancel').disabled=true;};

const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
let t0=0,ultimoDesenho=0;
function progresso(processado,total,fase){
 const agora=performance.now();
 if(agora-ultimoDesenho<250&&processado<total)return;
 ultimoDesenho=agora;
 const pct=total>0?Math.min(100,processado/total*100):0;
 const decorrido=(agora-t0)/1000;
 const eta=processado>0.2&&decorrido>0.5?decorrido/processado*Math.max(0,total-processado):null;
 $('lc-exp-pct').textContent=(pct<10?pct.toFixed(1):Math.round(pct))+'%';
 $('lc-exp-fill').style.width=pct+'%';
 $('lc-exp-bar').setAttribute('aria-valuenow',String(Math.round(pct)));
 $('lc-exp-detail').textContent=fase+' · '+fmt(processado)+' de '+fmt(total)
  +' · passou '+fmt(decorrido)+(eta===null?' · calculando tempo restante…':' · faltam ~'+fmt(eta));
}
function abrirStatus(titulo){
 box.classList.add('on');$('lc-exp-title').textContent=titulo;
 $('lc-exp-cancel').disabled=false;$('lc-exp-cancel').style.display='';
 ultimoDesenho=0;t0=performance.now();
}
function fecharStatus(msg,ok){
 $('lc-exp-pct').textContent=ok?'100%':'—';
 $('lc-exp-fill').style.width=ok?'100%':'0%';
 $('lc-exp-detail').textContent=msg;
 $('lc-exp-cancel').style.display='none';
 setTimeout(()=>box.classList.remove('on'),ok?3500:6000);
}

/* ---------- preset no modal (rápido é o padrão) ---------- */
function montarPreset(){
 const modal=$('export-modal');if(!modal||$('export-preset'))return;
 const res=$('export-res');if(!res)return;
 const lab=document.createElement('label');lab.className='lab';lab.htmlFor='export-preset';
 lab.textContent='Modo de exportação';
 const sel=document.createElement('select');sel.id='export-preset';
 sel.innerHTML=Object.entries(PRESETS).map(([k,p])=>
  '<option value="'+k+'">'+p.nome+(k==='rapido'?' (padrão)':'')+' — '+p.res+'p</option>').join('');
 sel.value=preset;
 const nota=document.createElement('p');nota.id='export-preset-note';
 const aplicar=()=>{preset=sel.value;localStorage.setItem('luminacut-export-preset',preset);
  res.value=String(PRESETS[preset].res);nota.textContent=PRESETS[preset].nota
   +'. O rápido não acelera o vídeo nem o áudio: ele decodifica quadro a quadro '
   +'pelo hardware, então pode terminar antes do tempo do vídeo.';};
 sel.onchange=aplicar;
 res.addEventListener('change',()=>{
  const achado=Object.entries(PRESETS).find(([,p])=>p.res===+res.value);
  if(achado&&achado[0]!==preset){sel.value=achado[0];aplicar();}});
 res.before(lab,sel,nota);aplicar();
}

/* ---------- dados do projeto ---------- */
function clipes(){
 const V=$('real-video');
 let cs=(window.LuminaPro&&LuminaPro.clips&&LuminaPro.clips.length)?LuminaPro.clips.slice():null;
 if(!cs){
  if(!V||!V.src)return null;
  const ini=(typeof trim!=='undefined'&&trim.start)||0;
  const fim=(typeof trim!=='undefined'&&trim.end>ini)?trim.end:(V.duration||0);
  cs=[{url:V.src,start:ini,end:fim,speed:1,transition:'none',transDur:0}];
 }
 return cs.filter(c=>c.url&&c.end>c.start).map(c=>({
  url:c.url,start:Math.max(0,c.start||0),end:c.end,
  speed:c.speed||1,transition:c.transition||'none',transDur:c.transDur||0}));
}
const durClipe=c=>(c.end-c.start)/c.speed;
function dimensoes(res){
 const V=$('real-video');
 const asp=(typeof aspect!=='undefined'&&aspect)||'9:16';
 const [a,b]=asp.split(':').map(Number);
 let W=a>=b?res:Math.round(res*a/b),H=a>=b?Math.round(res*b/a):res;
 /* não inventa pixel: se a fonte é menor, exporta no tamanho dela */
 const sw=V.videoWidth||0,sh=V.videoHeight||0;
 if(sw&&sh){const k=Math.min(1,sw/W,sh/H);if(k<1){W=Math.round(W*k);H=Math.round(H*k);}}
 W=Math.max(2,W-W%2);H=Math.max(2,H-H%2);
 return{W,H};
}
function desenhar(ctx,sample,W,H,gt,clipe,indice){
 ctx.fillStyle=(typeof bgColor!=='undefined'&&bgColor)||'#000';ctx.fillRect(0,0,W,H);
 const V=$('real-video');
 try{ctx.filter=V.style.filter||'none'}catch(e){}
 const sw=sample.displayWidth||sample.codedWidth,sh=sample.displayHeight||sample.codedHeight;
 const zoom=(typeof fx!=='undefined'&&fx.zoom)||100;
 const rot=(typeof fx!=='undefined'&&fx.rot)||0;
 const op=(typeof fx!=='undefined'&&fx.opacity!=null)?fx.opacity/100:1;
 const into=(sample.timestamp-clipe.start)/clipe.speed;
 let alpha=op,desloca=0;
 if(indice>0&&clipe.transDur>0&&into<clipe.transDur){
  if(clipe.transition==='fade'||clipe.transition==='black')alpha=op*Math.max(0,into/clipe.transDur);
  if(clipe.transition==='slide')desloca=(1-into/clipe.transDur)*W*.15;
 }
 const sc=Math.min(W/sw,H/sh)*zoom/100,dw=sw*sc,dh=sh*sc;
 ctx.save();ctx.globalAlpha=alpha;
 ctx.translate(W/2+desloca,H/2);ctx.rotate(rot*Math.PI/180);
 sample.draw(ctx,-dw/2,-dh/2,dw,dh);
 ctx.restore();ctx.filter='none';ctx.globalAlpha=1;
 const segs=(window.LuminaPro&&LuminaPro.segs)||[];
 /* ponteiro no segmento atual: gt só avança, sem varrer a lista por quadro */
 if(desenhar._segs!==segs){desenhar._segs=segs;desenhar._i=0}
 while(desenhar._i<segs.length&&gt>segs[desenhar._i].end)desenhar._i++;
 const cand=segs[desenhar._i];
 const seg=(cand&&gt>=cand.start&&gt<=cand.end)?cand:null;
 const txt=seg?seg.text:(segs.length?'':((typeof caption!=='undefined'&&caption.text)||''));
 const mostrarTexto=typeof layer==='undefined'||layer.showText;
 if(txt&&mostrarTexto&&typeof caption!=='undefined'&&window.drawCaptionBox){
  /* mesma caixa selecionável do player: x/y/largura/altura/giro */
  drawCaptionBox(ctx,W,H,txt);
 }
 if(window.drawOvEls)try{drawOvEls(ctx,W,H,'video')}catch(e){}
}

/* ---------- áudio mixado respeitando corte/velocidade ---------- */
async function mixarAudio(cs,total){
 const sr=44100,V=$('real-video'),AU=$('real-audio');
 const off=new OfflineAudioContext(2,Math.max(1,Math.ceil(sr*total)),sr);
 const cache=new Map();let algum=false,desloc=0;
 const decodificar=async url=>{
  if(cache.has(url))return cache.get(url);
  const ab=await(await fetch(url)).arrayBuffer();
  const dec=await off.decodeAudioData(ab.slice(0));
  cache.set(url,dec);return dec;};
 for(const c of cs){
  if(cancelado)throw new Error('cancelado');
  try{
   const dec=await decodificar(c.url);
   const src=off.createBufferSource();src.buffer=dec;src.playbackRate.value=c.speed;
   const g=off.createGain();g.gain.value=V.muted?0:(V.volume||1);
   src.connect(g).connect(off.destination);
   src.start(desloc,Math.min(c.start,dec.duration),durClipe(c));
   algum=true;
  }catch(e){if(cancelado)throw e;/* clipe sem áudio decodificável: segue */}
  desloc+=durClipe(c);
 }
 if(AU&&AU.src){
  try{
   const dec=await decodificar(AU.src);
   const adv=window.LuminaAudioAdv?LuminaAudioAdv.state:null;
   const ini=Math.max(0,(adv&&adv.offset)||0);
   const corteIni=Math.max(0,(adv&&adv.trimStart)||0);
   const corteFim=(adv&&adv.trimEnd>corteIni)?adv.trimEnd:dec.duration;
   const len=Math.max(.05,Math.min(corteFim-corteIni,total-ini));
   if(len>0){
    const src=off.createBufferSource();src.buffer=dec;
    const g=off.createGain();const base=AU.volume||1;
    const fadeIn=(adv&&adv.fadeIn)||0,fadeOut=(adv&&adv.fadeOut)||0;
    g.gain.setValueAtTime(fadeIn>0?0.0001:base,ini);
    if(fadeIn>0)g.gain.linearRampToValueAtTime(base,ini+Math.min(fadeIn,len));
    if(fadeOut>0){g.gain.setValueAtTime(base,Math.max(ini,ini+len-fadeOut));
     g.gain.linearRampToValueAtTime(0.0001,ini+len);}
    src.connect(g).connect(off.destination);
    src.start(ini,Math.min(corteIni,dec.duration),len);
    algum=true;
   }
  }catch(e){if(cancelado)throw e;}
 }
 return algum?off.startRendering():null;
}

/* ---------- caminho rápido: decodificação sequencial + encode hardware ---------- */
async function exportRapido(cs,total){
 const p=PRESETS[preset],{W,H}=dimensoes(p.res);
 progresso(0,total,'Carregando motor e mixando áudio em paralelo');
 /* motor (rede) e mixagem de áudio (CPU) ao mesmo tempo, não em fila */
 const [MB,audio]=await Promise.all([carregarMotor(),
  mixarAudio(cs,total).catch(e=>{if(cancelado)throw e;return null})]);
 if(cancelado)throw new Error('cancelado');
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d',{alpha:false,desynchronized:true});
 const output=new MB.Output({format:new MB.Mp4OutputFormat(),target:new MB.BufferTarget()});
 const vs=new MB.CanvasSource(cv,{codec:'avc',quality:new MB.Quality(p.qualidade),
  alpha:'discard',bitrateMode:'variable',keyFrameInterval:p.kf||4,
  hardwareAcceleration:'prefer-hardware'});
 output.addVideoTrack(vs,{frameRate:p.fps||30});
 let as=null;
 if(audio){as=new MB.AudioBufferSource({codec:'aac',quality:new MB.Quality(p.qualidade)});
  output.addAudioTrack(as);}
 await output.start();
 const audioPronto=as?as.add(audio).then(()=>as.close()):Promise.resolve();
 let desloc=0,quadros=0;
 const pendentes=[]; /* pipeline de encode com backpressure limitado */
 const blobs=new Map();
 try{
  for(let i=0;i<cs.length;i++){
   const c=cs[i];
   if(!blobs.has(c.url))blobs.set(c.url,await(await fetch(c.url)).blob());
   const blob=blobs.get(c.url);
   const input=new MB.Input({formats:MB.ALL_FORMATS,source:new MB.BlobSource(blob)});
   const track=await input.getPrimaryVideoTrack();
   if(!track||!(await track.canDecode()))throw new Error('codec não decodificável aqui');
   const sink=new MB.VideoSampleSink(track,{hardwareAcceleration:'prefer-hardware'});
   let proximo=0; /* teto de fps do preset na saída */
   const passo=1/(p.fps||30);
   for await(const sample of sink.samples(c.start,c.end)){
    if(cancelado){sample.close();throw new Error('cancelado');}
    const gt=desloc+(sample.timestamp-c.start)/c.speed;
    if(gt+0.001<proximo){sample.close();continue;}
    try{desenhar(ctx,sample,W,H,gt,c,i)}finally{sample.close()}
    const dur=Math.max(passo,(sample.duration||passo)/c.speed);
    /* não espera este quadro: só segura quando a fila enche */
    const envio=vs.add(Math.max(0,gt),dur);envio.catch(()=>{});
    pendentes.push(envio);
    if(pendentes.length>=FILA_ENCODE)await pendentes.shift();
    proximo=gt+passo;quadros++;
    progresso(Math.min(total,gt),total,'Renderizando '+W+'×'+H+' · '+quadros+' quadros');
   }
   try{input.dispose&&input.dispose()}catch(e){}
   desloc+=durClipe(c);
   progresso(Math.min(total,desloc),total,'Renderizando '+W+'×'+H);
  }
  await Promise.all(pendentes); /* drena a fila antes de fechar */
  vs.close();await audioPronto;
  progresso(total,total,'Fechando o arquivo MP4');
  await output.finalize();
 }catch(e){
  pendentes.forEach(pr=>pr.catch(()=>{}));
  try{await output.cancel()}catch(_){}
  throw e;
 }
 return{blob:new Blob([output.target.buffer],{type:'video/mp4'}),W,H,quadros,comAudio:!!audio};
}

/* ---------- reserva: tempo real, declarado, sem aviso a cada quadro ---------- */
async function exportTempoReal(cs,total){
 const V=$('real-video'),AU=$('real-audio');
 const p=PRESETS[preset],{W,H}=dimensoes(p.res);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d',{alpha:false,desynchronized:true});
 const stream=cv.captureStream(0);
 const faixa=stream.getVideoTracks()[0];
 /* reserva: só o áudio do vídeo (trilha extra entra na rota rápida) */
 try{const s=V.captureStream&&V.captureStream();
  s&&s.getAudioTracks().forEach(t=>stream.addTrack(t));}catch(e){}
 const mime=['video/mp4','video/webm;codecs=vp9','video/webm']
  .find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
 if(!mime)throw new Error('exportação não suportada neste navegador');
 const rec=new MediaRecorder(stream,{mimeType:mime,
  videoBitsPerSecond:p.res>=1080?12000000:p.res>=720?6000000:3000000});
 const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
 const parado=new Promise(r=>rec.onstop=r);
 rec.start(500);
 let desloc=0;
 try{
  for(let i=0;i<cs.length;i++){
   const c=cs[i];
   if(V.src!==c.url)V.src=c.url;
   V.playbackRate=c.speed;
   await new Promise(r=>{const ok=()=>{V.removeEventListener('seeked',ok);r()};
    V.addEventListener('seeked',ok);V.currentTime=c.start;setTimeout(r,600);});
   await V.play().catch(()=>{});
   let ultimo=0;
   await new Promise(done=>{
    const passo=agora=>{
     if(cancelado||V.currentTime>=c.end-.03||V.paused){V.pause();done();return;}
     if(agora-ultimo>=33){ultimo=agora;
      const falso={displayWidth:V.videoWidth,displayHeight:V.videoHeight,
       timestamp:V.currentTime,draw:(x,dx,dy,dw,dh)=>x.drawImage(V,dx,dy,dw,dh)};
      desenhar(ctx,falso,W,H,desloc+(V.currentTime-c.start)/c.speed,c,i);
      if(faixa.requestFrame)faixa.requestFrame();
      progresso(desloc+(V.currentTime-c.start)/c.speed,total,
       'Gravando em tempo real (sem WebCodecs aqui)');}
     requestAnimationFrame(passo);};
    requestAnimationFrame(passo);});
   if(cancelado)throw new Error('cancelado');
   desloc+=durClipe(c);
  }
 }finally{
  if(rec.state!=='inactive')rec.stop();
 }
 await parado;
 if(cancelado)throw new Error('cancelado');
 return{blob:new Blob(chunks,{type:mime}),W,H,quadros:0,comAudio:true,
  ext:mime.includes('mp4')?'mp4':'webm'};
}

async function exportar(){
 if(exportando)return;
 montarPreset();
 const cs=clipes();
 if(window.closeModal)closeModal('export-modal');
 if(!cs){if(window.showToast)showToast('Importe um vídeo primeiro');return;}
 const total=cs.reduce((a,c)=>a+durClipe(c),0);
 exportando=true;cancelado=false;
 const V=$('real-video');const estavaTocando=!V.paused;V.pause();
 try{wake=await navigator.wakeLock?.request('screen')}catch(e){}
 abrirStatus('Exportando · '+PRESETS[preset].nome);
 progresso(0,total,'Preparando');
 try{
  let r,rota;
  if('VideoEncoder' in window){
   try{r=await exportRapido(cs,total);rota='rápida (hardware)';}
   catch(e){
    if(cancelado||/cancelado/.test(e.message))throw e;
    progresso(0,total,'Motor rápido indisponível ('+e.message+'); usando tempo real');
    t0=performance.now();
    r=await exportTempoReal(cs,total);rota='tempo real (reserva)';
   }
  }else{
   r=await exportTempoReal(cs,total);rota='tempo real (sem WebCodecs)';
  }
  const nome=window.LuminaNome?LuminaNome.arquivo(r.ext||'mp4',preset):'luminacut-'+preset+'.'+(r.ext||'mp4');
  if(window.LuminaShare)LuminaShare.oferecer(r.blob,nome);
  else{const a=document.createElement('a');
  a.href=URL.createObjectURL(r.blob);a.download=nome;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
  const seg=((performance.now()-t0)/1000).toFixed(1).replace('.',',');
  fecharStatus('Pronto em '+seg+'s · '+r.W+'×'+r.H+' · '
   +(r.blob.size/1048576).toFixed(1).replace('.',',')+' MB · rota '+rota
   +(r.comAudio?' · com áudio':' · fonte sem áudio decodificável')
   +'. Escolha onde enviar ou baixar.',true);
  if(window.showToast)showToast('Vídeo exportado sem marca d’água');
 }catch(e){
  if(cancelado||/cancelado/.test(e.message))
   fecharStatus('Exportação cancelada. Nada foi baixado; seu projeto continua como estava.',false);
  else fecharStatus('Não consegui exportar: '+e.message+'. Tente o modo Leve ou um vídeo mais curto.',false);
 }finally{
  exportando=false;
  try{await wake?.release()}catch(e){}
  if(estavaTocando)V.play().catch(()=>{});
 }
}

montarPreset();
new MutationObserver(()=>montarPreset()).observe(document.body,{childList:true,subtree:true});
/* pré-carrega o motor quando a pessoa abre o modal de exportar:
   a rede anda enquanto ela escolhe o modo, não depois de tocar Exportar */
document.addEventListener('pointerdown',e=>{
 if(e.target.closest&&e.target.closest('.btn-export,[data-passo="Exportar"]'))
  carregarMotor().catch(()=>{});
},true);
window.exportVideo=exportar;
window.LuminaExport={exportar,PRESETS,FILA_ENCODE,get preset(){return preset},
 progressoETA:(processado,total,decorrido)=>processado>0?decorrido/processado*Math.max(0,total-processado):null};
})();
