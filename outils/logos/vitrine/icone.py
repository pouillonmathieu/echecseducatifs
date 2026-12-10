"""L'icône du Play Store (android/icone-512.png) : la tête et le chapeau de Pom' qui remplissent le carré, sur le fond
clair des pages. Usage, depuis la racine du dépôt :
    node outils/logos/vitrine/tete-pom.js /tmp/pom.png && python3 outils/logos/vitrine/icone.py /tmp/pom.png
MARGE : la place laissée autour du dessin (le Play Store arrondit les coins de l'icône)."""
import sys
from PIL import Image

MARGE = 0.09
FOND = (243, 244, 246, 255)

im = Image.open(sys.argv[1]).convert('RGBA')
a = im.getchannel('A').point(lambda v: 255 if v > 8 else 0)
w, h = im.size
bb = a.getbbox()
# seulement le haut : la tête et le chapeau (le reste du dessin est caché, mais on coupe par sécurité)
haut = a.crop((0, 0, w, bb[1] + int((bb[3] - bb[1]) * 0.6))).getbbox()
t = im.crop(haut)
tw, th = t.size
c = int(max(tw, th) / (1 - 2 * MARGE))
fond = Image.new('RGBA', (c, c), FOND)
fond.alpha_composite(t, ((c - tw) // 2, (c - th) // 2))
fond = fond.convert('RGB')
fond.resize((512, 512), Image.LANCZOS).save('android/icone-512.png', optimize=True)
print('android/icone-512.png', t.size)
