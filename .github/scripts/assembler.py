"""Rassemble le site : les fichiers de la branche principale + ceux des branches des matières.

Lancé par l'action « Site de la classe ». Lit matieres.json, copie chaque fichier
PDF, HTML, image ou fiche interactive (.fiche.json) des branches des matières dans
_site/matieres/<id>/ et écrit _site/contenu.json, que la page d'accueil lit pour afficher les sections.
Les ressources des quiz (scripts, styles, données JSON, sons, vidéos, polices, textes) sont
copiées aussi, mais ne sont pas listées dans contenu.json. Les fichiers .php sont ignorés :
GitHub Pages n'exécute pas PHP.

masques.json (branche principale) permet à l'enseignante de cacher des fichiers ou des dossiers
et de programmer la date de publication d'un fichier :
  {"masques": ["math/Dossier/", "francais/Lecture/texte.pdf"],
   "programmes": [{"chemin": "math/Fractions/fiche.pdf", "des": "2026-12-15"}]}
Les chemins commencent par l'id de la matière. Un chemin qui finit par / cache tout le dossier.
"""
import json, os, re, shutil, subprocess, sys
from datetime import datetime, timezone

SITE = '_site'
TYPES = {'.pdf': 'pdf', '.html': 'html', '.htm': 'html',
         '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.gif': 'image', '.webp': 'image', '.svg': 'image'}
# Ressources copiées pour que les quiz fonctionnent, sans apparaître sur la page d'accueil.
RESSOURCES = {'.js', '.mjs', '.css', '.json', '.txt',
              '.mp3', '.wav', '.ogg', '.m4a',
              '.mp4', '.webm',
              '.woff', '.woff2', '.ttf', '.otf'}
IGNORES_RACINE = {'index.html', 'matieres.json', 'contenu.json', 'masques.json', 'fiche.html', 'revision.html'}
# Dossiers du site lui-même. Une branche de matière est créée à partir de main : elle en contient une copie, à ne pas publier.
DOSSIERS_SITE = ('.github/', '.claude/', 'admin/', 'api/', 'apps/', 'commun/')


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


def type_de(chemin):
    if chemin.lower().endswith('.fiche.json'):
        return 'fiche'
    ext = os.path.splitext(chemin)[1].lower()
    if ext in TYPES:
        return TYPES[ext]
    if ext in RESSOURCES:
        return 'ressource'
    return None


ACCES = b'<script src="/commun/acces.js"></script>'


VOIX = b'<script src="/commun/voix.js"></script>'


def injecter_acces(donnees, niveau):
    """Ajoute aux pages HTML des matières : leur niveau scolaire, la lecture à voix haute et le mot de passe de la classe.
    Le script est placé dans <head> pour cacher la page avant son affichage."""
    ajout = b'<meta name="pt-niveau" content="%d">' % niveau
    # Chercher la vraie balise : un simple commentaire « commun/acces.js » laissait des quiz sans mot de passe.
    if not re.search(rb'<script[^>]*commun/voix\.js', donnees, re.I):
        ajout += VOIX
    if not re.search(rb'<script[^>]*commun/acces\.js', donnees, re.I):
        ajout += ACCES
    # Au début de <head> : la voix doit être prête avant les scripts de la page.
    m = re.search(rb'<head(\s[^>]*)?>\s*(<meta\s+charset[^>]*>)?', donnees, re.I)
    if m:
        return donnees[:m.end()] + b'\n' + ajout + donnees[m.end():]
    m = re.search(rb'</head\s*>', donnees, re.I)
    if m:
        return donnees[:m.start()] + ajout + b'\n' + donnees[m.start():]
    m = re.search(rb'<body[^>]*>', donnees, re.I)
    if m:
        return donnees[:m.end()] + ajout + donnees[m.end():]
    return ajout + b'\n' + donnees


def lire_masques():
    try:
        m = json.load(open('masques.json', encoding='utf-8'))
    except (OSError, ValueError):
        return [], {}
    progs = {p['chemin']: p['des'] for p in m.get('programmes', []) if p.get('chemin') and p.get('des')}
    return [x for x in m.get('masques', []) if x], progs


def est_masque(cle, masques, progs, aujourdhui):
    for x in masques:
        if cle == x or (x.endswith('/') and cle.startswith(x)):
            return True
    des = progs.get(cle)
    return bool(des and des > aujourdhui)


PAGES_VERSIONNEES = ('index.html', 'fiche.html', 'revision.html', 'admin/index.html', 'admin/apercu.html')


def versionner_scripts():
    """Ajoute ?v=<commit> aux scripts et styles du site (pas aux adresses externes).
    GitHub Pages laisse les navigateurs garder les fichiers 10 minutes : sans ce numéro, une page
    pouvait mélanger un nouveau index.html et un ancien admin.js après une mise à jour."""
    v = git('rev-parse', '--short', 'HEAD').strip()
    for page in PAGES_VERSIONNEES:
        chemin = os.path.join(SITE, page)
        if not os.path.exists(chemin):
            continue
        texte = open(chemin, encoding='utf-8').read()
        texte = re.sub(r'((?:src|href)=")([^":?#]+\.(?:js|css))(")', lambda m: f'{m.group(1)}{m.group(2)}?v={v}{m.group(3)}', texte)
        with open(chemin, 'w', encoding='utf-8', newline='') as f:
            f.write(texte)


def main():
    cfg = json.load(open('matieres.json', encoding='utf-8'))
    masques, progs = lire_masques()
    aujourdhui = datetime.now(timezone.utc).date().isoformat()
    shutil.rmtree(SITE, ignore_errors=True)
    shutil.copytree('.', SITE, ignore=shutil.ignore_patterns('.git', '.github', SITE, 'api', 'apps', 'node_modules', 'masques.json', '.gitignore', '__pycache__'))
    versionner_scripts()

    contenu = {
        'classe': cfg.get('classe', ''),
        'description': cfg.get('description', ''),
        'genere': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'matieres': [],
    }
    fichiers_site = {c for c, _, _ in arbre('HEAD')}
    for m in cfg['matieres']:
        if m.get('masquee'):
            print(f"Matière masquée : {m['nom']}")
            continue
        branche = m['branche']
        dossier_site = m.get('id') or branche
        ref = os.environ.get('PREFIXE_REF', 'origin/') + branche  # PREFIXE_REF vide : tester avec les branches locales
        entree = dict(m, present=False, fichiers=[])
        try:
            fichiers = arbre(ref)
        except subprocess.CalledProcessError:
            print(f'Branche absente : {branche}')
            contenu['matieres'].append(entree)
            continue
        entree['present'] = True
        masques_ici = 0
        ressources = 0
        for chemin, sha, taille in fichiers:
            if chemin.startswith(DOSSIERS_SITE) or chemin in fichiers_site:
                continue
            if '/' not in chemin and chemin.lower() in IGNORES_RACINE:
                continue
            if chemin.lower().endswith('.php'):
                print(f'PHP ignoré (non exécuté par GitHub Pages) : {dossier_site}/{chemin}')
                continue
            typ = type_de(chemin)
            if not typ:
                continue
            if est_masque(f'{dossier_site}/{chemin}', masques, progs, aujourdhui):
                masques_ici += 1
                continue
            dest = os.path.join(SITE, 'matieres', dossier_site, chemin)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            donnees = git('cat-file', 'blob', sha, binary=True)
            if typ == 'html':
                donnees = injecter_acces(donnees, int(m.get('niveau') or 4))
            with open(dest, 'wb') as f:
                f.write(donnees)
            if typ == 'ressource':
                ressources += 1
                continue
            date = git('log', '-1', '--format=%cI', ref, '--', chemin).strip()
            fichier = {
                'chemin': f'matieres/{dossier_site}/{chemin}',
                'dossier': os.path.dirname(chemin),
                'nom': os.path.basename(chemin),
                'type': typ,
                'taille': taille,
                'date': date,
            }
            if typ == 'fiche':
                try:
                    fiche = json.loads(donnees.decode('utf-8'))
                    fichier['titre'] = fiche.get('titre', '')
                    fichier['questions'] = sum(len(s.get('questions', [])) for s in fiche.get('sections', []))
                except (ValueError, UnicodeDecodeError, AttributeError):
                    print(f'Fiche illisible ignorée : {chemin}')
                    continue
            entree['fichiers'].append(fichier)
        print(f"{branche} : {len(entree['fichiers'])} fichier(s), {ressources} ressource(s), {masques_ici} masqué(s)")
        contenu['matieres'].append(entree)

    with open(os.path.join(SITE, 'contenu.json'), 'w', encoding='utf-8') as f:
        json.dump(contenu, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.exit(main())
