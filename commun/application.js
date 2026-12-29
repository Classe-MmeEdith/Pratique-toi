/* Applications Pratique-toi (Android et Windows).
   Interroge la dernière « release » GitHub du dépôt au chargement puis toutes les ~6 minutes,
   et affiche les boutons de téléchargement dès qu'une release contient un .apk ou un .exe.
   Dans l'application elle-même (agent utilisateur « PratiqueToiApp/x.y.z »), affiche seulement
   « Mise à jour disponible » si la release est plus récente que l'application : le bouton
   « Installer la mise à jour » est intercepté par l'application, qui télécharge et installe elle-même
   le nouveau fichier (apps/desktop/main.js, MainActivity.java).

   Limite de l'API GitHub sans connexion : 60 requêtes par heure et par adresse IP (toute une école
   partage souvent la même). Pour rester loin de cette limite :
   - la réponse est gardée dans localStorage et partagée entre les onglets (une requête par appareil toutes les 6 min) ;
   - les requêtes suivantes envoient If-None-Match : une réponse 304 (rien de nouveau) ne compte pas dans la limite ;
   - en cas de refus (403/429), on attend 30 minutes avant de réessayer ;
   - rien n'est demandé quand l'onglet est caché. */
(function(){
  const DEPOT='Classe-MmeEdith/Pratique-toi';
  const URL_API='https://api.github.com/repos/'+DEPOT+'/releases/latest';
  const CLE='pt_appli_release';
  const INTERVALLE=6*60*1000, PAUSE_REFUS=30*60*1000;
  const zone=document.getElementById('appli');
  /* L'application enseignant a sa propre page de téléchargement (/admin/, onglet Applications). */
  if(!zone||!window.fetch||/PratiqueToiAdmin\//.test(navigator.userAgent))return;

  const ua=navigator.userAgent;
  const dansAppli=(ua.match(/PratiqueToiApp\/([\d.]+)/)||[])[1]||'';
  /* iPad et iPhone : les iPad récents se présentent comme un Mac avec écran tactile. */
  const iOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  /* Sur iPad, le site s'installe depuis Safari (« Sur l'écran d'accueil ») : jamais de .apk ni de .exe. */
  if(iOS){
    const installee=navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
    if(!dansAppli&&!installee){
      zone.innerHTML=`<div class="appli-boite"><div><h3>Installer Pratique-toi sur l’iPad</h3>
        <p>Dans Safari, touche le bouton <b>Partager</b> (le carré avec une flèche vers le haut), puis <b>Sur l’écran d’accueil</b>. L’icône de la classe s’ajoutera à tes applications.</p></div></div>`;
      zone.hidden=false;
    }
    return;
  }

  const android=/Android/i.test(ua), windows=/Windows/i.test(ua);

  const lire=()=>{try{return JSON.parse(localStorage.getItem(CLE))||{}}catch(e){return {}}};
  const ecrire=o=>{try{localStorage.setItem(CLE,JSON.stringify(o))}catch(e){}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const version=t=>String(t||'').replace(/^v/i,'').split('.').map(n=>parseInt(n,10)||0);
  const plusRecente=(a,b)=>{const x=version(a),y=version(b);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0)}return false};
  const mo=o=>o?(o/1048576).toFixed(1).replace('.',',')+' Mo':'';

  /* Garde seulement ce qui sert : le numéro de version et les deux fichiers. */
  function resumer(r){
    if(!r||r.draft)return null;
    const f=ext=>{const a=(r.assets||[]).find(a=>!/admin/i.test(a.name)&&a.name.toLowerCase().endsWith(ext));return a?{url:a.browser_download_url,taille:a.size}:null};
    const apk=f('.apk'),exe=f('.exe');
    return apk||exe?{tag:r.tag_name,apk,exe}:null;
  }

  function afficher(rel){
    let h='';
    if(rel&&dansAppli){
      const f=android?rel.apk:rel.exe;
      if(f&&plusRecente(rel.tag,dansAppli))
        h=`<div class="appli-maj" role="note"><b>Mise à jour disponible</b> <span>Version ${esc(rel.tag.replace(/^v/i,''))}</span>
          <a class="btn" href="${esc(f.url)}" style="--c:#14213d">Installer la mise à jour</a></div>`;
    }else if(rel){
      const b=(f,nom,sous,reco)=>f?`<a class="btn${reco?'':' alt'}" href="${esc(f.url)}" style="--c:#14213d">${nom}<small>${sous} · ${mo(f.taille)}</small></a>`:'';
      h=`<div class="appli-boite"><div><h3>Installe l’application de la classe</h3>
        <p>Version ${esc(rel.tag.replace(/^v/i,''))} : le site de la classe dans sa propre fenêtre, toujours à jour.</p></div>
        <div class="appli-btns">${b(rel.apk,'Android','fichier .apk',android||!windows)}${b(rel.exe,'Windows','installateur .exe',windows&&!android)}</div></div>`;
    }
    zone.innerHTML=h;zone.hidden=!h;
  }

  async function verifier(){
    if(document.hidden)return;
    const c=lire(),maint=Date.now();
    if(c.prochain&&maint<c.prochain){afficher(c.rel);return}
    const entetes={'Accept':'application/vnd.github+json'};
    if(c.etag)entetes['If-None-Match']=c.etag;
    let r;
    try{r=await fetch(URL_API,{headers:entetes,cache:'no-store'})}catch(e){afficher(c.rel);return}
    if(r.status===304){ecrire(Object.assign(c,{prochain:maint+INTERVALLE}));afficher(c.rel);return}
    if(r.status===404){ecrire({rel:null,etag:r.headers.get('ETag')||'',prochain:maint+INTERVALLE});afficher(null);return}
    if(!r.ok){ecrire(Object.assign(c,{prochain:maint+(r.status===403||r.status===429?PAUSE_REFUS:INTERVALLE)}));afficher(c.rel);return}
    let rel=null;try{rel=resumer(await r.json())}catch(e){}
    ecrire({rel,etag:r.headers.get('ETag')||'',prochain:maint+INTERVALLE});
    afficher(rel);
  }

  afficher(lire().rel);
  verifier();
  setInterval(verifier,INTERVALLE);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifier()});
})();
