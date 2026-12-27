#!/usr/bin/env python3
"""Qui gagne ? : choisir les positions du jeu parmi les candidates (outils/quigagne/chercher.py), et préparer les faits
utiles pour écrire leur explication.

    python3 outils/quigagne/choisir.py <candidats.jsonl>… <combien par niveau> [--faits faits.txt]

Choix : par niveau (aux niveaux facile et moyen, seulement des positions calmes : aucune pièce en prise), des
positions de parties différentes, des deux camps au trait, avec des évaluations variées (on
répartit entre « égal », « avantage blanc » et « avantage noir », petits et grands écarts). Les positions déjà dans
outils/quigagne/positions.json sont gardées (avec leur identifiant) ; on complète jusqu'au nombre demandé.
Les positions écartées à la relecture sont dans outils/quigagne/exclues.json ({ id: raison }).
Écrit outils/quigagne/positions.json (sans les explications, qui sont dans outils/quigagne/explications.json), avec
pour chaque position un résumé lisible des faits (matériel, développement, roi, pions, mobilité, la meilleure suite),
pour écrire les explications (repris dans l'atelier du coach).
Avec --faits <fichier>, écrit aussi tous ces résumés à la suite dans un fichier texte."""
import hashlib, json, os, random, sys
import chess

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, 'positions.json')
VALEUR = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
NOMS = {chess.PAWN: 'pion', chess.KNIGHT: 'cavalier', chess.BISHOP: 'fou', chess.ROOK: 'tour', chess.QUEEN: 'dame'}
random.seed(11)


def ident(fen):
    return hashlib.sha1(fen.encode()).hexdigest()[:8]


def partie(c):
    """une même partie : mêmes joueurs, même date"""
    return (c['blancs'], c['noirs'], c['date'])


def tournoi(c):
    """le nom du tournoi (certaines retransmissions mettent « Round 11: X - Y » dans Event : on le reprend de l'adresse)"""
    t = c.get('tournoi') or ''
    if t.startswith('Round') and 'lichess.org/broadcast/' in (c.get('site') or ''):
        slug = c['site'].split('lichess.org/broadcast/')[1].split('/')[0]
        t = ' '.join(w.capitalize() if not w.isdigit() else w for w in slug.split('-'))
    return t


def tranche(e):
    a = abs(e)
    return ('=' if a <= 0.3 else ('B' if e > 0 else 'N') + ('1' if a <= 1 else '2' if a <= 2 else '3'))


def en_prise(b, case):
    p = b.piece_at(case)
    att = [VALEUR[b.piece_at(c).piece_type] or 99 for c in b.attackers(not p.color, case)]
    return bool(att) and (not b.attackers(p.color, case) or min(att) < VALEUR[p.piece_type])


def calme(c):
    """aucune pièce (cavalier ou plus) en prise, d'un côté ou de l'autre : le matériel ne va pas changer tout de suite"""
    b = chess.Board(c['fen'])
    return not any(p.piece_type in (chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN) and en_prise(b, s)
                   for s, p in b.piece_map().items())


EXCLUES = os.path.join(ICI, 'exclues.json')


def choisir(cands, niveau, n, deja, exclues, prises):
    ok = lambda c: c['niveau'] == niveau and ident(c['fen']) not in exclues and (niveau not in ('facile', 'moyen') or calme(c))
    garde = [c for c in cands if ok(c) and ident(c['fen']) in deja]
    pool = [c for c in cands if ok(c) and ident(c['fen']) not in deja]
    random.shuffle(pool)
    parties = prises  # (les parties déjà prises, tous niveaux confondus : une partie ne sert qu'une fois)
    parties |= {partie(c) for c in garde}
    par_tranche = {}
    for c in garde:
        par_tranche[tranche(c['eval'])] = par_tranche.get(tranche(c['eval']), 0) + 1
    # tour à tour, la tranche d'évaluation la moins représentée
    while len(garde) < n and pool:
        # (au niveau facile, d'abord les positions où il faut vraiment compter : le matériel n'est pas égal)
        pool.sort(key=lambda c: (niveau == 'facile' and c['mat'] == 0, partie(c) in parties, par_tranche.get(tranche(c['eval']), 0), random.random()))
        c = pool.pop(0)
        garde.append(c)
        parties.add(partie(c))
        par_tranche[tranche(c['eval'])] = par_tranche.get(tranche(c['eval']), 0) + 1
    return garde


def vers_uci(c):
    b = chess.Board()
    u = []
    for s in c['coups']:
        m = b.parse_san(s)
        u.append(m.uci())
        b.push(m)
    return u


def faits(c):
    """un résumé lisible de la position, pour écrire l'explication"""
    b = chess.Board(c['fen'])
    L = []
    trait = 'Blancs' if b.turn else 'Noirs'
    L.append(f"{ident(c['fen'])}  niveau {c['niveau']}  éval {c['eval']:+.2f}  matériel {c['mat']:+d}  trait aux {trait}  "
             f"dernier coup {c['dernier']}  écarts : 2e {c['seul']} / 4e {c['ecart4']} / 5e {c['ecart5']}  sacrifice {c['sacrifice']}")
    L.append(f"  {c['blancs']} ({c['eloB']}) – {c['noirs']} ({c['eloN']}), {c['tournoi']} {c['date']}, résultat {c['resultat']}")
    L.append('  ' + b.fen())
    for coul, nom in ((chess.WHITE, 'Blancs'), (chess.BLACK, 'Noirs')):
        pieces = {t: len(b.pieces(t, coul)) for t in NOMS}
        mat = ', '.join(f"{v} {NOMS[t]}{'s' if v > 1 else ''}" for t, v in pieces.items() if v)
        rang = 0 if coul else 7
        mineurs_maison = sum(1 for t in (chess.KNIGHT, chess.BISHOP) for s in b.pieces(t, coul) if chess.square_rank(s) == rang)
        roi = b.king(coul)
        roque = 'roi roqué' if chess.square_file(roi) in (6, 2) and chess.square_rank(roi) == rang else ('roi au centre' if chess.square_file(roi) in (3, 4, 5) else 'roi ' + chess.square_name(roi))
        bouclier = sum(1 for df in (-1, 0, 1) for dr in (1, 2)
                       if 0 <= chess.square_file(roi) + df <= 7 and 0 <= chess.square_rank(roi) + (dr if coul else -dr) <= 7
                       and b.piece_at(chess.square(chess.square_file(roi) + df, chess.square_rank(roi) + (dr if coul else -dr))) == chess.Piece(chess.PAWN, coul))
        pions = b.pieces(chess.PAWN, coul)
        colonnes = [chess.square_file(s) for s in pions]
        doubles = sorted({'abcdefgh'[f] for f in colonnes if colonnes.count(f) > 1})
        isoles = sorted({'abcdefgh'[f] for f in colonnes if (f - 1) not in colonnes and (f + 1) not in colonnes})
        adverses = b.pieces(chess.PAWN, not coul)
        passes = []
        for s in pions:
            f, r = chess.square_file(s), chess.square_rank(s)
            devant = [x for x in adverses if abs(chess.square_file(x) - f) <= 1 and (chess.square_rank(x) > r if coul else chess.square_rank(x) < r)]
            if not devant:
                passes.append(chess.square_name(s))
        bb = b.copy()
        bb.turn = coul
        mobilite = bb.legal_moves.count()
        L.append(f"  {nom} : {mat} ; mineurs encore à la maison {mineurs_maison} ; {roque}, {bouclier} pions devant ; "
                 f"pions doublés {doubles or '-'}, isolés {isoles or '-'}, passés {passes or '-'} ; mobilité {mobilite}")
    L.append(f"  meilleure suite : {' '.join(c['pv'])}")
    L.append('  autres coups : ' + ', '.join(f"{x['coup']} {x['eval']:+.2f}" if x['eval'] is not None else x['coup'] for x in c['lignes']))
    return '\n'.join(L)


def main():
    fichiers = [a for a in sys.argv[1:] if a.endswith('.jsonl')]
    n = int(next(a for a in sys.argv[1:] if a.isdigit()))
    cands = [json.loads(l) for f in fichiers for l in open(f)]
    vus = set()
    cands = [c for c in cands if not (c['fen'] in vus or vus.add(c['fen']))]
    deja = {}
    if os.path.exists(SORTIE):
        deja = {p['id']: p for p in json.load(open(SORTIE))}
    # le niveau : celui des règles d'aujourd'hui (chercher.py), sauf pour les positions déjà choisies, qui gardent le leur
    from chercher import niveau as calculer
    for c in cands:
        i = ident(c['fen'])
        c['niveau'] = deja[i]['niveau'] if i in deja else calculer(c)
    cands = [c for c in cands if c['niveau']]
    exclues = json.load(open(EXCLUES)) if os.path.exists(EXCLUES) else {}
    choix, prises = [], {partie(c) for c in cands if ident(c['fen']) in deja}
    for niv in ('facile', 'moyen', 'difficile', 'expert'):
        choix += choisir(cands, niv, n, deja, exclues, prises)
    sortie = []
    for c in choix:
        i = ident(c['fen'])
        b = chess.Board(c['fen'])
        meilleur = c['pv'][0] if c['pv'] else None
        sortie.append({
            'id': i, 'niveau': c['niveau'], 'fen': c['fen'], 'trait': 'blanc' if b.turn else 'noir',
            'eval': c['eval'], 'mat': c['mat'], 'ply': c['ply'],
            'coups': ' '.join(vers_uci(c)), 'san': ' '.join(c['coups']), 'dernierSan': c['dernier'],
            'meilleur': meilleur, 'pv': ' '.join(c['pv']),
            'lignes': c['lignes'], 'mesures': {k: c[k] for k in ('ecart4', 'ecart5', 'seul', 'sacrifice')},
            'blancs': c['blancs'], 'noirs': c['noirs'], 'eloB': c['eloB'], 'eloN': c['eloN'],
            'tournoi': tournoi(c), 'annee': (c['date'] or '')[:4], 'site': c['site'],
            'faits': faits(c),
        })
    json.dump(sortie, open(SORTIE, 'w'), ensure_ascii=False, indent=1)
    print({niv: sum(1 for p in sortie if p['niveau'] == niv) for niv in ('facile', 'moyen', 'difficile', 'expert')})
    if '--faits' in sys.argv:
        f = sys.argv[sys.argv.index('--faits') + 1]
        par_id = {ident(c['fen']): c for c in choix}
        open(f, 'w').write('\n\n'.join(faits(par_id[p['id']]) for p in sortie) + '\n')


if __name__ == '__main__':
    main()
