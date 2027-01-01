#!/usr/bin/env python3
"""Qui gagne ? : fabriquer jeux/quigagne/positions.js à partir de outils/quigagne/positions.json (les positions) et de
outils/quigagne/explications.json (l'explication de Pom' de chaque position, en français et en anglais, avec ses
flèches et ses cases : { "<id>": { "fr": "…", "en": "…", "annotations": [["e4", "suite"], ["g1f3", "menace"]] } }).
Fabrique aussi outils/quigagne/atelier/positions.js, les données de l'atelier du coach (outils/quigagne/atelier/).
Si outils/quigagne/explications-coach.json existe (repris de l'atelier du coach), ses
textes et ses dessins l'emportent, et une position marquée « retirée » par le coach n'est pas exportée.

    python3 outils/quigagne/exporter.py

Une position sans explication est exportée quand même (Pom' ne dit alors rien)."""
import json, os, urllib.parse

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))


def lire(nom, defaut):
    f = os.path.join(ICI, nom)
    return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else defaut


def lichess(p):
    """le lien vers la partie sur Lichess : la page de la retransmission, sinon la partie dans l'analyse de Lichess"""
    if (p.get('site') or '').startswith('https://lichess.org/'):
        return p['site']
    coups = p['san'].split(' ')
    pgn = ' '.join((f'{i // 2 + 1}. ' if i % 2 == 0 else '') + c for i, c in enumerate(coups))
    return 'https://lichess.org/analysis/pgn/' + urllib.parse.quote(pgn)


def main():
    positions = lire('positions.json', [])
    expl = lire('explications.json', {})
    coach = lire('explications-coach.json', {})
    # les positions vérifiées par le coach et lues par la voix de Pom' (outils/voix/quigagne.py) : le jeu ne propose
    # qu'elles, tant que l'enfant ne choisit pas de continuer avec les explications écrites par l'IA
    f = os.path.join(RACINE, 'outils', 'voix', 'positions-quigagne.json')
    pom = set(json.load(open(f, encoding='utf-8'))) if os.path.exists(f) else set()
    sortie = []
    for p in positions:
        e = {**expl.get(p['id'], {}), **{k: v for k, v in coach.get(p['id'], {}).items() if v not in (None, '')}}
        if e.get('retiree'):
            continue
        sortie.append({
            'id': p['id'], 'niveau': e.get('niveau') or p['niveau'], 'fen': p['fen'], 'trait': p['trait'],
            'eval': p['eval'], 'ply': p['ply'], 'coups': p['coups'], 'san': p['san'],
            'dernier': p['coups'].split(' ')[-1][:4], 'dernierSan': p['dernierSan'], 'meilleur': p['meilleur'],
            'explication': e.get('fr', ''), 'explication_en': e.get('en', ''), 'annotations': e.get('annotations', []),
            'blancs': p['blancs'], 'noirs': p['noirs'], 'tournoi': p['tournoi'], 'annee': p['annee'],
            'lichess': lichess(p),
            **({'pom': 1} if p['id'] in pom else {}),
        })
    js = ('/* Positions du jeu « Qui gagne ? » : fichier fabriqué par outils/quigagne/exporter.py, ne pas modifier à la main. */\n'
          'window.POSITIONS_QG = ' + json.dumps(sortie, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(RACINE, 'jeux', 'quigagne', 'positions.js'), 'w', encoding='utf-8').write(js)
    # l'atelier du coach (outils/quigagne/atelier/) : toutes les positions, avec les faits, le brouillon de Claude et
    # les phrases-types de départ (outils/quigagne/phrases.json)
    atelier = [{**{k: p[k] for k in ('id', 'niveau', 'fen', 'trait', 'eval', 'mat', 'ply', 'coups', 'san', 'dernierSan', 'meilleur',
                                     'blancs', 'noirs', 'tournoi', 'annee', 'faits')},
                'fr': expl.get(p['id'], {}).get('fr', ''), 'en': expl.get(p['id'], {}).get('en', ''),
                'annotations': expl.get(p['id'], {}).get('annotations', [])} for p in positions]
    open(os.path.join(ICI, 'atelier', 'positions.js'), 'w', encoding='utf-8').write(
        '/* Atelier du coach · Qui gagne ? : fichier fabriqué par outils/quigagne/exporter.py. */\n'
        'window.ATELIER_QG = ' + json.dumps(atelier, ensure_ascii=False, separators=(',', ':')) + ';\n'
        'window.PHRASES_QG = ' + json.dumps(lire('phrases.json', []), ensure_ascii=False, separators=(',', ':')) + ';\n')
    sans = sum(1 for p in sortie if not p['explication'])
    print(f'{len(sortie)} positions exportées' + (f', dont {sans} sans explication' if sans else ''))


if __name__ == '__main__':
    main()
