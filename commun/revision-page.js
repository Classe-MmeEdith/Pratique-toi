/* Page revision.html : la séance de révision de l'élève (commun/revision.js), affichée avec le moteur des fiches. */
(async()=>{
const main=document.getElementById('fiche');
if(window.PratiqueAcces){await PratiqueAcces.pret();addEventListener('pt-identite',()=>location.reload())}
const s=PratiqueRevision.seance(8);
if(!s.cartes.length){
  const n=PratiqueRevision.total(),q=PratiqueRevision.prochaine();
  main.innerHTML='<p class="fi-vide">'+(n?`Bravo, tu as tout révisé pour aujourd’hui ! ${n} question${n>1?'s reviendront':' reviendra'} bientôt (la prochaine : ${new Date(q+'T12:00').toLocaleDateString('fr-CA',{weekday:'long',day:'numeric',month:'long'})}).`
    :'Tu n’as aucune question à revoir. Fais une fiche : les questions manquées viendront ici.')+' <a href="./">Retour au site</a></p>';
  document.querySelector('.fi-prog').hidden=true;return;
}
const reste=PratiqueRevision.dues().length-s.cartes.length;
FicheMoteur.rendre(main,{sections:s.sections},{activite:'revision',
  suite:(reste>0?`<a class="fi-btn" href="revision.html">Continuer (encore ${reste})</a>`:'')+'<a class="fi-btn'+(reste>0?' alt':'')+'" href="./">Retour à l’accueil</a>',
  quandFini:res=>{PratiqueRevision.repondre(s.cartes,res.reponses);if(window.PratiqueSuivi)PratiqueSuivi.marquerJour()}});
})();
