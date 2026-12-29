/* Moteur des fiches interactives de Pratique-toi.
   Une fiche est un fichier JSON (« Nom.fiche.json ») :
   { "titre": "…", "consigne": "…", "couleur": "#C62828",
     "sections": [ { "titre": "…", "consigne": "…", "questions": [ … ] } ] }
   Types de questions (champ "t") — champs communs : "q" (énoncé), "e" (explication), "notion" :
   - trous   : "texte" avec des trous [[réponse]] ou [[réponse|autre réponse acceptée]] ; plusieurs lignes séparées par \n
   - qcm     : "o" (choix), "a" (indice de la bonne réponse, ou liste d'indices si plusieurs)
   - vf      : "a" (true ou false)
   - clic    : "w" (mots de la phrase), "ok" (indices des mots à cliquer)
   - associer: "paires" [[gauche, droite], …]
   - ordre   : "items" dans le bon ordre (ils sont mélangés à l'affichage)
   - grille  : "rangees", "colonnes" (l'élève construit la disposition ; "inverse": true accepte colonnes × rangées)
   - libre   : réponse écrite non corrigée ; "modele" est montré après la vérification
   FicheMoteur.rendre(conteneur, fiche, {activite, apercu, quandFini}) */
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* Illustrations du bilan */
const TROPHEE='<svg class="fi-illu" viewBox="0 0 120 100" aria-hidden="true"><path d="M38 12h44v26a22 22 0 0 1-44 0z" fill="#f6c76b"/><path d="M38 18H24a14 14 0 0 0 16 22M82 18h14a14 14 0 0 1-16 22" fill="none" stroke="#f6c76b" stroke-width="6"/><rect x="54" y="58" width="12" height="14" fill="#d89e00"/><rect x="40" y="72" width="40" height="12" rx="3" fill="#8a5a2b"/><path d="M60 20l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#fff"/><circle cx="16" cy="20" r="3" fill="#9bc1f5"/><circle cx="106" cy="54" r="3" fill="#ff9d96"/><path d="M102 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6c76b"/></svg>';
const CRAYON='<svg class="fi-illu" viewBox="0 0 120 100" aria-hidden="true"><rect x="22" y="14" width="58" height="74" rx="6" fill="#fff" stroke="#e4dfd3" stroke-width="3"/><path d="M32 32h38M32 46h30M32 60h34" stroke="#b2bacb" stroke-width="5" stroke-linecap="round"/><g transform="rotate(35 84 60)"><rect x="78" y="20" width="14" height="58" rx="2" fill="#f6c76b"/><path d="M78 78l7 14 7-14z" fill="#f3d9b1"/><rect x="78" y="14" width="14" height="8" rx="2" fill="#ff9d96"/></g></svg>';
const melanger=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* Comparaison tolérante : majuscules, accents, espaces, ponctuation finale, virgule décimale. */
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
  .replace(/[  ]/g,' ').replace(/[’`]/g,"'").replace(/[×x✕*]/g,'×').replace(/\s*([×+\-=÷:])\s*/g,'$1').replace(/\s+/g,' ').replace(/[.!?;]+$/,'').trim();
const nombre=s=>{const t=String(s).replace(/[\s  ]/g,'').replace(',','.');return /^-?\d+(\.\d+)?$/.test(t)?parseFloat(t):null};
function egal(rep,attendu){
  const a=nombre(rep),b=nombre(attendu);
  if(a!==null&&b!==null)return Math.abs(a-b)<1e-9;
  return norm(rep)===norm(attendu)&&norm(rep)!=='';
}
const accepte=(rep,liste)=>liste.some(x=>egal(rep,x));

/* ---------- lecture à voix haute ---------- */
/* La voix est dans commun/voix.js. Le bouton « Écouter » devient « Arrêter » pendant la lecture. */
const SAY=SPK+'Écouter',STOP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>Arrêter';
function lireAvec(b,texte,langue){
  if(!window.PratiqueVoix)return;
  if(b.dataset.lit){PratiqueVoix.arreter();return}
  PratiqueVoix.dire(texte,{langue,debut:()=>{b.dataset.lit='1';b.innerHTML=STOP},fin:()=>{delete b.dataset.lit;b.innerHTML=SAY}});
}

const TROU=/\[\[([^\]]*)\]\]/g;
/* Texte lu à voix haute : l'énoncé et tout ce que l'élève doit lire pour répondre (choix, mots, éléments), puis l'explication
   une fois la question corrigée. Les retours de ligne font des pauses. */
function texteALire(q,corrigee,en){
  const l=[q.q||''];
  if(q.t==='trous')l.push(String(q.texte||'').replace(TROU,' … '));
  if(q.t==='clic')l.push((q.w||[]).join(' '));
  if(q.t==='qcm')(q.o||[]).forEach((o,k)=>l.push((en?'Choice ':'Choix ')+(k+1)+' : '+o));
  if(q.t==='vf')l.push(en?'True or false ?':'Vrai ou faux ?');
  if(q.t==='associer'){l.push(...(q.paires||[]).map(p=>p[0]));l.push(en?'Match with:':'À associer avec :',...[...new Set((q.paires||[]).map(p=>p[1]))].sort((a,b)=>String(a).localeCompare(String(b),'fr')))}
  if(q.t==='ordre')l.push(...(q.items||[]).slice().sort((a,b)=>String(a).localeCompare(String(b),'fr')));
  if(corrigee&&q.e)l.push(q.e);
  if(corrigee&&q.t==='libre'&&q.modele)l.push(q.modele);
  return l.filter(x=>String(x).trim()).join('\n');
}
/* Énoncé envoyé au tableau de bord. */
function texteBrut(q){
  let t=q.q||'';
  if(q.t==='trous')t+=' '+String(q.texte||'').replace(TROU,' … ');
  if(q.t==='clic')t+=' '+(q.w||[]).join(' ');
  if(q.t==='qcm')t+=' '+(q.o||[]).map((o,k)=>'Choix '+(k+1)+' : '+o+'.').join(' ');
  if(q.t==='vf')t+=' Vrai ou faux ?';
  return t.replace(/\s+/g,' ').trim();
}

/* ---------- une question = un petit contrôleur ---------- */
const TYPES={
  trous:{
    html(q,id){
      let k=0;
      return '<div class="fi-texte">'+String(q.texte||'').split('\n').map(l=>'<span class="l">'+esc(l).replace(/\[\[([^\]]*)\]\]/g,(m,r)=>{
        const rep=r.split('|')[0],w=Math.max(3,Math.min(18,rep.length+2));const i=k++;
        return `<input class="fi-trou" data-i="${i}" style="width:${w+1}ch" autocomplete="off" spellcheck="false" aria-label="Réponse ${i+1}" ${nombre(rep)!==null?'inputmode="decimal"':''}>`;
      })+'</span>').join('')+'</div>';
    },
    attendus(q){return [...String(q.texte||'').matchAll(TROU)].map(m=>m[1].split('|').map(s=>s.trim()))},
    lire(el){return [...el.querySelectorAll('.fi-trou')].map(i=>i.value)},
    ecrire(el,v){el.querySelectorAll('.fi-trou').forEach((i,k)=>{i.value=(v||[])[k]||''})},
    corriger(el,q,montrer){
      const att=this.attendus(q),ins=[...el.querySelectorAll('.fi-trou')];let bons=0;
      ins.forEach((i,k)=>{const ok=accepte(i.value,att[k]||['']);if(ok)bons++;
        i.classList.toggle('ok',ok);i.classList.toggle('ko',!ok);i.readOnly=true;
        if(!ok&&montrer){const s=document.createElement('span');s.className='fi-corr';s.textContent='→ '+att[k][0];i.after(s)}});
      return ins.length?bons/ins.length:1;
    }
  },
  qcm:{
    html(q,id){const multi=Array.isArray(q.a);return '<div class="fi-opts">'+(q.o||[]).map((o,k)=>`<label class="fi-opt"><input type="${multi?'checkbox':'radio'}" name="${id}" value="${k}"> ${esc(o)}</label>`).join('')+'</div>'},
    lire(el){return [...el.querySelectorAll('input:checked')].map(i=>+i.value)},
    ecrire(el,v){el.querySelectorAll('input').forEach(i=>{i.checked=(v||[]).includes(+i.value)})},
    corriger(el,q,montrer){
      const bons=Array.isArray(q.a)?q.a:[q.a],ch=this.lire(el);
      el.querySelectorAll('.fi-opt').forEach((l,k)=>{const i=l.querySelector('input');i.disabled=true;
        if(bons.includes(k)&&(montrer||ch.includes(k)))l.classList.add('bon');else if(ch.includes(k))l.classList.add('mauvais')});
      return ch.length===bons.length&&ch.every(k=>bons.includes(k))?1:0;
    }
  },
  vf:{
    html(q,id){return `<div class="fi-opts"><label class="fi-opt"><input type="radio" name="${id}" value="1"> Vrai</label><label class="fi-opt"><input type="radio" name="${id}" value="0"> Faux</label></div>`},
    lire(el){const i=el.querySelector('input:checked');return i?i.value:null},
    ecrire(el,v){el.querySelectorAll('input').forEach(i=>{i.checked=i.value===v})},
    corriger(el,q,montrer){
      const bon=q.a?'1':'0',ch=this.lire(el);
      el.querySelectorAll('.fi-opt').forEach(l=>{const i=l.querySelector('input');i.disabled=true;
        if(i.value===bon&&(montrer||ch===bon))l.classList.add('bon');else if(i.value===ch)l.classList.add('mauvais')});
      return ch===bon?1:0;
    }
  },
  clic:{
    html(q){return '<div class="fi-mots">'+(q.w||[]).map((w,k)=>`<button type="button" class="fi-mot" data-k="${k}" aria-pressed="false">${esc(w)}</button>`).join('')+'</div>'},
    init(el){el.querySelectorAll('.fi-mot').forEach(b=>b.onclick=()=>{if(b.disabled)return;b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');el.dispatchEvent(new Event('input',{bubbles:true}))})},
    lire(el){return [...el.querySelectorAll('.fi-mot[aria-pressed=true]')].map(b=>+b.dataset.k)},
    ecrire(el,v){el.querySelectorAll('.fi-mot').forEach(b=>b.setAttribute('aria-pressed',(v||[]).includes(+b.dataset.k)))},
    corriger(el,q,montrer){
      const ok=q.ok||[],ch=this.lire(el);
      el.querySelectorAll('.fi-mot').forEach(b=>{const k=+b.dataset.k;b.disabled=true;
        if(ch.includes(k))b.classList.add(ok.includes(k)?'bon':'mauvais');else if(ok.includes(k)&&montrer)b.classList.add('manque')});
      return ch.length===ok.length&&ch.every(k=>ok.includes(k))?1:0;
    }
  },
  associer:{
    html(q,id){const droites=melanger([...new Set((q.paires||[]).map(p=>p[1]))]);
      return '<div class="fi-assoc">'+(q.paires||[]).map((p,k)=>`<label>${esc(p[0])} → <select data-k="${k}"><option value="">Choisis…</option>${droites.map(d=>`<option>${esc(d)}</option>`).join('')}</select></label>`).join('')+'</div>'},
    lire(el){return [...el.querySelectorAll('select')].map(s=>s.value)},
    ecrire(el,v){el.querySelectorAll('select').forEach((s,k)=>{s.value=(v||[])[k]||''})},
    corriger(el,q,montrer){let b=0;const s=[...el.querySelectorAll('select')];
      s.forEach((x,k)=>{const ok=x.value===q.paires[k][1];if(ok)b++;x.classList.add(ok?'ok':'ko');x.disabled=true;
        if(!ok&&montrer){const c=document.createElement('span');c.className='fi-corr';c.textContent='→ '+q.paires[k][1];x.after(c)}});
      return s.length?b/s.length:1}
  },
  ordre:{
    html(q){const it=melanger((q.items||[]).map((t,k)=>({t,k})));
      return '<ol class="fi-ordre">'+it.map(x=>`<li data-k="${x.k}"><span>${esc(x.t)}</span><button type="button" data-d="-1" aria-label="Monter">▲</button><button type="button" data-d="1" aria-label="Descendre">▼</button></li>`).join('')+'</ol>'},
    init(el){el.querySelector('.fi-ordre').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const li=b.closest('li'),d=+b.dataset.d;
      if(d<0&&li.previousElementSibling)li.parentNode.insertBefore(li,li.previousElementSibling);
      if(d>0&&li.nextElementSibling)li.parentNode.insertBefore(li.nextElementSibling,li);
      b.focus();el.dispatchEvent(new Event('input',{bubbles:true}))})},
    lire(el){return [...el.querySelectorAll('.fi-ordre li')].map(li=>+li.dataset.k)},
    ecrire(el,v){if(!v||!v.length)return;const ol=el.querySelector('.fi-ordre');v.forEach(k=>{const li=ol.querySelector(`li[data-k="${k}"]`);if(li)ol.appendChild(li)})},
    corriger(el,q,montrer){const l=[...el.querySelectorAll('.fi-ordre li')];let b=0;
      l.forEach((li,i)=>{const ok=+li.dataset.k===i;if(ok)b++;li.classList.add(ok?'ok':'ko');li.querySelectorAll('button').forEach(x=>x.disabled=true)});
      if(montrer&&b<l.length){const p=document.createElement('p');p.className='fi-corr';p.textContent='Bon ordre : '+q.items.join(' → ');el.querySelector('.fi-ordre').after(p)}
      return b===l.length?1:0}
  },
  grille:{
    html(q){const n=Math.max(6,Math.min(10,Math.max(q.rangees||0,q.colonnes||0)+2));
      let h=`<div class="fi-grille" style="grid-template-columns:repeat(${n},30px)" data-n="${n}">`;
      for(let r=0;r<n;r++)for(let c=0;c<n;c++)h+=`<button type="button" data-r="${r+1}" data-c="${c+1}" aria-label="${r+1} rangée${r?'s':''} de ${c+1}"></button>`;
      return h+'</div><div class="fi-gtxt" aria-live="polite">Clique sur un point pour choisir la taille de ta disposition.</div>'},
    init(el){el.querySelector('.fi-grille').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;this.ecrire(el,[+b.dataset.r,+b.dataset.c]);el.dispatchEvent(new Event('input',{bubbles:true}))})},
    lire(el){return el._g||null},
    ecrire(el,v){el._g=v;if(!v)return;const[r,c]=v;el.querySelectorAll('.fi-grille button').forEach(b=>b.classList.toggle('on',+b.dataset.r<=r&&+b.dataset.c<=c));
      el.querySelector('.fi-gtxt').textContent=`${r} rangée${r>1?'s':''} de ${c} points : ${r} × ${c} = ${r*c}`},
    corriger(el,q,montrer){const v=el._g;el.querySelectorAll('.fi-grille button').forEach(b=>b.disabled=true);
      const ok=!!v&&((v[0]===q.rangees&&v[1]===q.colonnes)||(q.inverse!==false&&v[0]===q.colonnes&&v[1]===q.rangees));
      if(!ok&&montrer){const p=document.createElement('p');p.className='fi-corr';p.textContent=`Il fallait ${q.rangees} rangées de ${q.colonnes} points.`;el.querySelector('.fi-gtxt').after(p)}
      return ok?1:0}
  },
  libre:{
    html(q){return `<textarea class="fi-libre" aria-label="Ta réponse" placeholder="Écris ta réponse ici…"></textarea>`},
    lire(el){return el.querySelector('textarea').value},
    ecrire(el,v){el.querySelector('textarea').value=v||''},
    corriger(el,q){el.querySelector('textarea').readOnly=true;return null}
  }
};

function rendre(racine,fiche,opt={}){
  /* langue : 'en-CA' pour une fiche d'anglais ; suite : boutons (HTML) à la place de « Refaire mes erreurs » (page revision.html) */
  opt=Object.assign({activite:'',apercu:false,quandFini:null,langue:'fr-CA',suite:null},opt);
  const langue=fiche.langue||opt.langue;
  if(window.PratiqueVoix)PratiqueVoix.arreter();
  /* Brouillon séparé par élève : sur un appareil partagé, chacun retrouve ses propres réponses. */
  const cle='pt_fiche:'+(window.PratiqueAcces?PratiqueAcces.cleEleve()+':':'')+opt.activite;
  const debut=Date.now();
  const liste=[];
  let h='';
  (fiche.sections||[]).forEach((s,si)=>{
    h+=`<section class="fi-sec">${s.titre?`<h2>${esc(s.titre)}</h2>`:''}${s.consigne?`<p class="fi-cons">${esc(s.consigne)}</p>`:''}${s.titre||s.consigne?`<button type="button" class="fi-say" data-sec="${si}">${SAY}</button>`:''}`;
    (s.questions||[]).forEach(q=>{
      const T=TYPES[q.t];if(!T)return;
      const n=liste.length,id='q'+n;
      liste.push({q,T,id,sec:s.titre||'',consigne:s.consigne||'',langue:s.langue||langue});
      h+=`<div class="fi-q" id="${id}" data-n="${n}"><div class="fi-qh"><div class="fi-qt"><span class="fi-num">${n+1}</span>${esc(q.q||'')}${q.t==='libre'?' <small style="color:var(--muted)">(non noté)</small>':''}</div>
        <button type="button" class="fi-say" data-say="${n}">${SAY}</button></div>${T.html(q,id)}<div class="fi-res"></div></div>`;
    });
    h+='</section>';
  });
  if(!liste.length){racine.innerHTML='<p class="fi-vide">Cette fiche ne contient encore aucune question.</p>';return}
  h+=`<div class="fi-fin"><span id="fi-compte"></span><span style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="fi-btn alt" id="fi-impr">Imprimer</button><button type="button" class="fi-btn" id="fi-verif">Vérifier mes réponses</button></span></div><div id="fi-bilan"></div>`;
  racine.innerHTML=h;
  liste.forEach(x=>{x.el=racine.querySelector('#'+x.id);x.T.init&&x.T.init(x.el)});

  /* brouillon : les réponses restent si l'élève revient plus tard */
  const sansBrouillon=opt.apercu||!!opt.suite;
  const brouillon=()=>{if(sansBrouillon)return;try{localStorage.setItem(cle,JSON.stringify(liste.map(x=>x.T.lire(x.el))))}catch(e){}};
  const rempli=v=>v!=null&&v!==''&&!(Array.isArray(v)&&(!v.length||v.every(x=>x===''||x==null)));
  const progres=()=>{const f=liste.filter(x=>x.q.t!=='ordre'&&rempli(x.T.lire(x.el))).length,tot=liste.filter(x=>x.q.t!=='ordre').length;
    const c=racine.querySelector('#fi-compte');if(c)c.textContent=`${f} question${f>1?'s':''} sur ${tot} répondue${f>1?'s':''}`;
    const p=document.getElementById('fi-prog');if(p)p.style.width=(tot?f/tot*100:0)+'%'};
  if(!sansBrouillon){try{const v=JSON.parse(localStorage.getItem(cle)||'null');if(Array.isArray(v))liste.forEach((x,k)=>x.T.ecrire(x.el,v[k]))}catch(e){}}
  racine.oninput=racine.onchange=()=>{brouillon();progres()};
  progres();
  racine.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>{const x=liste[+b.dataset.say];lireAvec(b,texteALire(x.q,x.corrigee,/^en/i.test(x.langue)),x.langue)});
  racine.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{const s=fiche.sections[+b.dataset.sec];lireAvec(b,[s.titre,s.consigne].filter(Boolean).join('\n'),s.langue||langue)});
  racine.querySelector('#fi-impr').onclick=()=>print();

  let envoye=false;
  racine.querySelector('#fi-verif').onclick=()=>{
    const vides=liste.filter(x=>x.q.t!=='ordre'&&x.q.t!=='libre'&&!rempli(x.T.lire(x.el))).length;
    if(vides&&!confirm(`Il reste ${vides} question${vides>1?'s':''} sans réponse. Vérifier quand même ?`))return;
    let score=0,total=0;const reps=[];
    liste.forEach((x,n)=>{
      const v=x.T.corriger(x.el,x.q,true);x.corrigee=true;
      const res=x.el.querySelector('.fi-res');res.innerHTML='';
      if(v===null){if(x.q.modele)res.innerHTML=`<div class="fi-expl"><b>Exemple de réponse :</b> ${esc(x.q.modele)}</div>`;return}
      total++;score+=v;
      x.el.classList.add(v===1?'ok':v>0?'part':'ko');
      if(x.q.e)res.innerHTML=`<div class="fi-expl"><b>${v===1?'Bravo !':'Explication :'}</b> ${esc(x.q.e)}</div>`;
      reps.push({n,notion:x.q.notion||x.sec,enonce:texteBrut(x.q).slice(0,290),ok:v===1});
    });
    score=Math.round(score*100)/100;
    const pct=total?Math.round(score/total*100):0;
    const msg=pct>=90?'Excellent travail !':pct>=70?'Très bien ! Regarde les corrections en rouge.':pct>=50?'Bon effort ! Relis les explications et réessaie.':'Continue : relis ta leçon, puis refais la fiche.';
    const bilan=racine.querySelector('#fi-bilan');
    bilan.innerHTML=`<div class="fi-score" role="status">${pct>=70?TROPHEE:CRAYON}<div class="big">${String(score).replace('.',',')} / ${total}</div><p><b>${pct} %</b> — ${msg}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">${opt.suite||'<button type="button" class="fi-btn" id="fi-refaire">Refaire mes erreurs</button><button type="button" class="fi-btn alt" id="fi-tout">Tout recommencer</button>'}</div></div>`;
    racine.querySelector('#fi-verif').disabled=true;
    bilan.scrollIntoView({behavior:'smooth',block:'center'});
    if(!envoye&&!opt.apercu&&opt.quandFini){envoye=true;opt.quandFini({score,total,pct,duree:(Date.now()-debut)/1000,reponses:reps,questions:liste.map(x=>({q:x.q,titre:x.sec,consigne:x.consigne}))})}
    if(pct>=80&&!matchMedia('(prefers-reduced-motion: reduce)').matches)confettis();
    if(opt.suite)return;
    const recommencer=garder=>{
      const v=liste.map(x=>x.T.lire(x.el));
      const gardes=garder?liste.map((x,k)=>x.el.classList.contains('ok')||x.q.t==='libre'?v[k]:null):[];
      try{localStorage.setItem(cle,JSON.stringify(gardes))}catch(e){}
      rendre(racine,fiche,Object.assign({},opt,{quandFini:envoye?null:opt.quandFini}));
      racine.scrollIntoView({behavior:'smooth'});
    };
    racine.querySelector('#fi-refaire').onclick=()=>recommencer(true);
    racine.querySelector('#fi-tout').onclick=()=>recommencer(false);
  };
}

function confettis(){
  const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60';
  const cols=['#e21b3c','#1368ce','#f6c76b','#26890c','#6A1B9A'];
  for(let i=0;i<70;i++){const c=document.createElement('i');c.style.cssText=`position:absolute;top:-20px;left:${Math.random()*100}%;width:10px;height:16px;border-radius:3px;background:${cols[i%5]}`;
    c.animate([{transform:'translateY(0) rotate(0)'},{transform:`translateY(${innerHeight+40}px) rotate(${Math.random()*720}deg)`}],{duration:1800+Math.random()*1600,delay:Math.random()*500,easing:'ease-in',fill:'forwards'});box.appendChild(c)}
  document.body.appendChild(box);setTimeout(()=>box.remove(),4200);
}

window.FicheMoteur={rendre,TYPES:Object.keys(TYPES),egal};
})();
