# Un logo-illustration (image carrée aux coins arrondis, sur fond blanc) -> jeux/<jeu>/logo.webp, 512 × 512, coins
# blancs rendus transparents ; l'original est gardé dans outils/logos/sources/<jeu>-logo.<ext>.
#   python3 outils/logos/illustration.py <image> <jeu> [trous[:taille]]
# (trous : les grandes zones blanches enfermées, comme le ciel entre les doigts d'une main, deviennent transparentes aussi ;
#  taille : à partir de combien de pixels, 400 par défaut. La balance : trous:5000, le sol sous la table, pas les gants)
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
if len(sys.argv) > 3 and sys.argv[3].startswith('trous'):
    seuil = int(sys.argv[3].split(':')[1]) if ':' in sys.argv[3] else 400
    from scipy import ndimage
    lab, nb = ndimage.label(blanc & ~fond)
    tailles = ndimage.sum(np.ones_like(lab), lab, range(1, nb + 1))
    fond |= np.isin(lab, 1 + np.nonzero(tailles > seuil)[0])
alpha = np.where(fond, 0, 255).astype(np.uint8)
v = np.zeros_like(fond)
v[1:, :] |= fond[:-1, :]; v[:-1, :] |= fond[1:, :]; v[:, 1:] |= fond[:, :-1]; v[:, :-1] |= fond[:, 1:]
bord = v & ~fond
L = a.min(axis=2)
alpha[bord] = np.clip((255 - L[bord]) * 6, 80, 255).astype(np.uint8)
im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha])).resize((512, 512), Image.LANCZOS)
sortie = os.path.join(racine, 'jeux', jeu, 'logo.webp')
im.save(sortie, 'WEBP', quality=88, method=6)
shutil.copy(src, os.path.join(racine, 'outils', 'logos', 'sources', jeu + '-logo' + os.path.splitext(src)[1]))
print(sortie, os.path.getsize(sortie) // 1024, 'Ko')
