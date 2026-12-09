# Un badge de l'aventure (dessin carré sur fond blanc) -> aventure/badges/<chapitre>-<langue>.webp, 768 × 768, le blanc
# relié au bord rendu transparent (avec un bord adouci) ; l'original est gardé dans
# outils/logos/sources/badge-<chapitre>-<langue>.<ext>.
#   python3 outils/logos/badge.py <image> <chapitre> <fr|en>
# Le badge apparaît sur la carte (bandeau du chapitre), à l'ouverture du grand coffre (js/badges.js) et dans les succès
# du compte. Un chapitre sans dessin a un badge dessiné en SVG (js/badges.js).
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, chapitre, langue = sys.argv[1], sys.argv[2], sys.argv[3]
racine = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
a = np.array(Image.open(src).convert('RGB')).astype(int)
L = a.min(axis=2)
blanc = L >= 236
lab, nb = ndimage.label(blanc)
bords = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
fond = np.isin(lab, bords[bords > 0])
# le bord : l'alpha suit la clarté (un pixel presque blanc contre le fond est presque transparent), sans halo blanc
proche = ndimage.binary_dilation(fond, iterations=2) & ~fond
alpha = np.where(fond, 0, 255).astype(float)
alpha[proche] = np.clip((255 - L[proche]) / (255 - 200) * 255, 0, 255)
# la couleur du bord, « débarrassée » du blanc qui s'y mêlait (c = alpha·couleur + (1 - alpha)·blanc)
k = proche & (alpha > 8)
al = (alpha[k] / 255)[:, None]
a[k] = np.clip((a[k] - (1 - al) * 255) / al, 0, 255)
im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)]))
im = im.crop(im.getbbox())
c = max(im.size)
carre = Image.new('RGBA', (c, c), (0, 0, 0, 0))
carre.paste(im, ((c - im.size[0]) // 2, (c - im.size[1]) // 2))
carre = carre.resize((768, 768), Image.LANCZOS)
sortie = os.path.join(racine, 'aventure', 'badges', f'{chapitre}-{langue}.webp')
carre.save(sortie, 'WEBP', quality=86, method=6)
copie = os.path.join(racine, 'outils', 'logos', 'sources', f'badge-{chapitre}-{langue}' + os.path.splitext(src)[1])
if os.path.abspath(src) != os.path.abspath(copie):
    shutil.copy(src, copie)
print(sortie, os.path.getsize(sortie) // 1024, 'Ko')
