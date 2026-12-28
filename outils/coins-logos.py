#!/usr/bin/env python3
"""Remplir les coins arrondis transparents d'une image carrée (logo d'un jeu), pour qu'elle remplisse son cadre :
les zones transparentes qui touchent un coin sont repeintes à partir des pixels voisins (OpenCV, inpainting).

    python3 outils/coins-logos.py <image> <sortie.webp>      (pip install opencv-python-headless)"""
import sys, numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGBA'))
a = im[..., 3]
mask = (a < 250).astype(np.uint8) * 255
# seulement les coins (les zones transparentes qui touchent un coin), pas l'intérieur
h, w = a.shape
n, lab = cv2.connectedComponents(mask)
keep = np.zeros_like(mask)
for y, x in ((0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)):
    if mask[y, x]:
        keep[lab == lab[y, x]] = 255
keep = cv2.dilate(keep, np.ones((3, 3), np.uint8), iterations=2)
rgb = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2BGR)
out = cv2.inpaint(rgb, keep, 9, cv2.INPAINT_TELEA)
out = cv2.cvtColor(out, cv2.COLOR_BGR2RGB)
Image.fromarray(out).save(dst, 'WEBP', quality=90, method=6)
print(src, int((keep > 0).sum()), 'pixels refaits')
