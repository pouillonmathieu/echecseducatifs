# Crok'Pom' : un liseré clair autour des traits de mouvement (les traits gris foncé autour de la tour et sous Pom'),
# dessinés dans les images du logo. Sur la tuile claire on ne le voit presque pas ; sur la tuile sombre du mode sombre,
# il fait ressortir les traits, qui sinon s'y perdent.
#   python3 outils/logos/crok-traits.py   (part de sources/crok-logo-sans-lisere.svg) → jeux/crok/logo.svg
import base64, io, os, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ICI = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(ICI, 'sources', 'crok-logo-sans-lisere.svg')
SORTIE = os.path.join(ICI, '..', '..', 'jeux', 'crok', 'logo.svg')
# les images qui portent des traits : 0 (la tour), 1 (sous Pom') ; dans la 1, les morceaux du corps de Pom' (à droite,
# x ≥ 290) ne sont pas des traits
IMAGES = {0: 9999, 1: 290}
LISERE = 7            # épaisseur, en pixels de l'image (≈ 1,2 px à l'écran sur la tuile d'un téléphone, 170 px)
COULEUR = (238, 240, 244)

s = open(SOURCE).read()
images = list(re.finditer(r'href="data:image/webp;base64,([^"]*)"', s))
for k, xmax in IMAGES.items():
    m = images[k]
    a = np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')).astype(int)
    lab, n = nd.label(a[..., 3] > 60)
    traits = np.zeros(lab.shape, bool)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        c = lab == i
        taille = c.sum()
        if taille < 150 or taille > 2500 or sl[1].start >= xmax:
            continue
        L = a[c][:, :3].mean()
        if 70 <= L <= 100:  # gris foncé : un trait (pas les éclaboussures beiges, ni l'ombre)
            traits |= c
    yy, xx = np.mgrid[-LISERE:LISERE + 1, -LISERE:LISERE + 1]
    halo = nd.binary_dilation(traits, structure=(xx ** 2 + yy ** 2) <= LISERE ** 2)
    # un bord doux : l'opacité du liseré baisse sur son dernier pixel
    bord = halo & ~nd.binary_erosion(halo)
    op = np.where(bord, 150, 235)
    ou = halo & (a[..., 3] < op)
    # sous le trait et son anticrénelage : on mélange le liseré derrière le pixel existant
    al = a[..., 3:] / 255
    rgb = a[..., :3] * al + np.array(COULEUR) * (1 - al)
    a[ou, :3] = rgb[ou]
    a[ou, 3] = np.maximum(a[ou, 3], op[ou])
    buf = io.BytesIO()
    Image.fromarray(a.astype(np.uint8)).save(buf, 'WEBP', lossless=True)
    s = s.replace(m.group(1), base64.b64encode(buf.getvalue()).decode(), 1)
    print('image', k, ':', int(traits.sum()), 'pixels de traits')
open(SORTIE, 'w').write(s)
print(os.path.normpath(SORTIE), os.path.getsize(SORTIE) // 1024, 'Ko')
