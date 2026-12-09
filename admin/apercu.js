/* Aperçu de l'éditeur de fichiers : reçoit {html, base} de l'espace enseignant et l'écrit dans cette page.
   PratiqueSuivi est remplacé par une version factice : rien n'est envoyé depuis l'aperçu. */
(()=>{
if(parent===window)return;
const FAUX=`<script>window.PratiqueSuivi={envoyer:function(d){var p=document.createElement('div');p.textContent='Aperçu : résultat non envoyé ('+(d&&d.score)+' / '+(d&&d.total)+')';p.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#14213d;color:#fff;padding:10px 18px;border-radius:12px;font:700 16px system-ui,sans-serif;z-index:99999';document.body.appendChild(p);setTimeout(function(){p.remove()},4000);return Promise.resolve(false)},demanderIdentite:function(){return Promise.resolve(null)},identite:function(){return null}};<\/script>`;
addEventListener('message',e=>{
  if(e.source!==parent||!e.data||typeof e.data.html!=='string')return;
  const base=typeof e.data.base==='string'&&/^https?:/.test(e.data.base)?`<base href="${e.data.base.replace(/"/g,'%22')}">`:'';
  let h=e.data.html;const tete=base+FAUX;
  const m=h.match(/<head[^>]*>/i);
  if(m)h=h.slice(0,m.index+m[0].length)+tete+h.slice(m.index+m[0].length);
  else if(/^\s*<!doctype/i.test(h)){const f=h.indexOf('>')+1;h=h.slice(0,f)+tete+h.slice(f)}
  else h=tete+h;
  document.open();document.write(h);document.close();
});
parent.postMessage('apercu-pret','*');
})();
