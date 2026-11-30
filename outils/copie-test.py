# Assemble le site publié sur GitHub Pages (lancé par .github/workflows/site.yml) :
#   la branche main à la racine (https://pomchess.app/), la branche test dans test/ (https://pomchess.app/test/).
# La copie de test reçoit sur chaque page : « noindex » (les moteurs de recherche ne la gardent pas), un bandeau
# rouge « TEST » en haut de l'écran et « [Test] » devant le titre de l'onglet.
#   python3 outils/copie-test.py <dossier main> <dossier test> <dossier à publier>
import os, re, shutil, sys

main, test, sortie = sys.argv[1:4]
IGNORER = shutil.ignore_patterns('.git', '.github')

shutil.rmtree(sortie, ignore_errors=True)
shutil.copytree(main, sortie, ignore=IGNORER)

if not os.path.isdir(test):
    print('pas de branche test : seul le site public est publié')
    sys.exit(0)

copie = os.path.join(sortie, 'test')
shutil.rmtree(copie, ignore_errors=True)  # (au cas où main aurait un dossier test/)
shutil.copytree(test, copie, ignore=shutil.ignore_patterns('.git', '.github', 'android', 'CNAME'))

TETE = '<meta name="robots" content="noindex, nofollow">'
BANDEAU = (
    '<div style="position:fixed;inset:0 0 auto;z-index:2147483647;height:3px;background:#D64532;pointer-events:none" '
    'aria-hidden="true"><span style="position:absolute;left:50%;top:0;transform:translateX(-50%);padding:0 8px 1px;'
    'border-radius:0 0 6px 6px;background:#D64532;color:#FFFFFF;font:700 9px/12px system-ui,sans-serif;'
    'letter-spacing:.08em">TEST</span></div>'
    '<script>document.title = "[Test] " + document.title;</script>'
)
n = 0
for dossier, _, fichiers in os.walk(copie):
    for f in fichiers:
        if not f.endswith('.html'):
            continue
        chemin = os.path.join(dossier, f)
        s = open(chemin, encoding='utf-8').read()
        if '<head>' not in s or '</body>' not in s:
            continue  # (modèles de courriel, morceaux de page…)
        s = s.replace('<head>', '<head>\n' + TETE, 1)
        s = re.sub(r'</body>(?![\s\S]*</body>)', BANDEAU + '\n</body>', s)
        open(chemin, 'w', encoding='utf-8').write(s)
        n += 1
print('copie de test :', n, 'pages marquées')
