#!/usr/bin/env python3
"""Qui gagne ? : écrire l'explication des positions faciles qui n'en ont pas encore (outils/quigagne/explications.json).

    python3 outils/quigagne/expliquer-facile.py [--reecrire]

Avec --reecrire, les explications déjà écrites par ce script (marquées « auto ») sont réécrites ; celles que le coach a
corrigées (explications-coach.json) ne sont jamais touchées.

Au niveau facile, l'évaluation suit le matériel : Pom' fait compter. Il dit quelles pièces chaque camp a en plus (un fou
et un cavalier se valent : ils s'annulent), combien de points cela fait (pion 1, cavalier et fou 3, tour 5, dame 9),
combien de pions chacun a, puis l'avance qui en résulte, à la façon du coach : « un léger avantage d'un point environ »,
« un avantage de deux points environ », « trois points d'avance : gros avantage ! ». Une tour contre une pièce mineure,
c'est « un échange gagné ». Si l'ordinateur voit un peu plus ou un peu moins que le matériel, Pom' le dit.
En français et en anglais. Le coach relit ensuite dans l'atelier (outils/quigagne/atelier/)."""
import json, os, sys
import chess

ICI = os.path.dirname(os.path.abspath(__file__))
VAL = {'Q': 9, 'R': 5, 'B': 3, 'N': 3}
FR = {'Q': ('une dame', 'dames', 'f'), 'R': ('une tour', 'tours', 'f'), 'B': ('un fou', 'fous', 'm'), 'N': ('un cavalier', 'cavaliers', 'm')}
EN = {'Q': ('a queen', 'queens'), 'R': ('a rook', 'rooks'), 'B': ('a bishop', 'bishops'), 'N': ('a knight', 'knights')}
NOMBRES_FR = {2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit'}
NOMBRES_EN = {2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight'}
TYPES = {'Q': chess.QUEEN, 'R': chess.ROOK, 'B': chess.BISHOP, 'N': chess.KNIGHT}


def lister_fr(d):
    morceaux = [FR[t][0] if k == 1 else f'{NOMBRES_FR[k]} {FR[t][1]}' for t, k in d.items() if k]
    return ' et '.join([', '.join(morceaux[:-1]), morceaux[-1]] if len(morceaux) > 1 else morceaux)


def lister_en(d):
    morceaux = [EN[t][0] if k == 1 else f'{NOMBRES_EN[k]} {EN[t][1]}' for t, k in d.items() if k]
    return ' and '.join([', '.join(morceaux[:-1]), morceaux[-1]] if len(morceaux) > 1 else morceaux)


def points(d):
    return sum(VAL[t] * k for t, k in d.items())


def calcul_fr(d):
    termes = [str(VAL[t]) for t, k in d.items() for _ in range(k)]
    return termes[0] if len(termes) == 1 else ' + '.join(termes) + f' = {points(d)}'


def fmt(x, en):
    s = f'{abs(x):.1f}'.rstrip('0').rstrip('.')
    s = s if en else s.replace('.', ',')
    return s if s == '0' else ('+' if x > 0 else '−' if x < 0 else '') + s


def expliquer(p):
    b = chess.Board(p['fen'])
    cw = {t: len(b.pieces(TYPES[t], chess.WHITE)) for t in 'QRBN'}
    cb = {t: len(b.pieces(TYPES[t], chess.BLACK)) for t in 'QRBN'}
    d = {t: cw[t] - cb[t] for t in 'QRBN'}
    # un fou et un cavalier se valent : on les annule l'un par l'autre
    annule = 0
    if d['B'] * d['N'] < 0:
        annule = min(abs(d['B']), abs(d['N']))
        d['B'] -= annule if d['B'] > 0 else -annule
        d['N'] -= annule if d['N'] > 0 else -annule
    plus_b = {t: max(0, d[t]) for t in 'QRBN'}
    plus_n = {t: max(0, -d[t]) for t in 'QRBN'}
    pw, pb = len(b.pieces(chess.PAWN, chess.WHITE)), len(b.pieces(chess.PAWN, chess.BLACK))
    mat, e = p['mat'], p['eval']
    fr, en = [], []
    tour = {'Q': 0, 'R': 1, 'B': 0, 'N': 0}
    echange = None
    for camp, a, b_ in (('Blancs', plus_b, plus_n), ('Noirs', plus_n, plus_b)):
        if not annule and a == tour and sum(b_.values()) == 1 and b_['B'] + b_['N'] == 1:
            echange = (camp, 'B' if b_['B'] else 'N')
    if not any(plus_b.values()) and not any(plus_n.values()):
        if annule == 1:
            fr.append('Un fou contre un cavalier : 3 points chacun, c\'est pareil.')
            en.append("A bishop against a knight: 3 points each, it's the same.")
        elif annule:
            fr.append(f'{NOMBRES_FR[annule].capitalize()} fous contre {NOMBRES_FR[annule]} cavaliers : 3 points chacun, c\'est pareil.')
            en.append(f"{NOMBRES_EN[annule].capitalize()} bishops against {NOMBRES_EN[annule]} knights: 3 points each, it's the same.")
        else:
            fr.append('Les pièces sont les mêmes des deux côtés.')
            en.append('The pieces are the same on both sides.')
    elif echange:
        # une tour contre un fou ou un cavalier : l'échange
        camp, m = echange
        fr.append(f'Les {camp} ont gagné un échange : une tour (5 points) contre {FR[m][0]} (3 points).')
        en.append(f'{"White" if camp == "Blancs" else "Black"} has won the exchange: a rook (5 points) for {EN[m][0]} (3 points).')
    elif any(plus_b.values()) and any(plus_n.values()):
        fr.append(f'Les Blancs ont {lister_fr(plus_b)} ({calcul_fr(plus_b)} points), les Noirs {lister_fr(plus_n)} '
                  f'({calcul_fr(plus_n)} points).')
        en.append(f'White has {lister_en(plus_b)} ({points(plus_b)} points), Black {lister_en(plus_n)} ({points(plus_n)} points).')
    elif any(plus_b.values()):
        fr.append(f'Les Blancs ont {lister_fr(plus_b)} de plus ({calcul_fr(plus_b)} points).')
        en.append(f'White is up {lister_en(plus_b)} ({points(plus_b)} points).')
    else:
        fr.append(f'Les Noirs ont {lister_fr(plus_n)} de plus ({calcul_fr(plus_n)} points).')
        en.append(f'Black is up {lister_en(plus_n)} ({points(plus_n)} points).')
    # les pions
    if pw == pb:
        fr.append((f'Il reste {pw} pions de chaque côté.' if pw > 1 else 'Il reste un pion de chaque côté.') if pw else 'Il n\'y a plus de pions.')
        en.append((f'There are {pw} pawns left on each side.' if pw > 1 else 'There is one pawn left on each side.') if pw else 'There are no pawns left.')
    else:
        fr.append(f'Les pions : {pw} pour les Blancs, {pb} pour les Noirs.')
        en.append(f'The pawns: {pw} for White, {pb} for Black.')
    # le total, sans étiquette (le coach préfère dire l'avance en points)
    ecart = e - mat
    n = abs(mat)
    qui_fr, qui_en = ('les Blancs', 'White') if mat > 0 else ('les Noirs', 'Black')
    if mat == 0:
        fr.append('En tout, le matériel est donc égal.')
        en.append('In total, material is therefore equal.')
    elif abs(ecart) >= 0.5:
        fr.append(f'En tout, {qui_fr} ont donc {"un point" if n == 1 else f"{NOMBRES_FR.get(n, n)} points"} d\'avance ({fmt(mat, False)}).')
        en.append(f'In total, {qui_en} is therefore {"one point" if n == 1 else f"{NOMBRES_EN.get(n, n)} points"} ahead ({fmt(mat, True)}).')
    elif n == 1:
        fr.append(f'En tout, {qui_fr} ont donc un léger avantage d\'un point environ.')
        en.append(f'In total, {qui_en} therefore has a slight advantage of about one point.')
    elif n == 2:
        fr.append(f'En tout, {qui_fr} ont donc un avantage de deux points environ.')
        en.append(f'In total, {qui_en} therefore has an advantage of about two points.')
    else:
        fr.append(f'En tout, {qui_fr} ont donc {NOMBRES_FR.get(n, n)} points d\'avance : gros avantage !')
        en.append(f'In total, {qui_en} is therefore {NOMBRES_EN.get(n, n)} points ahead: a big advantage!')
    # et l'ordinateur, s'il voit un peu plus ou un peu moins que le matériel
    if abs(ecart) >= 0.5:
        if mat == 0:
            a_fr, a_en = ('aux Blancs', 'White') if e > 0 else ('aux Noirs', 'Black')
            fr.append(f'L\'ordinateur donne quand même un petit avantage {a_fr} : {fmt(e, False)}.')
            en.append(f'The computer still gives {a_en} a small edge: {fmt(e, True)}.')
        else:
            a_fr, a_en = ('des Blancs', "White's") if mat > 0 else ('des Noirs', "Black's")
            grand = (ecart > 0) == (mat > 0)
            fr.append(f'L\'ordinateur trouve l\'avance {a_fr} un peu plus {"grande" if grand else "petite"} : {fmt(e, False)}.')
            en.append(f'The computer finds {a_en} lead a little {"bigger" if grand else "smaller"}: {fmt(e, True)}.')
    # sur l'échiquier : les pièces qui ne s'annulent pas, en vert (celles dont parle Pom')
    cases = []
    for col, plus in ((chess.WHITE, plus_b), (chess.BLACK, plus_n)):
        for t, k in plus.items():
            cases += [chess.square_name(c) for c in sorted(b.pieces(TYPES[t], col))][:k]
    return ' '.join(fr), ' '.join(en), [[c, 'suite'] for c in cases]


def main():
    pos = json.load(open(os.path.join(ICI, 'positions.json')))
    f = os.path.join(ICI, 'explications.json')
    expl = json.load(open(f))
    reecrire = '--reecrire' in sys.argv[1:]
    coach = json.load(open(os.path.join(ICI, 'explications-coach.json'))) if os.path.exists(os.path.join(ICI, 'explications-coach.json')) else {}
    n = 0
    for p in pos:
        if p['niveau'] != 'facile' or coach.get(p['id'], {}).get('fr'):
            continue
        if p['id'] not in expl or (reecrire and expl[p['id']].get('auto')):
            fr, en, dessins = expliquer(p)
            expl[p['id']] = {'fr': fr, 'en': en, 'annotations': expl.get(p['id'], {}).get('annotations') or dessins, 'auto': True}
            n += 1
    json.dump(expl, open(f, 'w'), ensure_ascii=False, indent=1)
    print(n, 'explications écrites')


if __name__ == '__main__':
    main()
