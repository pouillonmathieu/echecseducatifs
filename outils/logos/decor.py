# Le décor (fond) du chemin d'un chapitre de l'aventure, en trois blocs empilés :
#   aventure/decors/<chapitre>-haut.webp    l'entrée du chapitre (largeur 1200)
#   aventure/decors/<chapitre>-milieu.webp  répété verticalement autant qu'il faut (largeur 1024)
#   aventure/decors/<chapitre>-bas.webp     l'arrivée (largeur 1200)
#   python3 outils/logos/decor.py <chapitre> <haut> <bas> <milieu> [<milieu 2> …]
# (<image>:miroir : l'image retournée gauche-droite, pour alterner les côtés des décors ; fin:<f> : la bande du milieu
#  s'arrête à la fraction f de la hauteur du dernier bloc : comme elle est calée en bas (au-dessus de l'arrivée), on
#  choisit ainsi ce qui précède l'arrivée, pour ne pas y empiler les mêmes décors ; bas-coupe:<f> : on retire la part f
#  du haut de l'arrivée, quand ses décors du haut font doublon avec ceux du milieu ; haut-garde:<f> : on ne garde que la
#  part f du haut de l'entrée, pour retirer ce qui est au bas (des haies dans les coins, qui se verraient dans le fondu) ;
#  uniforme : l'éclairage de l'herbe des blocs du milieu est égalisé (une tache de soleil dans un coin se verrait à
#  chaque répétition) : on retire ses variations très lentes, mesurées sur l'herbe seule)
# Les blocs du milieu (carrés) sont mis bout à bout, et le dernier raccordé au premier : le milieu se répète sans couture,
# même si les images d'origine ne se raccordent pas tout à fait. Chaque raccord est une découpe (sur 1/5 de la hauteur) :
# pour chaque colonne, on passe d'une image à l'autre là où elles se ressemblent le plus, en suivant une ligne continue
# (programmation dynamique), avec un fondu de quelques pixels seulement : un buisson ou une haie vient entier de l'une
# ou de l'autre, au lieu d'apparaître en transparence. Les raccords entre le haut, le milieu et le bas sont adoucis par la page (aventure/aventure.css, .decor).
# Les originaux sont gardés dans outils/logos/sources/decor-<chapitre>-*.<ext>. Puis ajouter le chapitre à DECORS dans
# aventure/carte.js (et augmenter son numéro quand une image change).
import os, shutil, sys
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith(('fin:', 'bas-coupe:', 'haut-garde:')) and a != 'uniforme']
uniforme = 'uniforme' in sys.argv[1:]
garde = next((float(a[11:]) for a in sys.argv[1:] if a.startswith('haut-garde:')), 1)
coupe = next((float(a[10:]) for a in sys.argv[1:] if a.startswith('bas-coupe:')), 0)
fin = next((float(a[4:]) for a in sys.argv[1:] if a.startswith('fin:')), None)
chapitre, haut, bas, *milieux = args
racine = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
dossier = os.path.join(racine, 'aventure', 'decors')
os.makedirs(dossier, exist_ok=True)

def charger(p, largeur):
    miroir = p.endswith(':miroir')
    p = p[:-7] if miroir else p
    im = Image.open(p).convert('RGB')
    if miroir:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return np.asarray(im.resize((largeur, round(im.size[1] * largeur / im.size[0])), Image.LANCZOS)).astype(float)

from scipy import ndimage

def couture(x, y):
    # x et y : deux bandes de même taille (h lignes) qui se recouvrent ; rend un masque (0 : x, 1 : y) qui passe de
    # l'une à l'autre là où elles se ressemblent le plus, le long d'une ligne continue de gauche à droite
    e = np.abs(x - y).sum(axis=2)
    e = ndimage.uniform_filter(e, 5)
    hh, w = e.shape
    marge = hh // 6  # (pas trop près des bords de la bande)
    e[:marge] += 1e6; e[-marge:] += 1e6
    cout = e.copy(); d = np.zeros((hh, w), int)
    for c in range(1, w):
        p = cout[:, c - 1]
        haut = np.r_[np.inf, p[:-1]]; bas = np.r_[p[1:], np.inf]
        m = np.stack([haut, p, bas]); k = m.argmin(axis=0)
        cout[:, c] += m[k, np.arange(hh)]; d[:, c] = k - 1
    lig = np.zeros(w, int); lig[-1] = cout[:, -1].argmin()
    for c in range(w - 1, 0, -1):
        lig[c - 1] = lig[c] + d[lig[c], c]
    masque = (np.arange(hh)[:, None] >= lig[None, :]).astype(float)
    return ndimage.gaussian_filter(masque, 2.5)[:, :, None]

def fondre(a, b, h):  # a puis b, le bas de a (h lignes) raccordé au haut de b
    m = couture(a[-h:], b[:h])
    return np.concatenate([a[:-h], a[-h:] * (1 - m) + b[:h] * m, b[h:]])

L = 1024
blocs = [charger(p, L) for p in milieux]
if uniforme:
    # la lumière lente de l'herbe (moyenne très floue, sur les pixels d'herbe seulement), ramenée à celle de tous les blocs
    def lumiere(x):
        r, g, b = x[..., 0], x[..., 1], x[..., 2]
        herbe = ((g - r > 8) & (g - b > 40)).astype(float)
        f = lambda a: ndimage.gaussian_filter(a, 45, mode='wrap')
        return np.stack([f(x[..., c] * herbe) for c in range(3)], axis=2) / np.maximum(f(herbe), 1e-3)[..., None]
    lum = [lumiere(x) for x in blocs]
    cible = np.mean([l.mean(axis=(0, 1)) for l in lum], axis=0)
    blocs = [np.clip(x - l + cible, 0, 255) for x, l in zip(blocs, lum)]
h = round(blocs[0].shape[0] / 5)
bande = blocs[0]
for b in blocs[1:]:
    bande = fondre(bande, b, h)
# le bas de la bande fondu dans son haut : on retire les h dernières lignes, mêlées au début
m = couture(bande[-h:], bande[:h])
bande = np.concatenate([bande[-h:] * (1 - m) + bande[:h] * m, bande[h:-h]])
if fin is not None:  # (la bande se répète sans couture : on peut la faire tourner)
    H = blocs[0].shape[0]
    n = (len(blocs) - 1) * (H - h) + round(fin * H)
    bande = np.concatenate([bande[n:], bande[:n]])
sorties = {
    'milieu': Image.fromarray(bande.round().astype(np.uint8)),
    'haut': (lambda x: Image.fromarray(x[:round(garde * x.shape[0])].round().astype(np.uint8)))(charger(haut, 1200)),
    'bas': Image.fromarray(charger(bas, 1200)[round(coupe * 1200 * Image.open(bas).size[1] / Image.open(bas).size[0]):].round().astype(np.uint8)),
}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drapeaux  # (les drapeaux du décor, animés à part)
for nom, im in sorties.items():
    im = drapeaux.retirer(f'{chapitre}-{nom}', im)
    s = os.path.join(dossier, f'{chapitre}-{nom}.webp')
    im.save(s, 'WEBP', quality=80, method=6)
    print(s, im.size, os.path.getsize(s) // 1024, 'Ko')
for nom, p in [('haut', haut), ('bas', bas)] + [(f'milieu-{i + 1}', p) for i, p in enumerate(milieux) if not p.endswith(':miroir')]:
    copie = os.path.join(racine, 'outils', 'logos', 'sources', f'decor-{chapitre}-{nom}' + os.path.splitext(p)[1])
    if os.path.abspath(p) != os.path.abspath(copie):
        shutil.copy(p, copie)
