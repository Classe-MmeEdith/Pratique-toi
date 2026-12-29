/* Espace enseignant — résultats des quiz et des fiches (API o2switch) : tableau de bord, élèves, devoirs et annonces. */
(()=>{
const A=window.ADM,{esc}=A;
const pct=(a,b)=>b?Math.round(a/b*100):0;
const quand=d=>{const t=new Date(d);return isNaN(t)?'':t.toLocaleDateString('fr-CA',{day:'numeric',month:'short',year:'numeric'})};
const heure=d=>{const t=new Date(d);return isNaN(t)?'':t.toLocaleString('fr-CA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const duree=s=>s<60?s+' s':Math.round(s/60)+' min';
const nomEleve=e=>e?(e.prenom+' '+(e.initiale||'')).trim():'(élève supprimé)';
const titreAct=(chemin,defaut)=>A.activites().find(a=>a.chemin===chemin)?.titre||defaut||chemin.split('/').pop();

function messageApi(e){
  if(e.status===401)return 'Le serveur de la classe refuse votre jeton. Reconnectez-vous.';
  if(e instanceof TypeError)return 'Le serveur de la classe (api.classemadameedith.net) ne répond pas. Si le certificat HTTPS vient d’être créé, réessayez dans quelques heures.';
  return e.message;
}

/* =================== Tableau de bord =================== */
let filtre={matiere:'',periode:'30'};
A.ajouterOnglet('tableau','Tableau de bord',async el=>{
  const params={};
  if(filtre.matiere&&!A.mats().some(m=>m.id===filtre.matiere))filtre.matiere='';
  if(filtre.matiere)params.matiere=filtre.matiere;
  if(filtre.periode!=='tout'){const d=new Date(Date.now()-(+filtre.periode)*864e5);params.depuis=d.toISOString().slice(0,10)}
  let s,etat;
  try{[s,etat]=await Promise.all([A.api('stats',null,params),A.api('etat')])}
  catch(e){el.innerHTML=`<p class="vide">${esc(messageApi(e))}</p>`;return}
  const eleves=etat.eleves,seuil=s.seuil;
  const tot=s.activites.reduce((a,x)=>a+x.n,0),reu=s.activites.reduce((a,x)=>a+x.reussites,0);
  const moy=tot?Math.round(s.activites.reduce((a,x)=>a+x.moyenne*x.n,0)/tot):0;
  const actifs=new Set(s.matrice.map(x=>x.eleve_id)).size;
  let h=`<h2>Tableau de bord · ${esc(A.NIVEAUX[A.niveau])}</h2>
  <div class="filtres"><label>Matière<select id="f-mat"><option value="">Toutes</option>${A.mats().map(m=>`<option value="${esc(m.id)}" ${m.id===filtre.matiere?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label>
  <label>Période<select id="f-per">${[['7','7 derniers jours'],['30','30 derniers jours'],['120','4 derniers mois'],['tout','Depuis le début']].map(([v,t])=>`<option value="${v}" ${v===filtre.periode?'selected':''}>${t}</option>`).join('')}</select></label>
  <button class="btn alt" id="csv" type="button">Exporter (CSV)</button><button class="btn alt" id="impr" type="button">Imprimer</button>
  <span class="info">Réussite = au moins ${seuil} % (modifiable dans l’onglet Élèves).</span></div>
  <div class="kpis"><div class="kpi"><b>${tot}</b><span>quiz et fiches faits</span></div><div class="kpi"><b>${actifs} / ${eleves.filter(e=>e.actif).length}</b><span>élèves actifs</span></div>
  <div class="kpi"><b>${moy} %</b><span>score moyen</span></div><div class="kpi" style="--c:var(--okc)"><b>${pct(reu,tot)} %</b><span>taux de réussite</span></div>
  <div class="kpi" style="--c:var(--koc)"><b>${pct(tot-reu,tot)} %</b><span>taux d’échec</span></div></div>`;
  if(!tot){
    h+=`<p class="vide">Aucun résultat pour cette période. Les résultats apparaissent dès qu’un élève termine un quiz ou une fiche interactive après avoir choisi son prénom (mot de passe de la classe : <b>${esc(etat.code_classe)}</b>).</p>`;
    el.innerHTML=h;brancher(el);return;
  }
  /* Graphique : réussite / échec par activité */
  h+=`<div class="panneau"><h3 style="margin-top:0">Réussite et échec par activité</h3><div class="tabwrap"><table><thead><tr><th>Activité</th><th>Matière</th><th class="n">Tentatives</th><th class="n">Élèves</th><th class="n">Moyenne</th><th>Réussite / échec</th><th></th></tr></thead><tbody>
  ${s.activites.map((a,i)=>`<tr><td><b>${esc(titreAct(a.activite,a.titre))}</b><br><small class="info">${a.type==='fiche'?'Fiche interactive':'Quiz'} · ${quand(a.derniere)}</small></td><td>${esc(A.nomMatiere(a.matiere))}</td>
    <td class="n">${a.n}</td><td class="n">${a.eleves}</td><td class="n">${Math.round(a.moyenne)} %</td>
    <td><div class="barre" role="img" aria-label="${pct(a.reussites,a.n)} % de réussite, ${pct(a.echecs,a.n)} % d’échec"><i class="r" style="width:${pct(a.reussites,a.n)}%"></i><i class="e" style="width:${pct(a.echecs,a.n)}%"></i></div>
    <small><b style="color:var(--okc)">${pct(a.reussites,a.n)} % réussite</b> · <b style="color:var(--koc)">${pct(a.echecs,a.n)} % échec</b></small></td>
    <td><button class="btn alt petit" type="button" data-q="${i}">Questions</button></td></tr>`).join('')}</tbody></table></div>
  <div class="legende"><span><i style="background:var(--okc)"></i>Réussite (≥ ${seuil} %)</span><span><i style="background:var(--koc)"></i>Échec (&lt; ${seuil} %)</span></div></div>`;
  /* Activité des 30 derniers jours */
  if(s.jours.length){
    const max=Math.max(...s.jours.map(j=>j.n)),W=Math.max(300,s.jours.length*28);
    h+=`<div class="panneau"><h3 style="margin-top:0">Activité des 30 derniers jours</h3><div class="tabwrap"><svg viewBox="0 0 ${W} 150" width="${W}" height="150" role="img" aria-label="Nombre de quiz et fiches faits par jour">
    ${s.jours.map((j,k)=>{const hh=Math.max(3,j.n/max*100),x=k*28+4;return `<g><title>${j.jour} : ${j.n} activité(s), moyenne ${Math.round(j.moyenne)} %</title><rect x="${x}" y="${115-hh}" width="20" height="${hh}" rx="4" fill="${j.moyenne>=seuil?'var(--okc)':'var(--koc)'}"/>
    <text x="${x+10}" y="${110-hh}" text-anchor="middle" font-size="11" fill="currentColor">${j.n}</text><text x="${x+10}" y="132" text-anchor="middle" font-size="10" fill="currentColor">${j.jour.slice(8)}/${j.jour.slice(5,7)}</text></g>`}).join('')}
    </svg></div><p class="info">Couleur de la barre : score moyen du jour (vert = réussite, rouge = échec).</p></div>`;
  }
  /* Matrice élèves × activités */
  const acts=s.activites.slice(0,30);
  const cell=(e,a)=>s.matrice.find(x=>x.eleve_id===e.id&&x.activite===a.activite);
  h+=`<div class="panneau"><h3 style="margin-top:0">Résultats par élève</h3><p class="info">Meilleur score de chaque élève. Cliquez sur un prénom pour voir son détail.</p>
  <div class="tabwrap"><table class="mat"><thead><tr><th>Élève</th><th class="n">Moy.</th>${acts.map(a=>`<th class="rot" title="${esc(titreAct(a.activite,a.titre))}">${esc(titreAct(a.activite,a.titre).slice(0,34))}</th>`).join('')}</tr></thead><tbody>
  ${eleves.filter(e=>e.actif||s.matrice.some(x=>x.eleve_id===e.id)).map(e=>{const l=s.matrice.filter(x=>x.eleve_id===e.id),m=l.length?Math.round(l.reduce((a,x)=>a+x.meilleur,0)/l.length):null;
    return `<tr><td><button class="btn alt petit" type="button" data-e="${e.id}">${esc(nomEleve(e))}</button></td><td class="n"><b>${m===null?'—':m+' %'}</b></td>${acts.map(a=>{const c=cell(e,a);
    return c?`<td class="c ${c.meilleur>=seuil?'v':'r'}" title="${c.n} essai(s), dernier : ${c.dernier} %">${c.meilleur}</td>`:'<td class="c z">·</td>'}).join('')}</tr>`}).join('')}
  </tbody></table></div><div class="legende"><span><i style="background:var(--okc)"></i>Réussi</span><span><i style="background:var(--koc)"></i>À revoir</span><span><i style="background:var(--none)"></i>Pas fait</span></div></div>`;
  /* Dernières tentatives */
  const parId=Object.fromEntries(eleves.map(e=>[e.id,e]));
  h+=`<div class="panneau"><h3 style="margin-top:0">Dernières tentatives</h3><div class="tabwrap"><table><thead><tr><th>Quand</th><th>Élève</th><th>Activité</th><th class="n">Score</th><th class="n">Durée</th><th></th></tr></thead><tbody>
  ${s.recentes.map(t=>`<tr><td>${heure(t.cree_le)}</td><td>${esc(nomEleve(parId[t.eleve_id]))}</td><td>${esc(titreAct(t.activite,t.titre))}</td>
   <td class="n"><b style="color:${pct(t.score,t.total)>=seuil?'var(--okc)':'var(--koc)'}">${+t.score} / ${+t.total} (${pct(t.score,t.total)} %)</b></td><td class="n">${duree(t.duree_s)}</td>
   <td><button class="btn danger petit" type="button" data-del="${t.id}" title="Supprimer cette tentative (essai, erreur…)">Retirer</button></td></tr>`).join('')}</tbody></table></div></div>`;
  h+='<dialog class="dlg" id="detail"><div class="in2" id="detail-c"></div></dialog>';
  el.innerHTML=h;brancher(el);
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>A.sur(questions(s.activites[+b.dataset.q],params)));
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>A.sur(detailEleve(eleves.find(e=>e.id===+b.dataset.e),seuil)));
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Retirer cette tentative des résultats ?'))A.sur(A.api('tentative_supprimer',{id:+b.dataset.del}).then(()=>A.ouvrirOnglet('tableau')))});
  function brancher(el){
    el.querySelector('#f-mat').onchange=e=>{filtre.matiere=e.target.value;A.ouvrirOnglet('tableau')};
    el.querySelector('#f-per').onchange=e=>{filtre.periode=e.target.value;A.ouvrirOnglet('tableau')};
    el.querySelector('#impr').onclick=()=>print();
    el.querySelector('#csv').onclick=()=>A.sur(A.api('export',null,params).then(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='resultats-'+A.aujourdhui()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}));
  }
});
function ouvrirDetail(html){const d=document.getElementById('detail');document.getElementById('detail-c').innerHTML=html+'<p><button class="btn" type="button" id="fermer">Fermer</button></p>';d.querySelector('#fermer').onclick=()=>d.close();d.showModal()}
async function questions(a,params){
  const r=await A.api('questions',null,Object.assign({activite:a.activite},params));
  const l=r.questions.slice().sort((x,y)=>x.ok/x.n-y.ok/y.n);
  const notions={};r.questions.forEach(q=>{const n=q.notion||'—';notions[n]=notions[n]||[0,0];notions[n][0]+=q.ok;notions[n][1]+=q.n});
  ouvrirDetail(`<h2>${esc(titreAct(a.activite,a.titre))}</h2><p class="info">${a.n} tentative(s). Questions triées de la plus ratée à la mieux réussie.</p>
  <h3>Par notion</h3><table><tbody>${Object.entries(notions).sort((x,y)=>x[1][0]/x[1][1]-y[1][0]/y[1][1]).map(([n,[o,t]])=>`<tr><td>${esc(n)}</td><td style="width:45%"><div class="barre"><i class="r" style="width:${pct(o,t)}%"></i><i class="e" style="width:${100-pct(o,t)}%"></i></div></td><td class="n"><b>${pct(o,t)} %</b></td></tr>`).join('')}</tbody></table>
  <h3>Par question</h3><table><thead><tr><th>#</th><th>Question</th><th class="n">Réussie</th></tr></thead><tbody>${l.map(q=>`<tr><td>${q.idx+1}</td><td>${esc(q.enonce)}<br><small class="info">${esc(q.notion)}</small></td><td class="n"><b style="color:${pct(q.ok,q.n)>=60?'var(--okc)':'var(--koc)'}">${pct(q.ok,q.n)} %</b><br><small>${q.ok}/${q.n}</small></td></tr>`).join('')}</tbody></table>`);
}
async function detailEleve(e,seuil){
  const r=await A.api('eleve',null,{id:e.id});
  ouvrirDetail(`<h2>${esc(nomEleve(e))}</h2>
  ${r.tentatives.length?`<table><thead><tr><th>Quand</th><th>Activité</th><th class="n">Score</th></tr></thead><tbody>${r.tentatives.map(t=>`<tr><td>${heure(t.cree_le)}</td><td>${esc(titreAct(t.activite,t.titre))}</td><td class="n"><b style="color:${pct(t.score,t.total)>=seuil?'var(--okc)':'var(--koc)'}">${pct(t.score,t.total)} %</b> (${+t.score}/${+t.total})</td></tr>`).join('')}</tbody></table>`:'<p class="vide">Aucune tentative.</p>'}
  ${r.rates.length?`<h3>Questions ratées récemment</h3><ul>${r.rates.map(x=>`<li>${esc(x.enonce)} <small class="info">(${esc(x.titre)}${x.notion?' · '+esc(x.notion):''})</small></li>`).join('')}</ul>`:''}`);
}

/* =================== Élèves =================== */
A.ajouterOnglet('eleves','Élèves',async el=>{
  let etat;try{etat=await A.api('etat')}catch(e){el.innerHTML=`<p class="vide">${esc(messageApi(e))}</p>`;return}
  el.innerHTML=`<h2>Élèves et réglages · ${esc(A.NIVEAUX[A.niveau])}</h2><div class="grille2">
  <div class="panneau"><h3 style="margin-top:0">Mot de passe de la classe</h3><p class="code" id="code">${esc(etat.code_classe)}</p>
   <p class="info">Les élèves l’écrivent pour entrer sur le site. S’ils cochent « Se souvenir sur cet appareil », ils n’auront plus à l’écrire. Il sert aussi à relier leurs résultats à leur prénom. Changez-le si un élève externe l’a obtenu.</p>
   <div class="rang" style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn alt" id="nvcode" type="button">Nouveau mot de passe au hasard</button><button class="btn alt" id="moncode" type="button">Choisir mon mot de passe</button><button class="btn alt" id="affiche" type="button">Imprimer l’affiche pour la classe</button></div></div>
  <div class="panneau"><h3 style="margin-top:0">Seuil de réussite</h3><p class="info">Un quiz ou une fiche est « réussi » si le score atteint ce pourcentage.</p>
   <div style="display:flex;gap:8px;align-items:center"><input type="number" id="seuil" min="10" max="100" step="5" value="${etat.seuil}" style="width:110px"> % <button class="btn" id="okseuil" type="button">Enregistrer</button></div></div>
  </div>
  <div class="panneau"><h3 style="margin-top:0">Ajouter des élèves</h3><p class="info">Un prénom par ligne. Ajoutez l’initiale du nom pour distinguer deux prénoms pareils (ex. : <code>Léa M.</code>). N’écrivez pas le nom de famille complet.</p>
   <textarea id="noms" placeholder="Amina&#10;Léo&#10;Léa M.&#10;Léa T."></textarea><p><button class="btn" id="ajout" type="button">Ajouter</button></p></div>
  <div class="panneau"><h3 style="margin-top:0">Liste de la classe (${etat.eleves.filter(e=>e.actif).length} actifs)</h3>
  ${A.niveauxOk&&etat.eleves.length?'<p style="margin:0 0 10px"><button class="btn alt petit" id="deplacer" type="button">Changer des élèves de niveau…</button></p>':''}
  ${etat.eleves.length?`<ul class="liste">${etat.eleves.map((e,i)=>`<li class="ligne${e.actif?'':' ign'}"><span class="nom">${esc(nomEleve(e))}${e.actif?'':' <span class="badge">inactif</span>'}</span>
   <span class="acts"><button class="btn alt" type="button" data-ren="${i}">Renommer</button><button class="btn alt" type="button" data-act="${i}">${e.actif?'Désactiver':'Réactiver'}</button><button class="btn danger" type="button" data-sup="${i}">Supprimer</button></span></li>`).join('')}</ul>`:'<p class="vide">Aucun élève pour l’instant.</p>'}</div>
  <div class="panneau"><h3 style="margin-top:0">Fin d’année</h3><p class="info">Efface tous les résultats de la ${esc(A.NIVEAUX[A.niveau])} (et, si vous le cochez, la liste des élèves). Exportez d’abord le CSV depuis le tableau de bord.</p>
   <label><input type="checkbox" id="purg-el"> Effacer aussi la liste des élèves</label><p><button class="btn danger" id="purger" type="button">Tout effacer…</button></p></div>`;
  const recharger=()=>A.ouvrirOnglet('eleves');
  const $=s=>el.querySelector(s);
  $('#nvcode').onclick=()=>{if(confirm('Créer un nouveau mot de passe ? L’ancien ne fonctionnera plus.'))A.sur(A.api('reglages',{nouveau_code:1}).then(recharger))};
  $('#moncode').onclick=async()=>{const c=await A.demander('Nouveau mot de passe de la classe',etat.code_classe,'De 4 à 12 lettres ou chiffres.');if(c)A.sur(A.api('reglages',{code_classe:c}).then(recharger))};
  $('#okseuil').onclick=()=>A.sur(A.api('reglages',{seuil:+$('#seuil').value}).then(recharger));
  $('#ajout').onclick=()=>{const noms=$('#noms').value.split('\n').map(s=>s.trim()).filter(Boolean);if(noms.length)A.sur(A.api('eleves_ajouter',{noms}).then(recharger))};
  $('#affiche').onclick=()=>A.affiche(etat.code_classe,A.niveau);
  el.querySelectorAll('[data-ren]').forEach(b=>b.onclick=()=>{const e=etat.eleves[+b.dataset.ren],n=prompt('Prénom (et initiale) :',nomEleve(e));if(!n)return;const m=n.trim().match(/^(.+?)\s+(\p{Lu})\.?$/u);
    A.sur(A.api('eleve_modifier',{id:e.id,prenom:m?m[1]:n.trim(),initiale:m?m[2]+'.':'',actif:e.actif}).then(recharger))});
  el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const e=etat.eleves[+b.dataset.act];A.sur(A.api('eleve_modifier',{id:e.id,prenom:e.prenom,initiale:e.initiale,actif:!e.actif}).then(recharger))});
  el.querySelectorAll('[data-sup]').forEach(b=>b.onclick=()=>{const e=etat.eleves[+b.dataset.sup];if(confirm(`Supprimer ${nomEleve(e)} et tous ses résultats ? (Pour garder ses résultats, choisissez plutôt « Désactiver ».)`))A.sur(A.api('eleve_supprimer',{id:e.id}).then(recharger))});
  const dp=$('#deplacer');if(dp)dp.onclick=()=>{
    const autres=Object.entries(A.NIVEAUX).filter(([n])=>+n!==A.niveau),d=A.dialogue(`<h2>Changer des élèves de niveau</h2><p class="info">Leurs résultats les suivent. Ils devront écrire le code de leur nouvelle classe.</p>
      <div><button class="btn alt petit" id="dn-tous" type="button">Tout cocher</button></div><div style="display:flex;flex-wrap:wrap;gap:6px 18px">${etat.eleves.map(e=>`<label><input type="checkbox" data-dn="${e.id}"> ${esc(nomEleve(e))}</label>`).join('')}</div>
      <label>Nouveau niveau<select id="dn-v">${autres.map(([n,t])=>`<option value="${n}" ${+n===Math.min(6,A.niveau+1)?'selected':''}>${t}</option>`).join('')}</select></label>
      <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="dn-ok" type="button">Changer de niveau</button><button class="btn alt" type="button" data-fermer>Annuler</button></p>`);
    d.querySelector('#dn-tous').onclick=()=>d.querySelectorAll('[data-dn]').forEach(c=>{c.checked=true});
    d.querySelector('#dn-ok').onclick=()=>{const ids=[...d.querySelectorAll('[data-dn]:checked')].map(c=>+c.dataset.dn);if(!ids.length)return;const vers=+d.querySelector('#dn-v').value;
      if(!confirm(`Passer ${ids.length} élève(s) en ${A.NIVEAUX[vers]} ?`))return;d.close();A.sur(A.api('eleves_deplacer',{ids,vers}).then(recharger))}};
  $('#purger').onclick=async()=>{const effacerEleves=$('#purg-el').checked,t=await A.demander('Tout effacer : '+A.NIVEAUX[A.niveau],'','Pour effacer les résultats de cette classe, écrivez EFFACER.');if(t==='EFFACER')A.sur(A.api('purger',{confirmer:'EFFACER',eleves:effacerEleves}).then(recharger))};
});

/* =================== Devoirs et annonces =================== */
A.ajouterOnglet('devoirs','Devoirs et annonces',async(el,arg)=>{
  let etat,s;try{[etat,s]=await Promise.all([A.api('etat'),A.api('stats')])}catch(e){el.innerHTML=`<p class="vide">${esc(messageApi(e))}</p>`;return}
  const acts=A.activites(),auj=A.aujourdhui(),dans7=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
  const actifs=etat.eleves.filter(e=>e.actif);
  el.innerHTML=`<h2>Devoirs et annonces · ${esc(A.NIVEAUX[A.niveau])}</h2><div class="grille2">
  <div class="panneau form"><h3 style="margin-top:0">Donner un devoir</h3><p class="info">Le devoir s’affiche en haut de la page d’accueil, dans « À faire », jusqu’à la date limite.</p>
   <label>Activité<select id="d-act">${A.mats().map(m=>{const l=acts.filter(a=>a.matiere===m.id);return l.length?`<optgroup label="${esc(m.nom)}">${l.map(a=>`<option value="${esc(a.chemin)}" ${arg&&arg.activite===a.chemin?'selected':''}>${a.type==='fiche'?'Fiche · ':'Quiz · '}${esc(a.titre)}</option>`).join('')}</optgroup>`:''}).join('')}</select></label>
   <div class="rang"><label>Pour le<input type="date" id="d-ech" value="${dans7}" min="${auj}"></label></div>
   ${actifs.length&&A.niveauxOk?`<details><summary style="font-weight:700;cursor:pointer">Pour certains élèves seulement (facultatif)</summary><div style="display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:8px">${actifs.map(e=>`<label><input type="checkbox" data-pour="${e.id}"> ${esc(nomEleve(e))}</label>`).join('')}</div></details>`:''}
   <label>Consigne (facultatif)<input id="d-cons" maxlength="300" placeholder="Ex. : fais au moins 80 %"></label>
   <p><button class="btn" id="d-ok" type="button">Donner le devoir</button></p></div>
  <div class="panneau form"><h3 style="margin-top:0">Publier une annonce</h3><p class="info">Message affiché sur la page d’accueil entre les deux dates.</p>
   <label>Message<textarea id="a-txt" maxlength="500" placeholder="Ex. : Évaluation sur la multiplication vendredi !"></textarea></label>
   <div class="rang"><label>Du<input type="date" id="a-deb" value="${auj}"></label><label>Au<input type="date" id="a-fin" value="${dans7}"></label></div>
   ${A.niveauxOk?'<label><input type="checkbox" id="a-toutes"> Afficher à tous les niveaux</label>':''}
   <p><button class="btn" id="a-ok" type="button">Publier</button></p></div></div>
  <div class="panneau"><h3 style="margin-top:0">Devoirs</h3>${etat.devoirs.length?`<ul class="liste">${etat.devoirs.map((d,i)=>{
    /* Devoir de soutien : seulement les élèves choisis, et seulement ce qu'ils ont fait depuis que le devoir est donné. */
    const cible=(d.eleves||[]).length>0,pour=cible?actifs.filter(e=>d.eleves.includes(e.id)):actifs;
    const faits=pour.filter(e=>s.matrice.some(x=>x.eleve_id===e.id&&x.activite===d.activite&&(!cible||x.derniere>=d.cree_le))),manque=pour.filter(e=>!faits.includes(e));
    return `<li class="ligne${d.echeance<auj?' ign':''}"><span class="nom">${esc(d.titre)}<br><small>${d.echeance<auj?'Terminé le':'Pour le'} ${esc(d.echeance)}${d.consigne?' · '+esc(d.consigne):''}${cible?'<br>Pour : '+esc(pour.map(nomEleve).join(', ')||'élèves partis'):''}</small></span>
    <span><b>${faits.length} / ${pour.length}</b> élèves l’ont fait${manque.length&&manque.length<=12?`<br><small>Manquent : ${manque.map(e=>esc(nomEleve(e))).join(', ')}</small>`:''}</span>
    <span class="acts"><button class="btn danger" type="button" data-dd="${i}">Supprimer</button></span></li>`}).join('')}</ul>`:'<p class="vide">Aucun devoir.</p>'}</div>
  <div class="panneau"><h3 style="margin-top:0">Annonces</h3>${etat.annonces.length?`<ul class="liste">${etat.annonces.map((a,i)=>`<li class="ligne${a.fin<auj?' ign':''}"><span class="nom" style="font-weight:400">${esc(a.texte)}<br><small>Du ${esc(a.debut)} au ${esc(a.fin)}${a.niveau===0?' · tous les niveaux':''}</small></span><span class="acts"><button class="btn danger" type="button" data-da="${i}">Supprimer</button></span></li>`).join('')}</ul>`:'<p class="vide">Aucune annonce.</p>'}</div>`;
  const $=x=>el.querySelector(x),recharger=()=>A.ouvrirOnglet('devoirs');
  $('#d-ok').onclick=()=>{const a=acts.find(x=>x.chemin===$('#d-act').value);if(!a)return A.erreur(new Error('Aucune activité publiée : ajoutez d’abord une fiche ou un quiz.'));
    A.sur(A.api('devoir_ajouter',{activite:a.chemin,titre:a.titre,matiere:a.matiere,consigne:$('#d-cons').value,echeance:$('#d-ech').value,eleves:[...el.querySelectorAll('[data-pour]:checked')].map(c=>+c.dataset.pour)}).then(recharger))};
  $('#a-ok').onclick=()=>A.sur(A.api('annonce_ajouter',{texte:$('#a-txt').value,debut:$('#a-deb').value,fin:$('#a-fin').value,toutes:!!$('#a-toutes')?.checked}).then(recharger));
  el.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{if(confirm('Supprimer ce devoir ?'))A.sur(A.api('devoir_supprimer',{id:etat.devoirs[+b.dataset.dd].id}).then(recharger))});
  el.querySelectorAll('[data-da]').forEach(b=>b.onclick=()=>{if(confirm('Supprimer cette annonce ?'))A.sur(A.api('annonce_supprimer',{id:etat.annonces[+b.dataset.da].id}).then(recharger))});
});
})();
