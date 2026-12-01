# Mat en un : le calque de premier plan (les fleurs en bas à gauche), à poser par-dessus Pom'.
# Dans le coin en bas à gauche, tout ce qui n'est pas le sable du sentier, d'un seul tenant avec le coin.
#   python3 outils/logos/mat1-premier-plan.py <fond.png> <sortie.png>
import sys
import numpy as np
from PIL import Image, ImageFilter

src, sortie = sys.argv[1], sys.argv[2]
a = np.array(Image.open(src).convert('RGB')).astype(int)
H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
sable = (r > 190) & (g > 160) & (b > 95) & (b < 190) & (r - b > 45) & (r - g < 55)
zone = np.zeros((H, W), bool)
yy, xx = np.mgrid[0:H, 0:W]
zone[(yy > 740) & (xx < 470)] = True
plante = zone & ~sable
# d'un seul tenant avec le coin en bas à gauche
pris = np.zeros_like(plante)
pris[H - 60:, :40] = plante[H - 60:, :40]
while True:
    n = pris.copy()
    n[1:, :] |= pris[:-1, :]; n[:-1, :] |= pris[1:, :]; n[:, 1:] |= pris[:, :-1]; n[:, :-1] |= pris[:, 1:]
    n &= plante
    if (n == pris).all():
        break
    pris = n
m = Image.fromarray((pris * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
m = m.filter(ImageFilter.GaussianBlur(0.8))
im = Image.fromarray(a.astype(np.uint8)).convert('RGBA')
im.putalpha(m)
im.save(sortie)
print(sortie, int(pris.sum()), 'pixels')
