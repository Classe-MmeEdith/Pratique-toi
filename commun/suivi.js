/* Suivi des résultats : relie un quiz ou une fiche à l'élève et envoie le score à l'enseignante.
   Utilisation : <script src="/commun/suivi.js"></script> puis
   PratiqueSuivi.envoyer({titre, score, total, duree, reponses:[{n, notion, enonce, ok}]})
   L'élève entre une fois le mot de passe de la classe et choisit son prénom ; tout reste dans ce navigateur.
   Si l'API ne répond pas, le résultat est gardé et renvoyé plus tard. Rien ne bloque le quiz. */
(()=>{
if(window.PratiqueSuivi)return;
const API=(location.protocol==='http:'?'http:':'https:')+'//api.classemadameedith.net';
const CLE='pt_identite',FILE='pt_file';
const lire=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const ecrire=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Le mot de passe déjà validé par commun/acces.js évite de le redemander. */
const codeAcces=()=>{try{return (JSON.parse(sessionStorage.getItem('pt_acces_session')||'null')||JSON.parse(localStorage.getItem('pt_acces')||'null')||{}).code||''}catch(e){return ''}};
const elevesGardes=code=>{try{const c=JSON.parse(sessionStorage.getItem('pt_eleves')||'null');return c&&c.code===code&&Array.isArray(c.eleves)&&Date.now()-(+c.quand||0)<30*60*1000?c.eleves:null}catch(e){return null}};
const garderEleves=(code,eleves)=>{try{sessionStorage.setItem('pt_eleves',JSON.stringify({code,eleves,quand:Date.now()}))}catch(e){}};

/* Chemin de l'activité, relatif à la racine du site (ex. matieres/math/La multiplication/…). */
function activiteCourante(){
  const f=new URLSearchParams(location.search).get('f');
  if(f)return f.replace(/^\/+/,'');
  const p=decodeURIComponent(location.pathname).replace(/^\/+/,'');
  const i=p.indexOf('matieres/');return i>=0?p.slice(i):p;
}
const matiereDe=a=>{const s=a.split('/');return s[0]==='matieres'?s[1]||'':''};

const PERSO='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="currentColor"/></svg>';
const COCHE='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px;margin-right:8px"><circle cx="12" cy="12" r="11" fill="#2E7D32"/><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* ---------- styles de la fenêtre ---------- */
const css=`.pts-dlg{width:min(520px,94vw);border:0;border-radius:20px;padding:0;background:var(--card,#fff);color:var(--ink,#14213d);font:17px/1.5 Nunito,system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.35)}
.pts-dlg::backdrop{background:rgba(10,14,24,.6)}
.pts-in{padding:22px}
.pts-dlg h2{font:800 28px/1.1 "Baloo 2",Nunito,sans-serif;margin:0 0 8px}
.pts-dlg input{font:700 22px Nunito,sans-serif;letter-spacing:.12em;text-transform:uppercase;width:100%;min-height:52px;border:2px solid var(--line,#e4dfd3);border-radius:12px;padding:8px 14px;background:var(--bg,#fbf8f1);color:inherit}
.pts-noms{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;max-height:50vh;overflow:auto;margin:10px 0}
.pts-b{min-height:48px;border-radius:12px;border:0;padding:8px 16px;font:800 17px "Baloo 2",Nunito,sans-serif;cursor:pointer;background:#1F5FBF;color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.25)}
.pts-b.alt{background:transparent;color:inherit;border:2px solid var(--line,#e4dfd3);box-shadow:none}
.pts-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.pts-err{color:#b3261e;font-weight:700}
.pts-dlg :focus-visible{outline:4px solid #1f6fb5;outline-offset:3px}
.pts-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:50;background:#14213d;color:#fff;border-radius:99px;padding:10px 20px;font:700 16px Nunito,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}
.pts-chip{position:fixed;right:12px;top:12px;z-index:40;display:flex;gap:6px;align-items:center;background:var(--card,#fff);color:var(--ink,#14213d);border:2px solid var(--line,#e4dfd3);border-radius:99px;padding:4px 6px 4px 14px;font:700 14px Nunito,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.15)}
.pts-chip.apercu{background:#14213d;color:#fbf8f1;border-color:#14213d}.pts-chip.apercu button{color:#f6c76b}
.pts-chip button{font:inherit;border:0;background:none;color:#1F5FBF;text-decoration:underline;cursor:pointer;min-height:36px;padding:0 8px}
@media print{.pts-chip,.pts-toast{display:none}}`;
function styles(){if(document.getElementById('pts-css'))return;const s=document.createElement('style');s.id='pts-css';s.textContent=css;document.head.appendChild(s)}

function toast(t,ok){styles();const d=document.createElement('div');d.className='pts-toast';d.setAttribute('role','status');d.textContent=t;if(ok)d.insertAdjacentHTML('afterbegin',COCHE);document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}

/* ---------- choisir son prénom ---------- */
function demanderIdentite(){
  styles();
  return new Promise(fin=>{
    const dlg=document.createElement('dialog');dlg.className='pts-dlg';
    document.body.appendChild(dlg);
    const fermer=v=>{dlg.close();dlg.remove();fin(v)};
    dlg.addEventListener('cancel',e=>{e.preventDefault();fermer(null)});
    let code=(lire(CLE)||{}).code||codeAcces()||'';
    const etape1=err=>{
      dlg.innerHTML=`<div class="pts-in"><h2>Qui es-tu ?</h2><p>Pour que ton enseignante voie ton résultat, écris le <b>mot de passe de la classe</b>.</p>
      <label for="pts-code" style="font-weight:700">Mot de passe de la classe</label><input id="pts-code" autocomplete="off" maxlength="12" value="${esc(code)}">
      ${err?`<p class="pts-err" role="alert">${esc(err)}</p>`:''}
      <div class="pts-row"><button class="pts-b" id="pts-ok" type="button">Continuer</button><button class="pts-b alt" id="pts-non" type="button">Plus tard</button></div></div>`;
      const i=dlg.querySelector('#pts-code');
      const go=async()=>{code=i.value.trim().toUpperCase();if(!code)return;
        const gardes=elevesGardes(code);if(gardes)return etape2(gardes);
        try{const r=await fetch(API+'/public.php?code='+encodeURIComponent(code));const j=await r.json();
          if(!r.ok)return etape1(j.erreur||'Code inconnu.');
          const eleves=j.eleves||[];garderEleves(code,eleves);etape2(eleves)}
        catch(e){etape1('Impossible de joindre le site de la classe. Réessaie plus tard.')}};
      dlg.querySelector('#pts-ok').onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()};
      dlg.querySelector('#pts-non').onclick=()=>fermer(null);
      if(!dlg.open)dlg.showModal();i.focus();
    };
    const etape2=eleves=>{
      dlg.innerHTML=`<div class="pts-in"><h2>Choisis ton prénom</h2>
      ${eleves.length?`<div class="pts-noms">${eleves.map((e,k)=>`<button class="pts-b alt" type="button" data-k="${k}">${esc(e.prenom)} ${esc(e.initiale||'')}</button>`).join('')}</div>`:'<p>La liste des élèves est vide. Demande à ton enseignante de l’ajouter.</p>'}
      <div class="pts-row"><button class="pts-b alt" id="pts-ret" type="button">Retour</button></div></div>`;
      dlg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const e=eleves[+b.dataset.k];const id={code,eleve:e.id,nom:(e.prenom+' '+(e.initiale||'')).trim()};ecrire(CLE,id);majPuce();fermer(id)});
      dlg.querySelector('#pts-ret').onclick=()=>etape1();
      const p=dlg.querySelector('[data-k]');if(p)p.focus();
    };
    etape1();
  });
}

/* ---------- envoi (avec file d'attente) ---------- */
async function poster(r){
  const x=await fetch(API+'/resultat.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)});
  if(x.status===403||x.status===404){const j=await x.json().catch(()=>({}));const e=new Error(j.erreur||'refus');e.definitif=true;throw e}
  if(!x.ok)throw new Error('réseau');
}
async function viderFile(){
  const f=lire(FILE)||[];if(!f.length)return;
  const reste=[];
  for(const r of f){try{await poster(r)}catch(e){if(!e.definitif)reste.push(r)}}
  ecrire(FILE,reste.length?reste.slice(-50):null);
}
/* Profil obligatoire : passe par le portail de commun/acces.js ; sinon (page sans acces.js), l'ancienne fenêtre. */
const choisirProfil=m=>window.PratiqueAcces&&PratiqueAcces.choisirProfil?PratiqueAcces.choisirProfil(m).then(id=>{majPuce();return id}):demanderIdentite();
/* Activités réussies, séparées par élève (appareils partagés). */
const cleFaits=id=>'pt_faits:'+(id?(id.apercu?'apercu':'e'+id.eleve):'anonyme');
const cleDates=id=>cleFaits(id).replace('pt_faits:','pt_faits_quand:');
/* Jours où l'élève a travaillé (date locale), pour la série de jours de « Mon coin ». Gardé sur l'appareil seulement. */
const jourLocal=d=>{const t=d||new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const cleJours=id=>cleFaits(id).replace('pt_faits:','pt_jours:');
function marquerJour(id){id=id||lire(CLE);if(!id)return;const l=lire(cleJours(id))||[],j=jourLocal();if(!l.includes(j)){l.push(j);ecrire(cleJours(id),l.slice(-120))}}
async function envoyer(d){
  let id=lire(CLE);
  if(!id)id=await choisirProfil();
  if(!id){toast('Résultat non envoyé (pas de prénom choisi).');return false}
  const activite=d.activite||activiteCourante();
  const faits=lire(cleFaits(id))||{};faits[activite]=Math.round((+d.score||0)/(+d.total||1)*100);ecrire(cleFaits(id),faits);
  const dates=lire(cleDates(id))||{};dates[activite]=new Date().toISOString();ecrire(cleDates(id),dates);marquerJour(id);
  if(id.apercu){toast('Mode aperçu : résultat non envoyé.');return false}
  const r={code:id.code,eleve:id.eleve,activite,titre:d.titre||document.title,matiere:d.matiere||matiereDe(activite),type:d.type||'quiz',
    score:+d.score||0,total:+d.total||0,duree:Math.round(d.duree||0),reponses:(d.reponses||[]).slice(0,200)};
  try{await poster(r);toast('Résultat envoyé à ton enseignante',true);viderFile();return true}
  catch(e){
    if(e.definitif){ecrire(CLE,null);majPuce();toast('Ton code ou ton prénom a changé. Choisis-le de nouveau.');choisirProfil('Ton code ou ton prénom a changé. Choisis-le de nouveau.');return false}
    const f=lire(FILE)||[];f.push(r);ecrire(FILE,f.slice(-50));toast('Résultat gardé : il sera envoyé plus tard.');return false}
}

/* ---------- petite étiquette « Connecté : prénom » ---------- */
let puce=null;
function majPuce(){
  if(!document.body||window.PratiqueSuivi_sansPuce)return;
  styles();const id=lire(CLE);
  if(!puce){puce=document.createElement('div');puce.className='pts-chip';document.body.appendChild(puce)}
  puce.classList.toggle('apercu',!!(id&&id.apercu));
  puce.innerHTML=id?`<span>${PERSO}${id.apercu?'Aperçu : '+esc(id.nom):esc(id.nom)}</span><button type="button">Changer</button>`:`<span>Pas connecté</span><button type="button">Choisir mon prénom</button>`;
  puce.querySelector('button').onclick=()=>choisirProfil();
}

window.PratiqueSuivi={API,envoyer,demanderIdentite:choisirProfil,identite:()=>lire(CLE),activiteCourante,
  faits:()=>lire(cleFaits(lire(CLE)))||{},faitsQuand:()=>lire(cleDates(lire(CLE)))||{},jours:()=>lire(cleJours(lire(CLE)))||[],marquerJour,jourLocal,
  deconnecter:()=>{ecrire(CLE,null);majPuce()}};
const pret=()=>{majPuce();viderFile()};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',pret):pret();
addEventListener('online',viderFile);
addEventListener('pt-identite',()=>majPuce());
})();
