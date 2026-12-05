"""Rassemble le site : les fichiers de la branche principale + ceux des branches des matières.

Lancé par l'action « Site de la classe ». Lit matieres.json, copie chaque fichier
PDF, HTML ou image des branches des matières dans _site/matieres/<branche>/ et écrit
_site/contenu.json, que la page d'accueil lit pour afficher les sections.
"""
import json, os, shutil, subprocess, sys
from datetime import datetime, timezone

SITE = '_site'
TYPES = {'.pdf': 'pdf', '.html': 'html', '.htm': 'html',
         '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.gif': 'image', '.webp': 'image', '.svg': 'image'}
IGNORES_RACINE = {'index.html', 'matieres.json', 'contenu.json'}


def git(*args, binary=False):
    r = subprocess.run(['git', *args], check=True, capture_output=True)
    return r.stdout if binary else r.stdout.decode('utf-8')


def arbre(ref):
    """Liste (chemin, sha, taille) des fichiers d'une branche."""
    out = []
    for rec in git('ls-tree', '-r', '-l', '-z', ref).split('\0'):
        if not rec:
            continue
        meta, chemin = rec.split('\t', 1)
        mode, typ, sha, taille = meta.split()
        if typ == 'blob':
            out.append((chemin, sha, int(taille) if taille.isdigit() else 0))
    return out


def main():
    cfg = json.load(open('matieres.json', encoding='utf-8'))
    shutil.rmtree(SITE, ignore_errors=True)
    shutil.copytree('.', SITE, ignore=shutil.ignore_patterns('.git', '.github', SITE))

    # Fichiers déjà présents dans la branche principale : une branche créée à partir
    # de main les contient aussi ; on ne les répète pas dans les matières.
    principaux = {chemin: sha for chemin, sha, _ in arbre('HEAD')}

    contenu = {
        'classe': cfg.get('classe', ''),
        'description': cfg.get('description', ''),
        'genere': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'matieres': [],
    }
    for m in cfg['matieres']:
        branche = m['branche']
        dossier_site = m.get('id') or branche
        ref = 'origin/' + branche
        entree = dict(m, present=False, fichiers=[])
        try:
            fichiers = arbre(ref)
        except subprocess.CalledProcessError:
            print(f'Branche absente : {branche}')
            contenu['matieres'].append(entree)
            continue
        entree['present'] = True
        for chemin, sha, taille in fichiers:
            if chemin.startswith('.github/') or principaux.get(chemin) == sha:
                continue
            if '/' not in chemin and chemin.lower() in IGNORES_RACINE:
                continue
            ext = os.path.splitext(chemin)[1].lower()
            if ext not in TYPES:
                continue
            dest = os.path.join(SITE, 'matieres', dossier_site, chemin)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, 'wb') as f:
                f.write(git('cat-file', 'blob', sha, binary=True))
            date = git('log', '-1', '--format=%cI', ref, '--', chemin).strip()
            entree['fichiers'].append({
                'chemin': f'matieres/{dossier_site}/{chemin}',
                'dossier': os.path.dirname(chemin),
                'nom': os.path.basename(chemin),
                'type': TYPES[ext],
                'taille': taille,
                'date': date,
            })
        print(f"{branche} : {len(entree['fichiers'])} fichier(s)")
        contenu['matieres'].append(entree)

    with open(os.path.join(SITE, 'contenu.json'), 'w', encoding='utf-8') as f:
        json.dump(contenu, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.exit(main())
