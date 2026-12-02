# La mer rouge : le vrai Pom' sur l'illustration sans Pom' de Mathieu (sources/mer-vide.jpg), à la place du faux Pom'
# du brouillon (sources/mer-brouillon.jpg), puis recadré sur la scène (l'image a de grandes marges blanches).
#   python3 outils/logos/mer-pom.py <sortie.png>   (serveur à la racine du site : python3 -m http.server 8765)
#   puis : python3 outils/logos/illustration.py <sortie.png> mer
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ICI = os.path.dirname(os.path.abspath(__file__))
POSE = '{"aG":200,"bG":-25,"mainG":"paume","aD":-38,"bD":25,"mainD":"paume","sourcils":14,"chapRot":6}'
PLACE = '{"x":515,"y":255,"s":0.61,"r":-7,"ombreX":555,"ombreY":850,"ombreRx":105,"ombreRy":16}'
sortie = sys.argv[1]
tmp = tempfile.mkdtemp()
Image.new('RGB', (1024, 1024), (255, 0, 255)).save(os.path.join(tmp, 'magenta.png'))
for fond, out in [(os.path.join(ICI, 'sources/mer-vide.jpg'), 'pom.png'), (os.path.join(tmp, 'magenta.png'), 'pom-m.png')]:
    subprocess.run(['node', os.path.join(ICI, 'pom-pose.js'), '1', fond, os.path.join(tmp, out), POSE, PLACE], check=True)
J = np.array(Image.open(os.path.join(tmp, 'pom.png')).convert('RGB'))
M = np.array(Image.open(os.path.join(tmp, 'pom-m.png')).convert('RGB')).astype(int)
# l'intérieur de Pom' juste sous le blanc pur : ses gants ne deviennent pas transparents avec le ciel
interieur = nd.binary_erosion(nd.binary_fill_holes(np.abs(M - [255, 0, 255]).max(axis=2) > 60), iterations=2)
J[interieur] = np.minimum(J[interieur], 236)
# un carré de 912 px autour de la scène (x 64-960, y 139-947)
Image.fromarray(J).crop((56, 93, 968, 1005)).resize((1024, 1024), Image.LANCZOS).save(sortie)
print(sortie)
