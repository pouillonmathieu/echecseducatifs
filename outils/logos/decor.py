# Le décor (fond) du chemin d'un chapitre de l'aventure, en trois blocs empilés :
#   aventure/decors/<chapitre>-haut.webp    l'entrée du chapitre (largeur 1200)
#   aventure/decors/<chapitre>-milieu.webp  répété verticalement autant qu'il faut (largeur 1024)
#   aventure/decors/<chapitre>-bas.webp     l'arrivée (largeur 1200)
#   python3 outils/logos/decor.py <chapitre> <haut> <bas> <milieu> [<milieu 2> …]
# (<image>:miroir : l'image retournée gauche-droite, pour alterner les côtés des décors)
# Les blocs du milieu (carrés) sont mis bout à bout et fondus l'un dans l'autre (chaque raccord sur 1/12 de la hauteur),
# le dernier dans le premier : le milieu se répète sans couture, même si les images d'origine ne se raccordent pas tout
# à fait. Les raccords entre le haut, le milieu et le bas sont adoucis par la page (aventure/aventure.css, .decor).
# Les originaux sont gardés dans outils/logos/sources/decor-<chapitre>-*.<ext>. Puis ajouter le chapitre à DECORS dans
# aventure/carte.js (et augmenter son numéro quand une image change).
import os, shutil, sys
import numpy as np
from PIL import Image

chapitre, haut, bas, *milieux = sys.argv[1:]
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

def fondre(a, b, h):  # a puis b, le bas de a fondu dans le haut de b sur h lignes
    t = np.linspace(0, 1, h)[:, None, None]
    return np.concatenate([a[:-h], a[-h:] * (1 - t) + b[:h] * t, b[h:]])

L = 1024
blocs = [charger(p, L) for p in milieux]
h = round(blocs[0].shape[0] / 12)
bande = blocs[0]
for b in blocs[1:]:
    bande = fondre(bande, b, h)
# le bas de la bande fondu dans son haut : on retire les h dernières lignes, mêlées au début
t = np.linspace(0, 1, h)[:, None, None]
bande = np.concatenate([bande[-h:] * (1 - t) + bande[:h] * t, bande[h:-h]])
sorties = {
    'milieu': Image.fromarray(bande.round().astype(np.uint8)),
    'haut': Image.fromarray(charger(haut, 1200).round().astype(np.uint8)),
    'bas': Image.fromarray(charger(bas, 1200).round().astype(np.uint8)),
}
for nom, im in sorties.items():
    s = os.path.join(dossier, f'{chapitre}-{nom}.webp')
    im.save(s, 'WEBP', quality=80, method=6)
    print(s, im.size, os.path.getsize(s) // 1024, 'Ko')
for nom, p in [('haut', haut), ('bas', bas)] + [(f'milieu-{i + 1}', p) for i, p in enumerate(milieux) if not p.endswith(':miroir')]:
    copie = os.path.join(racine, 'outils', 'logos', 'sources', f'decor-{chapitre}-{nom}' + os.path.splitext(p)[1])
    if os.path.abspath(p) != os.path.abspath(copie):
        shutil.copy(p, copie)
