# Un élément de décor du chemin de l'aventure (dessin sur fond blanc) -> aventure/decors/<nom>.webp, fond transparent,
# 400 px de haut au plus. Le blanc relié au bord devient transparent ; l'ombre douce posée sous l'objet (gris clair
# ou beige pâle sur le blanc) devient une ombre brune transparente : elle tombe sur l'herbe au lieu d'y faire une tache.
#   python3 outils/logos/element.py <image> <nom> [sol:<f>] [trous:<n>] [clair:<L>] [plein]
# (trous:<n> : les zones claires enfermées dans l'objet de plus de n pixels, comme le sol et l'ombre entre les pieds
#  d'un support, sont du fond elles aussi ; seulement pour un objet sans grande surface claire et grise)
# (plein : les blancs enfermés dans l'objet restent (les reflets d'une statue de marbre blanc), au lieu de devenir du fond)
# (clair:<L> : le seuil du « clair » (fond et ombre), 150 par défaut ; plus bas pour une ombre peinte plus foncée,
#  comme le beige-gris sous les bottes de foin)
# (sol:<f> : l'herbe peinte sous l'objet, dans la part basse de l'image à partir de la fraction f de sa hauteur, s'efface
#  peu à peu en s'éloignant de l'objet : son pied se fond dans l'herbe de la carte au lieu d'y poser un tapis)
# Puis le placer dans ELEMENTS (aventure/carte.js). L'original est gardé dans outils/logos/sources/element-<nom>.<ext>.
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, nom = sys.argv[1], sys.argv[2]
sol = next((float(a[4:]) for a in sys.argv[3:] if a.startswith('sol:')), None)
trous = next((int(a[6:]) for a in sys.argv[3:] if a.startswith('trous:')), None)
seuil = next((int(a[6:]) for a in sys.argv[3:] if a.startswith('clair:')), 150)
racine = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
a = np.array(Image.open(src).convert('RGB')).astype(float)
L = a.min(axis=2); C = a.max(axis=2) - L
clair = (L >= seuil) & (C < 80)  # le fond blanc et l'ombre (gris ou beige pâle), clairs et peu colorés
lab, _ = ndimage.label(clair)
bords = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
fond = np.isin(lab, bords[bords > 0])
# les trous blancs enfermés (entre le drapeau et son mât…)
plein = 'plein' in sys.argv[3:]
lab2, n2 = ndimage.label((L >= 238) & (C < 20) & ~fond)
if n2 and not plein:
    tailles = ndimage.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
    fond |= np.isin(lab2, 1 + np.nonzero(tailles > 25)[0])
if trous:
    lab3, n3 = ndimage.label(clair & ~fond)
    if n3:
        tailles = ndimage.sum(np.ones_like(lab3), lab3, range(1, n3 + 1))
        fond |= np.isin(lab3, 1 + np.nonzero(tailles > trous)[0])
alpha = np.full(L.shape, 255.0)
# dans le fond : plus c'est sombre, plus c'est opaque (blanc pur -> transparent)
alpha[fond] = np.clip((252 - L[fond]) * 1.6, 0, 95)  # (une ombre légère)
ombre = np.array([70, 55, 32], float)
a[fond] = ombre
cadre = alpha.copy()  # (le cadrage se fait avant l'effacement du sol : il ne change pas)
if sol is not None:
    # l'herbe : verte, claire (pas le feuillage foncé d'un arbre), dans le bas de l'objet
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lignes = np.nonzero((~fond).any(axis=1))[0]
    bas = np.zeros(L.shape, bool)
    bas[int(lignes.min() + sol * (lignes.max() - lignes.min())):] = True
    herbe = bas & ~fond & (g - b > 30) & (g > r - 12) & ((r + g + b) / 3 > 100)
    herbe = ndimage.binary_opening(herbe, iterations=1)
    # l'objet lui-même : les grandes taches qui ne sont pas de l'herbe, sans les traits fins (le contour du tapis d'herbe),
    # puis rendues à leur taille ; tout le reste du bas (herbe, contour, ombre, petits cailloux loin de lui) s'efface
    coeur = ndimage.binary_opening(~fond & ~herbe, iterations=2)
    lab, n = ndimage.label(coeur)
    tailles = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)) if n else np.array([0])
    objet = ndimage.binary_dilation(np.isin(lab, 1 + np.nonzero(tailles > 0.02 * (~fond).sum())[0]), iterations=2)
    loin = ndimage.distance_transform_edt(~objet)  # (distance au plus proche pixel de l'objet)
    garde = np.clip(1 - (loin - 4) / 16, 0, 1)
    alpha = np.where(bas & ~objet, alpha * garde, alpha)
# le bord de l'objet : on adoucit d'un pixel
alpha = np.where(fond, alpha, np.minimum(alpha, ndimage.maximum_filter(np.where(fond, 0, 255), 1)))
im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)]))
im = im.crop(Image.fromarray((cadre > 6).astype(np.uint8) * 255).getbbox())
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
