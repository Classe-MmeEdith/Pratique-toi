# Pratique-toi

Le site de révision de la classe : diaporamas, fiches, corrigés et quiz, rangés par matière.

## Comment ça marche

Chaque matière a sa **branche** dans ce dépôt :

| Matière | Branche |
| --- | --- |
| Français | `Français` |
| Math | `Math` |
| Études sociales | `Études-sociales` |
| Enseignement religieux | `Enseignement-religieux` |
| Anglais | `Anglais` |

Quand vous téléversez un fichier dans une de ces branches, l’action **« Site de la classe »** reconstruit le site en 1 à 2 minutes. Le fichier apparaît alors dans la bonne matière de la page d’accueil.

- **Fichiers affichés** : PDF (bouton *Voir* et *Télécharger*), quiz et pages HTML (bouton *Jouer* ou *Ouvrir*), **fiches interactives** `.fiche.json` (bouton *Faire la fiche*), images PNG, JPG, GIF, WEBP et SVG.
- **Dossiers** : chaque dossier d’une branche devient une sous-section. Par exemple, `Classes de mots/Quiz/quiz-lecon1-le-nom.html` s’affiche dans *Français › Classes de mots › Quiz*.
- **Nouveautés** : les fichiers ajoutés depuis moins de 7 jours portent l’étiquette *Nouveau*.
- Les autres fichiers (Word, texte, etc.) sont ignorés par le site.

## L’espace enseignant (`/admin/`)

Connexion avec un jeton GitHub (autorisations *Contents* et *Actions* en lecture et écriture sur ce dépôt). Onglets (le menu **Niveau**, en haut, choisit la classe affichée partout) :

- **Niveaux** : les classes de la 1re à la 6e année, avec leur code, leur affiche et la création des matières en un clic.
- **Soutien** : les notions difficiles, les élèves qui en ont besoin, et un devoir donné seulement à ces élèves.
- **Tableau de bord** : taux de réussite et d’échec de chaque quiz et fiche, score moyen, questions et notions les plus ratées, résultats de chaque élève (tableau de couleurs), activité des 30 derniers jours, export CSV, impression. Filtres par matière et par période.
- **Fichiers** : bouton **Téléverser ou créer des fichier(s)**, bouton **Téléverser un quiz** (un quiz en plusieurs fichiers : HTML, JS, CSS, images, sons… ; le suivi des résultats peut être ajouté automatiquement), recherche dans tous les dossiers, **dupliquer** un fichier ou le **déplacer** vers une autre matière ; ajouter, renommer, supprimer des fichiers et des dossiers ; **masquer** un fichier ou un dossier (il reste dans GitHub mais disparaît du site) ; **programmer** la date de publication d’un fichier ; modifier une fiche interactive ; donner un quiz ou une fiche en devoir.
- **Élèves** : liste de la classe (prénom + initiale), mot de passe de la classe, seuil de réussite, affiche à imprimer, remise à zéro de fin d’année.
- **Devoirs et annonces** : un devoir s’affiche dans « À faire » sur l’accueil jusqu’à sa date limite, avec le nombre d’élèves qui l’ont fait ; une annonce s’affiche entre deux dates.
- **Matières** : créer une matière (la branche est créée automatiquement), changer le nom, la couleur, l’icône, l’ordre, masquer ou retirer une matière.
- **Éditeur de fiches** : créer ou modifier une fiche interactive sans coder, avec un aperçu en direct.
- **Éditeur de fichiers** : créer ou modifier un fichier texte (HTML, CSS, JS, JSON, Markdown, SVG…) directement dans une matière, avec coloration syntaxique, numéros de ligne, aperçu des pages HTML et modèles prêts (quiz HTML relié au suivi des résultats, page, CSS, JS).

## Les fiches interactives

Une fiche est un fichier `Nom.fiche.json` dans la branche d’une matière (l’éditeur les crée pour vous). L’élève répond, clique sur **Vérifier mes réponses**, voit ses corrections et peut **refaire ses erreurs**. Ses réponses sont gardées sur l’appareil s’il revient plus tard. Types de questions : texte à trous, choix multiple, vrai ou faux, cliquer sur les mots, associer, remettre en ordre, disposition rectangulaire, réponse libre. Le format est décrit en tête de `commun/fiche.js`.

## Les niveaux (1re à 6e année)

Chaque niveau est une classe séparée : son code, ses élèves, ses matières, ses devoirs, ses annonces et ses résultats. **Le code écrit par l’élève choisit sa classe** ; l’élève ne voit que son niveau, et rien ne lui montre que d’autres niveaux existent. Une page d’un autre niveau est bloquée. Seule l’enseignante connectée voit la liste des niveaux.

- La **4e année** est la classe d’origine : elle garde son mot de passe, ses élèves et ses résultats.
- Une matière appartient à un niveau par le champ `niveau` de `matieres.json` (1 à 6 ; absent = 4). Hors de la 4e année, la branche et l’id commencent par le niveau : `3e-Français`, `3e-francais`.
- Pour ouvrir un niveau : onglet **Niveaux** › *Créer les matières*, puis **Élèves** pour la liste, puis donner le code aux élèves.
- Passage à l’année suivante : onglet **Élèves** › *Changer des élèves de niveau* ; leurs résultats les suivent.
- Comme pour le mot de passe (voir plus bas), c’est un accès par l’interface : les fichiers d’un site statique ne sont pas chiffrés.

## La lecture à voix haute

`commun/voix.js` est ajouté par l’assembleur au début de toutes les pages HTML des matières : les quiz qui utilisent `speechSynthesis` n’ont rien à changer. Sur Android, la WebView n’a pas de voix : l’application (1.2.0 et plus) utilise celle de la tablette (`VoixPlugin.java`). Si aucune voix française n’est installée, un message explique comment l’ajouter. Dans une fiche, le texte d’une partie (sa consigne) a son propre bouton **Écouter** ; les fiches de la matière Anglais sont lues en anglais, et les consignes bilingues séparées par « · » dans les deux langues. Pour forcer une langue : champ `"langue": "en-CA"` dans la fiche.

## « Mon coin » et « Ma révision » (élèves)

Sur l’accueil, l’élève voit ses progrès et sa **révision du jour** : les questions ratées dans les fiches interactives reviennent (jusqu’à 8 à la fois), de plus en plus espacées ; après trois réussites, la question est maîtrisée. Ces données restent sur l’appareil, séparées par élève. Les questions des quiz HTML n’y entrent pas (elles sont écrites dans la page du quiz).

## Le mot de passe, le profil et les résultats des élèves

À l'ouverture du site, l'élève doit écrire le **mot de passe de la classe** (le code affiché dans l'onglet *Élèves*). S'il coche **« Se souvenir sur cet appareil »**, le navigateur le garde et il n'aura plus à l'écrire ; sans la case, il est redemandé à la prochaine visite. La vérification se fait auprès du serveur de la classe.

Ensuite, l'élève **doit choisir son prénom** dans la liste de la classe : sans profil, pas d'accès aux fiches ni aux quiz. Le profil reste sur l'appareil ; le bouton **Changer** (en haut à droite) permet à un autre élève de prendre l'appareil. Les fiches déjà faites et les brouillons de fiches sont gardés **séparément pour chaque élève**. Si un élève est retiré de la liste, il doit rechoisir son prénom.

**Mode aperçu** : si vous êtes connectée à l'espace enseignant dans le même navigateur, un bouton **Enseignante (aperçu)** apparaît dans la liste des prénoms. Vous pouvez alors tout essayer sans envoyer de résultat.

Le score de chaque quiz et fiche est envoyé au serveur de la classe et apparaît dans le tableau de bord. Sans connexion, le résultat est gardé et renvoyé plus tard.

> Le site est statique (GitHub Pages) : ce mot de passe cache le site et empêche l'accès normal, mais il ne chiffre pas les fichiers. Une personne qui connaîtrait l'adresse directe d'un PDF pourrait encore l'ouvrir. Pour un vrai contrôle d'accès, il faudrait servir les fichiers par le serveur de la classe.

Le serveur de la classe est sur o2switch : `https://api.classemadameedith.net` (PHP + MySQL, base `rewo5703_pratique`). Son code est dans `api/`. Le fichier `api/config.php` (identifiants de la base) n’est **pas** dans GitHub : il existe seulement sur le serveur (modèle : `api/config.exemple.php`). Pour mettre l’API à jour, copiez les fichiers de `api/` dans le dossier `api.classemadameedith.net` du gestionnaire de fichiers cPanel ; ne copiez jamais `config.php` par-dessus celui du serveur ; les tables se mettent à jour toutes seules à la première visite (`migrer()` dans `_base.php`). **Mettez l’API à jour avant le site** : tant qu’elle est ancienne, l’espace enseignant cache les niveaux.

Les quiz téléversés peuvent contenir plusieurs fichiers (HTML, JS, CSS, JSON, images, sons, vidéos, polices) : ils sont tous publiés. Les fichiers **PHP** sont gardés dans GitHub mais **ne s'exécutent pas** sur le site (GitHub Pages est statique).

Pour envoyer leurs résultats, les quiz HTML incluent `<script src="/commun/suivi.js"></script>` et appellent `PratiqueSuivi.envoyer({...})` à la fin.

## Ajouter un document

1. Sur GitHub, choisissez la branche de la matière dans le menu des branches (en haut à gauche de la liste des fichiers).
2. Ouvrez le dossier voulu, puis **Add file › Upload files** et glissez vos fichiers.
3. Cliquez sur **Commit changes**. Le site se met à jour tout seul.

Pour créer un nouveau dossier : **Add file › Create new file**, tapez `Nom du dossier/lisez-moi.md`, puis enregistrez. Vous pouvez ensuite téléverser des fichiers dans ce dossier.

## Ajouter une matière

1. Créez la branche à partir de `main` (menu des branches › *View all branches* › *New branch*).
2. Dans `main`, ajoutez la matière dans `matieres.json` : `branche` (le nom exact de la branche), `id` (lettres sans accents, utilisé dans les adresses), `nom`, `couleur` et `icone` (`livre`, `math`, `globe`, `bougie`, `bulle`, `musique`, `art`, `science`, `sport` ou `coeur`).

Plus simple : onglet **Matières** de l’espace enseignant, qui fait les deux étapes.

Une nouvelle branche doit être créée à partir de `main` : elle reçoit ainsi l’action qui prévient le site d’un nouveau fichier.

## À ne pas faire

- **Ne fusionnez pas (merge) les branches de matières dans `main`.** GitHub propose parfois « Compare & pull request » après un téléversement : ignorez-le. Les fichiers doivent rester dans leur branche ; le site va les chercher tout seul.
- **Ne supprimez pas les branches de matières**, même si GitHub le propose après une fusion : la matière deviendrait vide sur le site. Seule une branche de travail ponctuelle (comme `site-par-matieres`) peut être supprimée après sa fusion.

## Réglage à faire une seule fois

Dans **Settings › Pages**, sous *Build and deployment*, choisissez **Source : GitHub Actions**.

Pour relancer le site à la main : onglet **Actions › Site de la classe › Run workflow** (branche `main`).

## Les fichiers du site (branche `main`)

- `index.html` : la page d’accueil avec les onglets des matières.
- `matieres.json` : la liste des matières, de leurs branches et de leurs couleurs.
- `.github/workflows/site.yml` : l’action qui reconstruit et publie le site.
- `.github/scripts/assembler.py` : le script qui va chercher les fichiers des branches et crée `contenu.json`, la liste lue par la page d’accueil et par les quiz. Il saute les fichiers masqués et ceux dont la date de publication n’est pas arrivée.
- `masques.json` : fichiers et dossiers masqués, publications programmées (géré par l’espace enseignant).
- `revision.html` : la révision du jour de l’élève (`commun/revision.js`).
- `fiche.html` et `commun/` : la page des fiches interactives, leur moteur, le mot de passe d’entrée (`commun/acces.js`) et le suivi des résultats.
- `admin/` : l’espace enseignant. `api/` : le serveur de la classe (o2switch).

Pour tester l’assembleur avec des branches locales : `PREFIXE_REF= python .github/scripts/assembler.py`, puis servir le dossier `_site`.

## Les applications (Android, Windows et iPad)

Le dossier `apps/` contient deux applications qui ouvrent le site en ligne (https://classemadameedith.net) dans leur propre fenêtre. Elles n’ont pas besoin d’être refaites quand un document est ajouté : seul un changement de l’application elle-même demande une nouvelle version. Le dossier `apps/` n’est pas publié sur le site.

- `apps/android/` : projet Android (Capacitor) avec deux variantes : **eleve** (le site) et **admin** (l’espace enseignant, `/admin/`). Construire : `cd apps/android && npm install && npx cap sync android && cd android && gradlew assembleRelease` → `app/build/outputs/apk/eleve/release/` et `app/build/outputs/apk/admin/release/`. La configuration de la variante admin est dans `android/app/src/admin/` (à modifier à la main : `cap sync` ne la touche pas).
- `apps/desktop/` : application Windows (Electron). Élève : `npm run dist` → `dist/Pratique-toi-Setup-<version>.exe`. Enseignant : `npm run dist:admin` → `dist-admin/Pratique-toi-Admin-Setup-<version>.exe` (réglages dans `electron-builder.admin.json`).

**Clé de signature Android** : l’APK est signé avec `pratique-toi.jks`, gardé **hors du dépôt** (avec son fichier `keystore.properties`, à copier dans `apps/android/android/` pour construire). Gardez-en une copie de sauvegarde : sans cette clé, on ne peut plus publier de mise à jour installable par-dessus l’application.

**Publier une version** : changez le numéro de version (`apps/desktop/package.json`, `apps/android/capacitor.config.json` → `appendUserAgent`, `apps/android/android/app/build.gradle` → `versionCode` + 1 et `versionName`), construisez, puis créez une *release* GitHub (`v1.0.1`, …) avec le `.apk` et le `.exe` en pièces jointes. La page d’accueil (`commun/application.js`) consulte la dernière release environ toutes les 6 minutes : les boutons de téléchargement apparaissent tout seuls, et les applications déjà installées affichent « Mise à jour disponible ».

**Mise à jour intégrée** : dans les applications, le bouton **Installer la mise à jour** ne passe plus par le navigateur. L’application Windows télécharge le nouvel installateur (progression dans la barre des tâches), propose « Installer maintenant », lance l’installateur puis se ferme. L’application Android télécharge le nouvel APK et ouvre l’installateur d’Android ; la première fois, Android demande d’autoriser « Installer des applis inconnues » pour Pratique-toi. Les réglages (dont « Se souvenir sur cet appareil ») sont gardés. L’application enseignant vérifie aussi toutes les ~6 minutes (avec le jeton, car ses versions sont des brouillons) et affiche un bandeau en haut de l’espace enseignant.

La page d’accueil relit aussi la liste des documents toutes les ~6 minutes : un nouveau document apparaît sans recharger la page.

### Les applications enseignant

Elles ouvrent l’espace enseignant et se téléchargent **seulement** depuis l’onglet **Applications** de `/admin/`. La connexion se fait comme sur le site (jeton GitHub) ; « Se souvenir sur cet appareil » est conservé lors des mises à jour tant que l’identifiant de l’application (`net.classemadameedith.pratiquetoi.admin`, nom « Pratique-toi Admin ») et la clé de signature Android ne changent pas.

**Publier une version enseignant** : changez la version (`apps/android/android/app/build.gradle` → variante `admin` : `versionCode` + 1 et `versionName` ; `apps/android/android/app/src/admin/assets/capacitor.config.json` → `appendUserAgent` ; `apps/desktop/electron-builder.admin.json` → `extraMetadata.version` et `pratique`), construisez, puis créez sur GitHub un **brouillon** de release (bouton *Save draft*, **jamais** *Publish*) nommé `Admin 1.0.1`, avec `Pratique-toi-Admin-<version>.apk` et `Pratique-toi-Admin-Setup-<version>.exe`. Un brouillon n’est visible qu’avec un droit d’écriture sur le dépôt : les élèves ne le voient pas. L’onglet *Applications* demande le lien de téléchargement au serveur de la classe (`admin.php?a=appli_lien`).

### Les applications iPad (et iPhone)

Sans rien installer, les élèves peuvent déjà ajouter le site à l’écran d’accueil depuis Safari (*Partager › Sur l’écran d’accueil*) : la page d’accueil et l’onglet *Applications* de `/admin/` l’expliquent sur iPad. Les vraies applications iOS servent seulement si une distribution par TestFlight ou par le gestionnaire d’iPad de l’école (MDM) est voulue.

`apps/ios/` contient les deux variantes Capacitor (`config/eleve.json`, `config/admin.json`, mêmes identifiants que sur Android). **Aucun Mac n’est nécessaire** : le projet Xcode n’est pas gardé dans le dépôt, il est refait à chaque fois par `apps/ios/preparer.sh` sur un Mac de GitHub (`.github/workflows/ios.yml`). Les icônes viennent de `apps/android/assets/` et `assets-admin/`.

- **Construction de contrôle** : automatique à chaque push qui touche `apps/ios/`. Elle vérifie que l’application compile, sans signature et sans rien envoyer à Apple.
- **Envoyer sur TestFlight** : onglet **Actions › Applications iOS › Run workflow**, choisir la variante et cocher *Envoyer sur TestFlight*.
- **Version** : `version` dans `apps/ios/package.json` (et `appendUserAgent` dans `config/*.json`). Le numéro de build est calculé tout seul.

**Réglage à faire une seule fois** (compte Apple Developer, 99 $ US/an) :

1. Sur https://appstoreconnect.apple.com › *Apps* › **+**, créer les deux applications avec les identifiants `net.classemadameedith.pratiquetoi` et `net.classemadameedith.pratiquetoi.admin` (s’ils ne sont pas proposés, les créer d’abord dans *Certificates, Identifiers & Profiles › Identifiers*).
2. *Users and Access › Integrations › App Store Connect API* : créer une clé avec l’accès **Admin** (nécessaire pour que GitHub crée lui-même le certificat de distribution). Télécharger le fichier `AuthKey_XXXX.p8` (téléchargeable une seule fois) et noter le *Key ID* et l’*Issuer ID*.
3. Le *Team ID* est sur https://developer.apple.com/account › *Membership details*.
4. Sur GitHub, *Settings › Secrets and variables › Actions › New repository secret* : `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID`, `APPSTORE_KEY_P8` (tout le contenu du fichier .p8, lignes BEGIN/END comprises) et `APPLE_TEAM_ID`.

L’application enseignante demande un jeton GitHub : la garder en TestFlight (testeurs internes) ou en distribution privée, jamais sur l’App Store public.
