/* LuminaCut — nome do projeto editável no topo (vídeo e foto).
   Tocar no nome no centro da barra superior abre a edição inline.
   Renomear propaga para: topo, home, biblioteca, projeto salvo,
   versões, estado .lcut.json, título da aba e nome dos arquivos
   exportados (vídeo, foto, capa, legenda .srt). */
(function(){"use strict";
const $=id=>document.getElementById(id);
const toast=m=>{if(window.showToast)showToast(m)};
const limpar=n=>String(n||'').replace(/[<>"'`\\/\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,80);
const slug=n=>limpar(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()||'projeto';

const st=document.createElement('style');
st.textContent=
'.lc-nome-btn{cursor:pointer;border-radius:8px;padding:2px 6px;margin:-2px -6px;'
+'display:inline-flex;align-items:center;gap:5px;max-width:100%}'
+'.lc-nome-btn:hover,.lc-nome-btn:focus-visible{background:rgba(255,255,255,.10);outline:2px solid #facc15;outline-offset:1px}'
+'.lc-nome-btn .lc-nome-txt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'.lc-nome-btn svg{width:13px;height:13px;flex:none;opacity:.65;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'
+'.lc-nome-input{font:inherit;font-size:14px;font-weight:700;text-align:center;color:#fff;'
+'background:rgba(255,255,255,.12);border:2px solid #facc15;border-radius:10px;'
+'padding:7px 10px;width:min(62vw,340px);min-height:40px;box-sizing:border-box}';
document.head.appendChild(st);

const LAPIS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
let nomeManualVideo='',nomeManualFoto='';

function rotulo(id){const el=$(id);return el?limpar(el.textContent):''}
function atual(){return rotulo('active-project-name')||'Projeto'}
function atualFoto(){return rotulo('photo-name')||'Foto'}
function arquivo(ext,sufixo,base){
  return slug(base||atual())+(sufixo?'-'+sufixo:'')+'.'+ext;
}

/* Garante lápis + acessibilidade mesmo quando outro módulo troca o textContent.
   CUIDADO: decorar() muta o próprio elemento observado. Sem guarda, o
   MutationObserver se redispara em loop de microtarefas e congela a página
   (foi o congelamento de 01/01). Por isso: flag de reentrância + só
   escrever no DOM quando algo realmente mudou. */
let decorando=false;
function decorar(el,tipo){
  if(!el||decorando||el.dataset.lcNomeEditando)return;
  const span=el.querySelector('.lc-nome-txt');
  const nome=limpar(span?span.textContent:el.textContent)||(tipo==='foto'?'Editor de foto':'Novo projeto');
  decorando=true;
  try{
    if(!span){
      el.textContent='';
      const s=document.createElement('span');s.className='lc-nome-txt';s.textContent=nome;
      el.appendChild(s);el.insertAdjacentHTML('beforeend',LAPIS);
    }else if(span.textContent!==nome){
      span.textContent=nome;
    }
    if(!el.classList.contains('lc-nome-btn'))el.classList.add('lc-nome-btn');
    if(el.getAttribute('role')!=='button')el.setAttribute('role','button');
    if(el.getAttribute('tabindex')!=='0')el.setAttribute('tabindex','0');
    if(el.title!=='Toque para renomear')el.title='Toque para renomear';
    const rotuloAria=(tipo==='foto'?'Foto':'Projeto')+' "'+nome+'". Toque para renomear';
    if(el.getAttribute('aria-label')!==rotuloAria)el.setAttribute('aria-label',rotuloAria);
  }finally{decorando=false}
}
function decorarTudo(){decorar($('active-project-name'),'video');decorar($('photo-name'),'foto')}

/* Nome único entre projetos: a identidade hoje é o nome, duplicar quebra abrir/salvar */
function nomeUnico(nome,ignorar){
  let base=nome,n=2,cand=nome;
  const existe=c=>typeof projects!=='undefined'&&projects.some(p=>p.name===c&&p.name!==ignorar);
  while(existe(cand)){cand=base+' ('+n+')';n++}
  return cand;
}

function renomearVideo(novo){
  novo=limpar(novo);if(!novo){toast('Escreva um nome para o projeto');return atual()}
  const velho=atual();
  novo=nomeUnico(novo,velho);
  if(typeof projects!=='undefined'){
    let achou=false;
    projects.forEach(p=>{
      if(p.name===velho){achou=true;p.name=novo;p.updated='Agora';
        p.updatedAt=new Date().toISOString();
        if(p.state)p.state.name=novo;}
    });
    if(!achou){ /* renomeou antes de importar: cria a casca já com o nome dele */
      projects.unshift({id:'p'+Date.now().toString(36),name:novo,duration:'—',ratio:'9:16',
        updated:'Agora',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
        grad:'linear-gradient(160deg,#334155,#0f172a)',media:{}});
    }
  }
  /* versões salvas com o nome antigo acompanham */
  try{
    const vs=JSON.parse(localStorage.getItem('luminacut-versions')||'[]');
    let mudou=false;
    vs.forEach(v=>{if(v.name===velho){v.name=novo;mudou=true}
      if(v.state&&v.state.name===velho){v.state.name=novo;mudou=true}});
    if(mudou)localStorage.setItem('luminacut-versions',JSON.stringify(vs));
  }catch(e){}
  const el=$('active-project-name');if(el)el.textContent=novo;
  if(rotulo('photo-name')===velho){const pf=$('photo-name');if(pf)pf.textContent=novo}
  nomeManualVideo=novo;
  document.title=novo+' · LuminaCut';
  try{if(window.saveLocal)saveLocal()}catch(e){}
  try{if(window.renderProjects)renderProjects()}catch(e){}
  decorarTudo();
  toast('Projeto renomeado para "'+novo+'"');
  return novo;
}
function renomearFoto(novo){
  novo=limpar(novo);if(!novo){toast('Escreva um nome para a foto');return atualFoto()}
  const velho=atualFoto();
  const el=$('photo-name');if(el)el.textContent=novo;
  nomeManualFoto=novo;
  try{localStorage.setItem('luminacut-foto-nome',novo)}catch(e){}
  if(velho===atual()&&velho!==novo)renomearVideo(novo);
  decorarTudo();
  toast('Foto renomeada para "'+novo+'"');
  return novo;
}

/* Edição inline no próprio topo: Enter confirma, Esc cancela, sair confirma */
function editar(el,tipo){
  if(!el||el.dataset.lcNomeEditando)return;
  const antes=tipo==='foto'?atualFoto():atual();
  el.dataset.lcNomeEditando='1';
  const input=document.createElement('input');
  input.className='lc-nome-input';input.value=antes;input.maxLength=80;
  input.setAttribute('aria-label',tipo==='foto'?'Nome da foto':'Nome do projeto');
  el.style.display='none';
  el.parentNode.insertBefore(input,el.nextSibling);
  input.focus();input.select();
  let fechado=false;
  const fechar=confirmar=>{
    if(fechado)return;fechado=true;
    const v=input.value;
    input.remove();el.style.display='';delete el.dataset.lcNomeEditando;
    if(confirmar&&limpar(v)&&limpar(v)!==antes){
      if(tipo==='foto')renomearFoto(v);else renomearVideo(v);
    }else decorarTudo();
    el.focus&&el.focus();
  };
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();fechar(true)}
    else if(e.key==='Escape'){e.preventDefault();fechar(false)}
    e.stopPropagation();
  });
  input.addEventListener('blur',()=>fechar(true));
  input.addEventListener('click',e=>e.stopPropagation());
}

function ligar(id,tipo){
  const el=$(id);if(!el)return;
  el.addEventListener('click',()=>editar(el,tipo));
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();editar(el,tipo)}
  });
  new MutationObserver(()=>{if(!el.dataset.lcNomeEditando)decorar(el,tipo)})
    .observe(el,{childList:true,characterData:true,subtree:true});
}
ligar('active-project-name','video');
ligar('photo-name','foto');
decorarTudo();

/* Importar mídia não pode apagar o nome que ele deu: reaplica depois dos handlers antigos */
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.files||!t.files[0])return;
  if(t.id==='file-input'&&nomeManualVideo){
    const nome=nomeManualVideo,fileBase=limpar(t.files[0].name.replace(/\.[^.]+$/,''));
    setTimeout(()=>{
      if(atual()!==nome){
        if(typeof projects!=='undefined'){
          /* entrada criada com o nome do arquivo vira o nome dele, sem duplicar a casca */
          const casca=projects.find(p=>p.name===nome);
          for(let i=projects.length-1;i>=0;i--){
            if(projects[i].name===fileBase){
              if(casca&&projects[i]!==casca){Object.assign(casca,projects[i],{name:nome,id:casca.id});projects.splice(i,1)}
              else{projects[i].name=nome;if(projects[i].state)projects[i].state.name=nome}
            }
          }
        }
        const el=$('active-project-name');if(el)el.textContent=nome;
        try{if(window.saveLocal)saveLocal()}catch(err){}
        try{if(window.renderProjects)renderProjects()}catch(err){}
        decorarTudo();
      }
    },700);
  }
  if(t.id==='photo-input'&&nomeManualFoto){
    const nome=nomeManualFoto;
    setTimeout(()=>{const el=$('photo-name');if(el&&atualFoto()!==nome){el.textContent=nome;decorarTudo()}},300);
  }
},true);

/* Abrir outro projeto / começar novo limpa o nome manual da sessão */
const origOpen=window.openProject;
if(typeof origOpen==='function'){
  window.openProject=function(name){nomeManualVideo='';const r=origOpen.apply(this,arguments);
    setTimeout(()=>{document.title=atual()+' · LuminaCut';decorarTudo()},50);return r};
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button');
  if(b&&/Novo vídeo/.test(b.textContent))nomeManualVideo='';
},true);

/* Arquivos exportados levam o nome do projeto, em qualquer rota de exportação */
const clickOriginal=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){
  try{
    const d=this.download||'';
    const m=d.match(/^luminacut(?:-([\w-]+))?\.(mp4|webm|png|srt|wav)$/i);
    if(m){
      const fotoAberta=$('view-photo')&&!$('view-photo').classList.contains('hidden');
      const base=(fotoAberta||m[1]==='foto')?atualFoto():atual();
      const generico=['pro','webcodecs','legenda','legendas','capa','foto','clipe-ia','arte','fundo'];
      const sufixo=m[1]&&!generico.includes(m[1])?m[1]:(m[1]==='capa'?'capa':m[1]==='foto'?'editada':'');
      this.download=arquivo(m[2].toLowerCase(),sufixo,base);
    }
  }catch(e){}
  return clickOriginal.apply(this,arguments);
};

/* Modal de exportação mostra de qual projeto é o arquivo */
const origOpenModal=window.openModal;
if(typeof origOpenModal==='function'){
  window.openModal=function(id){
    const r=origOpenModal.apply(this,arguments);
    if(id==='export-modal'){
      const t=$('export-title');if(t)t.textContent='Exportar "'+atual()+'"';
    }
    return r;
  };
}

window.LuminaNome={atual,atualFoto,arquivo,slug,renomearVideo,renomearFoto,editar};
})();
