<?php
/* Crée ou met à jour les tables (sans effacer les données). Réservé à l'enseignante (jeton GitHub). */
require __DIR__ . '/_base.php';
enseignant();
$sql = file_get_contents(__DIR__ . '/schema.sql');
foreach (array_filter(array_map('trim', explode(';', preg_replace('/^--.*$/m', '', $sql)))) as $stmt) db()->exec($stmt);
migrer();
if (reglage('seuil') === '') regler('seuil', '60');
repondre(['ok' => true, 'code_classe' => code_niveau(NIVEAU_DEFAUT)]);
