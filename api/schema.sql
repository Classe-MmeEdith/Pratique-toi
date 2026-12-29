-- Base de données de Pratique-toi (o2switch, MySQL/MariaDB). Exécutée par installer.php ; sans danger si relancée.
-- niveau : 1 à 6 (4 = la classe d'origine ; 0 dans annonces = toutes les classes). devoirs.eleves : vide = toute la classe, sinon les id séparés par des virgules.
-- Bases créées avant les niveaux : voir migrer() dans _base.php.
CREATE TABLE IF NOT EXISTS reglages (
  cle VARCHAR(40) PRIMARY KEY,
  valeur VARCHAR(255) NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eleves (
  id INT AUTO_INCREMENT PRIMARY KEY,
  prenom VARCHAR(60) NOT NULL,
  initiale VARCHAR(4) NOT NULL DEFAULT '',
  actif TINYINT(1) NOT NULL DEFAULT 1,
  niveau TINYINT NOT NULL DEFAULT 4,
  cree_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tentatives (
  id INT AUTO_INCREMENT PRIMARY KEY,
  eleve_id INT NULL,
  activite VARCHAR(300) NOT NULL,
  titre VARCHAR(200) NOT NULL DEFAULT '',
  matiere VARCHAR(60) NOT NULL DEFAULT '',
  type VARCHAR(10) NOT NULL DEFAULT 'quiz',
  score DECIMAL(6,2) NOT NULL,
  total DECIMAL(6,2) NOT NULL,
  duree_s INT NOT NULL DEFAULT 0,
  cree_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (activite(120)), INDEX (eleve_id), INDEX (cree_le)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reponses (
  tentative_id INT NOT NULL,
  idx SMALLINT NOT NULL,
  notion VARCHAR(80) NOT NULL DEFAULT '',
  enonce VARCHAR(300) NOT NULL DEFAULT '',
  correct TINYINT(1) NOT NULL,
  PRIMARY KEY (tentative_id, idx)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devoirs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activite VARCHAR(300) NOT NULL,
  titre VARCHAR(200) NOT NULL,
  matiere VARCHAR(60) NOT NULL DEFAULT '',
  consigne VARCHAR(300) NOT NULL DEFAULT '',
  echeance DATE NOT NULL,
  niveau TINYINT NOT NULL DEFAULT 4,
  eleves VARCHAR(2000) NOT NULL DEFAULT '',
  cree_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS annonces (
  id INT AUTO_INCREMENT PRIMARY KEY,
  texte VARCHAR(500) NOT NULL,
  debut DATE NOT NULL,
  fin DATE NOT NULL,
  niveau TINYINT NOT NULL DEFAULT 4,
  cree_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jetons (
  hash CHAR(64) PRIMARY KEY,
  expire DATETIME NOT NULL
) DEFAULT CHARSET=ascii;

CREATE TABLE IF NOT EXISTS limites (
  cle CHAR(64) NOT NULL,
  minute INT NOT NULL,
  n INT NOT NULL DEFAULT 0,
  PRIMARY KEY (cle, minute)
) DEFAULT CHARSET=ascii;
