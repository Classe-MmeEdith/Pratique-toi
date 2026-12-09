/* Espace enseignant — onglet « Éditeur de fichiers » : créer ou modifier un fichier texte (HTML, CSS, JS, JSON, Markdown, texte, SVG, PHP)
   directement dans la branche d'une matière. Numéros de ligne, Tab = indentation, aperçu des pages HTML et modèles prêts à l'emploi. */
(()=>{
const A=window.ADM,{esc}=A;
const TYPES={html:'Page HTML',css:'Feuille de style CSS',js:'Script JavaScript',json:'Données JSON',md:'Texte Markdown',txt:'Texte brut',svg:'Image SVG',php:'PHP'};
const IND='  ';
let etat,minuteur,aEnvoyer=null;
/* L'aperçu (apercu.html, iframe sandbox sans allow-same-origin) annonce qu'il est prêt ; on lui envoie alors la page. */
addEventListener('message',e=>{
  const f=document.getElementById('fe-if');
  if(e.data!=='apercu-pret'||!f||e.source!==f.contentWindow||!aEnvoyer)return;
  f.contentWindow.postMessage(aEnvoyer,'*');aEnvoyer=null;
});

/* ---------- modèles ---------- */
const MODELES={
quiz:{nom:'Quiz HTML (choix multiple + vrai ou faux)',ext:'html',texte:`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mon quiz</title>
<script src="/commun/suivi.js"></script>
<style>
body{margin:0;background:#fbf8f1;color:#14213d;font:18px/1.5 system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:24px 16px 60px}
h1{margin:0 0 6px}.consigne{color:#55607a;margin:0 0 20px}
.q{background:#fff;border:2px solid #e4dfd3;border-radius:16px;padding:16px;margin:0 0 16px}
.q h2{font-size:20px;margin:0 0 10px}
.choix{display:grid;gap:8px}
.choix button{font:inherit;text-align:left;padding:10px 14px;border:2px solid #e4dfd3;border-radius:12px;background:#fbf8f1;color:inherit;cursor:pointer;min-height:44px}
.choix button[aria-pressed="true"]{border-color:#1f6fb5;background:#e3eefb}
.choix button.bon{border-color:#2e7d32;background:#e3f3e4}
.choix button.faux{border-color:#c62828;background:#fbe4e4}
.explic{margin:10px 0 0;font-weight:700}
.btn{font:inherit;font-weight:800;padding:12px 22px;border:0;border-radius:12px;background:#1f5fbf;color:#fff;cursor:pointer;min-height:48px}
.btn:disabled{opacity:.5;cursor:default}
#resultat{font-size:22px;font-weight:800;margin:16px 0}
</style>
</head>
<body>
<main>
<h1>Mon quiz</h1>
<p class="consigne">Choisis la bonne réponse à chaque question, puis appuie sur « Terminer ».</p>
<div id="questions"></div>
<p id="resultat" role="status"></p>
<button class="btn" id="terminer" type="button">Terminer</button>
</main>
<script>
/* Modifiez seulement cette liste.
   type "qcm" : choix = liste des réponses, bonne = numéro de la bonne réponse (0 = la première).
   type "vf"  : bonne = true (vrai) ou false (faux).
   notion : sert au tableau de bord de l'enseignante. */
const TITRE = 'Mon quiz';
const QUESTIONS = [
  {type: 'qcm', notion: 'Tables de 3', enonce: 'Combien font 3 × 4 ?', choix: ['7', '12', '34'], bonne: 1, explication: '3 × 4 = 12'},
  {type: 'qcm', notion: 'Tables de 5', enonce: 'Combien font 5 × 6 ?', choix: ['30', '11', '56'], bonne: 0},
  {type: 'vf',  notion: 'Propriétés', enonce: '4 × 7 donne le même résultat que 7 × 4.', bonne: true, explication: 'On peut changer l’ordre des facteurs.'},
  {type: 'vf',  notion: 'Tables de 2', enonce: '2 × 9 = 19', bonne: false, explication: '2 × 9 = 18'}
];

const debut = Date.now();
const choisi = QUESTIONS.map(() => null);
const zone = document.getElementById('questions');

QUESTIONS.forEach((q, i) => {
  const options = q.type === 'vf' ? ['Vrai', 'Faux'] : q.choix;
  const div = document.createElement('section');
  div.className = 'q';
  div.innerHTML = '<h2></h2><div class="choix"></div><p class="explic" hidden></p>';
  div.querySelector('h2').textContent = (i + 1) + '. ' + q.enonce;
  options.forEach((texte, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texte;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      choisi[i] = k;
      div.querySelectorAll('.choix button').forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
    };
    div.querySelector('.choix').appendChild(b);
  });
  zone.appendChild(div);
});

const bonneIndex = q => q.type === 'vf' ? (q.bonne ? 0 : 1) : q.bonne;

document.getElementById('terminer').onclick = function () {
  if (choisi.includes(null) && !confirm('Tu n’as pas répondu à toutes les questions. Terminer quand même ?')) return;
  this.disabled = true;
  const reponses = QUESTIONS.map((q, i) => {
    const ok = choisi[i] === bonneIndex(q);
    const div = zone.children[i];
    div.querySelectorAll('.choix button').forEach((b, k) => {
      b.disabled = true;
      if (k === bonneIndex(q)) b.classList.add('bon');
      else if (k === choisi[i]) b.classList.add('faux');
    });
    const p = div.querySelector('.explic');
    p.hidden = false;
    p.textContent = (ok ? 'Bravo ! ' : 'Pas tout à fait. ') + (q.explication || '');
    return {n: i + 1, notion: q.notion || '', enonce: q.enonce, ok};
  });
  const score = reponses.filter(r => r.ok).length;
  document.getElementById('resultat').textContent = 'Ton score : ' + score + ' / ' + QUESTIONS.length;
  if (window.PratiqueSuivi) {
    PratiqueSuivi.envoyer({titre: TITRE, type: 'quiz', score, total: QUESTIONS.length, duree: (Date.now() - debut) / 1000, reponses});
  }
};
</script>
</body>
</html>
`},
page:{nom:'Page HTML simple',ext:'html',texte:`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ma page</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main>
  <h1>Ma page</h1>
  <p>Écrivez votre texte ici.</p>
</main>
<script src="script.js"></script>
</body>
</html>
`},
css:{nom:'Feuille de style CSS',ext:'css',texte:`/* Styles de la page */
body {
  margin: 0;
  background: #fbf8f1;
  color: #14213d;
  font: 18px/1.5 system-ui, sans-serif;
}

main {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 16px;
}

h1 {
  color: #1f5fbf;
}
`},
js:{nom:'Script JavaScript',ext:'js',texte:`// Script de la page : s'exécute quand la page est chargée.
document.addEventListener('DOMContentLoaded', () => {
  const titre = document.querySelector('h1');
  if (titre) {
    titre.addEventListener('click', () => {
      titre.textContent = 'Bonjour !';
    });
  }
});
`}};

const extDe=n=>(n.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'';
const sansExt=n=>n.replace(/\.[a-z0-9]+$/i,'');
const nettoyer=n=>n.replace(/[\\/:*?"<>|]+/g,'-').trim();

A.ajouterOnglet('fedit','Éditeur de fichiers',async(el,arg)=>{
  arg=arg||{};
  const m=A.cfg.matieres.find(x=>x.branche===arg.branche)||A.cfg.matieres[0];
  etat={branche:m.branche,dossier:arg.dossier||'',nom:arg.nom||'',texte:'',origine:null,sauve:''};
  if(arg.chemin){
    const r=await A.lire(arg.chemin,m.branche);
    etat.texte=etat.sauve=r.texte;etat.origine={branche:m.branche,chemin:arg.chemin};
    const p=arg.chemin.split('/');etat.nom=p.pop();etat.dossier=p.join('/');
  }else if(arg.nom&&extDe(arg.nom)==='html'){etat.texte=MODELES.page.texte}
  dessiner(el);
});

function numeros(n){let s='';for(let i=1;i<=n;i++)s+=i+'\n';return s}

function dessiner(el){
  const ext=extDe(etat.nom)||'html';
  el.innerHTML=`<h2>Éditeur de fichiers</h2>
  <div class="panneau form">
   <div class="rang"><label>Matière<select id="fe-m">${A.cfg.matieres.map(m=>`<option value="${esc(m.branche)}" ${m.branche===etat.branche?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label>
   <label>Dossier<input id="fe-d" value="${esc(etat.dossier)}" placeholder="(racine de la matière)"></label></div>
   <div class="rang"><label>Nom du fichier<input id="fe-n" value="${esc(sansExt(etat.nom))}" placeholder="Ex. : quiz-multiplication"></label>
   <label>Type<select id="fe-t">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${k===ext?'selected':''}>${esc(v)} (.${k})</option>`).join('')}</select></label>
   <label>Partir d’un modèle<select id="fe-mod"><option value="">— Choisir —</option>${Object.entries(MODELES).map(([k,v])=>`<option value="${k}">${esc(v.nom)}</option>`).join('')}</select></label></div>
   <p id="fe-php" class="err" ${ext==='php'?'':'hidden'}>Attention : GitHub Pages n’exécute pas le PHP. Ce fichier sera enregistré dans la matière, mais il ne sera pas publié sur le site.</p>
  </div>
  <div class="fe-zone" id="fe-zone">
   <div class="fe-code"><pre class="fe-num" id="fe-num" aria-hidden="true"></pre><textarea id="fe-x" spellcheck="false" wrap="off" autocapitalize="off" autocomplete="off" aria-label="Contenu du fichier" aria-describedby="fe-aide">${esc(etat.texte)}</textarea></div>
   <div class="fe-ap" id="fe-ap" hidden><p class="info" style="margin:0 0 6px">Aperçu : les fichiers voisins déjà publiés sont chargés ; aucun résultat n’est envoyé depuis l’aperçu.</p><iframe id="fe-if" title="Aperçu de la page" sandbox="allow-scripts"></iframe></div>
  </div>
  <p class="aide" id="fe-aide">Tab : indenter · Maj+Tab : désindenter · Échap puis Tab : sortir de la zone de texte · Ctrl+S : enregistrer.</p>
  <div class="panneau"><p style="display:flex;flex-wrap:wrap;gap:8px;margin:0"><button class="btn" id="fe-s" type="button">Enregistrer et publier</button>
   <button class="btn alt" id="fe-a" type="button" ${/^(html|svg)$/.test(ext)?'':'hidden'}>Aperçu</button>
   <button class="btn alt" id="fe-f" type="button">Retour aux fichiers</button></p>
   <p class="info" id="fe-etat" style="margin:8px 0 0"></p></div>`;
  const $=s=>el.querySelector(s),x=$('#fe-x'),num=$('#fe-num');
  let echap=false;
  const majNum=()=>{num.textContent=numeros(x.value.split('\n').length);num.scrollTop=x.scrollTop};
  const majEtat=()=>{$('#fe-etat').textContent=x.value===etat.sauve?(etat.origine?'Aucune modification non enregistrée.':''):'Modifications non enregistrées.'};
  const lireChamps=()=>{etat.branche=$('#fe-m').value;etat.dossier=$('#fe-d').value.trim().replace(/^\/+|\/+$/g,'');etat.nom=nettoyer($('#fe-n').value)+'.'+$('#fe-t').value;etat.texte=x.value};
  majNum();majEtat();
  x.onscroll=()=>{num.scrollTop=x.scrollTop};
  x.oninput=()=>{majNum();majEtat();if(!$('#fe-ap').hidden){clearTimeout(minuteur);minuteur=setTimeout(apercu,500)}};
  x.onkeydown=e=>{
    if(e.key==='Escape'){echap=true;return}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('#fe-s').click();return}
    if(e.key==='Tab'&&!echap&&!e.ctrlKey&&!e.altKey){e.preventDefault();indenter(x,e.shiftKey);majNum();majEtat();return}
    echap=false;
    if(e.key==='Enter'&&!e.ctrlKey&&!e.altKey){
      const v=x.value,d=x.selectionStart,ligne=v.slice(v.lastIndexOf('\n',d-1)+1,d),ind=ligne.match(/^[ \t]*/)[0];
      if(ind){e.preventDefault();inserer(x,'\n'+ind);majNum();majEtat()}
    }
  };
  $('#fe-t').onchange=()=>{const t=$('#fe-t').value;$('#fe-php').hidden=t!=='php';$('#fe-a').hidden=!/^(html|svg)$/.test(t);if(!/^(html|svg)$/.test(t))$('#fe-ap').hidden=true};
  $('#fe-mod').onchange=e=>{const k=e.target.value;e.target.value='';if(!k)return;
    if(x.value.trim()&&!confirm('Remplacer le contenu actuel par ce modèle ?'))return;
    lireChamps();const md=MODELES[k];etat.texte=md.texte;etat.nom=(sansExt(etat.nom)||(k==='quiz'?'quiz':k==='page'?'page':k==='css'?'style':'script'))+'.'+md.ext;
    const ouvert=!$('#fe-ap').hidden;dessiner(el);if(ouvert&&md.ext==='html')el.querySelector('#fe-a').click()};
  const apercu=()=>{
    const m=A.cfg.matieres.find(z=>z.branche=== $('#fe-m').value)||{},d=$('#fe-d').value.trim().replace(/^\/+|\/+$/g,'');
    const base=new URL('../matieres/'+A.enc((m.id||m.branche||'')+'/'+(d?d+'/':'')),location.href).href;
    aEnvoyer={html:x.value,base};$('#fe-if').src='apercu.html?'+Date.now()};
  $('#fe-a').onclick=()=>{const ap=$('#fe-ap');ap.hidden=!ap.hidden;$('#fe-zone').classList.toggle('avec-ap',!ap.hidden);$('#fe-a').textContent=ap.hidden?'Aperçu':'Fermer l’aperçu';if(!ap.hidden)apercu()};
  $('#fe-f').onclick=()=>{if(x.value!==etat.sauve&&!confirm('Quitter sans enregistrer les modifications ?'))return;lireChamps();A.ouvrirOnglet('fichiers',{branche:etat.branche,dossier:etat.dossier})};
  $('#fe-s').onclick=()=>A.sur((async()=>{
    lireChamps();
    const n=sansExt(etat.nom);
    if(!n||etat.dossier.split('/').some(p=>p==='..'||p==='.')||/[\\:*?"<>|]/.test(etat.dossier)||etat.dossier.includes('//'))throw new Error('Nom ou dossier invalide.');
    const chemin=(etat.dossier?etat.dossier+'/':'')+etat.nom,o=etat.origine,meme=o&&o.branche===etat.branche&&o.chemin===chemin;
    if(extDe(etat.nom)==='php'&&!confirm('GitHub Pages n’exécute pas le PHP : ce fichier ne sera pas publié sur le site. Enregistrer quand même ?'))return;
    if(extDe(etat.nom)==='json'){try{JSON.parse(etat.texte)}catch(e){if(!confirm('Le JSON contient une erreur ('+e.message+'). Enregistrer quand même ?'))return}}
    A.occupe();
    if(!meme){
      const l=await A.fichiersDe(etat.branche).catch(e=>{if(e.status===404)throw new Error('La branche de cette matière n’existe pas encore.');throw e});
      if(l.some(f=>f.path===chemin)&&!confirm(`« ${chemin} » existe déjà. Le remplacer ?`))return;
    }
    const ops=[{path:chemin,b64:A.b64txt(etat.texte)}];
    const supprimer=o&&!meme&&confirm('Le nom, le dossier ou la matière a changé. Supprimer l’ancienne version ?');
    if(supprimer&&o.branche===etat.branche)ops.push({path:o.chemin,del:1});
    await A.valider((o?'Modification':'Nouveau fichier')+' : '+chemin,ops,etat.branche);
    if(supprimer&&o.branche!==etat.branche)await A.valider('Déplacement de '+o.chemin,[{path:o.chemin,del:1}],o.branche);
    etat.origine={branche:etat.branche,chemin};etat.sauve=etat.texte;
    const ouvert=!$('#fe-ap').hidden;dessiner(el);if(ouvert)el.querySelector('#fe-a').click();
    const ok=document.createElement('p');ok.className='ok-msg';ok.innerHTML='Fichier enregistré '+A.ICO.ok+' '+(extDe(chemin)==='php'?'(non publié : PHP).':'Il sera sur le site dans 1 à 2 minutes.');
    el.prepend(ok);scrollTo({top:0,behavior:'smooth'});
  })());
}

/* Insère du texte à la position du curseur (garde l'annulation Ctrl+Z quand le navigateur le permet). */
function inserer(x,t){
  x.focus();
  if(!document.execCommand||!document.execCommand('insertText',false,t)){
    const a=x.selectionStart,b=x.selectionEnd;x.setRangeText(t,a,b,'end');
  }
}
/* Tab / Maj+Tab : indente ou désindente la ligne courante ou toutes les lignes sélectionnées. */
function indenter(x,arriere){
  const v=x.value,a=x.selectionStart,b=x.selectionEnd;
  if(!arriere&&a===b){inserer(x,IND);return}
  const debut=v.lastIndexOf('\n',a-1)+1,finL=v.indexOf('\n',b-(b>a&&v[b-1]==='\n'?1:0)),fin=finL<0?v.length:finL;
  const bloc=v.slice(debut,fin).split('\n');
  let enleve0=0;
  const nouv=bloc.map((l,i)=>{if(!arriere)return IND+l;const m=l.match(/^( {1,2}|\t)/);if(!m)return l;if(i===0)enleve0=m[0].length;return l.slice(m[0].length)}).join('\n');
  x.setSelectionRange(debut,fin);inserer(x,nouv);
  const na=arriere?Math.max(debut,a-enleve0):a+IND.length;
  x.setSelectionRange(a===b?na:debut,a===b?na:debut+nouv.length);
}
})();
