/* Espace enseignant : gère les fichiers des matières via l'API GitHub.
   Chaque action = un seul commit dans la branche de la matière ; l'action « Site de la classe » reconstruit ensuite le site. */
(()=>{
const O='Classe-MmeEdith',R='Pratique-toi',API=`https://api.github.com/repos/${O}/${R}`;
const $=s=>document.querySelector(s),app=$('#app'),barre=$('#barre');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const taille=o=>o<1048576?Math.max(1,Math.round(o/1024))+' Ko':(o/1048576).toFixed(1).replace('.',',')+' Mo';
const tri=(a,b)=>a.localeCompare(b,'fr',{numeric:true,sensitivity:'base'});
const AFFICHE=/\.(pdf|html?|png|jpe?g|gif|webp|svg)$/i,RACINE=/^(index\.html|matieres\.json|contenu\.json)$/i;
let jeton=sessionStorage.jeton||localStorage.jeton||'',cfg,defaut='main',br,arbre,dos='',msg='',attente=0,minuteur;

async function gh(p,o={}){
  const r=await fetch(API+p,{...o,headers:{Authorization:'Bearer '+jeton,Accept:'application/vnd.github+json','Content-Type':'application/json'}});
  if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).message||'Erreur '+r.status);e.status=r.status;throw e}
  return r.status===204?null:r.json();
}
const sur=p=>p.catch(e=>{msg=e.message;app.classList.remove('occ');dessiner()});
const b64=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=ko;r.readAsDataURL(f)});

/* Connexion */
function connexion(err){
  barre.innerHTML='';
  app.innerHTML=`<section class="carte"><h2>Connexion</h2>
  <p>Collez votre jeton GitHub pour gérer les documents. Il reste dans ce navigateur et n’est envoyé qu’à GitHub.</p>
  <ol><li>Ouvrez <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">la création d’un jeton</a>.</li>
  <li>Dépôt : <b>${R}</b> seulement. Autorisations : <b>Contents</b> et <b>Actions</b>, en lecture et écriture.</li>
  <li>Copiez le jeton ici.</li></ol>
  <input id="j" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="Jeton GitHub">
  <label class="souv"><input type="checkbox" id="s"> Se souvenir sur cet appareil</label>
  ${err?`<p class="err" role="alert">${esc(err)}</p>`:''}
  <button class="btn" id="ok" type="button">Se connecter</button></section>`;
  const go=async()=>{
    jeton=$('#j').value.trim();if(!jeton)return;
    try{await ouvrir();($('#s')?.checked?localStorage:sessionStorage).jeton=jeton}
    catch(e){jeton='';connexion(e.status===401?'GitHub refuse ce jeton. Vérifiez-le et collez-le de nouveau.':e.message)}
  };
  $('#ok').onclick=go;$('#j').onkeydown=e=>e.key==='Enter'&&go();
}
async function ouvrir(){
  const r=await gh('');
  if(!r.permissions?.push)throw new Error('Ce jeton ne permet pas d’écrire dans le dépôt : ajoutez l’autorisation Contents en écriture.');
  defaut=r.default_branch;
  const m=await gh('/contents/matieres.json?ref='+encodeURIComponent(defaut));
  cfg=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m.content.replace(/\n/g,'')),c=>c.charCodeAt(0))));
  barre.innerHTML='<span class="pill" id="st" hidden></span><a class="btn alt" href="../" target="_blank" rel="noopener">Voir le site</a><button class="btn alt" id="sortir" type="button">Se déconnecter</button>';
  $('#sortir').onclick=()=>{delete sessionStorage.jeton;delete localStorage.jeton;jeton='';connexion()};
  await choisir(cfg.matieres[0]);statut();
}

/* Matières et fichiers */
async function choisir(m,garder){
  br=m;if(!garder)dos='';arbre=null;dessiner();
  try{
    const t=await gh('/git/trees/'+encodeURIComponent(m.branche)+'?recursive=1');
    arbre=t.tree.filter(x=>x.type==='blob'&&!x.path.startsWith('.github/')&&!(!x.path.includes('/')&&RACINE.test(x.path)));
  }catch(e){if(e.status!==404)throw e;arbre='absente'}
  dessiner();
}
function dessiner(){
  let h=`<nav class="casiers" aria-label="Matières">${cfg.matieres.map((m,i)=>`<button class="casier" type="button" style="--c:${esc(m.couleur)}" aria-pressed="${m===br}" data-m="${i}">${esc(m.nom)}</button>`).join('')}</nav><section class="zone" style="--c:${esc(br.couleur)}">`;
  if(msg)h+=`<p class="err" role="alert">${esc(msg)}</p>`;
  const pre=dos?dos+'/':'';let sous=[],fich=[];
  if(arbre==='absente')h+=`<p class="vide">La branche <code>${esc(br.branche)}</code> n’existe pas encore. Créez-la sur GitHub à partir de <code>${esc(defaut)}</code>, puis revenez ici.</p>`;
  else if(!arbre)h+='<p class="vide">Chargement…</p>';
  else{
    const dedans=arbre.filter(x=>x.path.startsWith(pre));
    sous=[...new Set(dedans.filter(x=>x.path.indexOf('/',pre.length)>0).map(x=>x.path.slice(pre.length).split('/')[0]))].sort(tri);
    fich=dedans.filter(x=>x.path.indexOf('/',pre.length)<0).sort((a,b)=>tri(a.path,b.path));
    const parts=dos?dos.split('/'):[];
    h+=`<div class="fil"><button type="button" data-d="">${esc(br.nom)}</button>${parts.map((p,i)=>` › <button type="button" data-d="${esc(parts.slice(0,i+1).join('/'))}">${esc(p)}</button>`).join('')}</div>
    <div class="outils"><label class="depot" id="depot"><input type="file" id="fic" multiple>Glissez des fichiers ici ou cliquez pour les choisir</label>
    <button class="btn alt" id="nouv" type="button">Nouveau dossier</button></div>`;
    const id=br.id||br.branche;
    h+=sous.length||fich.length?`<ul class="liste">${sous.map((s,i)=>`<li class="ligne"><button class="nom" type="button" data-o="${i}">${esc(s)}</button><span class="acts"><button class="btn danger" type="button" data-sd="${i}">Supprimer</button></span></li>`).join('')}
    ${fich.map((f,i)=>{const ok=AFFICHE.test(f.path);return `<li class="ligne${ok?'':' ign'}"><span class="nom">${esc(f.path.slice(pre.length))}</span><small>${taille(f.size||0)}${ok?'':' · ignoré par le site'}</small>
    <span class="acts">${ok?`<a class="btn alt" href="../matieres/${esc(enc(id+'/'+f.path))}" target="_blank" rel="noopener">Ouvrir</a>`:''}<button class="btn alt" type="button" data-r="${i}">Renommer</button><button class="btn danger" type="button" data-s="${i}">Supprimer</button></span></li>`}).join('')}</ul>`
      :'<p class="vide">Ce dossier est vide. Ajoutez des fichiers ci-dessus.</p>';
  }
  app.innerHTML=h+'</section>';
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{msg='';sur(choisir(cfg.matieres[+b.dataset.m]))});
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{dos=b.dataset.d;msg='';dessiner()});
  app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{dos=pre+sous[+b.dataset.o];msg='';dessiner()});
  app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const f=fich[+b.dataset.s];if(confirm(`Supprimer « ${f.path.slice(pre.length)} » ?`))sur(valider('Suppression de '+f.path,[{path:f.path,del:1}]))});
  app.querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>{const d=pre+sous[+b.dataset.sd]+'/',l=arbre.filter(x=>x.path.startsWith(d));if(confirm(`Supprimer le dossier « ${sous[+b.dataset.sd]} » et ses ${l.length} fichier(s) ?`))sur(valider('Suppression du dossier '+d,l.map(x=>({path:x.path,del:1}))))});
  app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const f=fich[+b.dataset.r],n=(prompt('Nouveau nom ou nouveau chemin :',f.path)||'').trim().replace(/^\/+|\/+$/g,'');
    if(!n||n===f.path)return;if(n.split('/').includes('..')||arbre.some(x=>x.path===n))return sur(Promise.reject(new Error('Ce nom est invalide ou déjà utilisé.')));
    sur(valider(`Renommage de ${f.path}`,[{path:n,sha:f.sha},{path:f.path,del:1}]))});
  const nv=$('#nouv');if(nv)nv.onclick=()=>{const n=(prompt('Nom du nouveau dossier :')||'').trim().replace(/[\\/]+/g,'-');
    if(n&&n!=='..')sur(valider('Nouveau dossier '+pre+n,[{path:`${pre}${n}/lisez-moi.md`,b64:btoa('Dossier')}]))};
  const fic=$('#fic'),dep=$('#depot');
  if(fic){fic.onchange=()=>{sur(envoyer(fic.files))};
    dep.ondragover=e=>{e.preventDefault();dep.classList.add('sur')};dep.ondragleave=()=>dep.classList.remove('sur');
    dep.ondrop=e=>{e.preventDefault();dep.classList.remove('sur');sur(envoyer(e.dataTransfer.files))}}
}

async function envoyer(liste){
  const fs=[...liste];if(!fs.length)return;
  const pre=dos?dos+'/':'',gros=fs.find(f=>f.size>40e6);
  if(gros)throw new Error(`« ${gros.name} » dépasse 40 Mo : réduisez-le avant de l’ajouter.`);
  const deja=fs.filter(f=>arbre.some(x=>x.path===pre+f.name));
  if(deja.length&&!confirm('Remplacer ces fichiers ? '+deja.map(f=>f.name).join(', ')))return;
  app.classList.add('occ');
  const ops=await Promise.all(fs.map(async f=>({path:pre+f.name,b64:await b64(f)})));
  await valider(`Ajout de ${fs.length} fichier(s) dans ${br.nom}`,ops);
}

/* Un seul commit pour tout un lot de changements */
async function valider(message,ops){
  msg='';app.classList.add('occ');
  const ref='/git/refs/heads/'+encodeURIComponent(br.branche);
  const base=(await gh('/git/ref/heads/'+encodeURIComponent(br.branche))).object.sha;
  const commit=await gh('/git/commits/'+base),tree=[];
  for(const o of ops){
    const sha=o.del?null:o.sha||(await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:o.b64,encoding:'base64'})})).sha;
    tree.push({path:o.path,mode:'100644',type:'blob',sha});
  }
  const t=await gh('/git/trees',{method:'POST',body:JSON.stringify({base_tree:commit.tree.sha,tree})});
  const n=await gh('/git/commits',{method:'POST',body:JSON.stringify({message,tree:t.sha,parents:[base]})});
  await gh(ref,{method:'PATCH',body:JSON.stringify({sha:n.sha})});
  attente=Date.now()+75000;
  await choisir(br,true);app.classList.remove('occ');statut();
}

/* État de la reconstruction du site (masqué si le jeton n'a pas l'autorisation Actions) */
async function statut(){
  clearTimeout(minuteur);const el=$('#st');if(!el)return;
  try{
    const r=(await gh('/actions/workflows/site.yml/runs?per_page=1')).workflow_runs[0];
    if(!r){el.hidden=true;return}
    const enCours=r.status!=='completed'||Date.now()<attente;
    el.hidden=false;el.className='pill'+(enCours?'':r.conclusion==='success'?' ok':' ko');
    el.textContent=enCours?'Mise à jour du site en cours…':r.conclusion==='success'?'Le site est à jour':'La mise à jour du site a échoué';
    if(enCours)minuteur=setTimeout(statut,8000);
  }catch{el.hidden=true}
}

if(jeton)ouvrir().catch(e=>connexion(e.status===401?'Votre jeton a expiré. Collez-en un nouveau.':e.message));
else connexion();
})();
