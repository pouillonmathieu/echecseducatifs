# L'aventure : la vignette de la carte de l'accueil. Le vrai Pom' sur l'illustration sans Pom' de Mathieu
# (sources/aventure-vide.jpg : le verger, le sentier, les pièces sur le banc, le coffre, la balance), à la place du faux
# Pom' du brouillon (sources/aventure-brouillon.jpg : il bondit sur le sentier en faisant coucou), avec les traits de
# rebond du brouillon (la poussière et l'étincelle sur le sentier) et une ombre sur le sentier.
#   python3 outils/logos/aventure-pom.py   (serveur à la racine du site : python3 -m http.server 8765)
#   → aventure/vignette.webp (1100 × 614)
import os, subprocess, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
VIDE, BROUILLON = os.path.join(ICI, 'sources/aventure-vide.jpg'), os.path.join(ICI, 'sources/aventure-brouillon.jpg')
# coucou de la main droite (à droite de l'image), l'autre bras ballant ; penché vers l'avant, comme en plein bond
POSE = '{"aD":-40,"bD":25,"mainD":"paume","aG":140,"bG":30,"chapRot":3,"regardX":4}'
PLACE = '{"x":347,"y":162,"s":0.47,"r":-10,"ombreX":421,"ombreY":675,"ombreRx":80,"ombreRy":14,"W":1376,"H":768}'

tmp = tempfile.mkdtemp()
subprocess.run(['node', os.path.join(ICI, 'pom-pose.js'), '1', VIDE, os.path.join(tmp, 'pom.png'), POSE, PLACE], check=True)
J = np.array(Image.open(os.path.join(tmp, 'pom.png')).convert('RGB'))
V = np.array(Image.open(VIDE).convert('RGB')).astype(int)
B = np.array(Image.open(BROUILLON).convert('RGB'))
# les traits de rebond du brouillon : ce qui change entre le brouillon et l'image vide, sous le faux Pom' et à gauche de
# son ombre (x 250-350, y 540-640), élargi d'un pixel pour garder l'anticrénelage
change = np.abs(B.astype(int) - V).max(axis=2) > 28
zone = np.zeros_like(change); zone[540:640, 250:350] = True
traits = nd.binary_dilation(change & zone, iterations=1)
# jamais par-dessus le vrai Pom' (ce qui a changé entre l'image vide et le rendu, ombre comprise)
pom = nd.binary_dilation(np.abs(J.astype(int) - V).max(axis=2) > 28, iterations=2)
traits &= ~pom
J[traits] = B[traits]
Image.fromarray(J).resize((1100, 614), Image.LANCZOS).save(os.path.join(RACINE, 'aventure', 'vignette.webp'), 'WEBP', quality=86, method=6)
print('aventure/vignette.webp')
