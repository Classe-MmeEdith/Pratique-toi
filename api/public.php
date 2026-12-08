<?php
/* Données publiques pour l'accueil et les élèves.
   GET public.php            → annonces actives et devoirs à venir
   GET public.php?code=XXXX  → en plus : liste des élèves (prénom + initiale) si le code de classe est bon */
require __DIR__ . '/_base.php';
limiter('public', 120);
$aujourdhui = gmdate('Y-m-d');
$out = ['annonces' => [], 'devoirs' => []];
try {
  $out['annonces'] = q('SELECT id, texte, debut, fin FROM annonces WHERE debut <= ? AND fin >= ? ORDER BY debut DESC LIMIT 5', [$aujourdhui, $aujourdhui])->fetchAll();
  $out['devoirs'] = q('SELECT id, activite, titre, matiere, consigne, echeance FROM devoirs WHERE echeance >= ? - INTERVAL 1 DAY ORDER BY echeance LIMIT 20', [$aujourdhui])->fetchAll();
} catch (Throwable $e) {}
if (isset($_GET['code'])) {
  /* 90 par minute : une classe entière peut entrer en même temps derrière la même adresse IP. */
  limiter('code', 90);
  verifier_code((string)$_GET['code']);
  $out['eleves'] = q('SELECT id, prenom, initiale FROM eleves WHERE actif=1 ORDER BY prenom, initiale')->fetchAll();
  foreach ($out['eleves'] as &$e) $e['id'] = (int)$e['id'];
}
repondre($out);
