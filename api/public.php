<?php
/* Données publiques pour l'accueil et les élèves.
   GET public.php                    → annonces et devoirs de la 4e année (anciennes pages encore en cache)
   GET public.php?code=XXXX          → niveau de ce code, avec ses annonces, ses devoirs et sa liste d'élèves (prénom + initiale)
   GET public.php?code=XXXX&eleve=ID → en plus : les devoirs donnés seulement à cet élève (soutien) */
require __DIR__ . '/_base.php';
limiter('public', 300);
$aujourdhui = gmdate('Y-m-d');
$out = ['annonces' => [], 'devoirs' => []];
$niveau = NIVEAU_DEFAUT;
if (isset($_GET['code'])) {
  /* 240 par minute : plusieurs classes peuvent entrer en même temps derrière la même adresse IP. */
  limiter('code', 240);
  $niveau = verifier_code((string)$_GET['code']);
  $out['niveau'] = $niveau;
}
$eleve = isset($_GET['code']) ? (int)($_GET['eleve'] ?? 0) : 0;
try {
  $out['annonces'] = q('SELECT id, texte, debut, fin FROM annonces WHERE debut <= ? AND fin >= ? AND niveau IN (0, ?) ORDER BY debut DESC LIMIT 5', [$aujourdhui, $aujourdhui, $niveau])->fetchAll();
  $out['devoirs'] = q("SELECT id, activite, titre, matiere, consigne, echeance, cree_le, eleves <> '' cible FROM devoirs
    WHERE echeance >= ? - INTERVAL 1 DAY AND niveau = ? AND (eleves = '' OR FIND_IN_SET(?, eleves)) ORDER BY echeance LIMIT 20", [$aujourdhui, $niveau, (string)$eleve])->fetchAll();
  foreach ($out['devoirs'] as &$d) { $d['cible'] = (int)$d['cible']; $d['cree_le'] = iso($d['cree_le']); }
  unset($d);
} catch (Throwable $e) {}
if (isset($_GET['code'])) {
  $out['eleves'] = q('SELECT id, prenom, initiale FROM eleves WHERE actif=1 AND niveau=? ORDER BY prenom, initiale', [$niveau])->fetchAll();
  foreach ($out['eleves'] as &$e) $e['id'] = (int)$e['id'];
}
repondre($out);
