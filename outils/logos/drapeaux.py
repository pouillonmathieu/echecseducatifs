# Les drapeaux animés du décor de l'aventure. Appelé par decor.py et element.py juste avant d'enregistrer une image de
# aventure/decors/ : si l'image a des drapeaux (outils/logos/drapeaux.json : leur boîte et leur façon de flotter), on
# les découpe (la toile seule : ce qui, dans la boîte, est vert ou doré et s'écarte de la couleur du fond tout autour,
# avec son blason et son contour ; le mât, la barre et la pierre voisine restent dans le fond, immobiles), on les enregistre à part (aventure/decors/drapeaux/<image>-<n>.webp), et
# on les efface de l'image : le trou est bouché par diffusion des couleurs voisines (ou rendu transparent, pour un
# élément détouré). Leur place est écrite dans aventure/decors/drapeaux.js, que la carte lit pour les reposer
# par-dessus et les faire flotter (aventure/carte.js, aventure/aventure.css).
import json, os, re
import numpy as np
from PIL import Image
from scipy import ndimage

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
CONFIG = json.load(open(os.path.join(ICI, 'drapeaux.json'), encoding='utf-8'))
DOSSIER = os.path.join(RACINE, 'aventure', 'decors', 'drapeaux')
JS = os.path.join(RACINE, 'aventure', 'decors', 'drapeaux.js')


def _masque(rgb, alpha, teinte='vert'):
    # la toile seule (pas le mât, la barre ni la pierre voisine, qui restent immobiles dans le fond) : ce qui est vert ou
    # doré (le liseré) et s'écarte nettement de la couleur du fond tout autour (la médiane du pourtour de la boîte :
    # herbe, pierre ; pour un élément détouré, le fond est transparent) ; ses trous (le blason) bouchés ; élargie d'1 px
    # pour garder son contour
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    bord = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(int)
    abord = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
    if (abord < 128).mean() > 0.5:
        differe = alpha > 128
    else:
        differe = np.abs(rgb.astype(int) - np.median(bord, axis=0)).sum(axis=2) > 60
    # (teinte : la couleur de la toile, vert, bleu ou violet ; pour une toile bleue ou violette, le vert de l'herbe n'est
    # jamais pris)
    if teinte == 'bleu':
        toile = (b - r > 30) & (b - g > 5)
    elif teinte == 'violet':
        toile = (r - g > 12) & (b - g > 30)
    elif teinte == 'framboise':
        toile = (r - g > 70) & (r - b > 40) & (b - g > 5)
    else:
        toile = (g - r > 6) & (g - b > 15)
    dore = (r >= g - 5) & (r - b > 70) & ((r + g + b) / 3 > 110)
    # (pour une toile bleue : le bleu, refermé (les blasons et les plis bouchés) puis élargi de 3 px pour son liseré beige et
    # son contour ; jamais l'herbe jaunie par le soleil autour, qui faisait une aura)
    if teinte in ('bleu', 'violet', 'framboise'):
        m = toile & (alpha > 128)
        m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=3))
        # (le violet a un liseré doré plus large et un contour plus épais : 6 px)
        m = ndimage.binary_dilation(m, iterations=6 if teinte in ('violet', 'framboise') else 3) & (alpha > 128)
        if teinte in ('violet', 'framboise'):  # (et, tout près, ce qui se distingue du fond : les pointes du contour des fanions)
            m |= differe & ndimage.binary_dilation(m, iterations=8) & (alpha > 128)
        lab, n = ndimage.label(m)
        if not n:
            return None
        tailles = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        return np.isin(lab, 1 + np.nonzero(tailles > 0.08 * tailles.max())[0])
    else:
        m = differe & (toile | dore) & (alpha > 128)
    m = ndimage.binary_opening(m, iterations=1)
    lab, n = ndimage.label(ndimage.binary_closing(m, iterations=1))
    if not n:
        return None
    tailles = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    m = np.isin(lab, 1 + np.nonzero(tailles > 0.08 * tailles.max())[0])
    m = ndimage.binary_fill_holes(m)
    return ndimage.binary_dilation(m, iterations=1) & (alpha > 0)


def _boucher(rgb, trou):
    # diffusion : chaque pixel du trou prend la moyenne de ses voisins, jusqu'à ce que ça se stabilise
    out = rgb.astype(float).copy()
    connu = ~trou
    out[trou] = out[connu].mean(axis=0)
    for _ in range(400):
        moy = (np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4
        out[trou] = moy[trou]
    return out


def retirer(nom, im):
    """im : image PIL (RGB ou RGBA) finale ; rend l'image sans ses drapeaux (et enregistre les drapeaux)."""
    liste = CONFIG.get(nom)
    if not liste:
        return im
    os.makedirs(DOSSIER, exist_ok=True)
    detoure = im.mode == 'RGBA'
    a = np.array(im.convert('RGBA'))
    H, W = a.shape[:2]
    places = []
    for k, d in enumerate(liste, 1):
        x0, y0, x1, y1 = d['boite']
        zone = a[y0:y1, x0:x1]
        m = _masque(zone[..., :3], zone[..., 3], d.get('teinte', 'vert'))
        if m is None:
            print('pas de drapeau dans', nom, d['boite'])
            continue
        ys, xs = np.nonzero(m)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        sprite = zone[by0:by1, bx0:bx1].copy()
        douce = ndimage.gaussian_filter(m[by0:by1, bx0:bx1].astype(float), 0.6)
        sprite[..., 3] = (np.minimum(sprite[..., 3] / 255, np.clip(douce * 1.6, 0, 1)) * 255).astype(np.uint8)
        fichier = f'{nom}-{k}.webp'
        Image.fromarray(sprite).save(os.path.join(DOSSIER, fichier), 'WEBP', quality=90, method=6)
        # l'effacer de l'image
        trou = np.zeros((H, W), bool)
        trou[y0:y1, x0:x1] = ndimage.binary_dilation(m, iterations=2)
        if detoure:
            a[trou, 3] = 0
        else:
            m0 = max(0, y0 - 12), min(H, y1 + 12), max(0, x0 - 12), min(W, x1 + 12)
            bloc = a[m0[0]:m0[1], m0[2]:m0[3], :3]
            a[m0[0]:m0[1], m0[2]:m0[3], :3] = np.clip(_boucher(bloc, trou[m0[0]:m0[1], m0[2]:m0[3]]), 0, 255).astype(np.uint8)
        places.append({'src': f'drapeaux/{fichier}', 'type': d['type'], 'x': round(100 * (x0 + bx0) / W, 3), 'y': round(100 * (y0 + by0) / H, 3),
                       'l': round(100 * (bx1 - bx0) / W, 3), 'h': round(100 * (by1 - by0) / H, 3)})
    # la place des drapeaux, pour la carte
    tout = {}
    if os.path.exists(JS):
        t = re.search(r'=\s*(\{.*\});', open(JS, encoding='utf-8').read(), re.S)
        if t:
            tout = json.loads(t.group(1))
    tout[nom] = {'l': W, 'h': H, 'drapeaux': places}
    with open(JS, 'w', encoding='utf-8') as f:
        f.write('/* Fait par outils/logos/drapeaux.py : les drapeaux de chaque image du décor (en % de l\'image), reposés par la carte\n'
                '   par-dessus l\'image et animés (aventure/carte.js). Ne pas modifier à la main. */\n')
        f.write('window.DRAPEAUX = ' + json.dumps(tout, ensure_ascii=False, indent=1) + ';\n')
    print(nom, ':', len(places), 'drapeau(x)')
    return Image.fromarray(a) if detoure else Image.fromarray(a[..., :3])
