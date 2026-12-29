<?php
/* API de l'espace enseignant. Toutes les actions exigent le jeton GitHub (en-tête X-Jeton).
   Le paramètre niveau=1…6 (dans l'adresse) choisit la classe ; sans lui, la 4e année.
   GET  admin.php?a=niveaux  (les 6 niveaux : code, nombre d'élèves, activité)
   GET  admin.php?a=etat | stats | questions&activite= | eleve&id= | export | soutien
   POST admin.php?a=eleves_ajouter | eleve_modifier | eleve_supprimer | reglages | devoir_ajouter | devoir_supprimer
                    | annonce_ajouter | annonce_supprimer | tentative_supprimer | purger
   GET  admin.php?a=appli_lien&asset=<id>  (lien signé vers une application enseignant, brouillon de release) */
require __DIR__ . '/_base.php';
enseignant();
$a = (string)($_GET['a'] ?? '');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$b = $post ? corps() : [];
$niveau = (int)($_GET['niveau'] ?? NIVEAU_DEFAUT);
if (!in_array($niveau, NIVEAUX, true)) erreur('Niveau inconnu.');

function filtres(): array {
  global $niveau;
  $w = ['t.eleve_id IN (SELECT id FROM eleves WHERE niveau = ?)']; $p = [$niveau];
  if (!empty($_GET['matiere'])) { $w[] = 't.matiere = ?'; $p[] = txt($_GET['matiere'], 60); }
  if (!empty($_GET['depuis']) && preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['depuis'])) { $w[] = 't.cree_le >= ?'; $p[] = $_GET['depuis'] . ' 00:00:00'; }
  if (!empty($_GET['jusqu']) && preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['jusqu'])) { $w[] = 't.cree_le <= ?'; $p[] = $_GET['jusqu'] . ' 23:59:59'; }
  return [' AND ' . implode(' AND ', $w), $p];
}
function date_ok($d): string {
  if (!is_string($d) || !preg_match('/^\d{4}-\d\d-\d\d$/', $d)) erreur('Date invalide (AAAA-MM-JJ).');
  return $d;
}
/* Identifiants d'élèves valides de ce niveau, « 3,8,12 » (vide = toute la classe). */
function eleves_cibles($liste, int $niveau): string {
  if (!is_array($liste) || !$liste) return '';
  $ids = array_values(array_unique(array_filter(array_map('intval', array_slice($liste, 0, 200)))));
  if ($ids) $ids = q('SELECT id FROM eleves WHERE niveau=? AND id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')', array_merge([$niveau], $ids))->fetchAll(PDO::FETCH_COLUMN);
  if (!$ids) erreur('Aucun de ces élèves n’est dans cette classe.');
  return implode(',', $ids);
}
function nombres(array $rows, array $cles): array {
  foreach ($rows as &$r) foreach ($cles as $c) if (isset($r[$c])) $r[$c] = is_numeric($r[$c]) ? $r[$c] + 0 : $r[$c];
  return $rows;
}

switch ($a) {
case 'niveaux':
  $n = [];
  foreach (NIVEAUX as $x) $n[$x] = ['niveau' => $x, 'code' => code_niveau($x), 'eleves' => 0, 'semaine' => 0];
  foreach (q('SELECT niveau, COUNT(*) n FROM eleves WHERE actif=1 GROUP BY niveau')->fetchAll() as $r) if (isset($n[$r['niveau']])) $n[$r['niveau']]['eleves'] = (int)$r['n'];
  foreach (q('SELECT e.niveau, COUNT(*) n FROM tentatives t JOIN eleves e ON e.id=t.eleve_id WHERE t.cree_le >= UTC_TIMESTAMP() - INTERVAL 7 DAY GROUP BY e.niveau')->fetchAll() as $r) if (isset($n[$r['niveau']])) $n[$r['niveau']]['semaine'] = (int)$r['n'];
  repondre(['niveaux' => array_values($n)]);

case 'etat':
  $devoirs = q('SELECT id, activite, titre, matiere, consigne, echeance, eleves, cree_le FROM devoirs WHERE niveau=? ORDER BY echeance DESC LIMIT 100', [$niveau])->fetchAll();
  foreach ($devoirs as &$d) { $d['cree_le'] = iso($d['cree_le']); $d['eleves'] = $d['eleves'] === '' ? [] : array_map('intval', explode(',', $d['eleves'])); }
  unset($d);
  repondre([
    'niveau' => $niveau,
    'code_classe' => code_niveau($niveau),
    'seuil' => (int)reglage('seuil', '60'),
    'eleves' => nombres(q('SELECT id, prenom, initiale, actif FROM eleves WHERE niveau=? ORDER BY actif DESC, prenom, initiale', [$niveau])->fetchAll(), ['id', 'actif']),
    'devoirs' => nombres($devoirs, ['id']),
    'annonces' => nombres(q('SELECT id, texte, debut, fin, niveau FROM annonces WHERE niveau IN (0, ?) ORDER BY fin DESC LIMIT 50', [$niveau])->fetchAll(), ['id', 'niveau']),
    'nb_tentatives' => (int)q('SELECT COUNT(*) FROM tentatives t JOIN eleves e ON e.id=t.eleve_id WHERE e.niveau=?', [$niveau])->fetchColumn(),
  ]);

case 'stats':
  [$w, $p] = filtres();
  $seuil = (int)reglage('seuil', '60');
  $activites = q("SELECT t.activite, MAX(t.titre) titre, MAX(t.matiere) matiere, MAX(t.type) type, COUNT(*) n, COUNT(DISTINCT t.eleve_id) eleves,
      ROUND(AVG(t.score/t.total)*100,1) moyenne, SUM(t.score/t.total*100 >= ?) reussites, SUM(t.score/t.total*100 < ?) echecs, MAX(t.cree_le) derniere
    FROM tentatives t WHERE 1=1 $w GROUP BY t.activite ORDER BY derniere DESC", array_merge([$seuil, $seuil], $p))->fetchAll();
  foreach ($activites as &$x) $x['derniere'] = iso($x['derniere']);
  $matrice = q("SELECT t.eleve_id, t.activite, COUNT(*) n, ROUND(MAX(t.score/t.total)*100) meilleur,
      ROUND(SUBSTRING_INDEX(GROUP_CONCAT(t.score/t.total*100 ORDER BY t.cree_le DESC), ',', 1)) dernier, MAX(t.cree_le) derniere
    FROM tentatives t WHERE t.eleve_id IS NOT NULL $w GROUP BY t.eleve_id, t.activite", $p)->fetchAll();
  foreach ($matrice as &$x) $x['derniere'] = iso($x['derniere']);
  $recentes = q("SELECT t.id, t.eleve_id, t.activite, t.titre, t.matiere, t.score, t.total, t.duree_s, t.cree_le
    FROM tentatives t WHERE 1=1 $w ORDER BY t.cree_le DESC LIMIT 40", $p)->fetchAll();
  foreach ($recentes as &$x) $x['cree_le'] = iso($x['cree_le']);
  $jours = q("SELECT DATE(t.cree_le) jour, COUNT(*) n, ROUND(AVG(t.score/t.total)*100,1) moyenne
    FROM tentatives t WHERE t.cree_le >= UTC_TIMESTAMP() - INTERVAL 30 DAY $w GROUP BY jour ORDER BY jour", $p)->fetchAll();
  repondre([
    'seuil' => $seuil,
    'activites' => nombres($activites, ['n', 'eleves', 'moyenne', 'reussites', 'echecs']),
    'matrice' => nombres($matrice, ['eleve_id', 'n', 'meilleur', 'dernier']),
    'recentes' => nombres($recentes, ['id', 'eleve_id', 'score', 'total', 'duree_s']),
    'jours' => nombres($jours, ['n', 'moyenne']),
  ]);

case 'questions':
  [$w, $p] = filtres();
  $act = txt($_GET['activite'] ?? '', 300);
  $rows = q("SELECT r.idx, MAX(r.enonce) enonce, MAX(r.notion) notion, COUNT(*) n, SUM(r.correct) ok
    FROM reponses r JOIN tentatives t ON t.id = r.tentative_id WHERE t.activite = ? $w GROUP BY r.idx ORDER BY r.idx", array_merge([$act], $p))->fetchAll();
  repondre(['questions' => nombres($rows, ['idx', 'n', 'ok'])]);

case 'soutien':
  /* Réussite de chaque élève par notion. Seul le dernier essai de chaque activité compte : un élève qui a compris
     depuis n'est plus signalé. « activites » : où cette notion est travaillée (pour proposer un devoir). */
  [$w, $p] = filtres();
  $dernier = "JOIN (SELECT MAX(t.id) id FROM tentatives t WHERE 1=1 $w GROUP BY t.eleve_id, t.activite) d ON d.id = t.id";
  $rows = q("SELECT t.matiere, r.notion, t.eleve_id, COUNT(*) n, SUM(r.correct) ok FROM reponses r JOIN tentatives t ON t.id = r.tentative_id $dernier
    WHERE r.notion <> '' GROUP BY t.matiere, r.notion, t.eleve_id", $p)->fetchAll();
  $acts = q("SELECT t.matiere, r.notion, t.activite, MAX(t.titre) titre, COUNT(DISTINCT r.idx) questions FROM reponses r JOIN tentatives t ON t.id = r.tentative_id $dernier
    WHERE r.notion <> '' GROUP BY t.matiere, r.notion, t.activite ORDER BY questions DESC", $p)->fetchAll();
  repondre(['seuil' => (int)reglage('seuil', '60'), 'notions' => nombres($rows, ['eleve_id', 'n', 'ok']), 'activites' => nombres($acts, ['questions'])]);

case 'eleve':
  $id = (int)($_GET['id'] ?? 0);
  $rows = q('SELECT id, activite, titre, matiere, score, total, duree_s, cree_le FROM tentatives WHERE eleve_id=? ORDER BY cree_le DESC LIMIT 300', [$id])->fetchAll();
  foreach ($rows as &$x) $x['cree_le'] = iso($x['cree_le']);
  $rates = q('SELECT t.titre, r.enonce, r.notion FROM reponses r JOIN tentatives t ON t.id=r.tentative_id WHERE t.eleve_id=? AND r.correct=0 ORDER BY t.cree_le DESC LIMIT 40', [$id])->fetchAll();
  repondre(['tentatives' => nombres($rows, ['id', 'score', 'total', 'duree_s']), 'rates' => $rates]);

case 'appli_lien':
  /* Lien de téléchargement d'une application enseignant. Les fichiers sont dans un brouillon de release GitHub
     (invisible sans droit d'écriture sur le dépôt). Le navigateur ne peut pas les télécharger lui-même
     (pas de CORS chez GitHub) : on demande à GitHub, avec le jeton de l'enseignante, l'adresse signée
     (valable quelques minutes) et on la renvoie. */
  $id = (int)($_GET['asset'] ?? 0);
  if ($id <= 0) erreur('Fichier inconnu.');
  $jeton = trim($_SERVER['HTTP_X_JETON'] ?? '');
  $url = 'https://api.github.com/repos/' . $CFG['github_repo'] . '/releases/assets/' . $id;
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $jeton, 'Accept: application/vnd.github+json', 'User-Agent: pratique-toi-api']]);
  $info = json_decode((string)curl_exec($ch), true); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($code !== 200 || !preg_match('/^Pratique-toi-Admin-/i', (string)($info['name'] ?? ''))) erreur('Fichier introuvable.', 404);
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_FOLLOWLOCATION => false, CURLOPT_NOBODY => true,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $jeton, 'Accept: application/octet-stream', 'User-Agent: pratique-toi-api']]);
  curl_exec($ch); $lien = (string)curl_getinfo($ch, CURLINFO_REDIRECT_URL); curl_close($ch);
  if (!preg_match('#^https://[a-z0-9.-]+\.githubusercontent\.com/#i', $lien)) erreur('GitHub n’a pas donné de lien de téléchargement.', 502);
  repondre(['url' => $lien, 'nom' => $info['name'], 'taille' => (int)($info['size'] ?? 0)]);

case 'export':
  [$w, $p] = filtres();
  $rows = q("SELECT t.cree_le, e.prenom, e.initiale, t.matiere, t.titre, t.score, t.total, ROUND(t.score/t.total*100) pct, t.duree_s, t.activite
    FROM tentatives t LEFT JOIN eleves e ON e.id=t.eleve_id WHERE 1=1 $w ORDER BY t.cree_le DESC", $p)->fetchAll();
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="resultats.csv"');
  $f = fopen('php://output', 'w');
  fwrite($f, "\xEF\xBB\xBF");
  fputcsv($f, ['Date (UTC)', 'Prénom', 'Initiale', 'Matière', 'Activité', 'Score', 'Total', '%', 'Durée (s)', 'Chemin'], ';');
  foreach ($rows as $r) fputcsv($f, array_values($r), ';');
  exit;
}

if (!$post) erreur('Action inconnue.', 404);

switch ($a) {
case 'eleves_ajouter':
  $noms = is_array($b['noms'] ?? null) ? array_slice($b['noms'], 0, 60) : [];
  $n = 0;
  foreach ($noms as $nom) {
    $nom = txt($nom, 70);
    if ($nom === '') continue;
    $ini = '';
    if (preg_match('/^(.+?)\s+(\p{Lu})\.?$/u', $nom, $m)) { $nom = $m[1]; $ini = $m[2] . '.'; }
    q('INSERT INTO eleves (prenom, initiale, niveau) VALUES (?, ?, ?)', [mb_substr($nom, 0, 60), $ini, $niveau]); $n++;
  }
  repondre(['ok' => true, 'ajoutes' => $n]);
case 'eleve_modifier':
  q('UPDATE eleves SET prenom=?, initiale=?, actif=? WHERE id=?', [txt($b['prenom'] ?? '', 60) ?: '?', txt($b['initiale'] ?? '', 4), empty($b['actif']) ? 0 : 1, (int)($b['id'] ?? 0)]);
  repondre(['ok' => true]);
case 'eleves_deplacer':
  /* Changer des élèves de classe (ex. : passage à l'année suivante). Leurs résultats les suivent. */
  $vers = (int)($b['vers'] ?? 0);
  if (!in_array($vers, NIVEAUX, true)) erreur('Niveau inconnu.');
  $ids = is_array($b['ids'] ?? null) ? array_slice(array_map('intval', $b['ids']), 0, 200) : [];
  $n = 0;
  foreach ($ids as $id) $n += q('UPDATE eleves SET niveau=? WHERE id=? AND niveau=?', [$vers, $id, $niveau])->rowCount();
  repondre(['ok' => true, 'deplaces' => $n]);
case 'eleve_supprimer':
  $id = (int)($b['id'] ?? 0);
  q('DELETE r FROM reponses r JOIN tentatives t ON t.id=r.tentative_id WHERE t.eleve_id=?', [$id]);
  q('DELETE FROM tentatives WHERE eleve_id=?', [$id]);
  q('DELETE FROM eleves WHERE id=?', [$id]);
  repondre(['ok' => true]);
case 'reglages':
  if (!empty($b['nouveau_code'])) regler(cle_code($niveau), code_au_hasard());
  elseif (isset($b['code_classe'])) {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$b['code_classe']));
    if (strlen($c) < 4 || strlen($c) > 12) erreur('Le code doit avoir de 4 à 12 lettres ou chiffres.');
    foreach (NIVEAUX as $x) if ($x !== $niveau && mb_strtoupper(code_niveau($x)) === $c) erreur('Ce code est déjà celui d’une autre classe. Choisissez-en un autre.');
    regler(cle_code($niveau), $c);
  }
  if (isset($b['seuil'])) regler('seuil', (string)max(10, min(100, (int)$b['seuil'])));
  repondre(['ok' => true, 'code_classe' => code_niveau($niveau), 'seuil' => (int)reglage('seuil', '60')]);
case 'devoir_ajouter':
  $act = txt($b['activite'] ?? '', 300);
  if ($act === '') erreur('Choisissez une activité.');
  q('INSERT INTO devoirs (activite, titre, matiere, consigne, echeance, niveau, eleves) VALUES (?,?,?,?,?,?,?)', [$act, txt($b['titre'] ?? '', 200) ?: $act, txt($b['matiere'] ?? '', 60), txt($b['consigne'] ?? '', 300), date_ok($b['echeance'] ?? ''), $niveau, eleves_cibles($b['eleves'] ?? null, $niveau)]);
  repondre(['ok' => true]);
case 'devoir_supprimer':
  q('DELETE FROM devoirs WHERE id=?', [(int)($b['id'] ?? 0)]); repondre(['ok' => true]);
case 'annonce_ajouter':
  $t = txt($b['texte'] ?? '', 500);
  if ($t === '') erreur('Le message est vide.');
  q('INSERT INTO annonces (texte, debut, fin, niveau) VALUES (?,?,?,?)', [$t, date_ok($b['debut'] ?? ''), date_ok($b['fin'] ?? ''), empty($b['toutes']) ? $niveau : 0]);
  repondre(['ok' => true]);
case 'annonce_supprimer':
  q('DELETE FROM annonces WHERE id=?', [(int)($b['id'] ?? 0)]); repondre(['ok' => true]);
case 'tentative_supprimer':
  $id = (int)($b['id'] ?? 0);
  q('DELETE FROM reponses WHERE tentative_id=?', [$id]); q('DELETE FROM tentatives WHERE id=?', [$id]);
  repondre(['ok' => true]);
case 'purger':
  if (($b['confirmer'] ?? '') !== 'EFFACER') erreur('Confirmation manquante.');
  /* Seulement cette classe : les autres niveaux gardent leurs résultats. */
  q('DELETE r FROM reponses r JOIN tentatives t ON t.id=r.tentative_id JOIN eleves e ON e.id=t.eleve_id WHERE e.niveau=?', [$niveau]);
  q('DELETE t FROM tentatives t JOIN eleves e ON e.id=t.eleve_id WHERE e.niveau=?', [$niveau]);
  if (!empty($b['eleves'])) q('DELETE FROM eleves WHERE niveau=?', [$niveau]);
  repondre(['ok' => true]);
}
erreur('Action inconnue.', 404);
