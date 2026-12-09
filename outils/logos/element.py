# Un élément de décor du chemin de l'aventure (dessin sur fond blanc) -> aventure/decors/<nom>.webp, fond transparent,
# 400 px de haut au plus. Le blanc relié au bord devient transparent ; l'ombre douce posée sous l'objet (gris clair
# ou beige pâle sur le blanc) devient une ombre brune transparente : elle tombe sur l'herbe au lieu d'y faire une tache.
#   python3 outils/logos/element.py <image> <nom>
# Puis le placer dans ELEMENTS (aventure/carte.js). L'original est gardé dans outils/logos/sources/element-<nom>.<ext>.
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, nom = sys.argv[1], sys.argv[2]
racine = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
a = np.array(Image.open(src).convert('RGB')).astype(float)
L = a.min(axis=2); C = a.max(axis=2) - L
clair = (L >= 150) & (C < 80)  # le fond blanc et l'ombre (gris ou beige pâle), clairs et peu colorés
lab, _ = ndimage.label(clair)
bords = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
fond = np.isin(lab, bords[bords > 0])
# les trous blancs enfermés (entre le drapeau et son mât…)
lab2, n2 = ndimage.label((L >= 238) & (C < 20) & ~fond)
if n2:
    tailles = ndimage.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
    fond |= np.isin(lab2, 1 + np.nonzero(tailles > 25)[0])
alpha = np.full(L.shape, 255.0)
# dans le fond : plus c'est sombre, plus c'est opaque (blanc pur -> transparent)
alpha[fond] = np.clip((252 - L[fond]) * 1.6, 0, 95)  # (une ombre légère)
ombre = np.array([70, 55, 32], float)
a[fond] = ombre
# le bord de l'objet : on adoucit d'un pixel
alpha = np.where(fond, alpha, ndimage.maximum_filter(np.where(fond, 0, 255), 1))
im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)]))
im = im.crop(Image.fromarray((alpha > 6).astype(np.uint8) * 255).getbbox())
im.thumbnail((400, 400), Image.LANCZOS)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drapeaux  # (ses drapeaux, animés à part)
im = drapeaux.retirer(nom, im)
sortie = os.path.join(racine, 'aventure', 'decors', nom + '.webp')
im.save(sortie, 'WEBP', quality=88, method=6)
copie = os.path.join(racine, 'outils', 'logos', 'sources', f'element-{nom}' + os.path.splitext(src)[1])
if os.path.abspath(src) != os.path.abspath(copie):
    shutil.copy(src, copie)
print(sortie, im.size, os.path.getsize(sortie) // 1024, 'Ko')
