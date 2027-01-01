/* Melhorias de interface: foco visível, alvos de toque, rótulos acessíveis automáticos */
(function(){"use strict";
const css=document.createElement('style');css.textContent=`
:focus-visible{outline:3px solid #facc15!important;outline-offset:2px}
button{min-height:44px}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
@media (max-width:480px){.tool-label,button{font-size:max(12px,1em)}}
`;
document.head.appendChild(css);
function rotular(root){(root||document).querySelectorAll('button').forEach(b=>{
 if(!b.getAttribute('aria-label')){const t=(b.title||b.textContent||'').trim().replace(/\s+/g,' ');
  if(t&&t.length<=60)b.setAttribute('aria-label',t);}})}
rotular(); new MutationObserver(()=>rotular()).observe(document.body,{childList:true,subtree:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.modal:not(.hidden)').forEach(m=>m.classList.add('hidden'))}});
window.LuminaInterface={rotular};
})();
