# Coller les bras et les mains d'un brouillon (un faux Pom') sur le vrai Pom' rendu sans bras (pom-pose.js, sansBras).
# Le faux Pom' est ce qui change entre le brouillon et l'illustration sans Pom' ; on garde, dans une bande de hauteur,
# ce qui dépasse de la silhouette du vrai Pom' : les bras et les gants.
#   python3 mains-brouillon.py <brouillon> <fond sans Pom'> <vrai Pom' sans bras.png> <le même, sur fond magenta.png>
#                              <ymin> <ymax> <sortie.png> [x:ymax : à gauche de x, la bande s'arrête plus haut]
import sys
import numpy as np
from PIL import Image, ImageFilter

brouillon, fond, rendu, masque, ymin, ymax, sortie = sys.argv[1:4] + [sys.argv[4], int(sys.argv[5]), int(sys.argv[6]), sys.argv[7]]
B = np.array(Image.open(brouillon).convert('RGB')).astype(int)
F = np.array(Image.open(fond).convert('RGB')).astype(int)
R = np.array(Image.open(rendu).convert('RGB')).astype(int)
lisse = lambda m, r: np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(r))) > 128
faux = lisse(np.abs(B - F).max(axis=2) > 40, 5)        # le faux Pom' du brouillon
M = np.array(Image.open(masque).convert('RGB')).astype(int)
vrai = np.abs(M - [255, 0, 255]).max(axis=2) > 60        # le vrai Pom' (rendu sur fond magenta)
bande = np.zeros_like(faux); bande[ymin:ymax] = True
if len(sys.argv) > 8:  # à gauche, on ne garde que le coude (pas le bord du corps du faux Pom', plus large)
    xg, yg = map(int, sys.argv[8].split(':'))
    bande[yg:, :xg] = False
garde = faux & bande & ~vrai
# on déborde un peu sur le vrai Pom' (les bras partent de son corps), et on adoucit le bord
m = Image.fromarray((garde * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
a = np.array(m).astype(float)[..., None] / 255
out = R * (1 - a) + B * a
Image.fromarray(out.astype(np.uint8)).save(sortie)
print(sortie)
