/* Espace enseignant — ordre des onglets et démarrage (chargé en dernier). */
(()=>{
const A=window.ADM;
A.ordre=['tableau','soutien','niveaux','fichiers','eleves','devoirs','matieres','editeur','fedit','applis'].filter(k=>A.onglets[k]);
if(A.jeton)A.ouvrir().catch(e=>A.connexion(e.status===401?'Votre jeton a expiré. Collez-en un nouveau.':e.message));
else A.connexion();
})();
