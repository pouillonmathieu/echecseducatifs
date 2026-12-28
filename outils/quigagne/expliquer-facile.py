#!/usr/bin/env python3
"""Qui gagne ? : écrire l'explication des positions faciles qui n'en ont pas encore (outils/quigagne/explications.json).

    python3 outils/quigagne/expliquer-facile.py

Au niveau facile, l'évaluation suit le matériel : Pom' fait compter. Il dit quelles pièces chaque camp a en plus (un fou
et un cavalier se valent : ils s'annulent), combien de points cela fait (pion 1, cavalier et fou 3, tour 5, dame 9),
combien de pions chacun a, puis l'avance qui en résulte et l'appréciation (égalité, léger avantage, avantage, gros
avantage) d'après l'évaluation de Stockfish. Si Stockfish voit un peu plus ou un peu moins que le matériel, il le dit.
En français et en anglais. Le coach relit ensuite dans l'atelier (outils/quigagne/atelier/)."""
import json, os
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


def appreciation(e, en):
    a = abs(e)
    if a <= 0.3:
        return "it's equal" if en else "c'est l'égalité"
    b = e > 0
    if en:
        return ('slight edge for White' if b else 'slight edge for Black') if a <= 1 else \
               ('White is better' if b else 'Black is better') if a <= 2 else ('White is winning' if b else 'Black is winning')
    return ('léger avantage blanc' if b else 'léger avantage noir') if a <= 1 else \
           ('avantage blanc' if b else 'avantage noir') if a <= 2 else ('gros avantage blanc' if b else 'gros avantage noir')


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
    if not any(plus_b.values()) and not any(plus_n.values()):
        if annule:
            fr.append('Les pièces se valent : un fou vaut autant qu\'un cavalier, 3 points chacun.')
            en.append('The pieces are equal: a bishop is worth as much as a knight, 3 points each.')
        else:
            fr.append('Les pièces sont les mêmes des deux côtés.')
            en.append('The pieces are the same on both sides.')
    else:
        if annule:
            fr.append('Un fou et un cavalier valent autant (3 points) : on les met de côté.')
            en.append('A bishop and a knight are worth the same (3 points): put them aside.')
        if any(plus_b.values()) and any(plus_n.values()):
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
        fr.append(f'Les pions : {pw} de chaque côté.' if pw else 'Il n\'y a plus de pions.')
        en.append(f'The pawns: {pw} each.' if pw else 'There are no pawns left.')
    else:
        fr.append(f'Les pions : {pw} pour les Blancs, {pb} pour les Noirs.')
        en.append(f'The pawns: {pw} for White, {pb} for Black.')
    # le total
    if mat == 0:
        fr.append('En tout, le matériel est égal')
        en.append('In total, material is equal')
    else:
        qui_fr, qui_en = ('les Blancs', 'White') if mat > 0 else ('les Noirs', 'Black')
        n = abs(mat)
        fr.append(f'En tout, {qui_fr} ont {"un point" if n == 1 else f"{NOMBRES_FR.get(n, n)} points"} d\'avance')
        en.append(f'In total, {qui_en} is {"one point" if n == 1 else f"{NOMBRES_EN.get(n, n)} points"} ahead')
    # et Stockfish
    ecart = e - mat
    if abs(ecart) < 0.35:
        fr[-1] += f' : environ {fmt(mat, False)}, {appreciation(e, False)}.'
        en[-1] += f': about {fmt(mat, True)}, {appreciation(e, True)}.'
    else:
        if mat == 0:
            qui_fr, qui_en = ('aux Blancs', 'White') if e > 0 else ('aux Noirs', 'Black')
            fr[-1] += f'. Stockfish donne quand même un petit avantage {qui_fr} : {fmt(e, False)}, {appreciation(e, False)}.'
            en[-1] += f'. Stockfish still gives {qui_en} a small edge: {fmt(e, True)}, {appreciation(e, True)}.'
        else:
            qui_fr, qui_en = ('des Blancs', "White's") if mat > 0 else ('des Noirs', "Black's")
            grand = (ecart > 0) == (mat > 0)
            fr[-1] += (f' ({fmt(mat, False)}). Stockfish trouve l\'avance {qui_fr} un peu plus {"grande" if grand else "petite"} : '
                       f'{fmt(e, False)}, {appreciation(e, False)}.')
            en[-1] += (f' ({fmt(mat, True)}). Stockfish finds {qui_en} lead a little {"bigger" if grand else "smaller"}: '
                       f'{fmt(e, True)}, {appreciation(e, True)}.')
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
    n = 0
    for p in pos:
        if p['niveau'] == 'facile' and p['id'] not in expl:
            fr, en, dessins = expliquer(p)
            expl[p['id']] = {'fr': fr, 'en': en, 'annotations': dessins}
            n += 1
    json.dump(expl, open(f, 'w'), ensure_ascii=False, indent=1)
    print(n, 'explications écrites')


if __name__ == '__main__':
    main()
