/* Mot de passe de la classe : bloque l'entrée du site tant que l'élève n'a pas écrit
   le mot de passe (le code de la classe). La vérification se fait auprès du serveur
   de la classe (api.classemadameedith.net), le même que pour les résultats.

   « Se souvenir sur cet appareil » garde le code dans ce navigateur (localStorage) :
   l'élève n'aura plus à l'écrire. Sans la case, le code n'est gardé que pour l'onglet
   (sessionStorage) et sera redemandé à la prochaine visite.

   Ce fichier est chargé dans la tête de toutes les pages d'élève : index.html,
   fiche.html et les pages HTML des branches (ajoutées par l'assembleur). */
(()=>{
if(window.PratiqueAcces)return;
const API=(location.protocol==='http:'?'http:':'https:')+'//api.classemadameedith.net';
const MEM='pt_acces',SESS='pt_acces_session',ELEVES='pt_eleves',VERIF='pt_acces_verifie';

const lire=(stockage,cle)=>{try{const v=JSON.parse(stockage.getItem(cle)||'null');return v&&typeof v.code==='string'&&v.code?{code:v.code}:null}catch(e){return null}};
const ecrire=(stockage,cle,v)=>{try{v==null?stockage.removeItem(cle):stockage.setItem(cle,JSON.stringify(v))}catch(e){}};

/* ---------- styles ---------- */
const css=`html.pt-attente body{overflow:hidden!important}
html.pt-attente body>*:not(.pt-portail){visibility:hidden!important}
.pt-portail{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:linear-gradient(160deg,#14213d,#1F5FBF);font:17px/1.5 Nunito,system-ui,sans-serif;color:#14213d;overflow:auto}
.pt-boite{width:min(440px,100%);background:#fbf8f1;border-radius:24px;padding:26px 24px;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center}
.pt-logo{font-size:44px;line-height:1}
.pt-boite h1{font:800 30px/1.05 "Baloo 2",Nunito,sans-serif;margin:6px 0 6px;color:#14213d;text-wrap:balance}
.pt-boite>p{margin:0 0 16px;color:#55607a}
.pt-boite label{display:block;text-align:left;font-weight:800;margin-bottom:4px;color:#14213d}
.pt-boite input[type=password]{width:100%;min-height:54px;border:2px solid #e4dfd3;border-radius:12px;padding:8px 14px;background:#fff;color:#14213d;font:800 22px/1 Nunito,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}
.pt-souv{display:flex!important;align-items:center;gap:8px;font-weight:700!important;margin:12px 0 4px!important;color:#14213d!important;cursor:pointer}
.pt-souv input{width:20px;height:20px;accent-color:#1F5FBF;flex:none}
.pt-err{color:#b3261e!important;font-weight:800;margin:8px 0 0!important;text-align:left}
.pt-btn{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:12px;background:#1F5FBF;color:#fff;font:800 20px "Baloo 2",Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.pt-btn:disabled{opacity:.6;cursor:default}
.pt-aide{font-size:14px!important;color:#55607a!important;margin:14px 0 0!important}
.pt-boite :focus-visible{outline:4px solid #1f6fb5;outline-offset:3px}
@media (prefers-reduced-motion:no-preference){.pt-boite{animation:pt-in .25s ease-out}@keyframes pt-in{from{transform:translateY(10px);opacity:0}}}`;
function styles(){
  if(document.getElementById('pt-acces-css'))return;
  const s=document.createElement('style');s.id='pt-acces-css';s.textContent=css;
  (document.head||document.documentElement).appendChild(s);
}

/* ---------- verrou / déverrou ---------- */
let portail=null,observateur=null;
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
  document.documentElement.classList.remove('pt-attente');
  if(portail){portail.remove();portail=null}
  inerter(false);
}
function afficherErreur(t){
  const e=portail&&portail.querySelector('#pt-err');
  if(e){e.textContent=t||'';e.hidden=!t}
}
function creerPortail(){
  if(portail)return portail;
  portail=document.createElement('div');
  portail.className='pt-portail';
  portail.setAttribute('role','dialog');
  portail.setAttribute('aria-modal','true');
  portail.setAttribute('aria-labelledby','pt-titre');
  portail.innerHTML=`<div class="pt-boite">
    <div class="pt-logo" aria-hidden="true">🔒</div>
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
  </div>`;
  document.body.appendChild(portail);
  inerter(true);
  portail.querySelector('#pt-form').addEventListener('submit',envoyer);
  const i=portail.querySelector('#pt-code');
  i.addEventListener('input',()=>{const p=i.selectionStart;i.value=i.value.toUpperCase();try{i.setSelectionRange(p,p)}catch(e){}});
  setTimeout(()=>i.focus(),30);
  return portail;
}
function verrouiller(message){
  document.documentElement.classList.add('pt-attente');
  if(!document.body)return;
  creerPortail();
  afficherErreur(message||'');
  const i=portail.querySelector('#pt-code');
  if(i){i.value='';setTimeout(()=>i.focus(),30)}
}

/* ---------- vérification auprès du serveur de la classe ---------- */
async function verifier(code){
  const r=await fetch(API+'/public.php?code='+encodeURIComponent(code),{cache:'no-store'});
  let j={};try{j=await r.json()}catch(e){}
  if(r.ok)return {ok:true,eleves:Array.isArray(j.eleves)?j.eleves:[]};
  if(r.status===403||r.status===404)return {ok:false,definitif:true,message:j.erreur||'Mot de passe incorrect.'};
  if(r.status===429)return {ok:false,definitif:false,message:j.erreur||'Trop de tentatives. Attends une minute, puis réessaie.'};
  return {ok:false,definitif:false,message:j.erreur||'Le serveur de la classe ne répond pas. Réessaie dans un instant.'};
}
function garderEleves(code,eleves){
  try{sessionStorage.setItem(ELEVES,JSON.stringify({code,eleves,quand:Date.now()}))}catch(e){}
}
/* Si l'enseignante a changé le mot de passe, le prénom déjà choisi reste valide. */
function harmoniserIdentite(code){
  try{
    const id=JSON.parse(localStorage.getItem('pt_identite')||'null');
    if(id&&id.code&&id.code!==code){id.code=code;localStorage.setItem('pt_identite',JSON.stringify(id))}
  }catch(e){}
}
function memoriser(code,souvenir){
  const v={code};
  if(souvenir){ecrire(localStorage,MEM,v);ecrire(sessionStorage,SESS,null)}
  else{ecrire(sessionStorage,SESS,v);ecrire(localStorage,MEM,null)}
  try{sessionStorage.setItem(VERIF,code)}catch(e){}
}
function oublier(){
  ecrire(localStorage,MEM,null);ecrire(sessionStorage,SESS,null);
  try{sessionStorage.removeItem(ELEVES);sessionStorage.removeItem(VERIF)}catch(e){}
}

/* ---------- envoi du formulaire ---------- */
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
      memoriser(code,s.checked);
      garderEleves(code,res.eleves);
      harmoniserIdentite(code);
      deverrouiller();
      return;
    }
    afficherErreur(res.message||'Mot de passe incorrect.');
  }catch(err){
    afficherErreur('Impossible de vérifier le mot de passe. Vérifie la connexion Internet, puis réessaie.');
  }finally{
    occupe=false;
    if(portail){
      b.disabled=false;b.textContent='Entrer';
      i.focus();i.select();
    }
  }
}

/* ---------- démarrage ---------- */
function demarrer(){
  if(!document.body)return;
  const garde=lire(sessionStorage,SESS)||lire(localStorage,MEM);
  if(!garde){verrouiller();return}
  /* Déjà vérifié sur cet appareil (ou dans cet onglet) : on entre tout de suite.
     On revalide une fois par session pour que la page se reverrouille si le code a changé. */
  deverrouiller();
  let deja='';try{deja=sessionStorage.getItem(VERIF)||''}catch(e){}
  if(deja===garde.code)return;
  verifier(garde.code).then(res=>{
    if(res.ok){
      garderEleves(garde.code,res.eleves);harmoniserIdentite(garde.code);
      try{sessionStorage.setItem(VERIF,garde.code)}catch(e){}
      return;
    }
    if(res.definitif){oublier();verrouiller(res.message||'Le mot de passe de la classe a changé.');}
  }).catch(()=>{});
}

styles();
document.documentElement.classList.add('pt-attente');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
else demarrer();

window.PratiqueAcces={verifier,oublier,verrouiller,deverrouiller,code:()=>((lire(sessionStorage,SESS)||lire(localStorage,MEM)||{}).code||'')};
})();
