# Prise en main — Pratique-toi !

**Guide de l'enseignante**

> **Document réservé à l'enseignante.** Il n'est pas publié sur le site et n'apparaît pas dans la liste des élèves. Lors de son intégration, il devra rester masqué pour les élèves.
> Version 1.0 — 9 décembre 2026

---

## Comment utiliser ce guide

Ce guide est fait pour être lu une fois au complet, puis consulté au besoin.

- Vous cherchez **comment faire une chose précise** ? Allez directement à la section qui porte son nom.
- Vous êtes **perdue ou quelque chose ne fonctionne pas** ? Allez à la section [Dépannage express](#13-dépannage-express).
- Vous voulez **une feuille à imprimer** ? Allez à la [Fiche mémo](#15-fiche-mémo--à-imprimer).
- Vous ne comprenez pas un mot ? Allez au [Glossaire](#16-glossaire).

Les mots en **gras** sont les noms des boutons ou des onglets que vous verrez à l'écran.

---

## Table des matières

1. [En un coup d'œil](#1-en-un-coup-dœil)
2. [Se connecter à l'espace enseignant](#2-se-connecter-à-lespace-enseignant)
3. [Le tour des onglets](#3-le-tour-des-onglets)
4. [Le mot de passe de la classe](#4-le-mot-de-passe-de-la-classe)
5. [Les élèves](#5-les-élèves)
6. [Les fichiers](#6-les-fichiers)
7. [Les matières](#7-les-matières)
8. [Les fiches interactives](#8-les-fiches-interactives)
9. [L'éditeur de fichiers](#9-léditeur-de-fichiers)
10. [Les applications](#10-les-applications)
11. [Le tableau de bord](#11-le-tableau-de-bord)
12. [Les devoirs et les annonces](#12-les-devoirs-et-les-annonces)
13. [Dépannage express](#13-dépannage-express)
14. [Les règles d'or et les pièges à éviter](#14-les-règles-dor-et-les-pièges-à-éviter)
15. [Fiche mémo — à imprimer](#15-fiche-mémo--à-imprimer)
16. [Glossaire](#16-glossaire)
17. [Note pour plus tard — intégration de ce document](#17-note-pour-plus-tard--intégration-de-ce-document)

---

## 1. En un coup d'œil

### Les deux adresses

| Pour qui | Adresse | Ce qu'on y fait |
| --- | --- | --- |
| Les élèves | **https://classemadameedith.net** | Voir les documents, faire les fiches et les quiz |
| Vous | **https://classemadameedith.net/admin/** | Ajouter des fichiers, voir les résultats, gérer la classe |

> **Important :** l'adresse de l'espace enseignant se termine par **`/admin/`**. C'est un endroit séparé du site des élèves. On y entre avec un **jeton GitHub**, pas avec le mot de passe de la classe.

### Ce que fait le site

Le site range les documents par **matière** : français, math, études sociales, enseignement religieux, anglais. Dans chaque matière, il y a des dossiers, et dans les dossiers des fichiers :

- des **PDF** (bouton *Voir* ou *Télécharger*) ;
- des **quiz** et des **pages HTML** (bouton *Jouer* ou *Ouvrir*) ;
- des **fiches interactives** (bouton *Faire la fiche*) ;
- des **images** (PNG, JPG, GIF, WEBP, SVG).

Les élèves peuvent aussi voir les **devoirs** et les **annonces** que vous publiez.

### Les trois choses à retenir tout de suite

1. **Ne fusionnez jamais une branche de matière dans `main`.** Les fichiers doivent rester dans leur branche. GitHub propose parfois « Compare & pull request » : ignorez-le.
2. **Ne supprimez pas les branches de matières**, même si GitHub le propose. Une matière deviendrait vide sur le site.
3. **Avant la fin de l'année, exportez les résultats en CSV.** Ensuite seulement, utilisez **Fin d'année**.

---

## 2. Se connecter à l'espace enseignant

### 2.1 Ouvrir la page

1. Allez à **https://classemadameedith.net/admin/**.
2. La page **Connexion** s'affiche et demande un **jeton GitHub**.

### 2.2 Créer le jeton GitHub (une seule fois)

Le jeton est comme un mot de passe qui autorise votre navigateur à modifier le dépôt du site. Il se crée sur GitHub.

1. Connectez-vous à GitHub avec le compte qui a le droit d'écrire dans le dépôt **Pratique-toi** (le compte de la classe).
2. Ouvrez **https://github.com/settings/personal-access-tokens/new**.
3. Donnez un nom au jeton, par exemple **Pratique-toi — enseignante**.
4. Choisissez une **date d'expiration** (par exemple un an). Notez-la quelque part : à la date prévue, il faudra créer un nouveau jeton.
5. Dans **Repository access**, choisissez **Only select repositories**, puis **Pratique-toi** seulement.
6. Dans **Permissions**, réglez :
   - **Contents** : *Read and write* ;
   - **Actions** : *Read and write*.
7. Cliquez sur **Generate token**.
8. Copiez le jeton qui commence par **`github_pat_`**. GitHub ne le montrera plus après avoir quitté la page.

> **Le jeton est un secret.** Ne le donnez pas à un élève, ne le mettez pas dans un document partagé, ne le collez pas dans un courriel. Si vous pensez qu'il a été vu, révoquez-le sur GitHub et créez-en un autre.

### 2.3 Se connecter

1. Collez le jeton dans le champ **`github_pat_…`**.
2. Cochez **Se souvenir sur cet appareil** si c'est votre ordinateur personnel. Sans la case, le jeton est oublié dès que vous fermez l'onglet.
3. Cliquez sur **Se connecter**.

Si tout va bien, vous arrivez sur le **Tableau de bord** et les onglets apparaissent en haut.

### 2.4 Se déconnecter

En haut à droite, cliquez sur **Se déconnecter**. Le jeton est effacé de ce navigateur.

> Si vous utilisez un ordinateur partagé avec les élèves, **déconnectez-vous toujours** avant de le laisser. Sinon, un élève pourrait ouvrir `/admin/` et modifier le site.

### 2.5 Les messages de connexion

| Message | Ce qu'il veut dire | Quoi faire |
| --- | --- | --- |
| *GitHub refuse ce jeton* | Le jeton est faux, expiré ou révoqué. | Créez un nouveau jeton et collez-le. |
| *Ce jeton ne permet pas d'écrire dans le dépôt* | Il manque l'autorisation **Contents** en écriture, ou le jeton ne vise pas le bon dépôt. | Recréez le jeton avec **Contents : Read and write** et **Pratique-toi** seulement. |
| *Votre jeton a expiré* | GitHub a désactivé le jeton. | Créez-en un nouveau. |
| *Le serveur de la classe refuse votre jeton* | Le serveur de l'API n'accepte pas le jeton. | Reconnectez-vous. Si le message revient, créez un nouveau jeton. |
| *Le serveur de la classe ne répond pas* | L'API sur o2switch est arrêtée ou le certificat HTTPS est en préparation. | Attendez quelques minutes et réessayez. |

---

## 3. Le tour des onglets

Une fois connectée, les onglets suivants apparaissent en haut. L'ordre peut varier légèrement selon les versions, mais les noms restent les mêmes.

| Onglet | À quoi il sert |
| --- | --- |
| **Tableau de bord** | Voir les résultats de la classe, les scores, les questions ratées, exporter en CSV. |
| **Niveaux** | Gérer les classes de la 1re à la 6e année et leurs codes. |
| **Soutien** | Trouver les notions difficiles et donner un devoir aux élèves qui en ont besoin. |
| **Fichiers** | Ajouter, ouvrir, renommer, masquer, programmer, déplacer ou supprimer des fichiers dans une matière. |
| **Élèves** | Gérer la liste des élèves, le mot de passe de la classe, le seuil de réussite, la fin d'année. |
| **Devoirs et annonces** | Donner un devoir et publier un message sur la page d'accueil. |
| **Matières** | Créer une matière, changer son nom, sa couleur, son icône, son ordre ; la masquer ou la retirer. |
| **Éditeur de fiches** | Créer ou modifier une fiche interactive sans coder, avec un aperçu en direct. |
| **Éditeur de fichiers** | Modifier directement le texte d'un fichier HTML, CSS, JS, JSON, Markdown, SVG ou PHP. |
| **Applications** | Télécharger l'application enseignant pour Android ou Windows. |

Les onglets **Tableau de bord**, **Élèves**, **Devoirs et annonces** et **Applications** ont besoin du **serveur de la classe** (`api.classemadameedith.net`). Si le serveur ne répond pas, ces onglets affichent un message, mais **Fichiers**, **Matières**, **Éditeur de fiches** et **Éditeur de fichiers** continuent de fonctionner, car ils passent directement par GitHub.

---

## 4. Le mot de passe de la classe

### 4.1 À quoi il sert

À l'ouverture du site, l'élève doit écrire le **mot de passe de la classe**. C'est un code court, par exemple `RENARD24`. Il sert à deux choses :

- empêcher l'accès normal au site ;
- relier les résultats de l'élève à son prénom.

Ensuite, l'élève **choisit son prénom** dans la liste de la classe. Sans ce profil, il ne peut pas faire les fiches.

### 4.2 Où le trouver

Ouvrez l'onglet **Élèves**. Le code est affiché en gros dans le panneau **Mot de passe de la classe**.

### 4.3 Le changer

Trois boutons sont disponibles :

| Bouton | Ce qu'il fait |
| --- | --- |
| **Nouveau mot de passe au hasard** | Crée un code au hasard. L'ancien code ne fonctionne plus. |
| **Choisir mon mot de passe** | Vous écrit le code de votre choix. Il doit contenir **4 à 12 lettres ou chiffres**. |
| **Imprimer l'affiche pour la classe** | Ouvre une affiche avec le code, à imprimer et à coller près des ordinateurs. |

> **Si vous changez le code**, les élèves qui avaient coché « Se souvenir sur cet appareil » devront écrire le nouveau code à leur prochaine visite. C'est normal.

### 4.4 Le montrer aux élèves

- Écrivez-le au tableau.
- Ou imprimez l'affiche : bouton **Imprimer l'affiche pour la classe**.
- Ou montrez-le à l'écran pendant que les élèves entrent.

### 4.5 « Se souvenir sur cet appareil »

Sur la page d'entrée, l'élève peut cocher cette case :

- **case cochée** : le navigateur garde le code, et l'élève n'aura plus à l'écrire sur cet appareil ;
- **case décochée** : le code est gardé seulement pour l'onglet en cours.

Sur un appareil partagé, il vaut mieux **ne pas cocher** la case, ou utiliser le bouton **Changer** pour passer à un autre élève.

### 4.6 Ce que le mot de passe ne fait pas

Le site est **statique** : il est fait de fichiers publiés par GitHub Pages. Le mot de passe **cache** le site et empêche l'accès normal, mais il **ne chiffre pas** les fichiers. Une personne qui connaîtrait l'adresse directe d'un PDF pourrait encore l'ouvrir.

> **Conséquence :** ne mettez pas sur le site de documents confidentiels (notes personnelles, informations médicales, coordonnées de familles). Le site est fait pour des documents de classe.

### 4.7 Si un élève ne peut pas entrer

1. Vérifiez que le code est le bon (onglet **Élèves**).
2. Vérifiez que le serveur de la classe répond : ouvrez le **Tableau de bord**. S'il affiche une erreur, attendez et réessayez.
3. Demandez à l'élève de recharger la page avec **Ctrl+F5**.
4. Si le problème touche toute la classe, attendez une minute : le serveur limite le nombre de vérifications par minute pour éviter les abus.

---

## 5. Les élèves

Ouvrez l'onglet **Élèves**. Vous y trouvez quatre panneaux.

### 5.1 Ajouter des élèves

1. Dans **Ajouter des élèves**, écrivez **un prénom par ligne**.
2. Si deux élèves ont le même prénom, ajoutez l'initiale du nom : `Léa M.` et `Léa T.`.
3. Cliquez sur **Ajouter**.

> N'écrivez **pas** le nom de famille complet. Le prénom et l'initiale suffisent, et c'est plus prudent pour la vie privée.

### 5.2 La liste de la classe

Chaque ligne montre un élève et trois boutons :

| Bouton | Ce qu'il fait |
| --- | --- |
| **Renommer** | Change le prénom ou l'initiale. |
| **Désactiver** / **Réactiver** | Cache l'élève de la liste sans effacer ses résultats. |
| **Supprimer** | Efface l'élève **et tous ses résultats**. |

> **Désactiver** est souvent le meilleur choix pour un élève qui quitte temporairement la classe. **Supprimer** est définitif.

### 5.3 Le seuil de réussite

Dans **Seuil de réussite**, choisissez un pourcentage (entre 10 et 100, par pas de 5), puis cliquez sur **Enregistrer**.

Un quiz ou une fiche est considéré comme **réussi** si le score atteint ce pourcentage. Ce seuil sert au tableau de bord et aux couleurs vert/rouge.

### 5.4 La fin d'année

Le panneau **Fin d'année** efface tous les résultats.

1. **Exportez d'abord le CSV** depuis le tableau de bord.
2. Cochez **Effacer aussi la liste des élèves** si vous voulez repartir avec une liste vide.
3. Cliquez sur **Tout effacer…**.
4. Écrivez **`EFFACER`** en majuscules pour confirmer.

> Cette action est **irréversible**. Une fois les résultats effacés, on ne peut pas les récupérer depuis le site.

### 5.5 Le profil de l'élève

Après le mot de passe, l'élève choisit son prénom. Ce profil reste sur l'appareil. Le bouton **Changer**, en haut à droite, permet à un autre élève de prendre l'appareil.

Les fiches déjà faites et les brouillons sont gardés **séparément pour chaque élève**. Si un élève est retiré de la liste, il devra choisir un autre prénom ou être rajouté.

### 5.6 Le mode aperçu

Si vous êtes connectée à `/admin/` dans le même navigateur, un profil **Enseignante (aperçu)** apparaît dans la liste des prénoms. Il permet de tout essayer **sans envoyer de résultat**.

C'est très utile pour vérifier une fiche ou un quiz avant de le donner à la classe.

### 5.7 Les niveaux (1re à 6e année)

Le menu **Niveau**, en haut de l'espace enseignant, choisit la classe affichée dans tous les onglets.

Pour ouvrir une nouvelle classe :

1. Onglet **Niveaux** : cliquez sur **Créer les matières** du niveau voulu.
2. Cliquez sur **Gérer ce niveau**, puis ajoutez les prénoms dans l'onglet **Élèves**.
3. Donnez aux élèves le **code de leur niveau** (bouton **Affiche** pour l'imprimer).

Le code ouvre seulement la classe de l'élève : il ne voit pas les autres niveaux. La 4e année garde son code actuel.

En fin d'année, **Élèves** › **Changer des élèves de niveau…** les fait passer dans la classe suivante avec leurs résultats.

### 5.8 Le soutien

L'onglet **Soutien** montre les notions difficiles et les élèves sous le seuil de réussite.

1. Cliquez sur **Donner un devoir à ce groupe**.
2. Vérifiez les élèves cochés et choisissez l'activité.
3. Seuls ces élèves verront le devoir. S'ils ont déjà fait l'activité, ils devront la refaire.

---

## 6. Les fichiers

C'est l'onglet que vous utiliserez le plus souvent. Il permet de tout faire sans passer par GitHub.

### 6.1 Choisir une matière et un dossier

En haut de l'onglet **Fichiers**, des boutons colorés représentent les matières. Cliquez sur une matière pour l'ouvrir.

Le **fil d'Ariane** montre où vous êtes, par exemple :

`Français › Classes de mots › Quiz`

Cliquez sur un dossier pour y entrer. Cliquez sur un nom dans le fil pour remonter.

La **recherche** cherche dans **tous les dossiers** de la matière, pas seulement dans le dossier ouvert.

### 6.2 Ajouter des fichiers

Trois façons :

1. **Glisser-déposer** des fichiers sur la zone *Glissez des fichiers ici ou cliquez pour les choisir*.
2. Cliquer sur **Téléverser ou créer des fichier(s)** :
   - **Téléverser** : choisir un ou plusieurs fichiers (40 Mo maximum chacun) ;
   - **Créer un fichier** : donner un nom, choisir un type, puis l'éditeur s'ouvre.
3. Cliquer sur **Téléverser un quiz** pour un quiz fait de plusieurs fichiers.

Si un fichier du même nom existe déjà, le site demande confirmation avant de le remplacer.

> **Noms de fichiers :** évitez les caractères `\ / : * ? " < > |`. Les accents et les espaces sont acceptés, mais les noms simples sont plus faciles à retrouver.

### 6.3 Téléverser un quiz complet

Le bouton **Téléverser un quiz** sert quand un quiz est fait de plusieurs fichiers : une page HTML, des scripts, des styles, des images, des sons, etc.

1. Choisissez la **matière** et le **dossier** (par exemple `Quiz`).
2. Choisissez **des fichiers** ou **un dossier entier**.
3. Le site vérifie qu'il y a au moins une page `.html` et que les fichiers ne dépassent pas 40 Mo.
4. Laissez coché **Ajouter le suivi des résultats** si le quiz doit envoyer les scores à l'enseignante.
5. Cliquez sur **Téléverser**.

Les sous-dossiers sont conservés. Les fichiers `.php` sont acceptés mais **ne s'exécutent pas** sur le site : GitHub Pages est statique.

### 6.4 Les actions sur un fichier

Selon le type de fichier, vous verrez certains de ces boutons :

| Bouton | Ce qu'il fait |
| --- | --- |
| **Ouvrir** | Ouvre le fichier dans un nouvel onglet, comme un élève le verrait. |
| **Modifier** | Ouvre la fiche interactive ou l'éditeur de texte. |
| **Donner en devoir** | Ouvre l'onglet **Devoirs et annonces** avec ce fichier déjà choisi. |
| **Masquer** / **Afficher** | Cache le fichier aux élèves, ou le remet visible. |
| **Programmer** / **Changer la date** | Fait apparaître le fichier à une date choisie. |
| **Renommer** | Change le nom, et même le dossier si vous écrivez un chemin. |
| **Dupliquer** | Crée une copie (par défaut dans le même dossier). |
| **Déplacer** | Envoie le fichier dans une autre matière, puis le retire de la matière actuelle. |
| **Supprimer** | Efface le fichier. |

Les dossiers ont aussi **Afficher/Masquer** et **Supprimer**. Supprimer un dossier supprime **tous les fichiers qu'il contient**.

### 6.5 Masquer un fichier

Le bouton **Masquer** est très utile pour préparer une évaluation :

- le fichier **reste dans GitHub** ;
- il **disparaît du site** après la prochaine mise à jour (1 à 2 minutes) ;
- vous pouvez le **Afficher** plus tard.

Pour un dossier entier, cliquez sur **Masquer** à côté du dossier.

### 6.6 Programmer un fichier

Le bouton **Programmer** demande une date au format **AAAA-MM-JJ**, par exemple `2026-12-15`.

- Le fichier apparaît **le matin de cette date**.
- Laissez le champ vide pour publier **tout de suite**.
- Vous pouvez changer la date plus tard avec **Changer la date**.

C'est pratique pour préparer la matière de la semaine sans qu'elle soit visible d'avance.

### 6.7 Renommer, dupliquer, déplacer

- **Renommer** : vous pouvez écrire un simple nom ou un chemin complet, par exemple `Évaluations/Quiz 3.html`. Le site refuse un nom invalide ou déjà utilisé.
- **Dupliquer** : crée une copie. Parfait pour faire une variante d'un quiz.
- **Déplacer** : choisit une autre matière et un dossier. Le fichier est **copié** dans l'autre matière, puis **retiré** de la matière actuelle. Les masques et les dates de publication suivent le fichier.

### 6.8 Supprimer

Le bouton **Supprimer** demande toujours une confirmation.

> **En cas d'erreur :** ne paniquez pas. GitHub garde l'historique des modifications. Demandez de l'aide pour récupérer le fichier plutôt que de tout refaire.

### 6.9 Les types de fichiers

| Type | Ce que le site en fait |
| --- | --- |
| PDF | Bouton *Voir* et *Télécharger*. |
| HTML | Bouton *Jouer* ou *Ouvrir*. |
| `.fiche.json` | Bouton *Faire la fiche*. |
| PNG, JPG, GIF, WEBP, SVG | Image affichée. |
| JS, CSS, JSON, sons, vidéos, polices | **Ressources** copiées pour les quiz, mais pas listées pour les élèves. |
| MD, TXT, PHP, Word, etc. | Gardés dans GitHub, mais **ignorés par le site**. |

Le badge **Ressource** indique un fichier copié pour faire fonctionner un quiz. Le badge **PHP · non exécuté** indique un fichier PHP conservé mais inutilisable sur le site.

### 6.10 Après un ajout ou une modification

Chaque enregistrement crée une **modification** (un *commit*) dans la branche de la matière. Ensuite, l'action **« Site de la classe »** reconstruit le site.

- Délai habituel : **1 à 2 minutes**.
- Une pastille en haut de l'espace enseignant indique l'état :
  - **Mise à jour du site en cours…**
  - **Le site est à jour**
  - **La mise à jour du site a échoué**

Si la pastille n'apparaît pas tout de suite, attendez quelques secondes : elle interroge GitHub.

> GitHub Pages garde parfois les fichiers en cache pendant **une dizaine de minutes**. Si le site affiche encore l'ancienne version, faites **Ctrl+F5** pour forcer le rechargement.

---

## 7. Les matières

Ouvrez l'onglet **Matières**.

### 7.1 Créer une matière

1. Dans **Nouvelle matière**, écrivez le **nom affiché** (par exemple `Sciences`).
2. Choisissez une **icône** et une **couleur**.
3. Cliquez sur **Créer la matière**.

Le site crée en même temps une **branche** du même nom dans le dépôt GitHub, à partir de `main`. Les fichiers de la matière seront rangés dans cette branche.

> Une nouvelle branche doit toujours être créée à partir de `main`. C'est ce que fait le bouton. Si vous créez une branche à la main sur GitHub, partez toujours de `main`.

### 7.2 Modifier une matière

Le bouton **Modifier** permet de changer :

- le **nom affiché** ;
- l'**icône** ;
- la **couleur**.

La **branche** et l'**adresse** de la matière ne changent pas, pour ne pas casser les liens ni les résultats des élèves.

### 7.3 Changer l'ordre

Les flèches **▲** et **▼** déplacent la matière dans la liste. L'ordre est celui que les élèves voient sur la page d'accueil.

### 7.4 Masquer ou retirer une matière

| Bouton | Effet |
| --- | --- |
| **Masquer** | La matière disparaît du site, mais **rien n'est effacé**. Vous pouvez la **Afficher** plus tard. |
| **Retirer** | La matière est enlevée de la liste. Sa **branche** et ses **fichiers restent dans GitHub**. |

> **Ne supprimez pas la branche** d'une matière retirée. Si vous la retirez par erreur, vous pourrez la remettre, mais seulement si la branche existe encore.

### 7.5 « Branche absente »

Si le badge **branche absente** apparaît, cela veut dire que la branche n'existe plus dans GitHub. Le bouton **Créer la branche** la recrée à partir de `main`.

### 7.6 La règle à ne jamais oublier

**Ne fusionnez pas les branches de matières dans `main`.** GitHub propose parfois un bouton **Compare & pull request** après un téléversement. Ignorez-le. Les fichiers doivent rester dans leur branche ; le site va les chercher tout seul.

---

## 8. Les fiches interactives

Une fiche interactive est un fichier qui se termine par **`.fiche.json`**. L'élève répond aux questions, clique sur **Vérifier mes réponses**, voit ses corrections et peut **refaire ses erreurs**. Ses réponses sont gardées sur l'appareil s'il revient plus tard.

Vous n'avez pas besoin de coder : l'onglet **Éditeur de fiches** fait tout.

### 8.1 Créer une fiche

1. Ouvrez **Éditeur de fiches**.
2. Choisissez la **matière** et le **dossier**.
3. Donnez un **nom de fichier** (par exemple `Fiche 7 - Révision`).
4. Écrivez le **titre** et la **consigne générale**.
5. Ajoutez des **parties**, puis des **questions**.
6. Regardez l'**aperçu** à droite : c'est ce que l'élève verra.
7. Quand tout est prêt, cliquez sur **Enregistrer et publier**.

La fiche apparaît sur le site **1 à 2 minutes** après l'enregistrement.

> Pour cacher une fiche le temps de la préparer, enregistrez-la, puis cliquez sur **Masquer** dans l'onglet **Fichiers**.

### 8.2 Les huit types de questions

| Type | Comment l'écrire | Exemple |
| --- | --- | --- |
| **Texte à trous** | La réponse entre doubles crochets. Une ligne par ligne de la fiche. | `3 × 4 = [[12]]` |
| **Choix multiple** | Un choix par ligne. Une `*` devant la ou les bonnes réponses. | `*4`<br>`5`<br>`6` |
| **Vrai ou faux** | L'élève clique sur *Vrai* ou *Faux*. Pas de syntaxe spéciale. | `Le soleil est une étoile.` |
| **Cliquer sur les mots** | Entourez d'étoiles les mots à cliquer. | `Le *gardien* plonge.` |
| **Associer** | Une paire par ligne : `gauche = droite`. | `chat = félin`<br>`chien = canidé` |
| **Remettre en ordre** | Un élément par ligne, dans le **bon** ordre. Ils seront mélangés pour l'élève. | `1`<br>`2`<br>`3` |
| **Disposition rectangulaire** | L'élève construit la disposition en cliquant sur une grille. | (interface de grille) |
| **Réponse libre** | L'élève écrit sa réponse. L'exemple est montré après la vérification. **Non notée.** | `Explique la différence entre...` |

Pour le **texte à trous**, plusieurs réponses peuvent être acceptées :

`[[4 × 3|3 × 4]]`

L'élève peut écrire l'une ou l'autre forme.

### 8.3 Modifier une fiche

1. Dans **Éditeur de fiches**, choisissez la fiche dans **Ouvrir une fiche existante**.
2. Faites vos changements.
3. Cliquez sur **Enregistrer et publier**.

Vous pouvez aussi ouvrir une fiche depuis l'onglet **Fichiers** avec le bouton **Modifier**.

### 8.4 Les boutons utiles

| Bouton | Ce qu'il fait |
| --- | --- |
| **Dupliquer (copie)** | Crée une copie de la fiche dans l'éditeur. Vous pouvez la renommer avant de l'enregistrer. |
| **+ Ajouter une partie** | Ajoute une section (par exemple *Partie 1 — Les fractions*). |
| **+ Ajouter une question** | Ajoute une question dans la partie. |
| **▲ / ▼** | Monte ou descend une question. |
| **Copier** | Copie une question juste en dessous. |
| **Supprimer** | Efface une question ou une partie. |
| **Télécharger le fichier** | Télécharge le `.fiche.json` sur votre ordinateur, sans publier. |
| **Enregistrer et publier** | Envoie la fiche sur le site. |

### 8.5 Les erreurs à corriger

Avant d'enregistrer, l'éditeur vérifie la fiche. Si quelque chose manque, un message rouge apparaît, par exemple :

- *Question 2 : chaque ligne doit contenir « = ».*
- *Question 3 : au moins 2 éléments.*
- *La fiche ne contient aucune question.*

Corrigez ce qui est indiqué, puis réessayez. L'aperçu se met à jour pendant que vous écrivez.

### 8.6 Ce que vit l'élève

1. Il entre le **mot de passe de la classe**.
2. Il choisit son **prénom**.
3. Il clique sur **Faire la fiche**.
4. Il répond aux questions.
5. Il clique sur **Vérifier mes réponses**.
6. Il voit ses corrections et peut **refaire ses erreurs**.
7. Son score est envoyé au serveur de la classe et apparaît dans votre **Tableau de bord**.

### 8.7 Le suivi des résultats

Les fiches et les quiz envoient les résultats seulement si l'élève a choisi son prénom. Sans profil, pas d'envoi.

Si l'appareil est hors ligne, le résultat est gardé et renvoyé plus tard.

---

## 9. L'éditeur de fichiers

L'onglet **Éditeur de fichiers** sert à modifier le texte d'un fichier sans passer par GitHub. Il ouvre les fichiers HTML, CSS, JS, JSON, Markdown, TXT, SVG et PHP.

### 9.1 Ouvrir un fichier

Deux façons :

- dans l'onglet **Fichiers**, cliquez sur **Modifier** à côté d'un fichier texte ;
- dans **Éditeur de fichiers**, créez un nouveau fichier.

### 9.2 Ce que vous voyez

- les **numéros de ligne** à gauche ;
- le texte **coloré** selon le langage (balises, attributs, chaînes, commentaires, mots-clés) ;
- un bouton pour changer le **type** du fichier ;
- un bouton **Enregistrer** ;
- pour les pages HTML et SVG, un **aperçu** à droite.

### 9.3 Les raccourcis

| Touche | Effet |
| --- | --- |
| **Tab** | Indente la ligne ou la sélection. |
| **Maj+Tab** | Retire l'indentation. |
| **Entrée** | Garde l'indentation de la ligne précédente. |
| **Ctrl+S** | Enregistre. |
| **Ctrl+Z** | Annule la dernière modification. |

### 9.4 L'aperçu

Pour une page **HTML** ou **SVG**, l'aperçu montre le rendu. Il se met à jour peu après que vous arrêtez d'écrire.

> L'aperçu est isolé du reste du site : le code ne peut pas modifier votre espace enseignant.

### 9.5 Les modèles

Quand vous créez un fichier, l'éditeur propose des modèles prêts à l'emploi :

- **Quiz HTML** (choix multiple et vrai ou faux) ;
- **Page HTML** ;
- **Feuille de style CSS** ;
- **Script JavaScript**.

Le modèle de quiz est déjà relié au suivi des résultats. C'est le plus simple pour créer un quiz rapidement.

### 9.6 Enregistrer

Cliquez sur **Enregistrer** ou faites **Ctrl+S**.

Le fichier est envoyé dans la branche de la matière, puis le site se met à jour en **1 à 2 minutes**.

### 9.7 Ce qu'il ne faut pas faire

- Ne changez pas le **nom** du fichier dans l'éditeur : utilisez **Renommer** dans l'onglet **Fichiers**.
- Ne supprimez pas les lignes `<script src="/commun/suivi.js"></script>` d'un quiz : c'est ce qui envoie les résultats.
- Ne mettez pas de **PHP** en pensant qu'il va s'exécuter : GitHub Pages ne fait pas tourner PHP.

---

## 10. Les applications

L'onglet **Applications** permet de télécharger l'application **enseignant** pour Android ou Windows.

### 10.1 À quoi ça sert

L'application ouvre l'espace enseignant dans sa propre fenêtre, sans passer par le navigateur. Elle est pratique sur un téléphone ou un ordinateur personnel.

### 10.2 Télécharger

1. Ouvrez **Applications**.
2. Cliquez sur le bouton **Android** (`.apk`) ou **Windows** (`.exe`).
3. Le téléchargement commence.

### 10.3 Installer

- **Android** : autorisez l'installation depuis cette source si le téléphone le demande.
- **Windows** : si SmartScreen s'affiche, choisissez **Informations complémentaires › Exécuter quand même**.

### 10.4 Se connecter

Dans l'application, connectez-vous avec votre **jeton GitHub**, comme dans le navigateur. Cochez **Se souvenir sur cet appareil** pour rester connectée.

### 10.5 Les mises à jour

L'application vérifie les nouvelles versions environ toutes les 6 minutes. Si une mise à jour existe :

- un bandeau **Installer la mise à jour** apparaît ;
- l'onglet **Applications** affiche **mise à jour** ;
- vous pouvez installer la nouvelle version par-dessus l'ancienne.

Vos réglages et votre jeton sont conservés lors des mises à jour.

> Les fichiers de l'application enseignant ne sont **pas** sur le site des élèves. Ils sont dans un **brouillon** de release GitHub, visible seulement avec un droit d'écriture sur le dépôt.

---

## 11. Le tableau de bord

L'onglet **Tableau de bord** montre ce que la classe a fait.

### 11.1 Les filtres

- **Matière** : toutes les matières, ou une seule.
- **Période** : 7 derniers jours, 30 derniers jours, 4 derniers mois, ou depuis le début.

### 11.2 Les indicateurs

| Indicateur | Ce qu'il veut dire |
| --- | --- |
| **Quiz et fiches faits** | Nombre total de tentatives. |
| **Élèves actifs** | Élèves qui ont au moins un résultat dans la période. |
| **Score moyen** | Moyenne de tous les scores. |
| **Taux de réussite** | Pourcentage de tentatives au-dessus du seuil. |
| **Taux d'échec** | Pourcentage de tentatives sous le seuil. |

Le seuil est celui de l'onglet **Élèves**.

### 11.3 Le graphique par activité

Le tableau **Réussite et échec par activité** montre, pour chaque quiz ou fiche :

- le nombre de tentatives ;
- le nombre d'élèves ;
- la moyenne ;
- une barre verte (réussite) et rouge (échec).

Cliquez sur **Questions** pour voir :

- la réussite **par notion** ;
- la réussite **par question**, de la plus ratée à la mieux réussie.

C'est très utile pour savoir quelle notion reprendre en classe.

### 11.4 L'activité des 30 derniers jours

Un petit graphique montre le nombre d'activités faites chaque jour. La couleur de la barre indique le score moyen du jour :

- **vert** : réussite ;
- **rouge** : échec.

### 11.5 Les résultats par élève

Le tableau **Résultats par élève** montre le **meilleur score** de chaque élève pour chaque activité.

- Une case **verte** : réussi.
- Une case **rouge** : à revoir.
- Un point **gris** : pas fait.

Cliquez sur un **prénom** pour voir le détail : ses tentatives et les questions qu'il a ratées récemment.

### 11.6 Les dernières tentatives

La liste **Dernières tentatives** montre les résultats récents. Le bouton **Retirer** permet d'effacer une tentative :

- un essai fait par erreur ;
- un élève qui a utilisé le mauvais prénom ;
- un test.

> **Retirer** efface seulement cette tentative. Pour effacer tous les résultats d'un élève, utilisez **Supprimer** dans l'onglet **Élèves**.

### 11.7 Exporter et imprimer

- **Exporter (CSV)** : télécharge un fichier CSV avec les résultats. Il s'ouvre dans Excel ou LibreOffice.
- **Imprimer** : imprime la page du tableau de bord.

> **Exportez régulièrement.** Le CSV est votre copie de secours avant la fin d'année.

---

## 12. Les devoirs et les annonces

Ouvrez l'onglet **Devoirs et annonces**.

### 12.1 Donner un devoir

1. Choisissez l'**activité** (une fiche ou un quiz déjà publié).
2. Choisissez la **date** « Pour le ».
3. Ajoutez une **consigne** si vous voulez (facultatif, 300 caractères maximum).
4. Cliquez sur **Donner le devoir**.

Le devoir s'affiche dans **« À faire »** sur la page d'accueil des élèves, jusqu'à la date limite.

La liste des devoirs montre :

- le titre ;
- la date ;
- la consigne ;
- le nombre d'élèves qui l'ont fait ;
- les noms des élèves qui ne l'ont pas fait (si 12 ou moins).

> Le nombre « l'ont fait » est calculé à partir des **résultats enregistrés**. Un élève qui ouvre le devoir sans le terminer n'est pas compté.

### 12.2 Publier une annonce

1. Écrivez le **message** (500 caractères maximum).
2. Choisissez la date de **début** et de **fin**.
3. Cliquez sur **Publier une annonce**.

L'annonce s'affiche sur la page d'accueil entre les deux dates, dans un encadré jaune.

### 12.3 Supprimer

Chaque devoir et chaque annonce a un bouton **Supprimer**. Une confirmation est demandée.

### 12.4 Ce que voient les élèves

En haut de la page d'accueil :

- les **annonces** actives ;
- la section **« À faire »** avec les devoirs à venir.

Les élèves voient aussi un badge **Fait** sur les activités qu'ils ont déjà réussies.

---

## 13. Dépannage express

### 13.1 Le site n'a pas changé

1. Attendez **1 à 2 minutes** : la mise à jour n'est peut-être pas terminée.
2. Regardez la pastille en haut de l'espace enseignant.
3. Faites **Ctrl+F5** dans le navigateur : GitHub Pages garde parfois les fichiers en cache une dizaine de minutes.
4. Vérifiez que vous regardez la bonne matière et le bon dossier.
5. Vérifiez que le fichier n'est pas **masqué** ou **programmé** pour plus tard.

### 13.2 La pastille dit « La mise à jour du site a échoué »

1. Ouvrez GitHub, onglet **Actions**.
2. Cliquez sur la dernière exécution de **Site de la classe**.
3. Regardez le journal : le message d'erreur est en rouge.
4. Cliquez sur **Re-run all jobs** pour réessayer.
5. Si l'échec revient, notez le message et demandez de l'aide.

> Un échec ne supprime rien. Les fichiers sont toujours dans GitHub ; c'est seulement la reconstruction du site qui a échoué.

### 13.3 La mise à jour reste « en cours » très longtemps

GitHub met parfois les tâches en file d'attente. Si l'action reste **queued** plus de 15 minutes :

1. Ouvrez **Actions › Site de la classe › Run workflow** (branche `main`).
2. Ou faites un petit changement (par exemple ajouter puis retirer un espace dans un fichier) et enregistrez : cela relance la file.

> Un bouton **Re-run** renvoie la tâche à la fin de la file. Un nouveau déclenchement part parfois plus vite.

### 13.4 Un fichier n'apparaît pas sur le site

Vérifiez dans cet ordre :

1. **Le type** : un fichier Word, un `.md` ou un `.txt` n'est pas affiché. Utilisez PDF, HTML, `.fiche.json` ou une image.
2. **Le masque** : le fichier est peut-être masqué.
3. **La date** : le fichier est peut-être programmé.
4. **La matière et le dossier** : êtes-vous dans la bonne branche ?
5. **La mise à jour** : attendez 1 à 2 minutes et faites Ctrl+F5.

### 13.5 « La branche … n'existe pas encore »

La branche de la matière a été supprimée ou n'a jamais été créée.

1. Ouvrez l'onglet **Matières**.
2. Si le badge **branche absente** apparaît, cliquez sur **Créer la branche**.
3. Si la matière n'existe plus, recréez-la.

### 13.6 « Ce nom est invalide ou déjà utilisé »

- Vérifiez que le nom ne contient pas `\ / : * ? " < > |`.
- Vérifiez qu'un fichier du même nom n'existe pas déjà.
- Si vous renommez, vous pouvez inclure un dossier : `Dossier/nouveau-nom.html`.

### 13.7 « Trop gros (plus de 40 Mo) »

Un fichier dépassé 40 Mo. Réduisez-le avant de le téléverser :

- compressez les images ;
- découpez un PDF en deux ;
- convertissez une vidéo dans un format plus léger.

### 13.8 Les résultats n'arrivent pas dans le tableau de bord

1. L'élève a-t-il **choisi son prénom** ? Sans profil, pas d'envoi.
2. Le quiz contient-il `<script src="/commun/suivi.js"></script>` ? Sans ce script, le score n'est pas envoyé.
3. Le serveur de la classe répond-il ? Ouvrez le **Tableau de bord** : s'il affiche une erreur, attendez.
4. L'appareil était-il hors ligne ? Le résultat est gardé et renvoyé plus tard.
5. La tentative a-t-elle été retirée par erreur ? Elle ne reviendra pas.

### 13.9 Un élève ne voit pas son prénom

1. Vérifiez qu'il est **actif** dans l'onglet **Élèves**.
2. Vérifiez qu'il n'a pas été supprimé.
3. Vérifiez que le mot de passe de la classe est le bon.
4. Demandez-lui de recharger avec **Ctrl+F5**.

### 13.10 Deux élèves ont le même prénom

Ajoutez l'initiale du nom : `Léa M.` et `Léa T.`. Le site les distinguera.

### 13.11 Un élève a utilisé le mauvais prénom

1. Ouvrez **Tableau de bord**.
2. Dans **Dernières tentatives**, trouvez la tentative.
3. Cliquez sur **Retirer**.
4. Demandez à l'élève de cliquer sur **Changer** et de choisir le bon prénom.

### 13.12 Le mode aperçu n'apparaît pas

Le profil **Enseignante (aperçu)** apparaît seulement si vous êtes connectée à `/admin/` **dans le même navigateur**. Reconnectez-vous si nécessaire.

### 13.13 Le jeton est oublié ou perdu

Créez un nouveau jeton sur GitHub et collez-le dans la page de connexion. L'ancien jeton peut être révoqué : il ne servira plus.

### 13.14 Le mot de passe de la classe est oublié

Ouvrez l'onglet **Élèves** : le code est affiché. Si vous n'arrivez plus à ouvrir l'espace enseignant, il faudra passer par GitHub ou demander de l'aide.

### 13.15 « Le serveur de la classe ne répond pas »

L'API sur o2switch est arrêtée, en maintenance, ou son certificat HTTPS est en préparation.

- Attendez quelques minutes et réessayez.
- Le site des élèves et les fichiers continuent de fonctionner.
- Les résultats peuvent être gardés sur l'appareil et renvoyés plus tard.

### 13.16 Une page est blanche ou affiche une erreur

1. Faites **Ctrl+F5**.
2. Essayez un autre navigateur (Chrome, Firefox, Edge).
3. Vérifiez que vous êtes bien sur **https://classemadameedith.net** et non sur une ancienne adresse.
4. Si le problème persiste, notez le message exact et demandez de l'aide.

### 13.17 J'ai supprimé un fichier par erreur

Ne refaites pas tout. GitHub garde l'historique des modifications. Demandez de l'aide pour restaurer la version précédente.

### 13.18 J'ai fusionné une branche par erreur

Ne supprimez surtout pas la branche. Demandez de l'aide : on peut souvent remettre les fichiers dans la bonne branche.

---

## 14. Les règles d'or et les pièges à éviter

### Les trois règles d'or

1. **Jamais de fusion d'une branche de matière dans `main`.**
2. **Jamais de suppression d'une branche de matière.**
3. **Toujours exporter le CSV avant la fin d'année.**

### À faire

- Tester les fiches et les quiz en **mode aperçu** avant de les donner.
- **Masquer** ou **programmer** un document avant une évaluation.
- Vérifier la pastille après chaque ajout.
- Faire **Ctrl+F5** quand le site semble en retard.
- Utiliser des **prénoms + initiale**, jamais le nom complet.
- Se **déconnecter** de `/admin/` sur un appareil partagé.
- Garder le **jeton GitHub** secret.
- Noter la date d'expiration du jeton.
- Exporter le CSV **chaque semaine** ou au moins chaque mois.

### À ne pas faire

- Ne pas fusionner les branches de matières.
- Ne pas supprimer les branches de matières.
- Ne pas mettre de documents confidentiels sur le site.
- Ne pas téléverser de fichiers de plus de 40 Mo.
- Ne pas compter sur le PHP : il ne s'exécute pas.
- Ne pas changer le nom d'un fichier en le modifiant dans l'éditeur : utiliser **Renommer**.
- Ne pas supprimer le script `/commun/suivi.js` d'un quiz.
- Ne pas partager le jeton GitHub.
- Ne pas cliquer sur **Compare & pull request** après un téléversement.
- Ne pas paniquer et tout supprimer en cas d'erreur : demandez de l'aide.

---

## 15. Fiche mémo — à imprimer

### Chaque jour

- [ ] Ouvrir **https://classemadameedith.net/admin/**.
- [ ] Vérifier la pastille : **Le site est à jour**.
- [ ] Regarder **« À faire »** et les **annonces** sur la page d'accueil.
- [ ] Vérifier que les élèves voient le bon mot de passe.

### Avant d'ajouter un document

- [ ] Choisir la **matière**.
- [ ] Choisir le **dossier**.
- [ ] Vérifier le **nom** du fichier.
- [ ] Vérifier le **type** : PDF, HTML, `.fiche.json` ou image.
- [ ] Vérifier la **taille** : 40 Mo maximum.

### Après avoir ajouté un document

- [ ] Attendre **1 à 2 minutes**.
- [ ] Vérifier la pastille.
- [ ] Ouvrir le document avec **Ouvrir** pour voir ce que l'élève verra.
- [ ] Faire **Ctrl+F5** si nécessaire.
- [ ] **Masquer** ou **programmer** si le document ne doit pas être visible tout de suite.

### Chaque semaine

- [ ] Ouvrir le **Tableau de bord**.
- [ ] Regarder les questions les plus ratées.
- [ ] Cliquer sur **Exporter (CSV)** pour garder une copie.
- [ ] Vérifier les devoirs et les annonces.

### Avant une évaluation

- [ ] Tester la fiche ou le quiz en **mode aperçu**.
- [ ] **Masquer** le document s'il doit rester secret.
- [ ] Vérifier la **date** de publication.
- [ ] Prévenir les élèves dans **Annonces**.

### À la fin de l'année

- [ ] **Exporter le CSV**.
- [ ] Vérifier que le CSV s'ouvre bien.
- [ ] Ouvrir **Élèves › Fin d'année**.
- [ ] Décider si la liste des élèves doit être effacée.
- [ ] Écrire **`EFFACER`** pour confirmer.

### En cas de problème

1. **Ne supprimez rien.**
2. **Ne fusionnez rien.**
3. Notez le **message exact**.
4. Vérifiez la pastille et l'onglet **Actions** de GitHub.
5. Demandez de l'aide.

---

## 16. Glossaire

| Mot | Ce que ça veut dire |
| --- | --- |
| **Branche** | Une version parallèle du dépôt. Chaque matière a sa branche. Les fichiers d'une matière restent dans sa branche. |
| **Cache** | Une copie temporaire gardée par le navigateur. Ctrl+F5 force le rechargement. |
| **Commit** | Une modification enregistrée dans GitHub, avec un message. |
| **CSV** | Un fichier de tableau (valeurs séparées par des virgules) qui s'ouvre dans Excel ou LibreOffice. |
| **Dépôt** | L'endroit sur GitHub où sont rangés tous les fichiers du site. |
| **Déploiement** | La publication du site après une modification. |
| **Fiche interactive** | Un fichier `.fiche.json` avec des questions autocorrigées. |
| **GitHub Actions** | Le service qui reconstruit le site automatiquement. |
| **GitHub Pages** | Le service qui affiche le site à l'adresse `classemadameedith.net`. |
| **Jeton** | Un mot de passe technique qui autorise votre navigateur à modifier le dépôt. |
| **JSON** | Un format de fichier structuré, utilisé pour les fiches. |
| **Masquer** | Cacher un fichier ou une matière aux élèves sans l'effacer. |
| **Mode aperçu** | Un profil spécial qui permet à l'enseignante de tester sans envoyer de résultat. |
| **PHP** | Un langage de serveur. Les fichiers PHP sont gardés, mais ne s'exécutent pas sur GitHub Pages. |
| **Programmer** | Choisir une date à laquelle un fichier apparaîtra sur le site. |
| **Ressource** | Un fichier (script, style, son, image) utilisé par un quiz, mais pas listé pour les élèves. |
| **Seuil** | Le pourcentage à atteindre pour qu'une activité soit considérée comme réussie. |
| **Statique** | Un site fait de fichiers fixes, sans programme serveur. GitHub Pages est statique. |

---

## 17. Note pour plus tard — intégration de ce document

Ce document n'est **pas** intégré au site pour le moment. Il existe seulement sous deux formes :

- `PRISE-EN-MAIN.md` (version avec mise en forme) ;
- `PRISE-EN-MAIN.text` (version texte brut, lisible dans le Bloc-notes).

### Pourquoi il n'est pas visible des élèves

Le document n'est pas publié. Quand viendra le temps de l'intégrer, le plus simple est une page dans `admin/`, ouverte depuis l'espace enseignant. Elle ne sera pas listée pour les élèves. Comme le site est statique, son adresse resterait toutefois accessible directement : pour une vraie protection, il faudrait la servir par le serveur de la classe (`api/`), qui vérifie le jeton.

### Attention aux fichiers à la racine

Le script qui construit le site copie presque tout le dépôt. Un fichier placé à la racine et poussé sur GitHub serait donc **accessible par son adresse directe**, même s'il n'est pas listé. Les masques de `masques.json` cachent un fichier de la **liste**, mais ne bloquent pas une adresse directe.

Pour une page « aide » facile à trouver, la meilleure place est donc **`admin/`**, avec un lien depuis l'espace enseignant. Pour qu'elle soit réellement protégée, il faudra la servir par le serveur de la classe (`api/`).

### Si on veut le masquer dans la liste

Quand le document sera publié, on pourra l'ajouter à `masques.json`, par exemple :

```json
{
  "masques": ["math/PRISE-EN-MAIN.html"],
  "programmes": []
}
```

Mais encore une fois : **un masque cache de la liste, pas de l'adresse directe**. Pour une protection réelle, il faut le servir par le serveur de la classe.

---

*Fin du guide. Bonne année scolaire !*
