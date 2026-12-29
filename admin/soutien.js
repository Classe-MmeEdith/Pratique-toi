/* Espace enseignant — onglet « Soutien » : trouve les notions difficiles, regroupe les élèves qui en ont besoin,
   et donne un devoir à ces élèves seulement. Les données viennent des questions des quiz et des fiches (champ « notion »). */
(()=>{
const A=window.ADM,{esc}=A;
const MIN=2; /* au moins 2 questions sur la notion avant de signaler un élève */
let filtre={matiere:'',periode:'30'};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const nomEleve=e=>(e.prenom+' '+(e.initiale||'')).trim();

A.ajouterOnglet('soutien','Soutien',async el=>{
  const params={};if(filtre.matiere)params.matiere=filtre.matiere;
  if(filtre.periode!=='tout')params.depuis=new Date(Date.now()-(+filtre.periode)*864e5).toISOString().slice(0,10);
  let s,etat;
  try{[s,etat]=await Promise.all([A.api('soutien',null,params),A.api('etat')])}
  catch(e){el.innerHTML=`<h2>Soutien</h2><p class="vide">${e.status===404?'Le serveur de la classe doit être mis à jour (dossier <code>api/</code>) avant d’utiliser cet onglet.':esc(e.message)}</p>`;return}
  const eleves=new Map(etat.eleves.filter(e=>e.actif).map(e=>[e.id,e])),notions=new Map();
  s.notions.forEach(r=>{if(!eleves.has(r.eleve_id))return;const k=r.matiere+'|'+r.notion;
    if(!notions.has(k))notions.set(k,{matiere:r.matiere,notion:r.notion,ok:0,n:0,eleves:[],acts:s.activites.filter(a=>a.matiere===r.matiere&&a.notion===r.notion)});
    const x=notions.get(k);x.ok+=r.ok;x.n+=r.n;x.eleves.push({e:eleves.get(r.eleve_id),p:pct(r.ok,r.n),n:r.n})});
  const l=[...notions.values()].map(x=>Object.assign(x,{aide:x.eleves.filter(y=>y.n>=MIN&&y.p<s.seuil).sort((a,b)=>a.p-b.p),total:x.eleves.length}))
    .filter(x=>x.aide.length).sort((a,b)=>b.aide.length-a.aide.length||pct(a.ok,a.n)-pct(b.ok,b.n));
  el.innerHTML=`<h2>Soutien</h2><p class="info">Les notions à retravailler et les élèves qui en ont besoin (moins de ${s.seuil} % de réussite sur au moins ${MIN} questions). Seul le dernier essai de chaque activité compte.</p>
  <div class="filtres"><label>Matière<select id="s-mat"><option value="">Toutes</option>${A.mats().map(m=>`<option value="${esc(m.id)}" ${m.id===filtre.matiere?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label>
  <label>Période<select id="s-per">${[['7','7 derniers jours'],['30','30 derniers jours'],['120','4 derniers mois'],['tout','Depuis le début']].map(([v,t])=>`<option value="${v}" ${v===filtre.periode?'selected':''}>${t}</option>`).join('')}</select></label>
  <button class="btn alt" id="s-impr" type="button">Imprimer</button></div>
  ${l.length?l.map((x,i)=>`<section class="panneau"><div style="display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(x.notion)}</h3><button class="btn" type="button" data-dv="${i}">Donner un devoir à ce groupe</button></div>
    <p class="info" style="margin:6px 0 10px">${esc(A.nomMatiere(x.matiere))} · ${x.aide.length} élève${x.aide.length>1?'s':''} sur ${x.total} · réussite de la classe : ${pct(x.ok,x.n)} %</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${x.aide.map(y=>`<span class="badge" style="margin:0;font-size:15px;padding:4px 12px">${esc(nomEleve(y.e))} · ${y.p} %</span>`).join('')}</div></section>`).join('')
  :`<p class="vide">${s.notions.length?'Aucun élève en difficulté pour cette période. Bravo à la classe !':'Pas encore de résultats pour cette période. Les groupes apparaissent quand les élèves ont fait des quiz ou des fiches.'}</p>`}`;
  el.querySelector('#s-mat').onchange=e=>{filtre.matiere=e.target.value;A.ouvrirOnglet('soutien')};
  el.querySelector('#s-per').onchange=e=>{filtre.periode=e.target.value;A.ouvrirOnglet('soutien')};
  el.querySelector('#s-impr').onclick=()=>print();
  el.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>donner(l[+b.dataset.dv]));
});

function donner(x){
  const pub=A.activites(),travaillent=new Set(x.acts.map(a=>a.activite)),duSujet=pub.filter(a=>a.matiere===x.matiere);
  const proposees=duSujet.filter(a=>travaillent.has(a.chemin)),autres=duSujet.filter(a=>!travaillent.has(a.chemin));
  const opt=a=>`<option value="${esc(a.chemin)}">${a.type==='fiche'?'Fiche · ':'Quiz · '}${esc(a.titre)}</option>`,auj=A.aujourdhui();
  const d=A.dialogue(`<h2>Devoir de soutien : ${esc(x.notion)}</h2>
    <fieldset style="border:2px solid var(--line);border-radius:12px;padding:10px 14px"><legend style="font-weight:800">Pour</legend><div style="display:flex;flex-wrap:wrap;gap:6px 18px">${x.eleves.slice().sort((a,b)=>a.p-b.p).map(y=>`<label><input type="checkbox" data-el="${y.e.id}" ${x.aide.includes(y)?'checked':''}> ${esc(nomEleve(y.e))} <small class="info">${y.p} %</small></label>`).join('')}</div></fieldset>
    <label style="display:grid;gap:2px">Activité<select id="s-act">${proposees.length?`<optgroup label="Travaillent cette notion">${proposees.map(opt).join('')}</optgroup>`:''}${autres.length?`<optgroup label="Autres activités de la matière">${autres.map(opt).join('')}</optgroup>`:''}</select></label>
    <div class="rang"><label>Pour le<input type="date" id="s-ech" min="${auj}" value="${new Date(Date.now()+7*864e5).toISOString().slice(0,10)}"></label></div>
    <label style="display:grid;gap:2px">Consigne (facultatif)<input id="s-cons" maxlength="300" placeholder="Ex. : relis la leçon avant de commencer"></label>
    <p class="info">Seuls ces élèves verront le devoir. S’ils ont déjà fait l’activité, ils devront la refaire.</p><p class="err" id="s-err" role="alert" hidden></p>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="s-ok" type="button">Donner le devoir</button><button class="btn alt" type="button" data-fermer>Annuler</button></p>`);
  const err=t=>{const p=d.querySelector('#s-err');p.textContent=t;p.hidden=false};
  d.querySelector('#s-ok').onclick=async e=>{
    const eleves=[...d.querySelectorAll('[data-el]:checked')].map(c=>+c.dataset.el),a=duSujet.find(k=>k.chemin===d.querySelector('#s-act').value);
    if(!eleves.length)return err('Choisissez au moins un élève.');
    if(!a)return err('Aucune activité publiée dans cette matière.');
    e.target.disabled=true;
    try{await A.api('devoir_ajouter',{activite:a.chemin,titre:a.titre,matiere:a.matiere,consigne:d.querySelector('#s-cons').value,echeance:d.querySelector('#s-ech').value,eleves});d.close();A.ouvrirOnglet('devoirs')}
    catch(x){e.target.disabled=false;err(x.message)}
  };
}
})();
