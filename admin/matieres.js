/* Espace enseignant — onglet « Matières » : créer, modifier, réordonner, masquer ou retirer une matière.
   Une matière = une entrée dans matieres.json (branche principale) + une branche du dépôt qui contient ses fichiers. */
(()=>{
const A=window.ADM,{esc}=A;
const ICONES={livre:'Livre',math:'Math (+ −)',globe:'Globe',bougie:'Bougie',bulle:'Bulle',musique:'Note de musique',art:'Pinceau',science:'Éprouvette',sport:'Ballon',coeur:'Cœur'};
const COULEURS=['#1F5FBF','#C62828','#2E7D32','#6A1B9A','#B35500','#00838F','#AD1457','#5D4037','#37474F','#827717'];

A.ajouterOnglet('matieres','Matières',async el=>{
  let branches=[];
  try{branches=(await A.gh('/branches?per_page=100')).map(b=>b.name)}catch(e){}
  const l=A.cfg.matieres,ici=A.mats(),place=m=>ici.indexOf(m);
  el.innerHTML=`<h2>Matières · ${esc(A.NIVEAUX[A.niveau])}</h2>
  <div class="panneau form"><h3 style="margin-top:0">Nouvelle matière</h3>
   <div class="rang"><label>Nom affiché<input id="n-nom" maxlength="40" placeholder="Ex. : Sciences"></label>
   <label>Icône<select id="n-ico">${Object.entries(ICONES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
   <label style="flex:0 0 auto">Couleur<input type="color" id="n-coul" value="${COULEURS[l.length%COULEURS.length]}" style="width:70px;height:44px"></label></div>
   <p class="info">Une branche du même nom est créée dans le dépôt GitHub à partir de <code>${esc(A.defaut)}</code>. Ensuite, ajoutez des dossiers et des fichiers dans l’onglet Fichiers.</p>
   <p><button class="btn" id="n-ok" type="button">Créer la matière</button></p></div>
  <div class="panneau"><h3 style="margin-top:0">Matières de la ${esc(A.NIVEAUX[A.niveau])}</h3>${ici.length?'':'<p class="vide">Aucune matière pour ce niveau. Créez-en une ci-dessus, ou toutes en un clic dans l’onglet <b>Niveaux</b>.</p>'}<ul class="liste">${l.map((m,i)=>A.niveauDe(m)!==A.niveau?'':`<li class="ligne${m.masquee?' ign':''}" style="--c:${esc(m.couleur)}">
   <span class="nom"><span class="casier" style="display:inline-block;min-height:0;padding:2px 12px;font-size:15px;cursor:default">${esc(m.nom)}</span>
   ${m.masquee?'<span class="badge masque">masquée</span>':''}${branches.length&&!branches.includes(m.branche)?'<span class="badge prog">branche absente</span>':''}<br><small>branche <code>${esc(m.branche)}</code> · id <code>${esc(m.id)}</code></small></span>
   <span class="acts"><button class="btn alt" type="button" data-h="${i}" ${place(m)?'':'disabled'} aria-label="Monter">▲</button><button class="btn alt" type="button" data-b="${i}" ${place(m)<ici.length-1?'':'disabled'} aria-label="Descendre">▼</button>
   <button class="btn alt" type="button" data-mod="${i}">Modifier</button><button class="btn alt" type="button" data-mq="${i}">${m.masquee?'Afficher':'Masquer'}</button>
   ${branches.length&&!branches.includes(m.branche)?`<button class="btn alt" type="button" data-cb="${i}">Créer la branche</button>`:''}
   <button class="btn danger" type="button" data-ret="${i}">Retirer</button></span></li>`).join('')}</ul>
   <p class="info">« Masquer » cache la matière aux élèves sans rien effacer. « Retirer » l’enlève de la liste ; sa branche et ses fichiers restent dans GitHub.</p></div>
  <dialog class="dlg" id="dm"><div class="in2 form" id="dm-c"></div></dialog>`;
  const $=s=>el.querySelector(s),recharger=()=>A.ouvrirOnglet('matieres');
  const sauver=async msg=>{A.occupe();await A.sauverCfg(msg);recharger()};
  $('#n-ok').onclick=()=>A.sur((async()=>{
    const nom=$('#n-nom').value.trim();if(!nom)throw new Error('Écrivez le nom de la matière.');
    A.occupe();await A.creerMatiere({nom,couleur:$('#n-coul').value.toUpperCase(),icone:$('#n-ico').value},A.niveau);
    await sauver('Nouvelle matière : '+nom);
  })());
  el.querySelectorAll('[data-h],[data-b]').forEach(b=>b.onclick=()=>A.sur((async()=>{const i=+(b.dataset.h??b.dataset.b),j=l.indexOf(ici[place(l[i])+(b.dataset.h!==undefined?-1:1)]);if(j<0)return;[l[i],l[j]]=[l[j],l[i]];await sauver('Ordre des matières')})()));
  el.querySelectorAll('[data-mq]').forEach(b=>b.onclick=()=>A.sur((async()=>{const m=l[+b.dataset.mq];if(m.masquee)delete m.masquee;else m.masquee=true;await sauver((m.masquee?'Masquer':'Afficher')+' la matière '+m.nom)})()));
  el.querySelectorAll('[data-cb]').forEach(b=>b.onclick=()=>A.sur((async()=>{A.occupe();await creerBranche(l[+b.dataset.cb].branche);recharger()})()));
  el.querySelectorAll('[data-ret]').forEach(b=>b.onclick=()=>{const m=l[+b.dataset.ret];if(confirm(`Retirer « ${m.nom} » du site ? La branche ${m.branche} et ses fichiers restent dans GitHub.`))A.sur((async()=>{l.splice(+b.dataset.ret,1);await sauver('Retrait de la matière '+m.nom)})())});
  el.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>{const m=l[+b.dataset.mod],d=$('#dm');
    $('#dm-c').innerHTML=`<h2>Modifier ${esc(m.nom)}</h2><label>Nom affiché<input id="m-nom" value="${esc(m.nom)}" maxlength="40"></label>
    <div class="rang"><label>Icône<select id="m-ico">${Object.entries(ICONES).map(([k,v])=>`<option value="${k}" ${k===m.icone?'selected':''}>${v}</option>`).join('')}</select></label>
    <label style="flex:0 0 auto">Couleur<input type="color" id="m-coul" value="${esc(m.couleur)}" style="width:70px;height:44px"></label></div>
    <p class="info">La branche (<code>${esc(m.branche)}</code>) et l’adresse (<code>#${esc(m.id)}</code>) ne changent pas, pour ne pas casser les liens ni les résultats.</p>
    <p style="display:flex;gap:8px"><button class="btn" id="m-ok" type="button">Enregistrer</button><button class="btn alt" id="m-an" type="button">Annuler</button></p>`;
    d.showModal();$('#m-an').onclick=()=>d.close();
    $('#m-ok').onclick=()=>{m.nom=$('#m-nom').value.trim()||m.nom;m.icone=$('#m-ico').value;m.couleur=$('#m-coul').value.toUpperCase();d.close();A.sur(sauver('Modification de la matière '+m.nom))};
  });
});
/* Ajoute une matière à A.cfg (sans l'enregistrer) et crée sa branche. Hors de la 4e année, l'id et la branche
   commencent par le niveau (« 3e-francais », « 3e-Français ») pour rester uniques. */
A.creerMatiere=async({nom,couleur,icone},niveau)=>{
  const l=A.cfg.matieres,pre=niveau===4?'':A.NIVEAUX[niveau].split(' ')[0]+'-';
  let id=A.slug(nom),branche=nom.replace(/\s+/g,'-').replace(/[^\p{L}\p{N}._-]/gu,'');
  if(!id||!branche)throw new Error('Ce nom n’est pas utilisable.');
  id=pre+id;branche=pre+branche;
  if(l.some(m=>m.id===id||m.branche===branche))throw new Error('Une matière porte déjà ce nom.');
  try{await creerBranche(branche)}catch(e){if(e.status!==422||!/already exists/i.test(e.message))throw e} /* branche déjà là : la reprendre */
  const m={branche,id,nom,couleur,icone};if(niveau!==4)m.niveau=niveau;
  l.push(m);
};
async function creerBranche(nom){
  const sha=(await A.gh('/git/ref/heads/'+encodeURIComponent(A.defaut))).object.sha;
  await A.gh('/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/'+nom,sha})});
}
})();
