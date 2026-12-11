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
#  chaque répétition) : on retire ses variations très lentes, mesurées sur l'herbe seule ; segments : au lieu d'une bande
#  répétée, chaque bloc du milieu est recadré sur ses décors (aventure/decors/<chapitre>-seg-<n>.webp) et la carte les
#  empile entiers, un peu étirés ou tassés pour remplir le chapitre : rien n'est coupé au haut ni au bas, et il n'y a
#  pas de grande bande d'herbe vide ; entre eux, de l'herbe neutre répétée (<chapitre>-herbe.webp) ; l'outil écrit la
#  hauteur et la grille des décors de chaque bloc, à recopier dans SEGMENTS ; herbe-bas:<f> : cette herbe neutre est
#  prise dans la part f du haut de l'arrivée, quand les blocs n'ont pas assez d'herbe libre en haut : une bande trop
#  courte, répétée, ferait des rayures ; eclat : l'herbe du chapitre ramenée à la luminosité et à la vivacité de celle
#  du chapitre 2, une même correction pour toutes ses images, quand les images d'origine sont plus ternes)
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

args = [a for a in sys.argv[1:] if not a.startswith(('fin:', 'bas-coupe:', 'haut-garde:', 'herbe-bas:')) and a not in ('uniforme', 'segments', 'eclat')]
herbe_bas = next((float(a[10:]) for a in sys.argv[1:] if a.startswith('herbe-bas:')), None)
eclat = 'eclat' in sys.argv[1:]
uniforme = 'uniforme' in sys.argv[1:]
segments = 'segments' in sys.argv[1:]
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
def lignes_decor(x):
    # les lignes du bloc où les côtés (le quart gauche et le quart droit) ont des décors : plus de 2 % de pixels qui ne
    # sont pas de l'herbe
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    # (l'herbe : verte, même claire et jaunie par le soleil, mais pas foncée comme un arbre ou une haie)
    pas_herbe = ~((g - b > 45) & (g > r - 10)) | ((r + g + b) / 3 < 112)
    w = x.shape[1] // 4
    part = np.concatenate([pas_herbe[:, :w], pas_herbe[:, -w:]], axis=1).mean(axis=1)
    return np.nonzero(ndimage.uniform_filter1d(part, 5) > 0.02)[0]
sorties = {}
if segments:
    marge = 36
    grilles = []
    for k, x in enumerate(blocs, 1):
        l = lignes_decor(x)
        y0, y1 = max(0, l.min() - marge), min(x.shape[0], l.max() + 1 + marge)
        sorties[f'seg-{k}'] = Image.fromarray(x[y0:y1].round().astype(np.uint8))
        # la grille des décors du bloc (16 colonnes, cases carrées) : la carte n'y pose pas ses éléments de décor
        z = x[y0:y1]; r, g, b = z[..., 0], z[..., 1], z[..., 2]
        occupe = ~((g - b > 45) & (g > r - 10)) | ((r + g + b) / 3 < 112)
        c = z.shape[1] // 16
        lignes = [''.join('1' if occupe[i:i + c, j:j + c].mean() > 0.12 else '0' for j in range(0, 16 * c, c)) for i in range(0, z.shape[0], c)]
        grilles.append('/'.join(lignes))
        print(f'bloc {k} : lignes {y0} à {y1} gardées sur {x.shape[0]}')
    # l'herbe neutre : le plus grand morceau sans décor en haut d'un bloc, raccordé à lui-même (il se répète)
    x = max(blocs, key=lambda x: lignes_decor(x).min())
    herbe = x[:max(64, lignes_decor(x).min() - marge)]
    if herbe_bas:  # (herbe-bas:<f> : la part f du haut de l'arrivée, une grande prairie vide, quand les blocs n'en ont pas)
        y = charger(bas, 1024)
        a = y[:round(herbe_bas * y.shape[0])]
        if uniforme:  # (éclairée comme l'herbe des blocs : sinon chaque raccord fait une bande plus claire ou plus foncée)
            a = np.clip(a - lumiere(a) + cible, 0, 255)
        # (suivie de sa copie retournée gauche-droite, raccordée par une découpe : le motif se répète deux fois moins)
        b = a[:, ::-1]
        q = a.shape[0] // 4
        m = couture(a[-q:], b[:q])
        herbe = np.concatenate([a[:-q], a[-q:] * (1 - m) + b[:q] * m, b[q:]])
    hh = herbe.shape[0] // 4
    m = couture(herbe[-hh:], herbe[:hh])
    print('pour SEGMENTS (aventure/carte.js) :', ', '.join(f"{{ h: {o.size[1]} / 1024, grille: '{gr}' }}" for o, gr in zip([sorties[f'seg-{k}'] for k in range(1, len(blocs) + 1)], grilles)))
    sorties['herbe'] = Image.fromarray(np.concatenate([herbe[-hh:] * (1 - m) + herbe[:hh] * m, herbe[hh:-hh]]).round().astype(np.uint8))
else:
    sorties['milieu'] = Image.fromarray(bande.round().astype(np.uint8))
    # la grille des décors de la bande (comme pour les blocs), pour BANDES (aventure/carte.js)
    z = bande; r, g, b = z[..., 0], z[..., 1], z[..., 2]
    occupe = ~((g - b > 45) & (g > r - 10)) | ((r + g + b) / 3 < 112)
    c = z.shape[1] // 16
    lignes = [''.join('1' if occupe[i:i + c, j:j + c].mean() > 0.12 else '0' for j in range(0, 16 * c, c)) for i in range(0, z.shape[0], c)]
    print(f"pour BANDES (aventure/carte.js) : {{ h: {z.shape[0]} / {z.shape[1]}, grille: '{'/'.join(lignes)}' }}")
sorties.update({
    'haut': (lambda x: Image.fromarray(x[:round(garde * x.shape[0])].round().astype(np.uint8)))(charger(haut, 1200)),
    'bas': Image.fromarray(charger(bas, 1200)[round(coupe * 1200 * Image.open(bas).size[1] / Image.open(bas).size[0]):].round().astype(np.uint8)),
})
if eclat:
    # l'herbe de toutes les images du chapitre ramenée à la luminosité et à la vivacité moyennes de celle du chapitre 2
    # (le fou) : une seule correction pour tout le chapitre, décors compris, qui gardent leur harmonie
    LUM, VIF = 191.0, 0.625
    x = np.concatenate([np.array(im.convert('RGB'), float).reshape(-1, 3) for im in sorties.values()])
    r, g, b = x[:, 0], x[:, 1], x[:, 2]
    v = x[(g - r > 8) & (g - b > 40)]
    mx, mn = v.max(1), v.min(1)
    kv, ks = LUM / mx.mean(), VIF / ((mx - mn) / np.maximum(mx, 1)).mean()
    print(f'éclat : luminosité ×{kv:.3f}, vivacité ×{ks:.3f}')
    def aviver(im):
        a = np.array(im.convert('RGB'), float)
        m = a.max(axis=2, keepdims=True)
        a = (m - (m - a) * ks) * kv  # (les écarts au maximum, donc la saturation, ×ks ; puis tout ×kv)
        return Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8))
    sorties = {k: aviver(im) for k, im in sorties.items()}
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
