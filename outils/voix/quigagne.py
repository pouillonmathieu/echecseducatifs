#!/usr/bin/env python3
"""Qui gagne ? : les phrases des explications de Pom' à enregistrer, et ce qu'on fait dire à la voix.

    python3 outils/voix/quigagne.py [combien par niveau, 14 par défaut ; ou quatre nombres : facile moyen difficile expert]

On prend, à chaque niveau, les positions relues par le coach (outils/quigagne/explications-coach.json) aux textes
les plus courts, puis on coupe chaque explication en phrases (comme phrasesExplication() dans
jeux/quigagne/quigagne.js : après . ! ? ou …, devant une majuscule ou «). Une phrase qui revient n'est enregistrée
qu'une fois. Écrit outils/voix/phrases-quigagne.json : [{cle, texte, dit}], la clé venant du texte (js/parole.js).
« dit » écrit les coups et les cases comme ils se prononcent (« Fxf7 » : « Fou prend ef sept »)."""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from phrases import fnv, normaliser  # noqa: E402

RACINE = Path(__file__).resolve().parents[2]
COUPURE = re.compile(r'(?<=[.!?…])(?:\s»)?\s+(?=[A-ZÀ-ÖØ-Þ«])')

def phrases(t):
    # (le guillemet fermant reste avec sa phrase : « … poussés ! ». Quand…)
    # (même règle dans jeux/quigagne/quigagne.js, phrases())
    out, debut = [], 0
    for m in re.finditer(r'[.!?…](?:\s»\.?)?(?=\s+[A-ZÀ-ÖØ-Þ«])', t):
        out.append(t[debut:m.end()].strip()); debut = m.end()
    out.append(t[debut:].strip())
    return [p for p in out if p]

LETTRE = {'a': 'ah', 'b': 'bé', 'c': 'cé', 'd': 'dé', 'e': 'eux', 'f': 'ef', 'g': 'gé', 'h': 'hache'}
CHIFFRE = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize']
PIECE = {'R': 'Roi', 'D': 'Dame', 'T': 'Tour', 'F': 'Fou', 'C': 'Cavalier'}

def case(s):
    l, n = s[0], int(s[1])
    # (« eux un » : on met une virgule pour éviter la liaison « eux-z-un »)
    return f"{LETTRE[l]}{',' if l == 'e' and n in (1, 8) else ''} {CHIFFRE[n]}"

def coup(m):
    p, dep, prise, arr, echec = m.group(1), m.group(2) or '', m.group(3), m.group(4), m.group(5) or ''
    mots = [PIECE[p]] if p else []
    if dep:
        # (pour distinguer deux pièces : « Cavalier bé, cé six », comme dans À l'aveugle)
        mots.append((LETTRE[dep] if dep.isalpha() else CHIFFRE[int(dep)]) + ',')
    if prise:
        mots.append('prend')
    mots.append(case(arr))
    return ' '.join(mots) + (', échec' if echec else '')

def dire(t):
    t = re.sub(r'(\d)e rangée', lambda m: {'7': 'septième', '8': 'huitième', '2': 'deuxième', '1': 'première'}[m.group(1)] + ' rangée', t)
    # deux coups qui se suivent (« Fxe6 fxe6 ») : une virgule entre eux
    t = re.sub(r'\b([RDTFC]?[a-h1-8]?x?[a-h][1-8]\+?) (?=[RDTFC]?[a-h]?x[a-h][1-8]|[RDTFC][a-h1-8]?x?[a-h][1-8])', r'\1, ', t)
    # les coups : Fxf7, Dd5+, Cbc6, fxe6, Txd4, Te4 (et les pions qui prennent : fxe6)
    t = re.sub(r'\b([RDTFC])([a-h]|[1-8])?(x)?([a-h][1-8])(\+)?', coup, t)
    t = re.sub(r'\b([a-h])x([a-h][1-8])(\+)?', lambda m: f"{LETTRE[m.group(1)]} prend {case(m.group(2))}" + (', échec' if m.group(3) else ''), t)
    # les cases seules : e4, a5…
    t = re.sub(r'\b([a-h][1-8])\b', lambda m: case(m.group(1)), t)
    # les colonnes seules : « la colonne a », « les pions d », « (a, b et c) »
    t = re.sub(r"\b(colonnes?|pions?)\s+([a-h])(?![\w'’])((?:\s*(?:,|et)\s*[a-h](?![\w'’]))*)",
               lambda m: m.group(1) + ' ' + re.sub(r'\b[a-h]\b', lambda n: LETTRE[n.group()], m.group(2) + m.group(3)), t)
    t = re.sub(r'\(([a-h]), ([a-h]) et ([a-h])\)', lambda m: f"({LETTRE[m.group(1)]}, {LETTRE[m.group(2)]} et {LETTRE[m.group(3)]})", t)
    # les calculs et les nombres
    t = t.replace(' !,', ',')  # « Txd4 !, et c'est… » : le point d'exclamation au milieu se lit mal
    t = t.replace(' + ', ' plus ').replace(' = ', ' égale ').replace('…)', ')').replace('…', '.')
    t = re.sub(r'\b(\d{1,2})\b', lambda m: CHIFFRE[int(m.group())], t)
    return t

def principal():
    nombres = [int(x) for x in sys.argv[1:]] or [14]
    if len(nombres) == 1:
        nombres *= 4
    coach = json.load(open(RACINE / 'outils/quigagne/explications-coach.json'))
    js = (RACINE / 'jeux/quigagne/positions.js').read_text()
    pos = json.loads(js[js.index('['):js.rindex(']') + 1])
    relues = {k for k, v in coach.items() if v.get('relue')}
    choisies = []
    for niv, n in zip(('facile', 'moyen', 'difficile', 'expert'), nombres):
        l = sorted((p for p in pos if p['niveau'] == niv and p['id'] in relues), key=lambda p: len(p['explication']))
        choisies += l[:n]
    vues, sortie = set(), []
    for p in choisies:
        for ph in phrases(p['explication']):
            t = normaliser(ph)
            if t in vues:
                continue
            vues.add(t)
            sortie.append({'cle': fnv(t), 'texte': t, 'dit': dire(t)})
    (RACINE / 'outils/voix/phrases-quigagne.json').write_text(json.dumps(sortie, ensure_ascii=False, indent=1) + '\n')
    (RACINE / 'outils/voix/positions-quigagne.json').write_text(json.dumps([p['id'] for p in choisies]) + '\n')
    print(f"{len(choisies)} positions, {len(sortie)} phrases, {sum(len(x['dit']) for x in sortie)} caractères à dire")

if __name__ == '__main__':
    principal()
