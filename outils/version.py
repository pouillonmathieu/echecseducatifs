# Met un numéro de version (?v=AAAAMMJJHHMM) sur tous les fichiers CSS et JS du site appelés par les pages
# françaises (et l'empreinte du fichier, ?v=xxxxxxxx, sur leurs images), pour que les navigateurs rechargent les fichiers modifiés (sinon ils gardent l'ancien en cache).
# Écrit aussi version.txt (le même numéro), que js/commun.js compare au sien : GitHub Pages laisse les navigateurs
# garder une page 10 minutes ; une page restée en cache dans une version plus ancienne se recharge une fois.
#   python3 outils/version.py        (puis python3 outils/anglais/generer.py pour les pages anglaises)
import glob, hashlib, os, re, time
RACINE = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
V = time.strftime('%Y%m%d%H%M')
for page in ['index.html', 'confidentialite.html', 'compte/index.html', 'compte/succes.html', 'enseignant/index.html', 'jeux/index.html'] + sorted(glob.glob(os.path.join(RACINE, 'aventure', '*.html'))) + sorted(glob.glob(os.path.join(RACINE, 'jeux', '*', '*.html'))):
    f = os.path.join(RACINE, page)
    s = open(f, encoding='utf-8').read()
    n = re.sub(r'(<(?:script|link)\b[^>]*?(?:src|href)=")(?!https?:|//)([^"?#]+\.(?:js|css))(?:\?v=\d+)?(")', rf'\g<1>\g<2>?v={V}\g<3>', s)
    # les images (logos, illustrations) : le début de l'empreinte du fichier, qui ne change que si l'image change
    def empreinte(m, dossier=os.path.dirname(f)):
        chemin = os.path.normpath(os.path.join(dossier, m.group(2)))
        if not os.path.exists(chemin):
            return m.group(0)
        return f'{m.group(1)}{m.group(2)}?v={hashlib.md5(open(chemin, "rb").read()).hexdigest()[:8]}{m.group(3)}'
    n = re.sub(r'(<img\b[^>]*?\ssrc=")(?!https?:|//|data:)([^"?#]+\.(?:svg|webp|png|jpg))(?:\?v=[0-9a-f]+)?(")', empreinte, n)
    if n != s:
        open(f, 'w', encoding='utf-8').write(n)
        print(os.path.relpath(f, RACINE))
# (le numéro de version du site, lu par js/commun.js : une page restée en cache dans une version plus ancienne se recharge)
open(os.path.join(RACINE, 'version.txt'), 'w').write(V + '\n')
print('version', V)
