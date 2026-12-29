/* Entrée du site : mot de passe de la classe, puis choix obligatoire du profil (prénom).

   1. L'élève écrit le mot de passe de la classe (le code). La vérification se fait auprès du
      serveur de la classe (api.classemadameedith.net), le même que pour les résultats.
      « Se souvenir sur cet appareil » garde le code dans ce navigateur (localStorage) ; sans
      la case, il n'est gardé que pour l'onglet (sessionStorage).
   2. L'élève choisit son prénom dans la liste de la classe. Sans profil, pas d'accès aux fiches :
      le profil (localStorage « pt_identite » = {code, eleve, nom}) sert à envoyer les résultats et
      à séparer les données de chaque élève sur un appareil partagé (fiches faites, brouillons).
      Le bouton « Changer » (étiquette en haut à droite) permet de changer d'élève.
   Mode aperçu : si l'enseignante est connectée à /admin/ dans ce navigateur (jeton GitHub présent),
   un profil « Enseignante (aperçu) » permet de tout tester sans envoyer de résultat.

   Niveaux (1re à 6e année) : chaque classe a son code, et c'est le code qui choisit la classe. L'élève ne voit que les
   matières de son niveau ; rien ne lui montre que d'autres niveaux existent. Une page d'une autre classe est bloquée
   (<meta name="pt-niveau">, ajoutée par l'assembleur). Seule l'enseignante connectée voit la liste des niveaux.

   Ce fichier est chargé dans la tête de toutes les pages d'élève : index.html,
   fiche.html et les pages HTML des branches (ajoutées par l'assembleur). */
(()=>{
if(window.PratiqueAcces)return;
const API=(location.protocol==='http:'?'http:':'https:')+'//api.classemadameedith.net';
const MEM='pt_acces',SESS='pt_acces_session',ELEVES='pt_eleves',VERIF='pt_acces_verifie',IDENT='pt_identite';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const lire=(stockage,cle)=>{try{const v=JSON.parse(stockage.getItem(cle)||'null');return v&&typeof v.code==='string'&&v.code?{code:v.code,niveau:+v.niveau||4}:null}catch(e){return null}};
const ecrire=(stockage,cle,v)=>{try{v==null?stockage.removeItem(cle):stockage.setItem(cle,JSON.stringify(v))}catch(e){}};
const identite=()=>{try{const v=JSON.parse(localStorage.getItem(IDENT)||'null');return v&&(v.eleve||v.apercu)?v:null}catch(e){return null}};
/* L'enseignante est connectée à l'espace enseignant dans ce navigateur. */
const enseignante=()=>{try{return !!(localStorage.getItem('jeton')||sessionStorage.getItem('jeton'))}catch(e){return false}};
const NOMS_NIVEAUX={1:'1re année',2:'2e année',3:'3e année',4:'4e année',5:'5e année',6:'6e année'};
/* Clé qui sépare les données de chaque élève sur un même appareil. */
const cleEleve=()=>{const id=identite();return id?(id.apercu?'apercu':'e'+id.eleve):'anonyme'};

/* ---------- illustrations (SVG) ---------- */
const ILLU_CLASSE=`<svg class="pt-illu" viewBox="0 0 200 120" aria-hidden="true">
  <rect x="20" y="8" width="160" height="86" rx="8" fill="#2f6b4f" stroke="#8a5a2b" stroke-width="7"/>
  <path d="M42 34h46M42 50h30M108 30l10 10 18-18" fill="none" stroke="#fbf8f1" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
  <path d="M42 70q10-10 20 0t20 0" fill="none" stroke="#f6c76b" stroke-width="4" stroke-linecap="round"/>
  <rect x="120" y="58" width="44" height="24" rx="4" fill="#fbf8f1" opacity=".18"/>
  <rect x="10" y="96" width="180" height="8" rx="4" fill="#8a5a2b"/>
  <rect x="30" y="80" width="22" height="16" rx="2" fill="#C62828"/><rect x="54" y="76" width="18" height="20" rx="2" fill="#1F5FBF"/><rect x="74" y="82" width="26" height="14" rx="2" fill="#f6c76b"/>
  <rect x="140" y="84" width="16" height="12" rx="3" fill="#fbf8f1"/><path d="M148 84v-6" stroke="#fbf8f1" stroke-width="3"/>
</svg>`;
const ILLU_HIBOU=`<svg class="pt-illu" viewBox="0 0 120 110" aria-hidden="true">
  <ellipse cx="60" cy="104" rx="38" ry="5" fill="#000" opacity=".12"/>
  <path d="M28 40c0-20 14-30 32-30s32 10 32 30v34c0 18-14 28-32 28S28 92 28 74z" fill="#8a5a2b"/>
  <path d="M36 62c0-10 10-16 24-16s24 6 24 16v12c0 14-10 22-24 22S36 88 36 74z" fill="#f3d9b1"/>
  <path d="M30 18l10 12M90 18L80 30" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/>
  <circle cx="46" cy="40" r="13" fill="#fff"/><circle cx="74" cy="40" r="13" fill="#fff"/>
  <circle cx="48" cy="41" r="6" fill="#14213d"/><circle cx="72" cy="41" r="6" fill="#14213d"/>
  <circle cx="50" cy="39" r="2" fill="#fff"/><circle cx="74" cy="39" r="2" fill="#fff"/>
  <path d="M55 52l5 7 5-7z" fill="#f6a623"/>
  <path d="M44 70q16 8 32 0" fill="none" stroke="#c9a77a" stroke-width="3" stroke-linecap="round"/>
  <path d="M20 8h28l-14 7z" fill="#14213d"/><rect x="30" y="2" width="8" height="8" fill="#14213d" transform="rotate(0)"/>
</svg>`;
const SVG_PROF='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 9l9-5 9 5-9 5z" fill="currentColor"/><path d="M7 11.5v4c0 1.7 2.2 3 5 3s5-1.3 5-3v-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

/* ---------- styles ---------- */
const css=`html.pt-attente body{overflow:hidden!important}
html.pt-attente body>*:not(.pt-portail){visibility:hidden!important}
.pt-portail{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:linear-gradient(160deg,#14213d,#1F5FBF);font:17px/1.5 Nunito,system-ui,sans-serif;color:#14213d;overflow:auto}
.pt-boite{width:min(440px,100%);background:#fbf8f1;border-radius:24px;padding:22px 24px 26px;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center;margin:auto}
.pt-boite.large{width:min(640px,100%)}
.pt-illu{display:block;width:min(200px,60%);height:auto;margin:0 auto 4px}
.pt-boite h1{font:800 30px/1.05 "Baloo 2",Nunito,sans-serif;margin:6px 0 6px;color:#14213d;text-wrap:balance}
.pt-boite p{margin:0 0 16px;color:#55607a}
.pt-boite label{display:block;text-align:left;font-weight:800;margin-bottom:4px;color:#14213d}
.pt-boite input[type=password]{width:100%;min-height:54px;border:2px solid #e4dfd3;border-radius:12px;padding:8px 14px;background:#fff;color:#14213d;font:800 22px/1 Nunito,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}
.pt-souv{display:flex!important;align-items:center;gap:8px;font-weight:700!important;margin:12px 0 4px!important;color:#14213d!important;cursor:pointer}
.pt-souv input{width:20px;height:20px;accent-color:#1F5FBF;flex:none}
.pt-err{color:#b3261e!important;font-weight:800;margin:8px 0 0!important;text-align:left}
.pt-btn{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:12px;background:#1F5FBF;color:#fff;font:800 20px "Baloo 2",Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.pt-btn:disabled{opacity:.6;cursor:default}
.pt-lien{background:none;border:0;color:#1F5FBF;text-decoration:underline;font:700 15px Nunito,sans-serif;cursor:pointer;margin-top:12px;min-height:40px}
.pt-aide{font-size:14px!important;color:#55607a!important;margin:14px 0 0!important}
.pt-noms{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;max-height:46vh;overflow:auto;padding:4px;margin:4px 0 0}
.pt-nom{min-height:56px;border:2px solid #e4dfd3;border-radius:14px;background:#fff;color:#14213d;font:800 19px "Baloo 2",Nunito,sans-serif;cursor:pointer;box-shadow:0 3px 0 #e4dfd3;padding:6px 10px}
.pt-nom:hover{border-color:#1F5FBF}
.pt-nom.prof{display:flex;align-items:center;justify-content:center;gap:8px;background:#14213d;color:#fbf8f1;border-color:#14213d;box-shadow:none;margin:14px auto 0;width:100%}
.pt-boite :focus-visible{outline:4px solid #1f6fb5;outline-offset:3px}
@media (prefers-reduced-motion:no-preference){.pt-boite{animation:pt-in .25s ease-out}@keyframes pt-in{from{transform:translateY(10px);opacity:0}}}`;
function styles(){
  if(document.getElementById('pt-acces-css'))return;
  const s=document.createElement('style');s.id='pt-acces-css';s.textContent=css;
  (document.head||document.documentElement).appendChild(s);
}

/* ---------- verrou / déverrou ---------- */
let portail=null,observateur=null,attenteProfil=[];
function inerter(v){
  if(!document.body)return;
  for(const el of document.body.children){if(el!==portail){try{el.inert=v}catch(e){}}}
  if(v&&!observateur&&window.MutationObserver){
    /* Les scripts de la page peuvent encore ajouter des éléments après le verrou. */
    observateur=new MutationObserver(()=>{
      if(!portail)return;
      for(const el of document.body.children){if(el!==portail){try{el.inert=true}catch(e){}}}
    });
    observateur.observe(document.body,{childList:true});
  }else if(!v&&observateur){observateur.disconnect();observateur=null}
}
function deverrouiller(){
  if(autreClasse()){etapeAutreClasse();return}
  document.documentElement.classList.remove('pt-attente');
  if(portail){portail.remove();portail=null}
  inerter(false);
  const f=attenteProfil;attenteProfil=[];f.forEach(x=>x(identite()));
}
function ouvrirPortail(){
  document.documentElement.classList.add('pt-attente');
  if(!portail){
    portail=document.createElement('div');
    portail.className='pt-portail';
    portail.setAttribute('role','dialog');
    portail.setAttribute('aria-modal','true');
    portail.setAttribute('aria-labelledby','pt-titre');
    document.body.appendChild(portail);
  }
  inerter(true);
  return portail;
}
function afficherErreur(t){
  const e=portail&&portail.querySelector('#pt-err');
  if(e){e.textContent=t||'';e.hidden=!t}
}

/* ---------- enseignante : choisir un niveau (le serveur vérifie le jeton avant de donner les codes) ---------- */
async function entrerNiveau(n){
  let jeton='';try{jeton=sessionStorage.getItem('jeton')||localStorage.getItem('jeton')||''}catch(e){}
  const r=await fetch(API+'/admin.php?a=niveaux',{headers:{'X-Jeton':jeton},cache:'no-store'});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(j.niveaux))throw new Error(r.status===401?'Reconnectez-vous à l’espace enseignant.':j.erreur||'Le serveur de la classe ne répond pas.');
  const code=(j.niveaux.find(x=>+x.niveau===n)||{}).code;if(!code)throw new Error('Ce niveau n’a pas encore de code.');
  /* Garde « Se souvenir » tel qu'il était sur cet appareil. */
  memoriser(code,!!lire(localStorage,MEM),n);
  try{sessionStorage.removeItem(ELEVES)}catch(e){}
  choisir({code,eleve:0,nom:'Enseignante · '+NOMS_NIVEAUX[n],apercu:true});
}
function etapeNiveaux(message){
  if(!document.body)return;
  ouvrirPortail().innerHTML=`<div class="pt-boite large">${ILLU_HIBOU}
    <h1 id="pt-titre">Choisir un niveau</h1>
    <p>Réservé à l’enseignante. Le site s’ouvre comme pour les élèves de ce niveau, sans envoyer de résultats.</p>
    <div class="pt-noms" role="group" aria-label="Niveaux">${Object.entries(NOMS_NIVEAUX).map(([n,t])=>`<button class="pt-nom" type="button" data-niv="${n}">${t}</button>`).join('')}</div>
    <p class="pt-err" id="pt-err" role="alert" hidden></p>
    <button class="pt-lien" type="button" id="pt-eleve">Entrer avec un mot de passe de classe</button></div>`;
  afficherErreur(message||'');
  portail.querySelectorAll('[data-niv]').forEach(b=>b.onclick=async()=>{
    if(occupe)return;occupe=true;b.disabled=true;afficherErreur('');
    try{await entrerNiveau(+b.dataset.niv)}
    catch(e){b.disabled=false;afficherErreur(e instanceof TypeError?'Impossible de joindre le serveur de la classe.':e.message)}
    finally{occupe=false}});
  portail.querySelector('#pt-eleve').onclick=()=>etapeCode();
  setTimeout(()=>{const p=portail&&portail.querySelector('[data-niv]');if(p)p.focus()},30);
}

/* ---------- page d'un autre niveau ---------- */
function autreClasse(){
  const m=document.querySelector('meta[name="pt-niveau"]'),n=m?+m.content:0,id=identite();
  return !!n&&n!==niveau()&&!(id&&id.apercu);
}
function etapeAutreClasse(){
  ouvrirPortail().innerHTML=`<div class="pt-boite">${ILLU_HIBOU}<h1 id="pt-titre">Cette page n’est pas pour ta classe</h1>
    <p>Retourne à l’accueil pour trouver tes documents.</p><button class="pt-btn" type="button" id="pt-acc">Aller à l’accueil</button></div>`;
  portail.querySelector('#pt-acc').onclick=()=>{location.href='/'};
}

/* ---------- étape 1 : le mot de passe ---------- */
function etapeCode(message){
  if(!document.body)return;
  ouvrirPortail().innerHTML=`<div class="pt-boite">
    ${ILLU_CLASSE}
    <h1 id="pt-titre">Le site de la classe</h1>
    <p>Écris le mot de passe de la classe pour entrer.</p>
    <form id="pt-form" novalidate>
      <label for="pt-code">Mot de passe de la classe</label>
      <input id="pt-code" type="password" autocomplete="current-password" autocapitalize="characters" spellcheck="false" maxlength="12" required>
      <label class="pt-souv"><input type="checkbox" id="pt-souv"> Se souvenir sur cet appareil</label>
      <p class="pt-err" id="pt-err" role="alert" hidden></p>
      <button class="pt-btn" id="pt-ok" type="submit">Entrer</button>
    </form>
    <p class="pt-aide">Demande le mot de passe à ton enseignante si tu ne le connais pas.</p>
    ${enseignante()?'<button class="pt-lien" type="button" id="pt-nivs">Enseignante : choisir un niveau</button>':''}
  </div>`;
  portail.querySelector('#pt-form').addEventListener('submit',envoyer);
  const pn=portail.querySelector('#pt-nivs');if(pn)pn.onclick=()=>etapeNiveaux();
  const i=portail.querySelector('#pt-code');
  i.addEventListener('input',()=>{const p=i.selectionStart;i.value=i.value.toUpperCase();try{i.setSelectionRange(p,p)}catch(e){}});
  afficherErreur(message||'');
  setTimeout(()=>i.focus(),30);
}

/* ---------- étape 2 : le profil (obligatoire) ---------- */
function etapeProfil(code,eleves,message){
  if(!document.body)return;
  const prof=enseignante();
  ouvrirPortail().innerHTML=`<div class="pt-boite large">
    ${ILLU_HIBOU}
    <h1 id="pt-titre">Qui es-tu ?</h1>
    <p>Choisis ton prénom pour entrer. Tes résultats iront à ton enseignante.</p>
    ${eleves.length?`<div class="pt-noms" role="group" aria-label="Prénoms de la classe">${eleves.map((e,k)=>`<button class="pt-nom" type="button" data-k="${k}">${esc(e.prenom)} ${esc(e.initiale||'')}</button>`).join('')}</div>`
      :'<p class="pt-err" style="text-align:center">La liste de la classe est vide. Demande à ton enseignante d’ajouter ton prénom.</p>'}
    ${prof?`<button class="pt-nom prof" type="button" id="pt-prof">${SVG_PROF}Enseignante (aperçu, sans envoi de résultats)</button><button class="pt-lien" type="button" id="pt-nivs">Enseignante : choisir un autre niveau</button>`:''}
    <p class="pt-err" id="pt-err" role="alert" hidden></p>
    <button class="pt-lien" type="button" id="pt-autre">Changer de mot de passe de classe</button>
  </div>`;
  afficherErreur(message||'');
  portail.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
    const e=eleves[+b.dataset.k];
    choisir({code,eleve:e.id,nom:(e.prenom+' '+(e.initiale||'')).trim()});
  });
  const p=portail.querySelector('#pt-prof');if(p)p.onclick=()=>choisir({code,eleve:0,nom:'Enseignante',apercu:true});
  const pn=portail.querySelector('#pt-nivs');if(pn)pn.onclick=()=>etapeNiveaux();
  portail.querySelector('#pt-autre').onclick=()=>{oublier();etapeCode()};
  const premier=portail.querySelector('[data-k],#pt-prof');if(premier)setTimeout(()=>premier.focus(),30);
}
function choisir(id){
  try{localStorage.setItem(IDENT,JSON.stringify(id));if(!id.apercu)localStorage.setItem('quizNom',id.nom.split(' ')[0])}catch(e){}
  deverrouiller();
  try{window.dispatchEvent(new CustomEvent('pt-identite',{detail:id}))}catch(e){}
}
function etapeChargement(){
  ouvrirPortail().innerHTML=`<div class="pt-boite">${ILLU_HIBOU}<h1 id="pt-titre">Un instant…</h1><p>Chargement de la liste de la classe.</p></div>`;
}
/* Le profil gardé est-il encore dans la liste de la classe ? */
const profilValide=(id,eleves)=>!!id&&(id.apercu?enseignante():eleves.some(e=>+e.id===+id.eleve));

/* ---------- vérification auprès du serveur de la classe ---------- */
async function verifier(code){
  const r=await fetch(API+'/public.php?code='+encodeURIComponent(code),{cache:'no-store'});
  let j={};try{j=await r.json()}catch(e){}
  if(r.ok)return {ok:true,niveau:+j.niveau||4,eleves:Array.isArray(j.eleves)?j.eleves:[]};
  if(r.status===403||r.status===404)return {ok:false,definitif:true,message:j.erreur||'Mot de passe incorrect.'};
  if(r.status===429)return {ok:false,definitif:false,message:j.erreur||'Trop de tentatives. Attends une minute, puis réessaie.'};
  return {ok:false,definitif:false,message:j.erreur||'Le serveur de la classe ne répond pas. Réessaie dans un instant.'};
}
function garderEleves(code,eleves){
  try{sessionStorage.setItem(ELEVES,JSON.stringify({code,eleves,quand:Date.now()}))}catch(e){}
}
function elevesGardes(code){
  try{const c=JSON.parse(sessionStorage.getItem(ELEVES)||'null');return c&&c.code===code&&Array.isArray(c.eleves)?c.eleves:null}catch(e){return null}
}
/* Si l'enseignante a changé le mot de passe, le prénom déjà choisi reste valide. */
function harmoniserIdentite(code){
  try{
    const id=JSON.parse(localStorage.getItem(IDENT)||'null');
    if(id&&id.code&&id.code!==code){id.code=code;localStorage.setItem(IDENT,JSON.stringify(id))}
  }catch(e){}
}
function memoriser(code,souvenir,niv){
  const v={code,niveau:+niv||4};
  if(souvenir){ecrire(localStorage,MEM,v);ecrire(sessionStorage,SESS,null)}
  else{ecrire(sessionStorage,SESS,v);ecrire(localStorage,MEM,null)}
  try{sessionStorage.setItem(VERIF,code)}catch(e){}
}
function oublier(){
  ecrire(localStorage,MEM,null);ecrire(sessionStorage,SESS,null);
  try{sessionStorage.removeItem(ELEVES);sessionStorage.removeItem(VERIF)}catch(e){}
}
const codeGarde=()=>(lire(sessionStorage,SESS)||lire(localStorage,MEM)||{}).code||'';
/* Niveau de la classe ouverte sur cet appareil (0 tant qu'aucun code n'est entré). */
const niveau=()=>(lire(sessionStorage,SESS)||lire(localStorage,MEM)||{}).niveau||0;

/* ---------- envoi du formulaire du mot de passe ---------- */
let occupe=false;
async function envoyer(e){
  e.preventDefault();
  if(occupe||!portail)return;
  const i=portail.querySelector('#pt-code'),b=portail.querySelector('#pt-ok'),s=portail.querySelector('#pt-souv');
  const code=i.value.trim().toUpperCase();
  if(!code){afficherErreur('Écris le mot de passe de la classe.');i.focus();return}
  occupe=true;b.disabled=true;b.textContent='Vérification…';afficherErreur('');
  try{
    const res=await verifier(code);
    if(res.ok){
      memoriser(code,s.checked,res.niveau);
      garderEleves(code,res.eleves);
      harmoniserIdentite(code);
      const id=identite();
      if(profilValide(id,res.eleves)){deverrouiller();try{dispatchEvent(new CustomEvent('pt-identite',{detail:id}))}catch(e){}}
      else{ecrire(localStorage,IDENT,null);etapeProfil(code,res.eleves)}
      return;
    }
    afficherErreur(res.message||'Mot de passe incorrect.');
  }catch(err){
    afficherErreur('Impossible de vérifier le mot de passe. Vérifie la connexion Internet, puis réessaie.');
  }finally{
    occupe=false;
    const bb=portail&&portail.querySelector('#pt-ok'),ii=portail&&portail.querySelector('#pt-code');
    if(bb){bb.disabled=false;bb.textContent='Entrer'}
    if(ii){ii.focus();ii.select()}
  }
}

/* Affiche le choix du profil (au démarrage sans profil, ou quand l'élève clique « Changer »). */
async function demanderProfil(message){
  const code=codeGarde();
  if(!code){etapeCode(message);return}
  const l=elevesGardes(code);
  if(l){etapeProfil(code,l,message);return}
  etapeChargement();
  try{
    const res=await verifier(code);
    if(res.ok){garderEleves(code,res.eleves);try{sessionStorage.setItem(VERIF,code)}catch(e){}etapeProfil(code,res.eleves,message);return}
    if(res.definitif){oublier();etapeCode(res.message);return}
    etapeErreur(res.message);
  }catch(e){etapeErreur('Pas de connexion Internet. Vérifie le Wi-Fi, puis réessaie.')}
}
function etapeErreur(t){
  ouvrirPortail().innerHTML=`<div class="pt-boite">${ILLU_CLASSE}<h1 id="pt-titre">Oups</h1><p class="pt-err" style="text-align:center">${esc(t)}</p><button class="pt-btn" type="button" id="pt-re">Réessayer</button></div>`;
  portail.querySelector('#pt-re').onclick=()=>demanderProfil();
}

/* ---------- démarrage ---------- */
function demarrer(){
  if(!document.body)return;
  /* Lien « Voir le site » d'un niveau, depuis l'espace enseignant (sans effet pour les élèves). */
  const nv=+new URLSearchParams(location.search).get('niveau');
  if(NOMS_NIVEAUX[nv]&&enseignante()){
    history.replaceState(null,'',location.pathname+location.hash);
    etapeChargement();entrerNiveau(nv).catch(e=>etapeNiveaux(e instanceof TypeError?'Impossible de joindre le serveur de la classe.':e.message));return;
  }
  const garde=lire(sessionStorage,SESS)||lire(localStorage,MEM);
  if(!garde){etapeCode();return}
  const id=identite();
  if(!id||(id.apercu&&!enseignante())){
    if(id)try{localStorage.removeItem(IDENT)}catch(e){}
    demanderProfil();return;
  }
  /* Code et profil déjà choisis sur cet appareil : on entre tout de suite.
     On revalide une fois par session pour reverrouiller si le code a changé
     ou si l'élève a été retiré de la liste. */
  deverrouiller();
  let deja='';try{deja=sessionStorage.getItem(VERIF)||''}catch(e){}
  if(deja===garde.code)return;
  verifier(garde.code).then(res=>{
    if(res.ok){
      garderEleves(garde.code,res.eleves);harmoniserIdentite(garde.code);
      try{sessionStorage.setItem(VERIF,garde.code)}catch(e){}
      if(!profilValide(identite(),res.eleves)){try{localStorage.removeItem(IDENT)}catch(e){}etapeProfil(garde.code,res.eleves,'Ton prénom n’est plus dans la liste. Choisis-le de nouveau.')}
      return;
    }
    if(res.definitif){oublier();etapeCode(res.message||'Le mot de passe de la classe a changé.');}
  }).catch(()=>{});
}

styles();
document.documentElement.classList.add('pt-attente');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
else demarrer();

window.PratiqueAcces={verifier,oublier,deverrouiller,identite,cleEleve,enseignante,niveau,nomsNiveaux:NOMS_NIVEAUX,
  /* Promesse résolue quand la page est ouverte avec un profil choisi. */
  pret:()=>identite()&&!document.documentElement.classList.contains('pt-attente')?Promise.resolve(identite()):new Promise(f=>attenteProfil.push(f)),
  verrouiller:m=>etapeCode(m),
  /* Changer de profil : renvoie une promesse résolue avec le nouveau profil. */
  choisirProfil:m=>new Promise(fin=>{attenteProfil.push(fin);demanderProfil(m)}),
  code:codeGarde};
})();
