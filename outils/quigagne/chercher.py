#!/usr/bin/env python3
"""Qui gagne ? : chercher des positions à évaluer dans de vraies parties, et les classer en 4 niveaux.

    python3 outils/quigagne/chercher.py <stockfish> <sortie.jsonl> [--desequilibre] <parties.pgn.zst>…

Avec --desequilibre, on ne garde que des positions où le matériel n'est pas égal (1 à 5 points d'écart) : le niveau
facile y trouve des positions où il faut vraiment compter les pièces. Avec --facile, en plus, seules les positions dont
l'évaluation rapide est proche du matériel (à 0,7 près) passent à l'analyse profonde. Avec --composition : les
positions où les pièces des deux camps ne sont pas les mêmes (tour contre mineure, dame contre deux tours…) ou avec un
gros écart de matériel (3 points et plus), avec le même tri rapide.

Les parties : la base des tournois retransmis de Lichess (https://database.lichess.org/#broadcasts, domaine public,
CC0) : de vraies parties sur échiquier. On garde les parties classiques ou rapides entre joueurs classés (2000+), sans
position de départ particulière, d'au moins 40 demi-coups. Dans chacune, 2 positions au hasard, après le 10e coup (au
moins 20 demi-coups), le camp au trait pas en échec.

Pour chaque position : un premier tri rapide (Stockfish, profondeur 10 : l'évaluation entre −5 et +5, pas de mat), puis
l'analyse (profondeur 18, les 5 meilleurs coups, MultiPV 5). On note :
  eval       l'évaluation (en pions, côté blanc) ;  mat  la balance matérielle (pion 1, cavalier et fou 3, tour 5, dame 9)
  ecart5     l'écart entre le meilleur et le 5e meilleur coup (camp au trait) : petit = 4-5 coups différents se valent
  ecart4     pareil avec le 4e ;   seul  l'écart entre le meilleur et le 2e (grand = un seul bon coup)
  sacrifice  le dernier coup laisse une pièce (cavalier ou plus) en prise, sans avoir pris aussi cher
Les positions en plein échange (le meilleur coup reprend sur la case du dernier coup) sont écartées.
Le classement (critères du coach) :
  facile     l'évaluation est la balance matérielle (à 0,6 près, plus 0,1 par point d'écart de matériel : à 1,1 près
             pour 5 points), et 4 coups différents se valent (à 1,5 près)
  moyen      à 1 pion près de la balance, et 5 coups différents se valent (à 0,5 près)
  difficile  4 coups différents se valent à 1 près ; l'écart avec la balance va de 0,5 à 2,5 pions
  expert     un sacrifice au dernier coup, ou un seul bon coup (écart de 1,5 avec le 2e), ou un gros écart (2+) avec la
             balance
Le fichier de sortie a une ligne JSON par position retenue (le niveau, les mesures, la partie jusque-là, les faits utiles
pour l'explication : outils/quigagne/faits.py)."""
import io, json, os, random, sys
import chess, chess.engine, chess.pgn, zstandard

VALEUR = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
random.seed(int(os.environ.get('GRAINE', 7)))


def materiel(b):
    return sum(VALEUR[p.piece_type] * (1 if p.color else -1) for p in b.piece_map().values())


def en_prise(b, case):
    """la pièce sur la case peut-elle être prise avec gain (pas défendue, ou prise par moins cher) ?"""
    p = b.piece_at(case)
    if not p:
        return False
    att = [VALEUR[b.piece_at(c).piece_type] or 99 for c in b.attackers(not p.color, case)]
    if not att:
        return False
    return not b.attackers(p.color, case) or min(att) < VALEUR[p.piece_type]


def composition(b, couleur):
    """les pièces d'un camp, sans les pions (cavalier et fou comptent comme « pièce mineure »)"""
    return (len(b.pieces(chess.QUEEN, couleur)), len(b.pieces(chess.ROOK, couleur)),
            len(b.pieces(chess.KNIGHT, couleur)) + len(b.pieces(chess.BISHOP, couleur)))


GROS = False


def differentes(b, coups):
    """après ces coups : les pièces des deux camps ne sont pas les mêmes, ou le matériel diffère de 3 points et plus"""
    for c in coups:
        b.push(c)
    m = abs(materiel(b))
    if GROS:
        return 3 <= m <= 5
    return (composition(b, chess.WHITE) != composition(b, chess.BLACK) or m >= 3) and m <= 5


def score(info, couleur):
    s = info['score'].pov(couleur)
    return None if s.is_mate() else s.score() / 100


def parties(fichiers):
    for f in fichiers:
        flux = zstandard.ZstdDecompressor().stream_reader(open(f, 'rb'))
        texte = io.TextIOWrapper(flux, encoding='utf-8', errors='replace')
        while True:
            try:
                g = chess.pgn.read_game(texte)
            except Exception:
                continue
            if g is None:
                break
            yield g


def garder(g):
    h = g.headers
    if h.get('Variant', 'Standard') != 'Standard' or 'FEN' in h or h.get('Result') not in ('1-0', '0-1', '1/2-1/2'):
        return False
    try:
        if min(int(h.get('WhiteElo', 0)), int(h.get('BlackElo', 0))) < 2000:
            return False
    except ValueError:
        return False
    tc = h.get('TimeControl', '')
    try:
        base = int(tc.split('+')[0]) if tc and tc != '-' else 5400
    except ValueError:
        base = 5400
    return base >= 600  # classique ou rapide (pas de blitz)


def niveau(m):
    d = abs(m['eval'] - m['mat'])
    if m['sacrifice'] or (m['seul'] is not None and m['seul'] >= 1.5) or d >= 2:
        return 'expert'
    # (facile : plus l'écart de matériel est grand, plus Stockfish y ajoute ; la tolérance grandit avec lui)
    if d <= 0.6 + 0.1 * abs(m['mat']) and m['ecart4'] is not None and m['ecart4'] <= 1.5:
        return 'facile'
    if m['ecart5'] is not None and m['ecart5'] <= 0.5 and d <= 1:
        return 'moyen'
    if m['ecart4'] is not None and m['ecart4'] <= 1 and 0.5 <= d <= 2.5:
        return 'difficile'
    return None


def main():
    # --desequilibre : seulement les positions où le matériel n'est pas égal (pour le niveau facile : compter les pièces)
    # --composition : seulement les positions où les pièces ne sont pas les mêmes (tour contre pièce mineure, tour contre
    # deux mineures, dame contre deux tours…), ou avec un gros écart (3 points et plus) : toutes les positions de la
    # partie sont regardées (sans moteur), puis 3 au plus par partie passent au tri rapide
    compo = '--composition' in sys.argv or '--gros' in sys.argv
    # --gros : seulement les gros écarts de matériel (3 à 5 points), les plus rares
    global GROS
    GROS = '--gros' in sys.argv
    deseq = '--desequilibre' in sys.argv or '--facile' in sys.argv or compo
    # --facile : en plus, l'évaluation rapide doit être proche du matériel (à 0,6 près) : seules ces positions passent à
    # l'analyse profonde (le niveau facile, sans y passer des heures)
    facile = '--facile' in sys.argv
    # --moyen : l'évaluation rapide s'écarte un peu du matériel (de 0,5 à 1,2) et n'est pas nulle : le niveau moyen hors de
    # l'égalité, le plus rare (8 positions par partie regardées, 2 au plus gardées)
    moyen = '--moyen' in sys.argv
    deseq = deseq or moyen
    args = [a for a in sys.argv[1:] if a not in ('--desequilibre', '--facile', '--composition', '--gros', '--moyen', '--noirs')]
    facile = facile or compo
    moteur, sortie, fichiers = args[0], args[1], args[2:]
    sf = chess.engine.SimpleEngine.popen_uci(moteur)
    sf.configure({'Threads': int(os.environ.get('FILS', 4)), 'Hash': 256})
    vus, n = 0, {'facile': 0, 'moyen': 0, 'difficile': 0, 'expert': 0}
    with open(sortie, 'a') as out:
        for g in parties(fichiers):
            if not garder(g):
                continue
            coups = list(g.mainline_moves())
            if len(coups) < 40:
                continue
            if compo:
                plies = [p for p in range(20, len(coups) - 6) if differentes(g.board(), coups[:p])]
                random.shuffle(plies)
            else:
                plies = sorted(random.sample(range(20, len(coups) - 6), min(8 if deseq else 2, len(coups) - 26)))
            gardees = 0
            for ply in plies:
                if deseq and gardees >= (3 if compo else 2):
                    break
                b = g.board()
                san = []
                for c in coups[:ply]:
                    san.append(b.san(c))
                    b.push(c)
                if b.is_check() or b.is_game_over():
                    continue
                if deseq and not compo and not moyen and not (1 <= abs(materiel(b)) <= 5):
                    continue
                gardees += 1
                vus += 1
                rapide = sf.analyse(b, chess.engine.Limit(depth=10))
                e = score(rapide, chess.WHITE)
                if e is None or abs(e) > 5:
                    continue
                if facile and abs(e - materiel(b)) > 0.7:
                    continue
                if moyen and not (abs(e) > 0.4 and 0.5 <= abs(e - materiel(b)) <= 1.2):
                    continue
                # (--moyen --noirs : seulement les positions où les Noirs sont mieux, ou avec un écart de matériel, les plus rares)
                if moyen and '--noirs' in sys.argv and materiel(b) == 0 and e > 0:
                    continue
                infos = sf.analyse(b, chess.engine.Limit(depth=18), multipv=5)
                trait = b.turn
                s = [score(i, trait) for i in infos]
                if s[0] is None:
                    continue
                ev = score(infos[0], chess.WHITE)
                if abs(ev) > 5:
                    continue
                dernier = coups[ply - 1]
                # en plein échange (le meilleur coup reprend sur la case du dernier coup) : la balance ne veut rien dire
                if infos[0]['pv'][0].to_square == dernier.to_square:
                    continue
                avant = b.copy(); avant.pop()
                pris = avant.piece_at(dernier.to_square)
                joue = b.piece_at(dernier.to_square)
                m = {
                    'eval': round(ev, 2), 'mat': materiel(b),
                    'ecart5': round(s[0] - s[4], 2) if len(s) >= 5 and s[4] is not None else None,
                    'ecart4': round(s[0] - s[3], 2) if len(s) >= 4 and s[3] is not None else None,
                    'seul': round(s[0] - s[1], 2) if len(s) >= 2 and s[1] is not None else None,
                    # un sacrifice : la pièce jouée (cavalier ou plus) reste en prise, et elle n'a rien pris d'aussi cher
                    'sacrifice': VALEUR[joue.piece_type] >= 3 and en_prise(b, dernier.to_square)
                                 and (VALEUR[pris.piece_type] if pris else 0) < VALEUR[joue.piece_type] - 1,
                }
                m['niveau'] = niveau(m)
                if not m['niveau']:
                    continue
                h = g.headers
                pv = []
                bb = b.copy()
                for c in infos[0]['pv'][:8]:
                    pv.append(bb.san(c))
                    bb.push(c)
                m.update({
                    'fen': b.fen(), 'ply': ply, 'coups': san, 'dernier': san[-1],
                    'lignes': [{'coup': b.san(i['pv'][0]), 'eval': score(i, chess.WHITE)} for i in infos],
                    'pv': pv,
                    'blancs': h.get('White'), 'noirs': h.get('Black'), 'eloB': h.get('WhiteElo'), 'eloN': h.get('BlackElo'),
                    'tournoi': h.get('BroadcastName') or h.get('Event'), 'date': h.get('Date'), 'resultat': h.get('Result'),
                    'site': h.get('GameURL') or h.get('Site'),
                })
                out.write(json.dumps(m, ensure_ascii=False) + '\n')
                out.flush()
                n[m['niveau']] += 1
                if vus % 25 == 0:
                    print(vus, n, flush=True)
    sf.quit()


if __name__ == '__main__':
    main()
