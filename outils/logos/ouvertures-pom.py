# Quiz des ouvertures : le vrai Pom' assis dans le fauteuil du jeu télévisé (l'illustration sans Pom' de Mathieu,
# sources/ouvertures-vide.jpg), les mains posées sur le pupitre, comme le faux Pom' du brouillon
# (sources/ouvertures-brouillon.jpg).
#   python3 outils/logos/ouvertures-pom.py <sortie.png>   (serveur à la racine du site : python3 -m http.server 8765)
#   puis : python3 outils/logos/illustration.py <sortie.png> ouvertures
# Les bras du brouillon passent devant le corps (noir sur noir) : on prend les vrais bras du moteur (sans mains), visés
# vers les poignets des gants du brouillon, et les gants du brouillon, à plat sur le pupitre. L'ordre des calques : le
# fond, le corps de Pom' (sans bras), le pupitre et l'accoudoir droit (remis devant lui), ses bras, puis les gants.
import json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ICI = os.path.dirname(os.path.abspath(__file__))
X, Y, S = 664, 37, 1.08   # placement : (507, 44) de Pom' en (X, Y), à l'échelle S
PLACE = json.dumps({'x': X, 'y': Y, 's': S, 'ombreX': -100, 'ombreY': -100, 'ombreRx': 1, 'ombreRy': 1})
VIDE = os.path.join(ICI, 'sources/ouvertures-vide.jpg')


def viser(c, ecranX, ecranY, dire, b):
    """un bras (G : à gauche de l'image) dont le poignet va en (ecranX, ecranY), comme viserBras du moteur"""
    ex, ey = (442, 580) if c == 'G' else (580, 566)
    tx, ty = (ecranX - X) / S + 507, (ecranY - Y) / S + 44
    a = math.degrees(math.atan2(ty - ey, tx - ex))
    if c == 'G' and a < 0:
        a += 360
    L = math.hypot(tx - ex, ty - ey)
    return {'a' + c: a, 'b' + c: b, 'lg' + c: L / 138, 'p' + c: dire - a - math.degrees(math.atan2(-b, L / 2))}


# le bras droit de l'image passe devant le corps
pose = {'sansMains': 1, 'devantD': 1, **viser('G', 444, 676, 160, -18), **viser('D', 694, 712, 160, 22)}
sortie = sys.argv[1]
tmp = tempfile.mkdtemp()
rendus = {}
for nom, p in [('bras', pose), ('corps', {**pose, 'sansBras': 1, 'devantD': 0})]:
    f = os.path.join(tmp, nom + '.png')
    subprocess.run(['node', os.path.join(ICI, 'pom-pose.js'), '1', VIDE, f, json.dumps(p), PLACE], check=True)
    rendus[nom] = np.array(Image.open(f).convert('RGB')).astype(float)
V = np.array(Image.open(VIDE).convert('RGB')).astype(float)
B = np.array(Image.open(os.path.join(ICI, 'sources/ouvertures-brouillon.jpg')).convert('RGB')).astype(float)

# devant Pom' : la barre du pupitre et l'accoudoir droit (les zones claires entre leurs traits noirs, à partir de
# points choisis), et le flanc sombre du pupitre (il se confond avec le fond : tracé à la main)
lab, _ = nd.label(V.max(axis=2) > 75)
devant = np.zeros(lab.shape, bool)
for x, y in [(520, 745), (545, 770), (810, 740), (760, 755), (710, 805), (760, 880), (785, 900), (740, 850)]:
    devant |= lab == lab[y, x]
flanc = Image.new('L', (1024, 1024))
ImageDraw.Draw(flanc).polygon([(440, 740), (515, 748), (532, 755), (567, 805), (603, 880), (610, 910), (603, 937), (585, 943), (500, 930), (455, 912), (440, 900)], fill=255)
devant = nd.binary_dilation(devant | (np.array(flanc) > 0), iterations=3)

bras = np.abs(rendus['bras'] - rendus['corps']).max(axis=2) > 12
out = rendus['corps'].copy()
out[devant] = V[devant]
out[bras] = rendus['bras'][bras]
# les gants du brouillon : le blanc qui a changé par rapport au dessin vide (pas la barre claire du pupitre), d'un
# seul tenant, trous bouchés, élargi à son contour
change = np.abs(B - V).max(axis=2) > 40
gants = np.zeros(change.shape, bool)
for x0, y0, x1, y1 in [(285, 640, 460, 730), (525, 680, 705, 790)]:
    w = nd.binary_closing((B[y0:y1, x0:x1].min(axis=2) > 165) & change[y0:y1, x0:x1], iterations=5)
    lab, n = nd.label(w)
    w = nd.binary_fill_holes(lab == 1 + np.argmax(nd.sum(w, lab, range(1, n + 1))))
    gants[y0:y1, x0:x1] |= w
gants = nd.binary_dilation(gants, iterations=4) & (change | nd.binary_dilation(gants, iterations=1))
out[gants] = B[gants]
Image.fromarray(out.astype(np.uint8)).save(sortie)
print(sortie)
