/* Espace enseignant — onglet « Niveaux » : les classes de la 1re à la 6e année.
   Chaque niveau a son code, ses élèves, ses matières (champ « niveau » de matieres.json ; absent = 4e année), ses devoirs.
   Les élèves ne voient jamais cette liste : leur code ouvre seulement leur classe. */
(()=>{
const A=window.ADM,{esc}=A;
/* Affiche imprimée depuis un cadre caché : l'application Windows bloque les fenêtres vides (open('')). */
A.affiche=(code,niveau)=>{document.getElementById('pt-affiche')?.remove();const f=document.createElement('iframe');f.id='pt-affiche';f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-9999px;width:800px;height:1000px;border:0';document.body.appendChild(f);
  const w=f.contentWindow;w.document.write(`<meta charset="utf-8"><title>Mot de passe de la classe</title><body style="font-family:sans-serif;text-align:center;padding:40px"><h1 style="font-size:48px">Pratique-toi !</h1><p style="font-size:30px;font-weight:700">${esc(A.NIVEAUX[niveau])}</p><p style="font-size:28px">1. Va sur <b>classemadameedith.net</b><br>2. Écris le mot de passe de la classe :</p><p style="font-size:120px;letter-spacing:.15em;font-weight:900;margin:20px">${esc(code)}</p><p style="font-size:24px">3. Coche « Se souvenir sur cet appareil » si c’est le tien.<br>4. Choisis ton prénom. C’est tout !</p></body>`);w.document.close();w.focus();w.print()};
/* Matières de la 4e année qui n'existent pas encore dans ce niveau. */
const modeles=n=>A.cfg.matieres.filter(m=>A.niveauDe(m)===4&&!m.masquee&&!A.cfg.matieres.some(x=>A.niveauDe(x)===n&&x.nom===m.nom));

A.ajouterOnglet('niveaux','Niveaux',async el=>{
  let l;
  try{l=(await A.api('niveaux')).niveaux}
  catch(e){el.innerHTML=`<h2>Niveaux</h2><p class="vide">${e.status===404?'Le serveur de la classe doit être mis à jour (dossier <code>api/</code>) avant d’utiliser les niveaux.':esc(e.message)}</p>`;return}
  el.innerHTML=`<h2>Niveaux</h2><p class="info">Chaque niveau est une classe séparée, avec son propre code. Un élève écrit le code de sa classe et voit seulement les documents de son niveau. Cette liste est visible seulement ici.</p>
  <div class="grille2">${l.map(x=>{const mats=A.cfg.matieres.filter(m=>A.niveauDe(m)===x.niveau),mq=modeles(x.niveau);
    return `<section class="panneau" aria-label="${A.NIVEAUX[x.niveau]}"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><h3 style="margin:0">${A.NIVEAUX[x.niveau]}</h3>${x.niveau===A.niveau?'<span class="badge fiche">niveau ouvert</span>':''}</div>
    <p class="code" style="font-size:34px;margin:12px 0 6px">${esc(x.code)}</p>
    <p class="info" style="margin:0 0 12px">${x.eleves} élève${x.eleves>1?'s':''} · ${mats.length} matière${mats.length>1?'s':''} · ${x.semaine} activité${x.semaine>1?'s':''} cette semaine</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn petit" type="button" data-ouvrir="${x.niveau}">Gérer ce niveau</button>
    <button class="btn alt petit" type="button" data-code="${x.niveau}">Changer le code</button><button class="btn alt petit" type="button" data-aff="${x.niveau}">Affiche</button>
    <a class="btn alt petit" href="../?niveau=${x.niveau}" target="_blank" rel="noopener">Voir le site</a></div>
    ${mq.length&&x.niveau!==4?`<p style="margin:12px 0 0"><button class="btn alt petit" type="button" data-prep="${x.niveau}">Créer les matières (${mq.length})</button><br><small class="info">${mq.map(m=>esc(m.nom)).join(', ')}</small></p>`:''}</section>`}).join('')}</div>`;
  const q=s=>el.querySelectorAll(s),de=n=>l.find(x=>x.niveau===+n);
  q('[data-ouvrir]').forEach(b=>b.onclick=()=>A.changerNiveau(+b.dataset.ouvrir,'eleves'));
  q('[data-aff]').forEach(b=>b.onclick=()=>A.affiche(de(b.dataset.aff).code,+b.dataset.aff));
  q('[data-code]').forEach(b=>b.onclick=async()=>{const x=de(b.dataset.code),c=await A.demander(`Nouveau code pour la ${A.NIVEAUX[x.niveau]}`,x.code,'De 4 à 12 lettres ou chiffres. L’ancien code ne fonctionnera plus.');
    if(c&&c.trim()&&c!==x.code)A.sur(A.api('reglages',{code_classe:c},{niveau:x.niveau}).then(()=>A.ouvrirOnglet('niveaux')))});
  q('[data-prep]').forEach(b=>b.onclick=()=>{const n=+b.dataset.prep,mq=modeles(n);
    if(!confirm(`Créer ${mq.length} matière(s) vides pour la ${A.NIVEAUX[n]} ?\n${mq.map(m=>m.nom).join(', ')}`))return;
    A.sur((async()=>{A.occupe();let faites=0,erreur=null;
      for(const m of mq){try{await A.creerMatiere({nom:m.nom,couleur:m.couleur,icone:m.icone},n);faites++}catch(e){erreur=e;break}}
      if(faites)await A.sauverCfg('Matières de la '+A.NIVEAUX[n]); /* même si une création échoue, garder celles qui ont réussi */
      if(erreur)throw erreur;A.ouvrirOnglet('niveaux')})())});
});
})();
