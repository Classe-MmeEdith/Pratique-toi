/* Espace enseignant — noyau : connexion, API GitHub, API de la classe (o2switch), onglets, et onglet « Fichiers ».
   Chaque changement de fichier = un seul commit dans la branche de la matière ; l'action « Site de la classe » reconstruit ensuite le site.
   Les autres onglets sont dans tableau.js (résultats, élèves, devoirs), matieres.js et editeur.js. */
(()=>{
const O='Classe-MmeEdith',R='Pratique-toi',GH=`https://api.github.com/repos/${O}/${R}`;
const API=(location.protocol==='http:'?'http:':'https:')+'//api.classemadameedith.net';
const $=s=>document.querySelector(s),app=$('#app'),barre=$('#barre'),nav=$('#onglets');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const taille=o=>o<1048576?Math.max(1,Math.round(o/1024))+' Ko':(o/1048576).toFixed(1).replace('.',',')+' Mo';
const tri=(a,b)=>a.localeCompare(b,'fr',{numeric:true,sensitivity:'base'});
const AFFICHE=/(\.(pdf|html?|png|jpe?g|gif|webp|svg)|\.fiche\.json)$/i;
/* Ressources copiées sur le site sans être listées (scripts, styles, sons… des quiz) ; fichiers texte modifiables dans l'éditeur. */
const RESSOURCE=/\.(m?js|css|json|txt|mp3|wav|ogg|m4a|mp4|webm|woff2?|ttf|otf)$/i,TEXTE=/\.(html?|css|m?js|json|md|txt|svg|php)$/i;
const RACINE=/^(index\.html|matieres\.json|contenu\.json|masques\.json|fiche\.html|revision\.html)$/i;
const b64txt=s=>{const o=new TextEncoder().encode(s);let b='';for(let i=0;i<o.length;i+=8192)b+=String.fromCharCode(...o.subarray(i,i+8192));return btoa(b)};
const txtb64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g,'')),c=>c.charCodeAt(0)));
const b64=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=ko;r.readAsDataURL(f)});
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const aujourdhui=()=>new Date().toISOString().slice(0,10);

/* Icônes SVG (pas d'émojis : rendu identique partout). */
const ico=(d,x='')=>`<svg class="ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"${x}>${d}</svg>`;
const ICO={ok:ico('<path d="M4 12.5l5 5L20 6.5"/>'),
  dossier:ico('<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" fill="currentColor" fill-opacity=".18"/>'),
  fichier:ico('<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5"/>')};

const A=window.ADM={O,R,API,esc,enc,taille,tri,b64txt,txtb64,slug,aujourdhui,AFFICHE,RESSOURCE,TEXTE,ICO,b64,
  jeton:sessionStorage.jeton||localStorage.jeton||'',cfg:null,defaut:'main',masques:{masques:[],programmes:[]},contenu:null,
  onglets:{},ordre:[],courant:'',attente:0,
  /* Niveau (classe) ouvert dans l'espace enseignant ; une matière sans « niveau » est de la 4e année. */
  NIVEAUX:{1:'1re année',2:'2e année',3:'3e année',4:'4e année',5:'5e année',6:'6e année'},niveau:4,niveauxOk:false};
A.niveauDe=m=>+m.niveau||4;
A.mats=()=>A.cfg.matieres.filter(m=>A.niveauDe(m)===A.niveau);
A.changerNiveau=(n,onglet)=>{A.niveau=A.niveauxOk&&A.NIVEAUX[n]?+n:4;try{localStorage.pt_admin_niveau=A.niveau}catch(e){}
  const s=document.querySelector('#niv');if(s)s.value=A.niveau;br=null;dos='';recherche='';A.ouvrirOnglet(onglet||A.courant)};

/* ---------- API GitHub ---------- */
async function gh(p,o={}){
  const r=await fetch(GH+p,{...o,headers:{Authorization:'Bearer '+A.jeton,Accept:'application/vnd.github+json','Content-Type':'application/json'}});
  if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).message||'Erreur GitHub '+r.status);e.status=r.status;throw e}
  return r.status===204?null:r.json();
}
A.gh=gh;
A.lire=async(chemin,branche)=>{const m=await gh('/contents/'+enc(chemin)+'?ref='+encodeURIComponent(branche||A.defaut));return {texte:txtb64(m.content),sha:m.sha}};

/* Un seul commit pour tout un lot de changements dans une branche.
   ops : [{path, b64}] (ajout), [{path, sha}] (copie d'un fichier existant), [{path, del:1}] (suppression). */
A.valider=async(message,ops,branche)=>{
  const ref='/git/refs/heads/'+encodeURIComponent(branche);
  const base=(await gh('/git/ref/heads/'+encodeURIComponent(branche))).object.sha;
  const commit=await gh('/git/commits/'+base),tree=[];
  for(const o of ops){
    const sha=o.del?null:o.sha||(await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:o.b64,encoding:'base64'})})).sha;
    tree.push({path:o.path,mode:'100644',type:'blob',sha});
  }
  const t=await gh('/git/trees',{method:'POST',body:JSON.stringify({base_tree:commit.tree.sha,tree})});
  const n=await gh('/git/commits',{method:'POST',body:JSON.stringify({message,tree:t.sha,parents:[base]})});
  await gh(ref,{method:'PATCH',body:JSON.stringify({sha:n.sha})});
  A.attente=Date.now()+75000;statut();
};
A.sauverMasques=msg=>A.valider(msg,[{path:'masques.json',b64:b64txt(JSON.stringify(A.masques,null,1)+'\n')}],A.defaut);
A.sauverCfg=msg=>A.valider(msg,[{path:'matieres.json',b64:b64txt(JSON.stringify(A.cfg,null,1)+'\n')}],A.defaut);

/* ---------- API de la classe (o2switch) ---------- */
A.api=async(a,corps,params={})=>{
  const q=new URLSearchParams(Object.assign({a,niveau:A.niveau},params));
  const r=await fetch(API+'/admin.php?'+q,{method:corps?'POST':'GET',headers:{'X-Jeton':A.jeton,...(corps?{'Content-Type':'application/json'}:{})},body:corps?JSON.stringify(corps):undefined});
  if(a==='export'&&r.ok)return r.blob();
  const j=await r.json().catch(()=>({erreur:'Réponse illisible du serveur ('+r.status+').'}));
  if(!r.ok||j.erreur){const e=new Error(j.erreur||'Erreur '+r.status);e.status=r.status;throw e}
  return j;
};
A.installer=async()=>{
  if(sessionStorage.ptInstalle)return;
  const r=await fetch(API+'/installer.php',{headers:{'X-Jeton':A.jeton}});
  if(r.ok)sessionStorage.ptInstalle=1;
};
A.chargerContenu=async()=>{try{A.contenu=await (await fetch('../contenu.json',{cache:'no-store'})).json()}catch(e){A.contenu={matieres:[]}}return A.contenu};
/* Liste de toutes les activités (fiches et quiz) publiées sur le site, pour les devoirs et les titres du tableau de bord. */
A.activites=()=>(A.contenu?.matieres||[]).filter(m=>A.niveauDe(m)===A.niveau).flatMap(m=>(m.fichiers||[]).filter(f=>f.type==='fiche'||f.type==='html')
  .map(f=>({chemin:f.chemin,titre:f.titre||f.nom.replace(/\.(fiche\.json|html?)$/i,'').replace(/[_-]+/g,' '),matiere:m.id,nomMatiere:m.nom,couleur:m.couleur,type:f.type})));
A.nomMatiere=id=>(A.cfg?.matieres||[]).find(m=>m.id===id)?.nom||id||'—';

A.sansMatiere=()=>`<p class="vide">La ${esc(A.NIVEAUX[A.niveau])} n’a pas encore de matière. Créez-les en un clic dans l’onglet <b>Niveaux</b>, ou une par une dans l’onglet <b>Matières</b>.</p>`;

/* ---------- messages ---------- */
A.erreur=e=>{const p=document.createElement('p');p.className='err';p.setAttribute('role','alert');p.textContent=e.message||String(e);app.prepend(p);app.classList.remove('occ');scrollTo({top:0,behavior:'smooth'})};
A.sur=p=>Promise.resolve(p).catch(A.erreur).finally(()=>app.classList.remove('occ'));
A.occupe=()=>app.classList.add('occ');

/* ---------- Connexion ---------- */
function connexion(err){
  barre.innerHTML='';nav.hidden=true;
  app.innerHTML=`<section class="carte"><h2>Connexion</h2>
  <p>Collez votre jeton GitHub pour gérer les documents et voir les résultats. Il reste dans ce navigateur et n’est envoyé qu’à GitHub et au serveur de la classe (qui vérifie auprès de GitHub sans le conserver).</p>
  <ol><li>Ouvrez <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">la création d’un jeton</a>.</li>
  <li>Dépôt : <b>${R}</b> seulement. Autorisations : <b>Contents</b> et <b>Actions</b>, en lecture et écriture.</li>
  <li>Copiez le jeton ici.</li></ol>
  <input id="j" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="Jeton GitHub">
  <label class="souv"><input type="checkbox" id="s"> Se souvenir sur cet appareil</label>
  ${err?`<p class="err" role="alert">${esc(err)}</p>`:''}
  <button class="btn" id="ok" type="button">Se connecter</button></section>`;
  const go=async()=>{
    A.jeton=$('#j').value.trim();if(!A.jeton)return;
    try{await ouvrir();($('#s')?.checked?localStorage:sessionStorage).jeton=A.jeton}
    catch(e){A.jeton='';connexion(e.status===401?'GitHub refuse ce jeton. Vérifiez-le et collez-le de nouveau.':e.message)}
  };
  $('#ok').onclick=go;$('#j').onkeydown=e=>e.key==='Enter'&&go();
}
A.connexion=connexion;
async function ouvrir(){
  const r=await gh('');
  if(!r.permissions?.push)throw new Error('Ce jeton ne permet pas d’écrire dans le dépôt : ajoutez l’autorisation Contents en écriture.');
  A.defaut=r.default_branch;
  A.cfg=JSON.parse((await A.lire('matieres.json')).texte);
  try{A.masques=Object.assign({masques:[],programmes:[]},JSON.parse((await A.lire('masques.json')).texte))}catch(e){if(e.status!==404)throw e}
  await A.chargerContenu();
  A.installer().catch(()=>{});
  /* Ancien serveur (sans les niveaux) : rester en 4e année, pour ne pas mélanger les classes. */
  try{await A.api('niveaux');A.niveauxOk=true}catch(e){A.niveauxOk=false}
  const garde=+localStorage.pt_admin_niveau;A.niveau=A.niveauxOk&&A.NIVEAUX[garde]?garde:4;
  barre.innerHTML=(A.niveauxOk?`<label class="niv">Niveau <select id="niv">${Object.entries(A.NIVEAUX).map(([n,t])=>`<option value="${n}" ${+n===A.niveau?'selected':''}>${t}</option>`).join('')}</select></label>`:'')+'<span class="pill" id="st" hidden></span><a class="btn alt" href="../" target="_blank" rel="noopener">Voir le site</a><button class="btn alt" id="sortir" type="button">Se déconnecter</button>';
  $('#sortir').onclick=()=>{delete sessionStorage.jeton;delete localStorage.jeton;delete sessionStorage.ptInstalle;A.jeton='';connexion()};
  if($('#niv'))$('#niv').onchange=e=>A.changerNiveau(+e.target.value);
  nav.hidden=false;
  nav.innerHTML=A.ordre.map(k=>`<button type="button" role="tab" data-o="${k}">${esc(A.onglets[k].titre)}</button>`).join('');
  nav.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>A.ouvrirOnglet(b.dataset.o));
  const h=location.hash.slice(1);
  A.ouvrirOnglet(A.onglets[h]?h:'tableau');statut();
}
A.ouvrir=ouvrir;
A.ajouterOnglet=(cle,titre,rendre)=>{A.onglets[cle]={titre,rendre};A.ordre.push(cle)};
A.ouvrirOnglet=(cle,arg)=>{
  A.courant=cle;history.replaceState(null,'','#'+cle);
  nav.querySelectorAll('[data-o]').forEach(b=>b.setAttribute('aria-selected',b.dataset.o===cle));
  app.classList.remove('occ');app.oninput=app.onchange=null;app.innerHTML='<p class="vide">Chargement…</p>';
  A.sur(A.onglets[cle].rendre(app,arg));
};

/* ---------- État de la reconstruction du site ---------- */
let minuteur;
async function statut(){
  clearTimeout(minuteur);const el=$('#st');if(!el)return;
  try{
    const r=(await gh('/actions/workflows/site.yml/runs?per_page=1')).workflow_runs[0];
    if(!r){el.hidden=true;return}
    const enCours=r.status!=='completed'||Date.now()<A.attente;
    el.hidden=false;el.className='pill'+(enCours?'':r.conclusion==='success'?' ok':' ko');
    el.textContent=enCours?'Mise à jour du site en cours…':r.conclusion==='success'?'Le site est à jour':'La mise à jour du site a échoué';
    if(enCours)minuteur=setTimeout(statut,8000);else A.chargerContenu();
  }catch{el.hidden=true}
}

/* =================== Onglet « Fichiers » =================== */
let br=null,arbre=null,dos='',recherche='';
const cleDe=(m,p)=>(m.id||m.branche)+'/'+p;
const cleMasque=p=>cleDe(br,p);
const estMasque=p=>A.masques.masques.some(x=>x===cleMasque(p)||(x.endsWith('/')&&cleMasque(p).startsWith(x)));
const masqueDirect=p=>A.masques.masques.includes(cleMasque(p));
const programme=p=>A.masques.programmes.find(x=>x.chemin===cleMasque(p));
const sansAccent=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const nomValide=n=>n&&!n.split('/').some(x=>!x||x==='..'||x==='.')&&!/[\\:*?"<>|]/.test(n);
/* Fichiers d'une branche (sans ceux du site lui-même). */
let fichiersSite=null; /* copie des fichiers de main dans les branches créées à partir de main : à ne pas montrer */
A.fichiersDe=async branche=>{
  fichiersSite=fichiersSite||gh('/git/trees/'+encodeURIComponent(A.defaut)+'?recursive=1').then(t=>new Set(t.tree.map(x=>x.path))).catch(()=>{fichiersSite=null;return new Set()});
  const site=await fichiersSite;
  const t=await gh('/git/trees/'+encodeURIComponent(branche)+'?recursive=1');
  return t.tree.filter(x=>x.type==='blob'&&!/^(\.github|\.claude|admin|api|apps|commun)\//.test(x.path)&&!site.has(x.path)&&!(!x.path.includes('/')&&RACINE.test(x.path))&&!/^(README\.md|liste-pdf\.yml)$/.test(x.path));
};
/* Petite fenêtre : html du contenu ; renvoie l'élément <dialog> (retiré à la fermeture). */
A.dialogue=html=>{
  const d=document.createElement('dialog');d.className='dlg';d.innerHTML=`<div class="in2 form">${html}</div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove());
  d.querySelectorAll('[data-fermer]').forEach(b=>b.onclick=()=>d.close());d.showModal();return d;
};

/* Question avec une réponse écrite. Remplace prompt(), qui n'existe pas dans l'application Windows (Electron). Renvoie null si annulé. */
A.demander=(titre,valeur='',aide='')=>new Promise(fin=>{
  const d=A.dialogue(`<h2>${esc(titre)}</h2>${aide?`<p class="info">${esc(aide)}</p>`:''}<input id="dem" value="${esc(valeur)}" aria-label="${esc(titre)}" autocomplete="off">
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="dem-ok" type="button">Valider</button><button class="btn alt" type="button" data-fermer>Annuler</button></p>`);
  let r=null;const i=d.querySelector('#dem'),ok=()=>{r=i.value;d.close()};
  d.querySelector('#dem-ok').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()};d.addEventListener('close',()=>fin(r));i.select();
});

async function charger(m,garder){
  br=m;if(!garder){dos='';recherche=''}arbre=null;dessiner();
  try{arbre=await A.fichiersDe(m.branche)}catch(e){if(e.status!==404)throw e;arbre='absente'}
  dessiner();
}
function dessiner(){
  let h=`<nav class="casiers" aria-label="Matières">${A.mats().map((m,i)=>`<button class="casier${m.masquee?' masq':''}" type="button" style="--c:${esc(m.couleur)}" aria-pressed="${m===br}" data-m="${i}">${esc(m.nom)}</button>`).join('')}</nav><section class="zone" style="--c:${esc(br.couleur)}">`;
  const pre=recherche?'':dos?dos+'/':'';let sous=[],fich=[];
  if(arbre==='absente')h+=`<p class="vide">La branche <code>${esc(br.branche)}</code> n’existe pas encore. Recréez-la depuis l’onglet <b>Matières</b>.</p>`;
  else if(!arbre)h+='<p class="vide">Chargement…</p>';
  else{
    if(recherche){const q=sansAccent(recherche);fich=arbre.filter(x=>sansAccent(x.path).includes(q)).sort((a,b)=>tri(a.path,b.path))}
    else{
      const dedans=arbre.filter(x=>x.path.startsWith(pre));
      sous=[...new Set(dedans.filter(x=>x.path.indexOf('/',pre.length)>0).map(x=>x.path.slice(pre.length).split('/')[0]))].sort(tri);
      fich=dedans.filter(x=>x.path.indexOf('/',pre.length)<0).sort((a,b)=>tri(a.path,b.path));
    }
    const parts=dos?dos.split('/'):[];
    h+=`<div class="fil"><button type="button" data-d="">${esc(br.nom)}</button>${parts.map((p,i)=>` › <button type="button" data-d="${esc(parts.slice(0,i+1).join('/'))}">${esc(p)}</button>`).join('')}
      ${dos&&estMasque(dos+'/x')?'<span class="badge masque">dossier masqué</span>':''}</div>
    <div class="outils"><label class="depot" id="depot"><input type="file" id="fic" multiple>Glissez des fichiers ici ou cliquez pour les choisir</label>
    <span class="outils-btn"><button class="btn" id="tvc" type="button">Téléverser ou créer des fichier(s)</button><button class="btn alt" id="tquiz" type="button">Téléverser un quiz</button>
    <button class="btn alt" id="nouv" type="button">Nouveau dossier</button><button class="btn alt" id="nfiche" type="button">Nouvelle fiche interactive ici</button></span></div>
    <div class="recherche"><label for="rech">Rechercher dans tous les dossiers de ${esc(br.nom)}</label><input id="rech" type="search" value="${esc(recherche)}" placeholder="Nom ou partie du chemin…" autocomplete="off">
    ${recherche?`<small>${fich.length} résultat(s)</small>`:''}</div>`;
    const id=br.id||br.branche;
    h+=sous.length||fich.length?`<ul class="liste">${sous.map((s,i)=>{const m=masqueDirect(pre+s+'/');return `<li class="ligne${m?' ign':''}"><button class="nom" type="button" data-o="${i}">${ICO.dossier} ${esc(s)}</button>${m?'<span class="badge masque">masqué</span>':''}
      <span class="acts"><button class="btn alt" type="button" data-md="${i}">${m?'Afficher':'Masquer'}</button><button class="btn danger" type="button" data-sd="${i}">Supprimer</button></span></li>`}).join('')}
    ${fich.map((f,i)=>{const ok=AFFICHE.test(f.path),res=!ok&&RESSOURCE.test(f.path),php=/\.php$/i.test(f.path),vu=ok||res,nom=f.path.slice(pre.length),m=estMasque(f.path),pr=programme(f.path),fiche=/\.fiche\.json$/i.test(f.path),act=fiche||/\.html?$/i.test(f.path),txt=!fiche&&TEXTE.test(f.path);
      return `<li class="ligne${vu&&!m?'':' ign'}"><span class="nom">${esc(nom)}${fiche?'<span class="badge fiche">fiche interactive</span>':''}${res?'<span class="badge res">ressource</span>':''}${php?'<span class="badge masque">PHP · non exécuté</span>':''}${m?'<span class="badge masque">masqué</span>':''}${pr?`<span class="badge prog">publié le ${esc(pr.des)}</span>`:''}</span><small>${taille(f.size||0)}${vu?'':' · ignoré par le site'}</small>
      <span class="acts">${ok?`<a class="btn alt" href="${fiche?'../fiche.html?f='+encodeURIComponent('matieres/'+id+'/'+f.path):'../matieres/'+esc(enc(id+'/'+f.path))}" target="_blank" rel="noopener">Ouvrir</a>`:''}
      ${fiche?`<button class="btn alt" type="button" data-ed="${i}">Modifier</button>`:''}${txt?`<button class="btn alt" type="button" data-tx="${i}">Modifier</button>`:''}
      ${act?`<button class="btn alt" type="button" data-dv="${i}">Donner en devoir</button>`:''}
      ${vu&&!masqueDirect(f.path)&&m?'':vu?`<button class="btn alt" type="button" data-mf="${i}">${masqueDirect(f.path)?'Afficher':'Masquer'}</button>`:''}
      ${ok?`<button class="btn alt" type="button" data-pg="${i}">${pr?'Changer la date':'Programmer'}</button>`:''}
      <button class="btn alt" type="button" data-r="${i}">Renommer</button><button class="btn alt" type="button" data-du="${i}">Dupliquer</button><button class="btn alt" type="button" data-dp="${i}">Déplacer</button><button class="btn danger" type="button" data-s="${i}">Supprimer</button></span></li>`}).join('')}</ul>`
      :`<p class="vide">${recherche?'Aucun fichier ne correspond à cette recherche.':'Ce dossier est vide. Ajoutez des fichiers ci-dessus.'}</p>`;
  }
  app.innerHTML=h+'</section><p class="info" style="margin-top:18px">Un fichier masqué reste dans GitHub mais n’apparaît plus sur le site après la prochaine mise à jour (1 à 2 minutes). Un fichier programmé apparaît automatiquement le matin de la date choisie. Les ressources (scripts, styles, sons, vidéos, polices…) sont copiées sur le site pour les quiz, sans apparaître dans la liste des élèves.</p>';
  const q=s=>app.querySelectorAll(s);
  q('[data-m]').forEach(b=>b.onclick=()=>A.sur(charger(A.mats()[+b.dataset.m])));
  q('[data-d]').forEach(b=>b.onclick=()=>{dos=b.dataset.d;recherche='';dessiner()});
  q('[data-o]').forEach(b=>b.onclick=()=>{dos=pre+sous[+b.dataset.o];dessiner()});
  q('[data-s]').forEach(b=>b.onclick=()=>{const f=fich[+b.dataset.s];if(confirm(`Supprimer « ${f.path.slice(pre.length)} » ?`))A.sur(lot('Suppression de '+f.path,[{path:f.path,del:1}]))});
  q('[data-sd]').forEach(b=>b.onclick=()=>{const d=pre+sous[+b.dataset.sd]+'/',l=arbre.filter(x=>x.path.startsWith(d));if(confirm(`Supprimer le dossier « ${sous[+b.dataset.sd]} » et ses ${l.length} fichier(s) ?`))A.sur(lot('Suppression du dossier '+d,l.map(x=>({path:x.path,del:1}))))});
  q('[data-r]').forEach(b=>b.onclick=()=>{const f=fich[+b.dataset.r],n=(prompt('Nouveau nom ou nouveau chemin :',f.path)||'').trim().replace(/^\/+|\/+$/g,'');
    if(!n||n===f.path)return;if(!nomValide(n)||arbre.some(x=>x.path===n))return A.erreur(new Error('Ce nom est invalide ou déjà utilisé.'));
    A.sur(lot(`Renommage de ${f.path}`,[{path:n,sha:f.sha},{path:f.path,del:1}]))});
  q('[data-du]').forEach(b=>b.onclick=()=>A.sur(dupliquer(fich[+b.dataset.du])));
  q('[data-dp]').forEach(b=>b.onclick=()=>deplacer(fich[+b.dataset.dp]));
  q('[data-mf]').forEach(b=>b.onclick=()=>A.sur(basculerMasque(fich[+b.dataset.mf].path)));
  q('[data-md]').forEach(b=>b.onclick=()=>A.sur(basculerMasque(pre+sous[+b.dataset.md]+'/')));
  q('[data-pg]').forEach(b=>b.onclick=()=>A.sur(programmer(fich[+b.dataset.pg].path)));
  q('[data-ed]').forEach(b=>b.onclick=()=>A.ouvrirOnglet('editeur',{branche:br.branche,matiere:br.id,chemin:fich[+b.dataset.ed].path}));
  q('[data-tx]').forEach(b=>b.onclick=()=>A.ouvrirOnglet('fedit',{branche:br.branche,chemin:fich[+b.dataset.tx].path}));
  q('[data-dv]').forEach(b=>b.onclick=()=>A.ouvrirOnglet('devoirs',{activite:'matieres/'+id()+'/'+fich[+b.dataset.dv].path}));
  const id=()=>br.id||br.branche;
  const nv=$('#nouv');if(nv)nv.onclick=()=>{const n=(prompt('Nom du nouveau dossier :')||'').trim().replace(/[\\/]+/g,'-');
    if(n&&n!=='..')A.sur(lot('Nouveau dossier '+pre+n,[{path:`${pre}${n}/lisez-moi.md`,b64:btoa('Dossier')}]))};
  const nf=$('#nfiche');if(nf)nf.onclick=()=>A.ouvrirOnglet('editeur',{branche:br.branche,matiere:br.id,dossier:dos});
  const tvc=$('#tvc');if(tvc)tvc.onclick=televerserOuCreer;
  const tq=$('#tquiz');if(tq)tq.onclick=televerserQuiz;
  const rc=$('#rech');if(rc){rc.oninput=()=>{recherche=rc.value.trim();const p=rc.selectionStart;dessiner();const n=$('#rech');n.focus();n.setSelectionRange(p,p)}}
  const fic=$('#fic'),dep=$('#depot');
  if(fic){fic.onchange=()=>A.sur(envoyer(fic.files));
    dep.ondragover=e=>{e.preventDefault();dep.classList.add('sur')};dep.ondragleave=()=>dep.classList.remove('sur');
    dep.ondrop=e=>{e.preventDefault();dep.classList.remove('sur');A.sur(envoyer(e.dataTransfer.files))}}
}
async function lot(message,ops){A.occupe();await A.valider(message,ops,br.branche);await charger(br,true)}
async function basculerMasque(p){
  const c=cleMasque(p),l=A.masques.masques,i=l.indexOf(c);
  if(i>=0)l.splice(i,1);else l.push(c);
  A.occupe();await A.sauverMasques((i>=0?'Afficher ':'Masquer ')+c);dessiner();
}
async function programmer(p){
  const c=cleMasque(p),pr=A.masques.programmes.find(x=>x.chemin===c);
  const d=(prompt('Date de publication (AAAA-MM-JJ). Laissez vide pour publier tout de suite.',pr?.des||aujourdhui())??null);
  if(d===null)return;
  A.masques.programmes=A.masques.programmes.filter(x=>x.chemin!==c);
  if(d.trim()){if(!/^\d{4}-\d\d-\d\d$/.test(d.trim()))throw new Error('Date invalide : utilisez AAAA-MM-JJ.');A.masques.programmes.push({chemin:c,des:d.trim()})}
  A.occupe();await A.sauverMasques(d.trim()?`Publication de ${c} le ${d.trim()}`:`Publication immédiate de ${c}`);dessiner();
}
async function envoyer(liste){
  const fs=[...liste];if(!fs.length)return;
  const pre=dos?dos+'/':'',gros=fs.find(f=>f.size>40e6);
  if(gros)throw new Error(`« ${gros.name} » dépasse 40 Mo : réduisez-le avant de l’ajouter.`);
  const deja=fs.filter(f=>arbre.some(x=>x.path===pre+f.name));
  if(deja.length&&!confirm('Remplacer ces fichiers ? '+deja.map(f=>f.name).join(', ')))return;
  A.occupe();
  const ops=await Promise.all(fs.map(async f=>({path:pre+f.name,b64:await b64(f)})));
  await lot(`Ajout de ${fs.length} fichier(s) dans ${br.nom}`,ops);
}

/* ---------- Dupliquer / déplacer ---------- */
const separer=n=>{const m=n.match(/^(.*?)((\.fiche\.json)|(\.[^./]+))?$/i);return [m[1],m[2]||'']};
async function dupliquer(f){
  const parts=f.path.split('/'),[base,ext]=separer(parts.pop()),dossier=parts.length?parts.join('/')+'/':'';
  const n=(prompt('Nom de la copie :',`${base} (copie)${ext}`)||'').trim().replace(/^\/+|\/+$/g,'');if(!n)return;
  const chemin=n.includes('/')?n:dossier+n;
  if(!nomValide(chemin)||arbre.some(x=>x.path===chemin))throw new Error('Ce nom est invalide ou déjà utilisé.');
  await lot('Copie de '+f.path,[{path:chemin,sha:f.sha}]);
}
/* Met à jour masques.json quand des fichiers changent de matière : avant → après (clés « id/chemin »). */
function reporterMasques(avant,apres){
  let change=false;const M=A.masques;
  M.masques=M.masques.map(x=>x===avant?(change=true,apres):x);
  M.programmes.forEach(p=>{if(p.chemin===avant){p.chemin=apres;change=true}});
  return change;
}
function deplacer(f){
  const autres=A.cfg.matieres.filter(m=>m.branche!==br.branche).sort((a,b)=>(A.niveauDe(b)===A.niveau)-(A.niveauDe(a)===A.niveau));
  if(!autres.length)return A.erreur(new Error('Il n’y a pas d’autre matière.'));
  const nom=f.path.split('/').pop(),dossier=f.path.split('/').slice(0,-1).join('/');
  const d=A.dialogue(`<h2>Déplacer « ${esc(nom)} »</h2><p class="info">Le fichier est ajouté à l’autre matière, puis retiré de ${esc(br.nom)}.</p>
    <div class="rang"><label>Vers la matière<select id="dp-m">${autres.map((m,i)=>`<option value="${i}">${esc(m.nom)}${A.niveauDe(m)===A.niveau?'':' ('+A.NIVEAUX[A.niveauDe(m)]+')'}</option>`).join('')}</select></label>
    <label>Dossier<input id="dp-d" value="${esc(dossier)}" placeholder="(racine de la matière)"></label></div>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="dp-ok" type="button">Déplacer</button><button class="btn alt" type="button" data-fermer>Annuler</button></p>`);
  d.querySelector('#dp-ok').onclick=()=>{const m=autres[+d.querySelector('#dp-m').value],ds=d.querySelector('#dp-d').value.trim().replace(/^\/+|\/+$/g,'');
    const chemin=(ds?ds+'/':'')+nom;if(!nomValide(chemin))return A.erreur(new Error('Dossier invalide.'));
    d.close();A.sur((async()=>{
      A.occupe();const cible=await A.fichiersDe(m.branche).catch(e=>{throw e.status===404?new Error(`La branche de ${m.nom} n’existe pas encore.`):e});
      if(cible.some(x=>x.path===chemin)&&!confirm(`« ${chemin} » existe déjà dans ${m.nom}. Le remplacer ?`))return;
      await A.valider(`Déplacement de ${f.path} depuis ${br.nom}`,[{path:chemin,sha:f.sha}],m.branche);
      await A.valider(`Déplacement de ${f.path} vers ${m.nom}`,[{path:f.path,del:1}],br.branche);
      if(reporterMasques(cleMasque(f.path),cleDe(m,chemin)))await A.sauverMasques(`Masque déplacé avec ${f.path}`);
      await charger(br,true);
    })())};
}

/* ---------- Téléverser ou créer ---------- */
const TYPES_NOUV={html:'Page HTML (.html)',css:'Feuille de style (.css)',js:'Script (.js)',json:'Données (.json)',md:'Texte Markdown (.md)',txt:'Texte (.txt)',svg:'Image SVG (.svg)',php:'PHP (.php)'};
function televerserOuCreer(){
  const d=A.dialogue(`<h2>Téléverser ou créer des fichier(s)</h2><p class="info">Dans : <b>${esc(br.nom)}${dos?' › '+esc(dos.split('/').join(' › ')):''}</b></p>
    <div class="panneau form"><h3 style="margin-top:0">Téléverser</h3><label class="depot"><input type="file" id="tv-f" multiple>Cliquez pour choisir des fichiers (40 Mo max. chacun)</label></div>
    <div class="panneau form"><h3 style="margin-top:0">Créer un fichier</h3><div class="rang"><label>Nom<input id="cr-n" placeholder="Ex. : consignes"></label>
    <label>Type<select id="cr-t">${Object.entries(TYPES_NOUV).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></label></div>
    <p><button class="btn" id="cr-ok" type="button">Créer et ouvrir l’éditeur</button></p></div>
    <p><button class="btn alt" type="button" data-fermer>Fermer</button></p>`);
  d.querySelector('#tv-f').onchange=e=>{const l=e.target.files;d.close();A.sur(envoyer(l))};
  d.querySelector('#cr-ok').onclick=()=>{const t=d.querySelector('#cr-t').value;let n=d.querySelector('#cr-n').value.trim().replace(/[\\/:*?"<>|]+/g,'-');
    if(!n)return d.querySelector('#cr-n').focus();if(!n.toLowerCase().endsWith('.'+t))n+='.'+t;
    d.close();A.ouvrirOnglet('fedit',{branche:br.branche,dossier:dos,nom:n,nouveau:true})};
}

/* ---------- Téléverser un quiz (fichiers ou dossier complet) ---------- */
const QUIZ_OK=/\.(html?|m?js|css|json|php|png|jpe?g|gif|webp|svg|ico|mp3|wav|ogg|m4a|mp4|webm|woff2?|ttf|otf|txt)$/i;
const SUIVI='<script src="/commun/suivi.js"></script>';
A.ajouterSuivi=t=>{
  if(/commun\/suivi\.js/.test(t))return t;
  let m=t.match(/<\/head\s*>/i);if(m)return t.slice(0,m.index)+SUIVI+'\n'+t.slice(m.index);
  m=t.match(/<body[^>]*>/i);if(m)return t.slice(0,m.index+m[0].length)+'\n'+SUIVI+t.slice(m.index+m[0].length);
  return SUIVI+'\n'+t;
};
function televerserQuiz(){
  let choisis=[];
  const d=A.dialogue(`<h2>Téléverser un quiz</h2><p class="info">Un quiz fait de plusieurs fichiers (page HTML, scripts, styles, images, sons…). Les sous-dossiers sont conservés. Il faut au moins une page .html.</p>
    <div class="rang"><label>Matière<select id="qz-m">${A.mats().map((m,i)=>`<option value="${i}" ${m.branche===br.branche?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label>
    <label>Dossier<input id="qz-d" value="Quiz"></label></div>
    <div class="rang"><label class="depot"><input type="file" id="qz-f" multiple>Choisir des fichiers</label><label class="depot"><input type="file" id="qz-r" webkitdirectory>Choisir un dossier entier</label></div>
    <div id="qz-l" class="aide"></div>
    <label class="souv"><input type="checkbox" id="qz-s" checked> Ajouter le suivi des résultats (envoie le score à l’enseignante si le quiz appelle PratiqueSuivi.envoyer)</label>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="qz-ok" type="button" disabled>Téléverser</button><button class="btn alt" type="button" data-fermer>Annuler</button></p>`);
  const $d=s=>d.querySelector(s);
  const montrer=()=>{
    const refus=choisis.filter(f=>!QUIZ_OK.test(f.name)),gros=choisis.filter(f=>f.size>40e6),html=choisis.some(f=>/\.html?$/i.test(f.name)),php=choisis.some(f=>/\.php$/i.test(f.name));
    $d('#qz-l').innerHTML=choisis.length?`<p><b>${choisis.length} fichier(s)</b> : ${choisis.slice(0,12).map(f=>esc(f.webkitRelativePath||f.name)).join(', ')}${choisis.length>12?'…':''}</p>`
      +(refus.length?`<p class="err">Ignorés (type non accepté) : ${refus.map(f=>esc(f.name)).join(', ')}</p>`:'')
      +(gros.length?`<p class="err">Trop gros (plus de 40 Mo) : ${gros.map(f=>esc(f.name)).join(', ')}</p>`:'')
      +(html?'':'<p class="err">Il faut au moins une page .html.</p>')
      +(php?'<p class="err">Attention : les fichiers .php sont enregistrés mais ne s’exécutent pas sur le site (GitHub Pages ne fait pas tourner PHP).</p>':''):'';
    $d('#qz-ok').disabled=!html||gros.length>0;
  };
  $d('#qz-f').onchange=e=>{choisis=[...e.target.files];montrer()};
  $d('#qz-r').onchange=e=>{choisis=[...e.target.files];montrer()};
  $d('#qz-ok').onclick=()=>{
    const m=A.mats()[+$d('#qz-m').value],ds=$d('#qz-d').value.trim().replace(/^\/+|\/+$/g,''),suivi=$d('#qz-s').checked;
    const fs=choisis.filter(f=>QUIZ_OK.test(f.name));
    if(ds&&!nomValide(ds))return A.erreur(new Error('Dossier invalide.'));
    if(fs.some(f=>/\.php$/i.test(f.name))&&!confirm('Les fichiers .php ne s’exécuteront pas sur le site. Continuer quand même ?'))return;
    d.close();
    A.sur((async()=>{
      A.occupe();
      const ops=await Promise.all(fs.map(async f=>{
        const rel=(f.webkitRelativePath||f.name).replace(/\\/g,'/'),path=(ds?ds+'/':'')+rel;
        if(!nomValide(path))throw new Error('Chemin invalide : '+rel);
        if(suivi&&/\.html?$/i.test(f.name))return {path,b64:b64txt(A.ajouterSuivi(await f.text()))};
        return {path,b64:await b64(f)};
      }));
      const existants=await A.fichiersDe(m.branche).catch(e=>{if(e.status===404)throw new Error(`La branche de ${m.nom} n’existe pas encore.`);throw e});
      const deja=ops.filter(o=>existants.some(x=>x.path===o.path));
      if(deja.length&&!confirm(`${deja.length} fichier(s) existent déjà et seront remplacés :\n${deja.slice(0,10).map(o=>o.path).join('\n')}\nContinuer ?`))return;
      await A.valider(`Quiz téléversé dans ${m.nom} : ${ds||'(racine)'} (${ops.length} fichier(s))`,ops,m.branche);
      if(m.branche===br.branche){if(ds)dos=ds;await charger(br,true)}else await charger(m);
    })());
  };
}

A.ajouterOnglet('fichiers','Fichiers',async(el,arg)=>{
  if(!A.mats().length){el.innerHTML=A.sansMatiere();return}
  const m=(arg&&A.mats().find(x=>x.branche===arg.branche))||br&&A.mats().find(x=>x.branche===br.branche)||A.mats()[0];
  if(arg&&arg.dossier!=null){br=m;dos=arg.dossier;recherche='';await charger(m,true);return}
  await charger(m,!!(br&&m.branche===br.branche));
});
})();
