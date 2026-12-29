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
/* iPad et iPhone : les iPad récents se présentent comme un Mac avec écran tactile. */
const iOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const installeeIOS=!!dansAppli||navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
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
  /* Sur iPad, l'application enseignante s'ajoute à l'écran d'accueil depuis Safari : pas de fichier à installer. */
  if(iOS){
    el.innerHTML=`<section class="panneau"><h2>Application enseignant sur iPad</h2>
      ${installeeIOS
        ? '<p>Vous utilisez déjà l’application sur l’iPad : elle s’ouvre en plein écran, sans la barre de Safari.</p>'
        : '<p>Sur l’iPad, l’espace enseignant s’installe depuis <b>Safari</b> : touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut), puis <b>Sur l’écran d’accueil</b>. L’icône « PT Admin » s’ajoutera à vos applications et ouvrira cet espace en plein écran.</p>'}
      <ul>
        <li>Les fichiers .apk (Android) et .exe (Windows) ne s’installent pas sur un iPad : ils ne sont pas proposés ici.</li>
        <li>Vous restez connectée avec votre jeton GitHub comme ici. Cochez « Se souvenir sur cet appareil » pour ne pas le retaper.</li>
        <li>Cette page reste réservée à l’espace enseignant : elle n’apparaît jamais sur le site des élèves.</li>
      </ul></section>`;
    return;
  }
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

/* Dans l'application enseignant : vérifier les nouvelles versions à l'ouverture puis toutes les ~6 minutes
   (onglet visible seulement), et afficher un bandeau « Installer la mise à jour ». L'application intercepte
   le téléchargement et installe elle-même le nouveau fichier (apps/desktop/main.js, MainActivity.java). */
if(dansAppli&&!iOS){
  const INTERVALLE=6*60*1000;let minuteur=null,vue='',plusTard='';
  const st=document.createElement('style');st.textContent='.maj-appli{position:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;background:#f6c76b;color:#14213d;padding:10px 16px;font-weight:800}.maj-appli .btn{--c:#14213d}';document.head.appendChild(st);
  async function verifierMaj(){
    if(document.hidden||!A.jeton)return;
    let d;try{d=await derniere()}catch{return}
    const f=d&&(android?d.apk:d.exe);
    const b=document.querySelector('[data-o="applis"]');
    if(!f||!plusRecente(d.version,dansAppli)){document.getElementById('maj-appli')?.remove();if(b)b.textContent=A.onglets.applis.titre;return}
    if(b)b.textContent='Applications • mise à jour';
    if(plusTard===d.version)return;
    if(vue===d.version&&document.getElementById('maj-appli'))return;
    vue=d.version;document.getElementById('maj-appli')?.remove();
    const z=document.createElement('div');z.id='maj-appli';z.className='maj-appli';z.setAttribute('role','status');
    z.innerHTML=`<span>Mise à jour disponible : version ${esc(d.version)} (vous avez la ${esc(dansAppli)}).</span><button type="button" class="btn" data-id="${f.id}">Installer la mise à jour</button><button type="button" class="btn alt petit" id="maj-plus-tard">Plus tard</button>`;
    document.body.prepend(z);
    z.querySelector('[data-id]').onclick=e=>telecharger(e.currentTarget);
    z.querySelector('#maj-plus-tard').onclick=()=>{plusTard=d.version;z.remove()};
  }
  const ouvrir=A.ouvrir;
  A.ouvrir=async(...x)=>{
    await ouvrir(...x);
    verifierMaj();
    if(!minuteur)minuteur=setInterval(verifierMaj,INTERVALLE);
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifierMaj()});
}
})();
