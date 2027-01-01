#!/usr/bin/env python3
"""La liste de tout ce que Pom' dit à voix haute dans l'aventure (leçons, tutoriels, phrase du début des jeux), pour fabriquer les fichiers
audio (outils/voix/LISEZMOI.md). Lit aventure/lecon.js et le tutoriel de js/aventure.js, remplace les quelques
variables par leurs valeurs possibles, et écrit outils/voix/phrases-<langue>.json : [{"cle": …, "texte": …}].
La clé est celle que calcule js/parole.js : le texte sans balises ni émojis, espaces réduits (fnv1a 32 bits)."""
import json, re, sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
LANGUE = sys.argv[1] if len(sys.argv) > 1 else 'fr'
EN = LANGUE == 'en'

# une chaîne JS : '…' ou `…`
CHAINE = r"""('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)"""
APPEL_T = re.compile(r"\bt\(\s*" + CHAINE + r"\s*,\s*" + CHAINE + r"\s*\)")

def js(s):
    return s[1:-1].replace("\\'", "'").replace('\\`', '`').replace('\\\\', '\\')

def normaliser(html):
    # (le texte entre <span class="sans-voix"> est affiché, pas lu : js/aventure.js l'enlève aussi)
    t = re.sub(r'<span class="sans-voix">.*?</span>', '', html, flags=re.S)
    t = re.sub(r'<[^>]+>', '', t)
    t = t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&nbsp;', ' ')
    t = re.sub('[\U0001F300-\U0001FAFF☀-➿️]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

def fnv(t):
    h = 0x811c9dc5
    for o in t.encode('utf-16-le'):
        pass
    # comme en JS : sur les unités UTF-16
    h = 0x811c9dc5
    for i in range(0, len(b := t.encode('utf-16-le')), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')

def chaines(source, avant):
    """les t(fr, en) précédés (sur la même ligne) par l'un des motifs de `avant`"""
    res = []
    for ligne in source.splitlines():
        if not any(re.search(a, ligne) for a in avant):
            continue
        for m in APPEL_T.finditer(ligne):
            res.append(js(m.group(2) if EN else m.group(1)))
    return res

def deplier(t, valeurs):
    """remplace ${X} par chacune de ses valeurs possibles"""
    m = re.search(r'\$\{(\w+)\}', t)
    if not m:
        return [t]
    if m.group(1) not in valeurs:
        raise SystemExit(f'variable inconnue ${{{m.group(1)}}} dans : {t}')
    return [x for v in valeurs[m.group(1)] for x in deplier(t[:m.start()] + str(v) + t[m.end():], valeurs)]

CHIFFRES = {'fr': ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'],
            'en': ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']}


def en_lettres(t, langue='fr'):
    """les chiffres en toutes lettres, pour la voix : « A 1 » serait lu « A one »"""
    return re.sub(r'\b\d\b', lambda m: CHIFFRES[langue][int(m.group())], t)


LETTRES = {'fr': {'A': 'ah', 'B': 'bé', 'C': 'cé', 'D': 'dé', 'E': 'eux', 'F': 'ef', 'G': 'gé', 'H': 'hache'},
           # en anglais, la lettre telle quelle (essai : « A one. » est bien lu « ay one », alors que « Ay » est lu « I »)
           'en': {c: c for c in 'ABCDEFGH'}}


def coordonnees(t, langue='fr'):
    """les lettres des colonnes comme on les dit (seules, elles sont lues en anglais, ou mal lues)"""
    return re.sub(r'\b[A-H]\b', lambda m: LETTRES[langue][m.group()], t)


def morceaux_aveugle():
    """les morceaux dont « À l'aveugle » fait ses phrases (jeux/aveugle/voix.js, morceaux()) : « Cavalier »,
    « Cavalier prend », « Pion E prend », « F 3 », « B, » (pour distinguer deux pièces), « promotion en dame »,
    « échec »… ; en anglais : « Knight », « Knight takes », « Pawn E takes », « promotes to a queen », « check »…"""
    if EN:
        noms, prend, roques, promo, echecs = ['King', 'Queen', 'Rook', 'Bishop', 'Knight', 'Pawn'], 'takes', \
            ['Castles kingside', 'Castles queenside'], [f'promotes to a {p}' for p in ['queen', 'rook', 'bishop', 'knight']], ['check', 'checkmate']
    else:
        noms, prend, roques, promo, echecs = ['Roi', 'Dame', 'Tour', 'Fou', 'Cavalier', 'Pion'], 'prend', \
            ['Petit roque', 'Grand roque'], [f'promotion en {p}' for p in ['dame', 'tour', 'fou', 'cavalier']], ['échec', 'échec et mat']
    l = list(noms) + [f'{n} {prend}' for n in noms[:-1]] + [f'{noms[-1]} {c} {prend}' for c in 'ABCDEFGH'] + [prend]
    l += [f'{c} {r}' for c in 'ABCDEFGH' for r in '12345678']
    l += [f'{c},' for c in 'ABCDEFGH'] + [f'{r},' for r in '12345678']
    return l + roques + promo + echecs


# ce qu'on fait dire pour quelques phrases où des lettres ou des coups seraient mal lus (« Cf3 », « e4 », « a à h »)
DITS = {
    'Pour mieux comprendre, « Comment on est arrivé là ? » rejoue les 10 derniers coups.':
        'Pour mieux comprendre, « Comment on est arrivé là ? » rejoue les dix derniers coups.',
    'La lettre donne la colonne, de a à h, et le chiffre la rangée, de 1 à 8.':
        'La lettre donne la colonne, de ah à hache, et le chiffre la rangée, de un à huit.',
    'Une case s\'affiche, par exemple e4 : touche-la sur l\'échiquier.':
        'Une case s\'affiche, par exemple eux quatre : touche-la sur l\'échiquier.',
    'D\'abord la pièce en majuscule : R pour le roi, D la dame, T la tour, F le fou, C le cavalier, rien pour un pion. Puis la case d\'arrivée, par exemple Cf3.':
        'D\'abord la pièce en majuscule : erre pour le roi, dé pour la dame, té pour la tour, ef pour le fou, cé pour le cavalier, et rien pour un pion. Puis la case d\'arrivée, par exemple : cé, ef trois.',
    'Écris ton coup sur la feuille de partie, par exemple Cf3, puis « Jouer ». Tu peux aussi le dire avec le micro.':
        'Écris ton coup sur la feuille de partie, par exemple cé, ef trois, puis « Jouer ». Tu peux aussi le dire avec le micro.',
    'Chaque pièce a une valeur : pion 1, cavalier 3, fou 3, tour 5, dame 9.':
        'Chaque pièce a une valeur : pion un, cavalier trois, fou trois, tour cinq, dame neuf.',
    'A square appears, for example e4: tap it on the board.': 'A square appears, for example E four: tap it on the board.',
    'The letter gives the file, from a to h, and the number the rank, from 1 to 8.': 'The letter gives the file, from A to H, and the number the rank, from one to eight.',
    'First the piece in capitals: K for the king, Q the queen, R the rook, B the bishop, N the knight, nothing for a pawn. Then the destination square, for example Nf3.':
        'First the piece in capitals: K for the king, Q for the queen, R for the rook, B for the bishop, N for the knight, and nothing for a pawn. Then the destination square, for example: N, F three.',
    'Write your move on the score sheet, for example Nf3, then “Play”. You can also say it with the microphone.':
        'Write your move on the score sheet, for example N, F three, then “Play”. You can also say it with the microphone.',
    'Each piece has a value: pawn 1, knight 3, bishop 3, rook 5, queen 9.': 'Each piece has a value: pawn one, knight three, bishop three, rook five, queen nine.',
}


def principal():
    lecon = (RACINE / 'aventure/lecon.js').read_text()
    aventure = (RACINE / 'js/aventure.js').read_text()
    tuto = aventure[aventure.index('function tutoriel('):]
    tuto = tuto[:tuto.index('default: return null')]
    # la phrase de Pom' au début de chaque jeu (phraseDebut)
    debut = aventure[aventure.index('function phraseDebut('):]
    tuto += debut[:debut.index("default: return ''")]
    # les félicitations de la fin d'une épreuve (FELICITATIONS)
    feli = aventure[aventure.index('const FELICITATIONS'):]
    tuto += feli[:feli.index('  ];')]
    # l'étape « mode défi » des mini-jeux (ETAPE_DEFI), et les tutoriels des mini-jeux hors de l'aventure (js/tutos.js)
    tuto += '\n' + next(l for l in aventure.splitlines() if 'const ETAPE_DEFI' in l)
    tuto += '\n' + (RACINE / 'js/tutos.js').read_text()
    # la visite guidée de l'accueil (js/profil.js, etapesAccueil)
    profil = (RACINE / 'js/profil.js').read_text()
    profil = profil[profil.index('function etapesAccueil('):]
    tuto += profil[:profil.index('(fin des étapes')]
    DEFIS = re.search(r'const DEFIS = (\d+)', aventure).group(1)
    REUSSITE = re.search(r'const REUSSITE = (\d+)', aventure).group(1)

    textes = []
    textes += chaines(lecon, [r'texte: t\(', r"questionAller\('", r'question: t\(', r'explication', r"\$\('retour'\)\.(innerHTML|textContent) =", r'parler\(', r'bravo: t\(', r'question: piece', r"^\s*:\s*t\('", r'PAS_LA = '])
    textes += chaines(tuto, [r'\bt\('])  # dans le tutoriel, tout est dit
    textes += chaines(lecon, [r'bravo: fonce'])
    # « Super, tu as compris ! » : après avoir rejoué la solution (Crok'Pom', labyrinthe)
    textes += chaines((RACINE / 'jeux/crok/crok.js').read_text(), [r'const bravo = t\('])
    valeurs = {'DEFIS': [DEFIS], 'REUSSITE': [REUSSITE], 'moi': ['les tours', 'les fous'] if not EN else ['']}
    vus, phrases = set(), []
    for t in textes:
        for x in deplier(t, valeurs):
            n = normaliser(x)
            if n and n not in vus:
                vus.add(n)
                phrases.append({'cle': fnv(n), 'texte': n, 'dit': DITS.get(n) or (en_lettres(n) if not EN else n)})
    # « Comment ça s'appelle ? » : les mots (jeux/mots/termes.js), lus quand on touche « Écouter »
    import subprocess
    mots = json.loads(subprocess.run(['node', '-e', f"""global.window={{}};require('./jeux/mots/termes.js');
        console.log(JSON.stringify(window.TERMES_MOTS.map((x) => x.{LANGUE})))"""], cwd=RACINE, capture_output=True, text=True, check=True).stdout)
    for det, mot in mots:
        t = mot if not det else det + mot if det.endswith("'") else f'{det} {mot}'
        n = normaliser(t)
        if n not in vus:
            vus.add(n)
            phrases.append({'cle': fnv(n), 'texte': n, 'dit': n[0].upper() + n[1:] + ('' if n.endswith('!') else '.'), 'jeu': 'mots'})
    # « À l'aveugle » : les coups sont dits en enchaînant des morceaux (jeux/aveugle/voix.js, morceaux())
    fins = r'[A-H] [1-8]|Petit roque|Grand roque|promotion .*|échec.*|Castles .*|promotes .*|check.*'
    for m in morceaux_aveugle():
        n = normaliser(m)
        if n not in vus:
            vus.add(n)
            # le début d'un coup se dit en suspens (« Cavalier, »), la fin en descendant (« F 3. », « échec. »)
            dit = n[0].upper() + n[1:]
            fin = re.fullmatch(fins, n)
            dit = en_lettres(coordonnees(dit if dit.endswith(',') else dit + ('.' if fin else ','), LANGUE), LANGUE)
            dit = dit[0].upper() + dit[1:]
            dit = dit.replace('Eux un', 'Eux, un')  # pas de liaison « eux-z-un »
            phrases.append({'cle': fnv(n), 'texte': n, 'dit': dit, 'jeu': 'aveugle'})
    # « La mer rouge » : les pions demandent (voix de petite fille), Pom' répond (jeux/mer/mer.js)
    mer = (RACINE / 'jeux/mer/mer.js').read_text()
    question = js(re.search(r"const QUESTION = t\(" + CHAINE + r"\s*,\s*" + CHAINE, mer).group(2 if EN else 1))
    du = [js(m.group(2 if EN else 1)) for m in re.finditer(r"du: t\(" + CHAINE + r"\s*,\s*" + CHAINE, mer)]
    reponse = re.search(r"const reponse = \(c\) => t\(" + CHAINE + r"\s*,\s*" + CHAINE, mer).group(2 if EN else 1)
    for t, voix in [(question, 'pions')] + [(js(reponse).replace('${COULEURS[c].du}', d), 'pom') for d in du]:
        n = normaliser(t)
        if n not in vus:
            vus.add(n)
            phrases.append({'cle': fnv(n), 'texte': n, 'dit': n, 'jeu': 'mer', 'voix': voix})
    sortie = RACINE / f'outils/voix/phrases-{LANGUE}.json'
    sortie.write_text(json.dumps(phrases, indent=1, ensure_ascii=False) + '\n')
    print(f'{len(phrases)} phrases, {sum(len(p["texte"]) for p in phrases)} caractères → {sortie.relative_to(RACINE)}')


if __name__ == '__main__':
    principal()
