# Un logo-illustration (image carrée aux coins arrondis, sur fond blanc) -> jeux/<jeu>/logo.webp, 512 × 512, coins
# blancs rendus transparents ; l'original est gardé dans outils/logos/sources/<jeu>-logo.<ext>.
#   python3 outils/logos/illustration.py <image> <jeu> [trous[:taille]] [trous@x,y;x,y…] [ombre:y]
# (trous : les grandes zones blanches enfermées, comme le ciel entre les doigts d'une main, deviennent transparentes aussi ;
#  taille : à partir de combien de pixels, 400 par défaut. La balance : trous:5000, le sol sous la table, pas les gants.
#  trous@x,y;x,y : seulement les zones blanches enfermées qui passent par ces points (en pixels de l'image d'origine),
#  quand des gants blancs sont aussi grands que les trous à vider : entre les pieds d'une table ou d'un chevalet.
#  ombre:y : l'ombre grise posée sur le sol, sous la ligne y, devient du noir transparent (gris 206 sur blanc = noir à
#  19 %) : la même en mode clair, une vraie ombre en mode sombre au lieu d'une tache claire.)
import os, shutil, sys
import numpy as np
from PIL import Image

src, jeu = sys.argv[1], sys.argv[2]
racine = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
a = np.array(Image.open(src).convert('RGB')).astype(int)
H, W = a.shape[:2]
blanc = a.min(axis=2) >= 238
fond = np.zeros((H, W), bool)
fond[0, :] = blanc[0, :]; fond[-1, :] = blanc[-1, :]; fond[:, 0] = blanc[:, 0]; fond[:, -1] = blanc[:, -1]
while True:  # le blanc relié au bord de l'image
    n = fond.copy()
    n[1:, :] |= fond[:-1, :]; n[:-1, :] |= fond[1:, :]; n[:, 1:] |= fond[:, :-1]; n[:, :-1] |= fond[:, 1:]
    n &= blanc
    if (n == fond).all():
        break
    fond = n
from scipy import ndimage
ombre = None
for opt in sys.argv[3:]:
    if opt.startswith('trous@'):
        lab, nb = ndimage.label(blanc & ~fond)
        for pt in opt[6:].split(';'):
            x, y = (int(v) for v in pt.split(','))
            if lab[y, x]:
                fond |= lab == lab[y, x]
            else:
                print('pas de zone blanche en', x, y)
    elif opt.startswith('trous'):
        seuil = int(opt.split(':')[1]) if ':' in opt else 400
        lab, nb = ndimage.label(blanc & ~fond)
        tailles = ndimage.sum(np.ones_like(lab), lab, range(1, nb + 1))
        fond |= np.isin(lab, 1 + np.nonzero(tailles > seuil)[0])
    elif opt.startswith('ombre:'):
        ombre = int(opt.split(':')[1])
alpha = np.where(fond, 0, 255).astype(np.uint8)
if ombre is not None:
    # le gris neutre et clair du sol, d'un seul tenant et touchant le fond (pas les reflets enfermés dans un trait noir)
    L0 = a.min(axis=2)
    gris = (a.max(axis=2) - L0 < 12) & (L0 >= 140) & (L0 < 238)
    gris[:ombre] = False
    lab, nb = ndimage.label(gris)
    touche = np.unique(lab[ndimage.binary_dilation(fond, iterations=2) & gris])
    sol = np.isin(lab, touche[touche > 0])
    tailles = ndimage.sum(np.ones_like(lab), lab, range(1, nb + 1))
    sol &= np.isin(lab, 1 + np.nonzero(tailles > 2000)[0])
    alpha[sol] = (255 - L0[sol]).astype(np.uint8)
    a[sol] = 0
    print('ombre :', int(sol.sum()), 'pixels')
v = np.zeros_like(fond)
v[1:, :] |= fond[:-1, :]; v[:-1, :] |= fond[1:, :]; v[:, 1:] |= fond[:, :-1]; v[:, :-1] |= fond[:, 1:]
bord = v & ~fond
if ombre is not None:
    bord &= ~sol
L = a.min(axis=2)
alpha[bord] = np.clip((255 - L[bord]) * 6, 80, 255).astype(np.uint8)
# le liseré gris (entre un trait noir et le blanc du fond) : du noir transparent, qui donne le même gris sur blanc et
# pas de halo clair sur un fond sombre
neutre = bord & (a.max(axis=2) - L < 12)
alpha[neutre] = (255 - L[neutre]).astype(np.uint8)
a[neutre] = 0
im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha])).resize((512, 512), Image.LANCZOS)
sortie = os.path.join(racine, 'jeux', jeu, 'logo.webp')
im.save(sortie, 'WEBP', quality=88, method=6)
copie = os.path.join(racine, 'outils', 'logos', 'sources', jeu + '-logo' + os.path.splitext(src)[1])
if os.path.abspath(src) != os.path.abspath(copie):
    shutil.copy(src, copie)
print(sortie, os.path.getsize(sortie) // 1024, 'Ko')
