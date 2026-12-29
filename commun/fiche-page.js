/* Page fiche.html : charge la fiche demandée (?f=chemin/vers/Nom.fiche.json) et l'affiche avec FicheMoteur. */
(async()=>{
const p=new URLSearchParams(location.search),f=(p.get('f')||'').replace(/^\/+/,''),main=document.getElementById('fiche');
const ecrire=(id,t)=>{document.getElementById(id).textContent=t};
const joli=n=>n.split('/').pop().replace(/\.fiche\.json$/i,'').replace(/[_-]+/g,' ').trim();
try{
  if(!/^matieres\/[^?#]+\.fiche\.json$/i.test(f)||f.split('/').includes('..'))throw new Error('Fiche introuvable.');
  const r=await fetch(f.split('/').map(encodeURIComponent).join('/'),{cache:'no-store'});
  if(!r.ok)throw new Error('Fiche introuvable.');
  const fiche=await r.json();
  /* couleur et nom de la matière, depuis contenu.json */
  let mat=null;
  try{const c=await (await fetch('contenu.json',{cache:'no-store'})).json();mat=(c.matieres||[]).find(m=>m.id===f.split('/')[1])}catch(e){}
  const coul=fiche.couleur||(mat&&mat.couleur);if(coul)document.documentElement.style.setProperty('--c',coul);
  if(mat)document.getElementById('retour').href='./#'+encodeURIComponent(mat.id);
  const titre=fiche.titre||joli(f);
  /* Le brouillon dépend du profil : attendre le choix du prénom, et recharger si l'élève change. */
  if(window.PratiqueAcces){const id=await PratiqueAcces.pret();
    if(mat&&PratiqueAcces.niveau&&(+mat.niveau||4)!==PratiqueAcces.niveau()&&!(id&&id.apercu))throw new Error('Cette fiche n’est pas pour ta classe.');
    addEventListener('pt-identite',()=>location.reload())}
  ecrire('titre',titre);ecrire('consigne',fiche.consigne||'');document.title=titre;
  const langue=/anglais|english/i.test(f.split('/')[1]+' '+(mat?mat.nom:''))?'en-CA':'fr-CA';
  FicheMoteur.rendre(main,fiche,{activite:f,langue,quandFini:res=>{
    if(window.PratiqueRevision)PratiqueRevision.noter({activite:f,titre,langue:fiche.langue||langue},res);
    if(window.PratiqueSuivi)PratiqueSuivi.envoyer({activite:f,titre,type:'fiche',score:res.score,total:res.total,duree:res.duree,reponses:res.reponses});
  }});
}catch(e){main.innerHTML='<p class="fi-vide">'+(e.message||'Erreur')+' <a href="./">Retour au site</a></p>'}
})();
