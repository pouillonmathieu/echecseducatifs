# Un logo-illustration (image carrée aux coins arrondis, sur fond blanc) -> jeux/<jeu>/logo.webp, 512 × 512, coins
# blancs rendus transparents ; l'original est gardé dans outils/logos/sources/<jeu>-logo.<ext>.
#   python3 outils/logos/illustration.py <image> <jeu>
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
