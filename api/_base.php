<?php
/* Outils communs de l'API Pratique-toi : configuration, base de données, CORS, JSON, authentification enseignante. */
declare(strict_types=1);
mb_internal_encoding('UTF-8');
date_default_timezone_set('UTC');

$CFG = require __DIR__ . '/config.php';

/* ---------- CORS et réponses JSON ---------- */
function cors(): void {
  global $CFG;
  $o = $_SERVER['HTTP_ORIGIN'] ?? '';
  if ($o !== '' && in_array($o, $CFG['origines'], true)) {
    header('Access-Control-Allow-Origin: ' . $o);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Jeton');
    header('Access-Control-Max-Age: 86400');
  }
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
}
function repondre($data, int $code = 200): void {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function erreur(string $msg, int $code = 400): void { repondre(['erreur' => $msg], $code); }

function corps(): array {
  $raw = file_get_contents('php://input') ?: '';
  if (strlen($raw) > 200000) erreur('Requête trop grande.', 413);
  $j = json_decode($raw, true);
  return is_array($j) ? $j : [];
}
function txt($v, int $max): string {
  $s = trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)($v ?? '')) ?? '');
  return mb_substr($s, 0, $max);
}

/* ---------- Base de données ---------- */
function db(): PDO {
  static $pdo = null;
  global $CFG;
  if ($pdo) return $pdo;
  try {
    $pdo = new PDO("mysql:host={$CFG['db_host']};dbname={$CFG['db_name']};charset=utf8mb4", $CFG['db_user'], $CFG['db_pass'], [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
  } catch (Throwable $e) {
    erreur('Base de données indisponible.', 503);
  }
  return $pdo;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function reglage(string $cle, string $defaut = ''): string {
  try { $v = q('SELECT valeur FROM reglages WHERE cle=?', [$cle])->fetchColumn(); } catch (Throwable $e) { return $defaut; }
  return $v === false ? $defaut : (string)$v;
}
function regler(string $cle, string $val): void {
  q('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON DUPLICATE KEY UPDATE valeur=VALUES(valeur)', [$cle, $val]);
}
function iso(?string $d): ?string { return $d ? str_replace(' ', 'T', $d) . 'Z' : null; }

/* ---------- Limite anti-abus (par IP, par minute) ---------- */
function limiter(string $quoi, int $max): void {
  $cle = hash('sha256', $quoi . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
  $m = intdiv(time(), 60);
  try {
    q('INSERT INTO limites (cle, minute, n) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE n=n+1', [$cle, $m]);
    $n = (int)q('SELECT n FROM limites WHERE cle=? AND minute=?', [$cle, $m])->fetchColumn();
    if (random_int(1, 50) === 1) q('DELETE FROM limites WHERE minute < ?', [$m - 5]);
  } catch (Throwable $e) { return; }
  if ($n > $max) erreur('Trop de demandes. Réessaie dans une minute.', 429);
}

/* ---------- Authentification enseignante : jeton GitHub avec droit d'écriture sur le dépôt ---------- */
function enseignant(): void {
  global $CFG;
  $jeton = trim($_SERVER['HTTP_X_JETON'] ?? '');
  if ($jeton === '' || strlen($jeton) > 300) erreur('Connexion requise.', 401);
  $h = hash('sha256', $jeton);
  try {
    if (q('SELECT 1 FROM jetons WHERE hash=? AND expire > UTC_TIMESTAMP()', [$h])->fetchColumn()) return;
  } catch (Throwable $e) { /* table absente avant l'installation */ }
  limiter('auth', 20);
  $ch = curl_init('https://api.github.com/repos/' . $CFG['github_repo']);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $jeton, 'Accept: application/vnd.github+json', 'User-Agent: pratique-toi-api'],
  ]);
  $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  $j = json_decode((string)$r, true);
  if ($code !== 200 || empty($j['permissions']['push'])) erreur('Jeton GitHub refusé ou sans droit d’écriture.', 401);
  try {
    q('INSERT INTO jetons (hash, expire) VALUES (?, UTC_TIMESTAMP() + INTERVAL 10 MINUTE) ON DUPLICATE KEY UPDATE expire=VALUES(expire)', [$h]);
    q('DELETE FROM jetons WHERE expire < UTC_TIMESTAMP()');
  } catch (Throwable $e) {}
}

function code_classe(): string { return reglage('code_classe'); }
function verifier_code(string $code): void {
  $ok = code_classe();
  if ($ok === '' || !hash_equals(mb_strtoupper($ok), mb_strtoupper(trim($code)))) erreur('Code de classe inconnu.', 403);
}

cors();
