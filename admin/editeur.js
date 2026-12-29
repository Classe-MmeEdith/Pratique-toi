/* Espace enseignant — onglet « Éditeur de fiches » : créer ou modifier une fiche interactive (.fiche.json) sans coder.
   L'aperçu à droite utilise le même moteur que le site (commun/fiche.js). */
(()=>{
const A=window.ADM,{esc}=A;
const TYPES={trous:'Texte à trous',qcm:'Choix multiple',vf:'Vrai ou faux',clic:'Cliquer sur les mots',associer:'Associer',ordre:'Remettre en ordre',grille:'Disposition rectangulaire',libre:'Réponse libre (non notée)'};
const AIDE={
  trous:'Écrivez la réponse entre doubles crochets : 3 × 4 = [[12]]. Plusieurs réponses acceptées : [[4 × 3|3 × 4]]. Une ligne par ligne de la fiche.',
  qcm:'Un choix par ligne. Mettez une * devant la ou les bonnes réponses.',
  clic:'Écrivez la phrase et entourez d’étoiles les mots à cliquer : Le *gardien* plonge.',
  associer:'Une paire par ligne : gauche = droite',
  ordre:'Un élément par ligne, dans le BON ordre (ils seront mélangés pour l’élève).',
  grille:'L’élève construit la disposition en cliquant sur la grille.',
  libre:'L’élève écrit sa réponse ; l’exemple est montré après la vérification.',vf:''};
let fiche,cible,minuteur;

const neuf=()=>({titre:'Nouvelle fiche',consigne:'',sections:[{titre:'Partie A',consigne:'',questions:[{t:'trous',q:'Complète.',texte:'2 × 3 = [[6]]'}]}]});
const nouvelleQ=t=>({trous:{t,q:'',texte:''},qcm:{t,q:'',o:['',''],a:0},vf:{t,q:'',a:true},clic:{t,q:'',w:[],ok:[]},associer:{t,q:'',paires:[]},ordre:{t,q:'',items:[]},grille:{t,q:'',rangees:3,colonnes:4},libre:{t,q:'',modele:''}})[t];

/* conversions question ⇄ champs du formulaire */
function champs(q,si,qi){
  const id=`q-${si}-${qi}`,v=(k,val,ph='')=>`<input data-k="${k}" value="${esc(val??'')}" placeholder="${esc(ph)}">`,ta=(k,val,ph='')=>`<textarea data-k="${k}" placeholder="${esc(ph)}">${esc(val??'')}</textarea>`;
  let h=`<label>Énoncé ${v('q',q.q,'Ex. : Écris le produit.')}</label>`;
  if(q.t==='trous')h+=`<label>Texte ${ta('texte',q.texte,'7 × 8 = [[56]]')}</label>`;
  if(q.t==='qcm'){const bons=Array.isArray(q.a)?q.a:[q.a];h+=`<label>Choix ${ta('o',(q.o||[]).map((o,k)=>(bons.includes(k)?'*':'')+o).join('\n'),'*bonne réponse\nautre choix')}</label>`}
  if(q.t==='vf')h+=`<label>Bonne réponse <select data-k="a"><option value="1" ${q.a?'selected':''}>Vrai</option><option value="0" ${q.a?'':'selected'}>Faux</option></select></label>`;
  if(q.t==='clic')h+=`<label>Phrase ${v('w',(q.w||[]).map((w,k)=>(q.ok||[]).includes(k)?'*'+w+'*':w).join(' '),'Le *gardien* plonge.')}</label>`;
  if(q.t==='associer')h+=`<label>Paires ${ta('paires',(q.paires||[]).map(p=>p[0]+' = '+p[1]).join('\n'),'chien = animal\nrose = fleur')}</label>`;
  if(q.t==='ordre')h+=`<label>Éléments ${ta('items',(q.items||[]).join('\n'),'premier\ndeuxième\ntroisième')}</label>`;
  if(q.t==='grille')h+=`<div class="rang"><label>Rangées <input type="number" min="1" max="10" data-k="rangees" value="${q.rangees||1}"></label><label>Colonnes <input type="number" min="1" max="10" data-k="colonnes" value="${q.colonnes||1}"></label></div>`;
  if(q.t==='libre')h+=`<label>Exemple de réponse ${ta('modele',q.modele,'')}</label>`;
  if(q.t!=='libre')h+=`<div class="rang"><label>Explication (après la correction) ${v('e',q.e,'Facultatif')}</label><label>Notion (pour le tableau de bord) ${v('notion',q.notion,'Ex. : Faits de 7')}</label></div>`;
  return h+(AIDE[q.t]?`<p class="aide">${esc(AIDE[q.t])}</p>`:'');
}
function lireQ(div,t){
  const g=k=>div.querySelector(`[data-k="${k}"]`)?.value??'',lignes=k=>g(k).split('\n').map(s=>s.trim()).filter(Boolean);
  const q={t,q:g('q').trim()};
  if(t==='trous')q.texte=g('texte');
  if(t==='qcm'){const l=lignes('o'),a=[];q.o=l.map((x,k)=>{if(x.startsWith('*')){a.push(k);return x.slice(1).trim()}return x});q.a=a.length===1?a[0]:a.length?a:0}
  if(t==='vf')q.a=g('a')==='1';
  if(t==='clic'){const w=g('w').trim().split(/\s+/).filter(Boolean);q.ok=[];q.w=w.map((x,k)=>{const m=x.match(/^\*(.+?)\*([.,!?;:]*)$/);if(m){q.ok.push(k);return m[1]+m[2]}return x})}
  if(t==='associer')q.paires=lignes('paires').map(l=>{const i=l.indexOf('=');return i<0?[l,'']:[l.slice(0,i).trim(),l.slice(i+1).trim()]});
  if(t==='ordre')q.items=lignes('items');
  if(t==='grille'){q.rangees=Math.max(1,Math.min(10,+g('rangees')||1));q.colonnes=Math.max(1,Math.min(10,+g('colonnes')||1))}
  if(t==='libre')q.modele=g('modele').trim();
  const e=g('e').trim(),n=g('notion').trim();if(e)q.e=e;if(n)q.notion=n;
  return q;
}
function problemes(f){
  const p=[];let n=0;
  f.sections.forEach(s=>s.questions.forEach(q=>{n++;
    if(q.t==='trous'&&!/\[\[[^\]]+\]\]/.test(q.texte||''))p.push(`Question ${n} : aucun trou [[réponse]].`);
    if(q.t==='qcm'&&(!q.o||q.o.length<2))p.push(`Question ${n} : au moins 2 choix.`);
    if(q.t==='qcm'&&Array.isArray(q.a)&&!q.a.length)p.push(`Question ${n} : marquez la bonne réponse avec *.`);
    if(q.t==='clic'&&!(q.ok||[]).length)p.push(`Question ${n} : entourez les bons mots d’étoiles.`);
    if(q.t==='associer'&&(q.paires||[]).some(x=>!x[1]))p.push(`Question ${n} : chaque ligne doit contenir « = ».`);
    if(q.t==='ordre'&&(q.items||[]).length<2)p.push(`Question ${n} : au moins 2 éléments.`);
  }));
  if(!n)p.push('La fiche ne contient aucune question.');
  return p;
}

A.ajouterOnglet('editeur','Éditeur de fiches',async(el,arg)=>{
  arg=arg||{};
  if(!A.mats().length){el.innerHTML=A.sansMatiere();return}
  cible={branche:arg.branche||A.mats()[0].branche,dossier:arg.dossier||'',nom:'',chemin:null};
  fiche=neuf();
  if(arg.chemin){
    const r=await A.lire(arg.chemin,cible.branche);fiche=JSON.parse(r.texte);
    cible.chemin=arg.chemin;cible.dossier=arg.chemin.split('/').slice(0,-1).join('/');cible.nom=arg.chemin.split('/').pop().replace(/\.fiche\.json$/i,'');
  }
  dessiner(el);
});
function dessiner(el){
  const fiches=A.activites().filter(a=>a.type==='fiche');
  el.innerHTML=`<h2>Éditeur de fiches interactives</h2>
  <div class="panneau form"><div class="rang">
   <label>Ouvrir une fiche existante<select id="ouvrir"><option value="">— Nouvelle fiche —</option>${fiches.map(a=>`<option value="${esc(a.chemin)}" ${cible.chemin&&a.chemin.endsWith('/'+cible.chemin)?'selected':''}>${esc(a.nomMatiere)} · ${esc(a.titre)}</option>`).join('')}</select></label>
   <label style="flex:0 0 auto"><span>&nbsp;</span><button class="btn alt" id="dupl" type="button">Dupliquer (copie)</button></label></div>
   <div class="rang"><label>Matière<select id="c-br">${A.mats().map(m=>`<option value="${esc(m.branche)}" ${m.branche===cible.branche?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label>
   <label>Dossier<input id="c-dos" value="${esc(cible.dossier)}" placeholder="Ex. : La multiplication/Fiches interactives"></label>
   <label>Nom du fichier<input id="c-nom" value="${esc(cible.nom)}" placeholder="Ex. : Fiche 7 - Révision"></label></div></div>
  <div class="ed"><div>
   <div class="panneau form"><label>Titre de la fiche<input id="f-titre" value="${esc(fiche.titre)}"></label><label>Consigne générale<input id="f-cons" value="${esc(fiche.consigne||'')}"></label></div>
   <div id="secs">${fiche.sections.map((s,si)=>`<div class="sec-ed" data-s="${si}"><div class="rang form"><label>Titre de la partie<input data-st value="${esc(s.titre||'')}"></label><label>Consigne<input data-sc value="${esc(s.consigne||'')}"></label></div>
    ${s.questions.map((q,qi)=>`<div class="q-ed form" data-q="${qi}" data-t="${q.t}"><div class="tete"><b>Question ${qi+1} · ${esc(TYPES[q.t])}</b><span style="display:flex;gap:4px;flex-wrap:wrap">
     <button class="btn alt petit" type="button" data-act="haut" aria-label="Monter">▲</button><button class="btn alt petit" type="button" data-act="bas" aria-label="Descendre">▼</button><button class="btn alt petit" type="button" data-act="copie">Copier</button><button class="btn danger petit" type="button" data-act="suppr">Supprimer</button></span></div>${champs(q,si,qi)}</div>`).join('')}
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px"><select data-nt>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn alt" type="button" data-addq>+ Ajouter une question</button>
    <button class="btn danger" type="button" data-dels style="margin-left:auto">Supprimer la partie</button></div></div>`).join('')}</div>
   <p><button class="btn alt" id="adds" type="button">+ Ajouter une partie</button></p>
   <div class="panneau"><div id="pb"></div><p style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn" id="sauver" type="button">Enregistrer et publier</button><button class="btn alt" id="json" type="button">Télécharger le fichier</button></p>
   <p class="info">La fiche apparaît sur le site 1 à 2 minutes après l’enregistrement. Pour la cacher d’abord, masquez-la ensuite dans l’onglet Fichiers.</p></div>
  </div><div class="apercu" aria-label="Aperçu"><p class="info" style="margin:10px 0 0">Aperçu (comme l’élève la verra)</p><h2 style="margin-top:6px" id="ap-t"></h2><div id="apercu"></div></div></div>`;
  const $=s=>el.querySelector(s);
  const lire=()=>{
    fiche.titre=$('#f-titre').value;fiche.consigne=$('#f-cons').value;
    el.querySelectorAll('.sec-ed').forEach((d,si)=>{const s=fiche.sections[si];s.titre=d.querySelector('[data-st]').value;s.consigne=d.querySelector('[data-sc]').value;
      d.querySelectorAll('.q-ed').forEach((qd,qi)=>{s.questions[qi]=lireQ(qd,qd.dataset.t)})});
    cible.branche=$('#c-br').value;cible.dossier=$('#c-dos').value.trim().replace(/^\/+|\/+$/g,'');cible.nom=$('#c-nom').value.trim();
  };
  const apercu=()=>{lire();$('#ap-t').textContent=fiche.titre;const p=problemes(fiche);$('#pb').innerHTML=p.length?`<p class="err">À corriger :</p><ul class="err">${p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="ok-msg">La fiche est prête '+A.ICO.ok+'</p>';
    try{FicheMoteur.rendre($('#apercu'),fiche,{apercu:true})}catch(e){$('#apercu').textContent='Aperçu impossible : '+e.message}};
  const refaire=()=>{lire();dessiner(el)};
  apercu();
  el.oninput=e=>{if(e.target.closest('#apercu'))return;clearTimeout(minuteur);minuteur=setTimeout(apercu,350)};
  el.onchange=e=>{if(e.target.closest('#apercu')||e.target.id==='ouvrir')return;clearTimeout(minuteur);minuteur=setTimeout(apercu,100)};
  $('#ouvrir').onchange=e=>{const c=e.target.value;if(!c){A.ouvrirOnglet('editeur');return}const id=c.split('/')[1],m=A.cfg.matieres.find(x=>x.id===id);
    A.ouvrirOnglet('editeur',{branche:m.branche,chemin:c.split('/').slice(2).join('/')})};
  $('#dupl').onclick=()=>{lire();cible.chemin=null;cible.nom=(cible.nom||'fiche')+' (copie)';fiche.titre+=' (copie)';dessiner(el)};
  $('#adds').onclick=()=>{lire();fiche.sections.push({titre:'Nouvelle partie',consigne:'',questions:[]});dessiner(el)};
  el.querySelectorAll('.sec-ed').forEach((d,si)=>{
    d.querySelector('[data-addq]').onclick=()=>{lire();fiche.sections[si].questions.push(nouvelleQ(d.querySelector('[data-nt]').value));dessiner(el)};
    d.querySelector('[data-dels]').onclick=()=>{if(!confirm('Supprimer cette partie et ses questions ?'))return;lire();fiche.sections.splice(si,1);dessiner(el)};
    d.querySelectorAll('.q-ed').forEach((qd,qi)=>qd.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{lire();const l=fiche.sections[si].questions,a=b.dataset.act;
      if(a==='haut'&&qi>0)[l[qi-1],l[qi]]=[l[qi],l[qi-1]];
      if(a==='bas'&&qi<l.length-1)[l[qi+1],l[qi]]=[l[qi],l[qi+1]];
      if(a==='copie')l.splice(qi+1,0,JSON.parse(JSON.stringify(l[qi])));
      if(a==='suppr')l.splice(qi,1);
      dessiner(el)}));
  });
  $('#json').onclick=()=>{lire();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(fiche,null,1)],{type:'application/json'}));a.download=(cible.nom||'fiche')+'.fiche.json';a.click()};
  $('#sauver').onclick=()=>A.sur((async()=>{
    lire();const p=problemes(fiche);if(p.length)throw new Error('La fiche a encore des erreurs : '+p[0]);
    if(!cible.nom)cible.nom=fiche.titre;
    const nom=cible.nom.replace(/[\\/:*?"<>|]+/g,'-').trim();
    if(!nom||cible.dossier.split('/').includes('..'))throw new Error('Nom ou dossier invalide.');
    const chemin=(cible.dossier?cible.dossier+'/':'')+nom+'.fiche.json';
    const ops=[{path:chemin,b64:A.b64txt(JSON.stringify(fiche,null,1)+'\n')}];
    if(cible.chemin&&cible.chemin!==chemin&&confirm('Le nom ou le dossier a changé. Supprimer l’ancienne version ?'))ops.push({path:cible.chemin,del:1});
    A.occupe();await A.valider((cible.chemin?'Modification':'Nouvelle')+' fiche interactive : '+fiche.titre,ops,cible.branche);
    cible.chemin=chemin;cible.nom=nom;dessiner(el);
    const ok=document.createElement('p');ok.className='ok-msg';ok.innerHTML='Fiche enregistrée '+A.ICO.ok+' Elle sera sur le site dans 1 à 2 minutes.';el.prepend(ok);scrollTo({top:0,behavior:'smooth'});
  })());
}
})();
