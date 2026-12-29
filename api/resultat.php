<?php
/* Enregistre le résultat d'un quiz ou d'une fiche.
   POST JSON {code, eleve, activite, titre, matiere, type, score, total, duree, reponses:[{n, notion, enonce, ok}]} */
require __DIR__ . '/_base.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') erreur('Méthode non permise.', 405);
limiter('resultat', 90); /* plusieurs classes derrière la même adresse IP */
$b = corps();
$niveau = verifier_code((string)($b['code'] ?? ''));
$eleve = (int)($b['eleve'] ?? 0);
if (!q('SELECT 1 FROM eleves WHERE id=? AND actif=1 AND niveau=?', [$eleve, $niveau])->fetchColumn()) erreur('Élève inconnu.', 404);
$activite = txt($b['activite'] ?? '', 300);
if ($activite === '') erreur('Activité manquante.');
$total = (float)($b['total'] ?? 0); $score = (float)($b['score'] ?? 0);
if ($total <= 0 || $total > 500 || $score < 0 || $score > $total) erreur('Score invalide.');
$type = in_array($b['type'] ?? '', ['quiz', 'fiche'], true) ? $b['type'] : 'quiz';
db()->beginTransaction();
q('INSERT INTO tentatives (eleve_id, activite, titre, matiere, type, score, total, duree_s) VALUES (?,?,?,?,?,?,?,?)', [
  $eleve, $activite, txt($b['titre'] ?? '', 200), txt($b['matiere'] ?? '', 60), $type, $score, $total, max(0, min(86400, (int)($b['duree'] ?? 0))),
]);
$id = (int)db()->lastInsertId();
$rep = is_array($b['reponses'] ?? null) ? array_slice($b['reponses'], 0, 200) : [];
$st = db()->prepare('INSERT IGNORE INTO reponses (tentative_id, idx, notion, enonce, correct) VALUES (?,?,?,?,?)');
foreach ($rep as $r) {
  if (!is_array($r)) continue;
  $st->execute([$id, max(0, min(32000, (int)($r['n'] ?? 0))), txt($r['notion'] ?? '', 80), txt($r['enonce'] ?? '', 300), empty($r['ok']) ? 0 : 1]);
}
db()->commit();
repondre(['ok' => true, 'id' => $id]);
