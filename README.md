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

- **Fichiers affichés** : PDF (bouton *Voir* et *Télécharger*), quiz et pages HTML (bouton *Jouer* ou *Ouvrir*), images PNG, JPG, GIF, WEBP et SVG.
- **Dossiers** : chaque dossier d’une branche devient une sous-section. Par exemple, `Classes de mots/Quiz/quiz-lecon1-le-nom.html` s’affiche dans *Français › Classes de mots › Quiz*.
- **Nouveautés** : les fichiers ajoutés depuis moins de 7 jours portent l’étiquette *Nouveau*.
- Les autres fichiers (Word, texte, etc.) sont ignorés par le site.

## Ajouter un document

1. Sur GitHub, choisissez la branche de la matière dans le menu des branches (en haut à gauche de la liste des fichiers).
2. Ouvrez le dossier voulu, puis **Add file › Upload files** et glissez vos fichiers.
3. Cliquez sur **Commit changes**. Le site se met à jour tout seul.

Pour créer un nouveau dossier : **Add file › Create new file**, tapez `Nom du dossier/lisez-moi.md`, puis enregistrez. Vous pouvez ensuite téléverser des fichiers dans ce dossier.

## Ajouter une matière

1. Créez la branche à partir de `main` (menu des branches › *View all branches* › *New branch*).
2. Dans `main`, ajoutez la matière dans `matieres.json` : `branche` (le nom exact de la branche), `id` (lettres sans accents, utilisé dans les adresses), `nom`, `couleur` et `icone` (`livre`, `math`, `globe`, `bougie` ou `bulle`).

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
- `.github/scripts/assembler.py` : le script qui va chercher les fichiers des branches et crée `contenu.json`, la liste lue par la page d’accueil et par les quiz.
