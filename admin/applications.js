/* Espace enseignant — onglet « Applications » : télécharger l'application enseignant (Android et Windows).
   Les fichiers sont dans un BROUILLON de release GitHub nommé « Admin x.y.z » : un brouillon n'est visible
   qu'avec un droit d'écriture sur le dépôt, donc seulement ici (jamais sur la page d'accueil des élèves).
   Le lien de téléchargement signé est demandé au serveur de la classe (admin.php?a=appli_lien).
   Dans l'application enseignant elle-même (agent « PratiqueToiAdmin/x.y.z »), l'onglet signale les mises à jour. */
(()=>{
const A=window.ADM,{esc,taille}=A;
const ua=navigator.userAgent;
const dansAppli=(ua.match(/PratiqueToiAdmin\/([\d.]+)/)||[])[1]||'';
const android=/Android/i.test(ua),windows=/Windows/i.test(ua);
const version=t=>String(t||'').replace(/^\D+/,'').split('.').map(n=>parseInt(n,10)||0);
const plusRecente=(a,b)=>{const x=version(a),y=version(b);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0)}return false};

/* Dernière version « Admin x.y.z » parmi les brouillons de release. */
async function derniere(){
  const l=await A.gh('/releases?per_page=50');
  const admin=l.filter(r=>/^admin\b/i.test(r.name||'')).sort((a,b)=>plusRecente(a.name,b.name)?-1:1)[0];
  if(!admin)return null;
  const f=ext=>admin.assets.find(a=>/^Pratique-toi-Admin-/i.test(a.name)&&a.name.toLowerCase().endsWith(ext));
  return {version:(admin.name.match(/[\d.]+/)||[''])[0],apk:f('.apk'),exe:f('.exe'),brouillon:admin.draft};
}

async function telecharger(b){
  const avant=b.textContent;b.disabled=true;b.textContent='Préparation…';
  try{const r=await A.api('appli_lien',null,{asset:b.dataset.id});location.href=r.url}
  catch(e){alert('Téléchargement impossible : '+e.message)}
  finally{setTimeout(()=>{b.disabled=false;b.textContent=avant},3000)}
}

A.ajouterOnglet('applis','Applications',async el=>{
  let d;
  try{d=await derniere()}catch(e){el.innerHTML=`<p class="vide">Impossible de lire les versions : ${esc(e.message)}</p>`;return}
  const bouton=(f,nom,sous,reco)=>f?`<button type="button" class="btn${reco?'':' alt'}" data-id="${f.id}">${nom} — ${sous} (${taille(f.size)})</button>`:'';
  let h='<section class="panneau"><h2>Application enseignant</h2>';
  if(!d||(!d.apk&&!d.exe))h+='<p>Aucune version n’est disponible pour le moment.</p>';
  else{
    if(dansAppli)h+=plusRecente(d.version,dansAppli)
      ?`<p class="pill ko" style="display:inline-block">Mise à jour disponible : version ${esc(d.version)} (vous avez la ${esc(dansAppli)}).</p>`
      :`<p class="pill ok" style="display:inline-block">Votre application est à jour (version ${esc(dansAppli)}).</p>`;
    h+=`<p>L’espace enseignant dans sa propre fenêtre, sur le téléphone ou l’ordinateur. Version ${esc(d.version)}.</p>
    <p style="display:flex;flex-wrap:wrap;gap:10px">${bouton(d.apk,'Android','fichier .apk',android||!windows)}${bouton(d.exe,'Windows','installateur .exe',windows&&!android)}</p>
    <ul>
      <li>Ces fichiers ne sont proposés qu’ici : ils ne figurent pas sur le site des élèves.</li>
      <li>Dans l’application, connectez-vous avec votre jeton GitHub comme ici. Cochez « Se souvenir sur cet appareil » pour rester connectée : ce choix est conservé lors des mises à jour de l’application.</li>
      <li>Android : autorisez l’installation depuis cette source si le téléphone le demande. Windows : si SmartScreen s’affiche, choisissez « Informations complémentaires › Exécuter quand même ».</li>
    </ul>`;
  }
  el.innerHTML=h+'</section>';
  el.querySelectorAll('button[data-id]').forEach(b=>b.onclick=()=>telecharger(b));
});

/* Dans l'application enseignant : signaler une mise à jour sur le titre de l'onglet. */
if(dansAppli){
  const ouvrir=A.ouvrir;
  A.ouvrir=async(...x)=>{
    await ouvrir(...x);
    try{const d=await derniere();if(d&&plusRecente(d.version,dansAppli)){const b=document.querySelector('[data-o="applis"]');if(b)b.textContent='Applications • mise à jour'}}catch{}
  };
}
})();
