#!/usr/bin/env python3
"""Qui gagne ? : ajouter des explications à outils/quigagne/explications.json, depuis un fichier JSON
{ "<id>": { "fr": "…", "en": "…", "dessins": ["Nf3", "e4:danger", "g1f3:menace", …] } }.
Dans « dessins », un coup en notation anglaise (Nf3, exd5…) devient une flèche verte depuis la position (« :couleur »
pour une autre couleur) ; « e4 » une case colorée (verte par défaut) ; « g1f3 » une flèche. Couleurs : suite (vert),
menace (orange), danger (rouge), adversaire (gris). Un coup de l'adversaire (celui qui n'a pas le trait) se joue
depuis la position avec l'autre camp au trait.

    python3 outils/quigagne/ajouter-explications.py <fichier.json>"""
import json, os, re, sys
import chess

ICI = os.path.dirname(os.path.abspath(__file__))


def dessin(fen, d):
    t, _, g = d.partition(':')
    g = g or 'suite'
    if re.fullmatch(r'[a-h][1-8]', t):
        return [t, g]
    if re.fullmatch(r'[a-h][1-8][a-h][1-8]', t):
        return [t, g]
    b = chess.Board(fen)
    try:
        m = b.parse_san(t)
    except ValueError:
        b.turn = not b.turn
        b.ep_square = None
        m = b.parse_san(t)
    return [m.uci()[:4], g]


def main():
    pos = {p['id']: p for p in json.load(open(os.path.join(ICI, 'positions.json')))}
    f = os.path.join(ICI, 'explications.json')
    expl = json.load(open(f)) if os.path.exists(f) else {}
    nouveau = json.load(open(sys.argv[1]))
    for i, e in nouveau.items():
        if i not in pos:
            print('inconnue :', i)
            continue
        expl[i] = {'fr': e['fr'], 'en': e['en'], 'annotations': [dessin(pos[i]['fen'], d) for d in e.get('dessins', [])]}
    json.dump(expl, open(f, 'w'), ensure_ascii=False, indent=1)
    print(len(expl), 'explications')


if __name__ == '__main__':
    main()
