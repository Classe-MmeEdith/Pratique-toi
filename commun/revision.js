/* « Ma révision » : les questions ratées dans les fiches reviennent plus tard, un peu plus espacées à chaque réussite
   (3 jours, puis 7 jours ; le lendemain si elle est ratée). Trois réussites = question maîtrisée.
   Tout reste sur l'appareil, séparé par élève : rien n'est envoyé au serveur, et les camarades ne le voient pas.
   PratiqueRevision.noter(infos, resultat)  après une fiche (resultat donné par FicheMoteur)
   PratiqueRevision.seance(max)             fiche faite des questions à revoir aujourd'hui (mélange des matières)
   PratiqueRevision.repondre(cartes, reponses)  met à jour les questions après la séance */
(()=>{
if(window.PratiqueRevision)return;
const MAX=150,DELAIS=[1,3,7];
const cle=()=>'pt_revision:'+(window.PratiqueAcces?PratiqueAcces.cleEleve():'anonyme');
const lire=()=>{try{const v=JSON.parse(localStorage.getItem(cle())||'null');if(v&&Array.isArray(v.cartes))return v}catch(e){}return {cartes:[],maitrisees:0}};
const ecrire=v=>{try{localStorage.setItem(cle(),JSON.stringify(v))}catch(e){}};
const jour=(plus=0)=>{const t=new Date();t.setDate(t.getDate()+plus);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
/* Une question est reconnue par son contenu : elle garde son suivi même si l'enseignante réorganise la fiche. */
const signature=(activite,q)=>activite+'|'+JSON.stringify([q.t,q.q,q.texte,q.w,q.o,q.paires,q.items,q.rangees,q.colonnes]);

function avancer(v,c,ok){
  if(!ok){c.boite=0;c.du=jour(1);return}
  c.boite++;
  if(c.boite>=DELAIS.length){v.cartes=v.cartes.filter(x=>x!==c);v.maitrisees=(v.maitrisees||0)+1}
  else c.du=jour(DELAIS[c.boite]);
}
function noter(infos,res){
  const v=lire(),auj=jour();
  (res.reponses||[]).forEach(r=>{
    const x=(res.questions||[])[r.n];if(!x)return;
    const id=signature(infos.activite,x.q),c=v.cartes.find(k=>k.id===id);
    if(c){if(!r.ok){c.boite=0;c.du=auj}else if(c.du<=auj)avancer(v,c,true)}
    else if(!r.ok)v.cartes.push({id,activite:infos.activite,titre:infos.titre,langue:infos.langue||'fr-CA',q:x.q,partie:x.titre,consigne:x.consigne,boite:0,du:auj});
  });
  v.cartes=v.cartes.slice(-MAX);ecrire(v);
}
const dues=()=>{const a=jour();return lire().cartes.filter(c=>c.du<=a)};
/* Les questions d'une même partie restent ensemble, avec leur consigne (qui contient souvent le texte à lire). */
function seance(max=8){
  const l=dues().sort((a,b)=>a.du<b.du?-1:a.du>b.du?1:a.boite-b.boite).slice(0,max),groupes=new Map();
  l.forEach(c=>{const k=c.activite+'|'+(c.partie||'')+'|'+(c.consigne||'');if(!groupes.has(k))groupes.set(k,[]);groupes.get(k).push(c)});
  const g=[...groupes.values()];
  return {cartes:g.flat(),sections:g.map(x=>({titre:x[0].titre+(x[0].partie?' — '+x[0].partie:''),consigne:x[0].consigne||'',langue:x[0].langue,questions:x.map(c=>c.q)}))};
}
function repondre(cartes,reponses){
  const v=lire();
  reponses.forEach(r=>{const c=cartes[r.n]&&v.cartes.find(k=>k.id===cartes[r.n].id);if(c)avancer(v,c,r.ok)});
  ecrire(v);
}
/* Série de jours d'affilée (aujourd'hui ou jusqu'à hier). */
function serie(jours){const s=new Set(jours);let n=0,k=s.has(jour())?0:-1;while(s.has(jour(k))){n++;k--}return n}
window.PratiqueRevision={noter,dues,seance,repondre,serie,total:()=>lire().cartes.length,maitrisees:()=>lire().maitrisees||0,
  prochaine:()=>lire().cartes.map(c=>c.du).sort()[0]||''};
})();
