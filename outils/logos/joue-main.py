# Joue le coup : le vrai Pom' pincé par le chapeau, avec la main du brouillon de Mathieu.
#   python3 outils/logos/joue-main.py <sortie.png>   (serveur à la racine du site : python3 -m http.server 8765)
# 1. le fond : l'illustration sans Pom' (sources/joue-vide.jpg), sa main ouverte effacée (tout le ciel, au-dessus de y = 625) ;
# 2. le vrai Pom' (pom-pose.js), les bras levés, penché, avec une ombre ; aussi sur fond magenta, pour sa silhouette ;
# 3. par-dessus : la main du brouillon (sources/joue-brouillon.jpg : la peau, ongles compris, et son contour), et
#    les traits de mouvement du brouillon qui ne tombent pas sur le vrai Pom' ;
# 4. le bout de l'index redessiné (caché par la pomme dans le brouillon) ;
# 5. l'intérieur de Pom' passe sous le blanc pur (ses gants restent opaques), puis : illustration.py <sortie> joue trous
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ICI = os.path.dirname(os.path.abspath(__file__))
POSE = '{"aG":195,"bG":-25,"mainG":"paume","aD":-35,"bD":25,"mainD":"paume","sourcils":14,"chapRot":3}'
PLACE = '{"x":505,"y":248,"s":0.62,"r":-3,"ombreX":570,"ombreY":862,"ombreRx":105,"ombreRy":15}'
sortie = sys.argv[1]
tmp = tempfile.mkdtemp()
V = np.array(Image.open(os.path.join(ICI, 'sources/joue-vide.jpg')).convert('RGB'))
B = np.array(Image.open(os.path.join(ICI, 'sources/joue-brouillon.jpg')).convert('RGB')).astype(int)
F = V.copy(); F[:625] = 255
Image.fromarray(F).save(os.path.join(tmp, 'fond.png'))
Image.new('RGB', (1024, 1024), (255, 0, 255)).save(os.path.join(tmp, 'magenta.png'))
for fond, out in [('fond.png', 'pom.png'), ('magenta.png', 'pom-m.png')]:
    subprocess.run(['node', os.path.join(ICI, 'pom-pose.js'), '1', os.path.join(tmp, fond), os.path.join(tmp, out), POSE, PLACE], check=True)

# la main : la peau (composantes assez grandes, et les petites qui les touchent : les ongles), élargie à son contour
R, G, Bl = B[..., 0], B[..., 1], B[..., 2]
peau = (R > 130) & (R - Bl > 25) & (R >= G) & (G >= Bl - 5) & (R - G < 95) & (B.min(axis=2) < 245)
peau[560:] = False
lab, n = nd.label(nd.binary_opening(peau, iterations=1))
grand = np.isin(lab, 1 + np.nonzero(nd.sum(peau, lab, range(1, n + 1)) > 1200)[0])
lab2, _ = nd.label(peau)
voisins = np.unique(lab2[nd.binary_dilation(grand, iterations=10) & peau]); voisins = voisins[voisins > 0]
main = nd.binary_fill_holes(nd.binary_dilation(np.isin(lab2, voisins) | grand, iterations=6))
main &= ~((B[..., 0] > 60) & (B[..., 1] < 0.45 * B[..., 0]) & (B[..., 2] < 0.5 * B[..., 0]))  # pas la pomme rouge du faux Pom'

# les traits de mouvement : les petits traits sombres du brouillon absents du fond, hors de la main
M = np.array(Image.open(os.path.join(tmp, 'pom-m.png')).convert('RGB')).astype(int)
silhouette = np.abs(M - [255, 0, 255]).max(axis=2) > 60
vrai = nd.binary_dilation(silhouette, iterations=10)
d = (np.abs(B - F.astype(int)).max(axis=2) > 60) & (B.min(axis=2) < 150)
lab, n = nd.label(d, structure=np.ones((3, 3)))
traits = np.zeros_like(d)
for i, s in enumerate(nd.find_objects(lab)):
    c = lab[s] == i + 1
    h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
    if not (15 < c.sum() < 1500 and max(h, w) > 18) or (main[s] & c).any() or (vrai[s] & c).any():
        continue
    if (s[0].start > 400 and s[0].stop < 460 and s[1].start > 470 and s[1].stop < 560) or (s[0].start > 600 and s[1].start > 640):
        continue  # les yeux du faux Pom', les traits près du pion et du cavalier
    traits[s] |= c
traits = nd.binary_dilation(traits, iterations=2) & (B.min(axis=2) < 235) | traits

P = np.array(Image.open(os.path.join(tmp, 'pom.png')).convert('RGB')).astype(float)
a = np.array(Image.fromarray(((main | traits) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(float)[..., None] / 255
out = (P * (1 - a) + B * a).astype(np.uint8)
interieur = nd.binary_erosion(nd.binary_fill_holes(silhouette), iterations=2)
out[interieur] = np.minimum(out[interieur], 236)
# le bout de l'index : dans le brouillon, il passe derrière la pomme du faux Pom' ; on redessine son côté droit, arrondi
# (comme sur le dessin sans Pom'), devant le chapeau
im = Image.fromarray(out)
K = 8  # suréchantillonnage
def courbe(pts, n=40):
    # Catmull-Rom à travers les points
    p = [pts[0]] + pts + [pts[-1]]; r = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            r.append(tuple(0.5 * ((2 * p[i][k]) + (-p[i-1][k] + p[i+1][k]) * t + (2*p[i-1][k] - 5*p[i][k] + 4*p[i+1][k] - p[i+2][k]) * t*t + (-p[i-1][k] + 3*p[i][k] - 3*p[i+1][k] + p[i+2][k]) * t**3) for k in range(2)))
    return r + [pts[-1]]
bord = courbe([(461, 362), (461.5, 376), (464, 390), (462, 404), (454, 417), (443, 426), (433, 430)])
x0, y0, x1, y1 = 400, 350, 500, 450
zone = im.crop((x0, y0, x1, y1)).resize(((x1-x0)*K, (y1-y0)*K), Image.LANCZOS)
d = ImageDraw.Draw(zone)
S = lambda pts: [((x - x0) * K, (y - y0) * K) for x, y in pts]
peau = S(bord + [(429, 427), (435, 415), (443, 400), (449, 384), (453, 376), (455, 362)])
d.polygon(peau, fill=(196, 134, 96))
# un léger reflet plus clair vers l'intérieur, comme sur les autres doigts
d.polygon(S(courbe([(454, 382), (458, 395), (455, 409), (446, 417), (437, 422)]) + [(434, 418), (442, 409), (447, 397), (449, 384)]), fill=(214, 152, 112))
d.line(S(bord), fill=(12, 6, 6), width=int(4.6 * K), joint='curve')
for x, y in [bord[0], bord[-1]]:
    r = 2.3 * K; cx, cy = (x - x0) * K, (y - y0) * K
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(12, 6, 6))
im.paste(zone.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
im.save(sortie)
print(sortie)
