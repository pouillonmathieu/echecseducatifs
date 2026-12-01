# Coller les bras et les mains d'un brouillon (un faux Pom') sur le vrai Pom' rendu sans bras (pom-pose.js, sansBras).
# Le faux Pom' est ce qui change entre le brouillon et l'illustration sans Pom' ; on garde, dans une bande de hauteur,
# ce qui dépasse de la silhouette du vrai Pom' : les bras et les gants.
#   python3 mains-brouillon.py <brouillon> <fond sans Pom'> <vrai Pom' sans bras.png> <le même, sur fond magenta.png>
#                              <zones> <sortie.png>
# zones : les rectangles où l'on prend les bras, « x0,y0,x1,y1;x0,y0,x1,y1… » (pour ne pas reprendre le bord du corps
# ou du chapeau du faux Pom', un peu différents de ceux du vrai) ; « x0,y0,x1,y1,c » : seulement le gant (le clair)
import sys
import numpy as np
from PIL import Image, ImageFilter

brouillon, fond, rendu, masque, zones, sortie = sys.argv[1:7]
B = np.array(Image.open(brouillon).convert('RGB')).astype(int)
F = np.array(Image.open(fond).convert('RGB')).astype(int)
R = np.array(Image.open(rendu).convert('RGB')).astype(int)
lisse = lambda m, r: np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(r))) > 128
faux = lisse(np.abs(B - F).max(axis=2) > 40, 5)        # le faux Pom' du brouillon
M = np.array(Image.open(masque).convert('RGB')).astype(int)
vrai = np.abs(M - [255, 0, 255]).max(axis=2) > 60        # le vrai Pom' (rendu sur fond magenta)
bande = np.zeros_like(faux)
clair = np.array(Image.fromarray(((B.min(axis=2) > 170) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 128
for z in zones.split(';'):
    v = z.split(',')
    x0, y0, x1, y1 = map(int, v[:4])
    # « ,c » : dans ce rectangle, seulement le gant (le blanc et son contour), pas le corps sombre du faux Pom'
    bande[y0:y1, x0:x1] = clair[y0:y1, x0:x1] if len(v) > 4 and v[4] == 'c' else True
garde = faux & bande & ~vrai
# on déborde un peu sur le vrai Pom' (les bras partent de son corps), et on adoucit le bord
m = Image.fromarray((garde * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
a = np.array(m).astype(float)[..., None] / 255
out = R * (1 - a) + B * a
Image.fromarray(out.astype(np.uint8)).save(sortie)
print(sortie)
