/* Lecture à voix haute, commune à toutes les pages (fiches, quiz, activités).

   Pourquoi ce fichier : les boutons « Écouter » utilisent speechSynthesis, la voix du navigateur.
   - Application Android : la WebView d'Android n'a PAS speechSynthesis. Le bouton ne faisait donc rien.
     L'application (1.2.0 et plus) fournit « PratiqueVoixNatif » (VoixPlugin.java), qui utilise la voix de la
     tablette ; ce fichier le présente aux pages comme un speechSynthesis ordinaire.
   - Windows, iPad, navigateurs : speechSynthesis existe, mais peut rester muet (voix pas encore chargées, lecture
     relancée juste après un arrêt, moteur en pause, voix en ligne sans Internet, aucune voix française installée).
     On corrige ces cas, on réessaie une fois, puis on explique le problème au lieu de ne rien faire.

   Il doit être chargé AVANT les scripts de la page : l'assembleur l'ajoute dans <head> des pages des matières.
   Les quiz existants n'ont pas besoin d'être modifiés.
   PratiqueVoix.dire(texte, {langue, debut, fin}) ; PratiqueVoix.arreter() */
(()=>{
if(window.PratiqueVoix)return;
const natif=window.PratiqueVoixNatif||null;
const ua=navigator.userAgent,android=/Android/i.test(ua),windows=/Windows/i.test(ua);
const version=(ua.match(/PratiqueToi(?:App|Admin)\/(\d+)\.(\d+)/)||[]).slice(1).map(Number);
const appli=version.length>0,appli12=appli&&(version[0]>1||version[1]>=2);
const base=l=>String(l||'fr-CA').replace('_','-').toLowerCase();

/* ---------- message quand la voix ne peut pas lire ---------- */
const dejaDit={};
function avis(cle,texte,bouton){
  if(dejaDit[cle]||!document.body)return;dejaDit[cle]=1;
  const d=document.createElement('div');d.setAttribute('role','alert');d.dataset.ptAvis=cle;
  d.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147482000;width:min(560px,94vw);box-sizing:border-box;background:#14213d;color:#fff;border-radius:16px;padding:14px 16px;font:700 16px/1.45 Nunito,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.4)';
  const p=document.createElement('p');p.style.margin='0 0 10px';p.textContent=texte;d.appendChild(p);
  const b=(t,f,plein)=>{const x=document.createElement('button');x.type='button';x.textContent=t;x.onclick=f;
    x.style.cssText='font:inherit;min-height:42px;padding:6px 16px;margin-right:8px;border-radius:10px;cursor:pointer;border:2px solid #f6c76b;'+(plein?'background:#f6c76b;color:#14213d':'background:transparent;color:#fff');d.appendChild(x)};
  if(bouton)b(bouton[0],bouton[1],true);
  b('Fermer',()=>d.remove(),!bouton);
  document.body.appendChild(d);
}
function avisVoixAbsente(langue){
  const nom=base(langue).startsWith('en')?'anglaise':'française';
  if(natif)return avis('voix-'+nom,`La voix ${nom} n’est pas installée sur cette tablette. Demande à un adulte de l’ajouter dans les réglages de synthèse vocale.`,['Ouvrir les réglages',()=>natif.reglages()]);
  if(windows)return avis('voix-'+nom,`La voix ${nom} n’est pas installée sur cet ordinateur : la lecture peut être difficile à comprendre. Un adulte peut l’ajouter dans Paramètres Windows › Heure et langue › Voix › Ajouter des voix.`,
    appli12?['Ouvrir les réglages',()=>{location.href='ms-settings:speech'}]:null);
  avis('voix-'+nom,`La voix ${nom} n’est pas installée sur cet appareil. Demande à un adulte de l’ajouter dans les réglages.`);
}
/* La voix fonctionne finalement : retirer le message et permettre de le montrer de nouveau plus tard. */
const voixOk=()=>{if(dejaDit.muet){delete dejaDit.muet;const d=document.querySelector('[data-pt-avis=muet]');if(d)d.remove()}};
const avisMuet=()=>avis('muet','La voix ne répond pas sur cet appareil. Vérifie le volume et le mode silencieux, puis ferme et rouvre la page.');

/* Meilleure voix pour une langue : la région exacte, puis la même langue ; de préférence une voix installée sur l'appareil. */
function meilleure(voix,langue,localesSeulement){
  const l=base(langue),c=l.slice(0,2),n=v=>base(v.lang);
  const liste=voix.filter(v=>n(v).slice(0,2)===c&&(!localesSeulement||v.localService!==false));
  const note=v=>(n(v)===l?4:0)+(n(v)===c+'-ca'?2:0)+(v.localService!==false?1:0);
  return liste.sort((a,b)=>note(b)-note(a))[0]||null;
}
const annoncer=(u,type,erreur)=>{const e=new Event(type);if(erreur)e.error=erreur;try{u.dispatchEvent(e)}catch(x){}};

/* ---------- 1. Application Android : la voix de la tablette ---------- */
function voixNative(){
  class Phrase extends EventTarget{
    constructor(t){super();this.text=String(t??'');this.lang='';this.voice=null;this.rate=1;this.pitch=1;this.volume=1;
      for(const k of ['start','end','error','pause','resume','boundary','mark']){this['on'+k]=null;this.addEventListener(k,e=>{const f=this['on'+k];if(typeof f==='function')f.call(this,e)})}}
  }
  const file=new Map();let n=0,active=null;
  class Synthese extends EventTarget{
    constructor(){super();this.onvoiceschanged=null;this.addEventListener('voiceschanged',e=>{if(typeof this.onvoiceschanged==='function')this.onvoiceschanged(e)})}
    get speaking(){return !!active}
    get pending(){return file.size>(active?1:0)}
    get paused(){return false}
    getVoices(){try{return JSON.parse(natif.langues()||'[]').map((l,i)=>({name:'Voix de la tablette ('+l+')',lang:l,voiceURI:l,localService:true,default:i===0}))}catch(e){return []}}
    speak(u){const id='v'+(++n);file.set(id,u);natif.parler(id,u.text,(u.voice&&u.voice.lang)||u.lang||'fr-CA',+u.rate||1,+u.pitch||1)}
    cancel(){const l=[...file.values()];file.clear();active=null;natif.arreter();l.forEach(u=>annoncer(u,'error','canceled'))}
    pause(){}
    resume(){}
  }
  const s=new Synthese();
  /* Appelé par l'application : début, fin ou erreur d'une phrase ; voix prêtes. */
  window.__ptVoix=(id,type,detail)=>{
    if(type==='voix'){s.dispatchEvent(new Event('voiceschanged'));return}
    const u=file.get(id);if(!u)return;
    if(type==='start'){voixOk();active=id;annoncer(u,'start');return}
    file.delete(id);if(active===id)active=null;
    if(type==='error'){detail==='langue'?avisVoixAbsente(u.lang):avisMuet();annoncer(u,'error',detail||'synthesis-failed')}
    annoncer(u,'end');
  };
  Object.defineProperty(window,'speechSynthesis',{value:s,configurable:true});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Phrase,configurable:true,writable:true});
}

/* ---------- 2. Aucune voix possible (ancienne application Android) : l'expliquer ---------- */
function voixImpossible(){
  class Phrase extends EventTarget{constructor(t){super();this.text=t}}
  const dire=u=>{
    if(android&&appli)avis('maj','Pour écouter les textes, il faut la nouvelle version de l’application Pratique-toi. Demande à un adulte d’installer la mise à jour depuis la page d’accueil.');
    else avis('aucune','Cet appareil ne peut pas lire les textes à voix haute. Essaie avec Chrome, Edge ou Safari.');
    setTimeout(()=>{annoncer(u,'end');if(typeof u.onend==='function')u.onend(new Event('end'))},0);
  };
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>[],speak:dire,cancel(){},pause(){},resume(){},addEventListener(){},removeEventListener(){}},configurable:true});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Phrase,configurable:true,writable:true});
}

/* ---------- 3. Windows, iPad, navigateurs : rendre speechSynthesis fiable ---------- */
function renforcer(S){
  const parler=S.speak.bind(S),annuler=S.cancel.bind(S);
  const DELAI=5000,gardees=new Set();   /* gardées en mémoire : sinon la phrase peut être effacée avant la fin */
  let tour=0,arret=0;
  const voixPretes=()=>S.getVoices().length?Promise.resolve():new Promise(f=>{const t=setTimeout(f,900);S.addEventListener&&S.addEventListener('voiceschanged',()=>{clearTimeout(t);f()},{once:true})});
  const copie=(u,voix)=>{const c=new SpeechSynthesisUtterance(u.text);c.lang=u.lang;c.rate=u.rate;c.pitch=u.pitch;c.volume=u.volume;if(voix){c.voice=voix;c.lang=voix.lang}return c};
  function lancer(u,moi,origine){
    if(moi!==tour)return;
    const essai2=!!origine,cible=origine||u;
    if(S.paused)S.resume();
    let commence=false,fini=false,minuterie=0;
    const seule=!S.speaking&&!S.pending;
    const echec=()=>{
      if(fini)return;fini=true;clearTimeout(minuterie);gardees.delete(u);
      if(moi!==tour)return;
      if(!essai2){annuler();const c=copie(cible,meilleure(S.getVoices(),cible.lang,true));setTimeout(()=>lancer(c,moi,cible),120);return}
      annuler();avisMuet();annoncer(cible,'end');
    };
    u.addEventListener('start',()=>{commence=true;voixOk();clearTimeout(minuterie);if(essai2)annoncer(cible,'start')});
    u.addEventListener('end',()=>{if(fini)return;fini=true;clearTimeout(minuterie);gardees.delete(u);if(essai2)annoncer(cible,'end')});
    u.addEventListener('error',e=>{
      if(e.error==='canceled'||e.error==='interrupted'||commence){fini=true;clearTimeout(minuterie);gardees.delete(u);return}
      e.stopImmediatePropagation&&e.stopImmediatePropagation();echec();
    });
    gardees.add(u);
    if(seule)minuterie=setTimeout(()=>{if(!commence)echec()},DELAI);
    parler(u);
  }
  S.cancel=()=>{tour++;if(S.speaking||S.pending)arret=Date.now();gardees.clear();annuler()};
  S.speak=u=>{
    const moi=tour;
    const go=()=>{
      if(moi!==tour)return;
      if(!u.lang)u.lang='fr-CA';
      const v=S.getVoices();
      if(!u.voice){const m=meilleure(v,u.lang);if(m){u.voice=m;u.lang=m.lang}else if(v.length)avisVoixAbsente(u.lang)}
      lancer(u,moi);
    };
    /* Une lecture demandée juste après un arrêt est parfois perdue : laisser le moteur se vider. */
    const attente=Math.max(0,90-(Date.now()-arret));
    if(S.getVoices().length)attente?setTimeout(go,attente):go();
    else voixPretes().then(go);
  };
}

if(natif)voixNative();
else if(!('speechSynthesis' in window)||!window.speechSynthesis)voixImpossible();
else try{renforcer(window.speechSynthesis);window.speechSynthesis.getVoices()}catch(e){}

/* ---------- PratiqueVoix : textes longs, symboles de math, bouton « Arrêter » ---------- */
function prononcer(t,langue){
  t=String(t).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu,' ').replace(/_{2,}/g,' … ').replace(/([^\s.!?:;,…])\s*\n+/g,'$1. ');
  if(base(langue).startsWith('fr'))t=t.replace(/\s*×\s*/g,' fois ').replace(/\s*÷\s*/g,' divisé par ').replace(/(\d)\s*\+\s*(?=[\d…])/g,'$1 plus ').replace(/(\d)\s*[−–-]\s+(?=[\d…])/g,'$1 moins ').replace(/\s*=\s*/g,' égale ').replace(/\s*→\s*/g,', ');
  return t.replace(/\s+/g,' ').trim();
}
/* Certaines voix s'arrêtent après une quinzaine de secondes : lire phrase par phrase. */
function morceaux(t){
  const out=[];let c='';
  (t.match(/[^.!?…:;]+[.!?…:;]*\s*|[.!?…:;]+\s*/g)||[t]).forEach(p=>{
    if((c+p).length>200&&c){out.push(c);c=''}
    while(p.length>220){const i=p.lastIndexOf(' ',200);const k=i>0?i:200;out.push(p.slice(0,k));p=p.slice(k)}
    c+=p});
  if(c.trim())out.push(c);
  return out.map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x));
}
/* Fiches bilingues (« Read the text. · Lis le texte. ») : chaque partie est lue avec la voix de sa langue. */
const MOTS_FR=/(?<![\p{L}])(le|la|les|un|une|des|du|de|est|et|dans|ton|ta|tes|son|sa|ses|je|tu|il|elle|avec|pour|sur|que|qui|quel|quelle|lis|écris|ou|puis|au|aux|en|ce|cette|mot|mots|phrase)(?![\p{L}])/giu,ACCENTS=/[éèêëàâçùûîïôœ]/gi;
const MOTS_EN=/(?<![\p{L}])(the|is|are|and|of|to|in|my|your|he|she|it|what|who|where|when|how|do|does|can|with|this|that|there|i|you|we|they|has|have|read|write|circle|answer|not|word|words|for)(?![\p{L}])/giu;
const compte=(t,r)=>(t.match(r)||[]).length;
const langueDe=(t,defaut)=>{const f=compte(t,MOTS_FR)+compte(t,ACCENTS),e=compte(t,MOTS_EN);return f===e?defaut:f>e?'fr-CA':'en-CA'};
function parties(texte,langue){
  if(!base(langue).startsWith('en'))return morceaux(prononcer(texte,langue)).map(t=>({t,l:langue}));
  return String(texte).split(/\s+·\s+|\n+|(?<=[.!?])\s{2,}/).filter(x=>x&&x.trim()).flatMap(p=>{const l=langueDe(p,langue);return morceaux(prononcer(p,l)).map(t=>({t,l}))});
}
let lecture=0,finCourante=null;
function arreter(){lecture++;const f=finCourante;finCourante=null;try{speechSynthesis.cancel()}catch(e){}if(f)f()}
function dire(texte,o={}){
  arreter();
  const moi=lecture,l=parties(texte,o.langue||'fr-CA');
  if(!l.length)return;
  finCourante=o.fin||null;if(o.debut)o.debut();
  let k=0;
  const suivant=()=>{
    if(moi!==lecture)return;
    if(k>=l.length){const f=finCourante;finCourante=null;if(f)f();return}
    const u=new SpeechSynthesisUtterance(l[k].t);u.lang=l[k].l;u.rate=.9;k++;
    let passe=false;const apres=()=>{if(!passe){passe=true;suivant()}};
    u.addEventListener('end',apres);u.addEventListener('error',()=>setTimeout(apres,0));
    speechSynthesis.speak(u);
  };
  suivant();
}
addEventListener('pagehide',()=>{try{speechSynthesis.cancel()}catch(e){}});
window.PratiqueVoix={dire,arreter,parties};
})();
