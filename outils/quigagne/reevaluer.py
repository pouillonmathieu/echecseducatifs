#!/usr/bin/env python3
"""Qui gagne ? : réévaluer les positions candidates (outils/quigagne/candidats.jsonl) plus profondément.

    python3 outils/quigagne/reevaluer.py <stockfish> [profondeur, 22 par défaut]

Pour chaque position : Stockfish, les 5 meilleurs coups (MultiPV 5) à la profondeur demandée ; on met à jour
l'évaluation, les écarts entre les coups (ecart4, ecart5, seul), les lignes et la meilleure suite, puis le niveau
(mêmes règles que chercher.py). Une position qui sort des bornes (mat, ou évaluation au-delà de ±5) n'a plus de niveau.
Une position déjà analysée à cette profondeur est recopiée telle quelle. L'ancienne évaluation est gardée (« eval_avant »). Chaque analyse est plafonnée à 3 minutes : la profondeur
vraiment atteinte est notée (« profondeur »). Les positions du jeu (positions.json) passent en premier.
Le travail se reprend là où il s'est arrêté : les résultats s'ajoutent au fur et à mesure dans
outils/quigagne/candidats-<profondeur>.jsonl ; quand tout est fait, ce fichier remplace candidats.jsonl."""
import json, os, sys
import chess, chess.engine
from chercher import niveau, score

ICI = os.path.dirname(os.path.abspath(__file__))


def main():
    moteur = sys.argv[1]
    prof = int(sys.argv[2]) if len(sys.argv) > 2 else 22
    source = os.path.join(ICI, 'candidats.jsonl')
    sortie = os.path.join(ICI, f'candidats-{prof}.jsonl')
    cands = [json.loads(l) for l in open(source)]
    jeu = {p['fen'] for p in json.load(open(os.path.join(ICI, 'positions.json')))}
    # d'abord les positions du jeu, puis les candidates faciles à gros écart de matériel (les plus rares), puis le reste
    cands.sort(key=lambda c: (c['fen'] not in jeu, c.get('niveau') != 'moyen', not (c.get('niveau') == 'facile' and abs(c['mat']) >= 2)))
    faites = set()
    if os.path.exists(sortie):
        faites = {json.loads(l)['fen'] for l in open(sortie)}
    sf = chess.engine.SimpleEngine.popen_uci(moteur)
    sf.configure({'Threads': os.cpu_count() or 4, 'Hash': 512})
    with open(sortie, 'a') as out:
        for k, c in enumerate(cands):
            if c['fen'] in faites:
                continue
            if c.get('profondeur', 0) >= prof:
                # (déjà analysée à cette profondeur : recopiée telle quelle)
                out.write(json.dumps(c, ensure_ascii=False, separators=(',', ':')) + '\n')
                faites.add(c['fen'])
                continue
            b = chess.Board(c['fen'])
            # plafond de 3 minutes : certaines finales bloquées n'atteignent jamais la profondeur demandée
            infos = sf.analyse(b, chess.engine.Limit(depth=prof, time=180), multipv=5)
            s = [score(i, b.turn) for i in infos]
            ev = score(infos[0], chess.WHITE)
            c['eval_avant'] = c.get('eval_avant', c['eval'])
            c['profondeur'] = min(prof, infos[0].get('depth', prof))
            if ev is None or abs(ev) > 5:
                c['eval'] = ev
                c['niveau'] = None
            else:
                c['eval'] = round(ev, 2)
                c['ecart5'] = round(s[0] - s[4], 2) if len(s) >= 5 and None not in (s[0], s[4]) else None
                c['ecart4'] = round(s[0] - s[3], 2) if len(s) >= 4 and None not in (s[0], s[3]) else None
                c['seul'] = round(s[0] - s[1], 2) if len(s) >= 2 and None not in (s[0], s[1]) else None
                c['lignes'] = [{'coup': b.san(i['pv'][0]), 'eval': score(i, chess.WHITE)} for i in infos]
                pv, bb = [], b.copy()
                for m in infos[0]['pv'][:8]:
                    pv.append(bb.san(m))
                    bb.push(m)
                c['pv'] = pv
                c['niveau'] = niveau(c)
            out.write(json.dumps(c, ensure_ascii=False, separators=(',', ':')) + '\n')
            out.flush()
            faites.add(c['fen'])
            if len(faites) % 25 == 0:
                print(len(faites), '/', len(cands), flush=True)
    sf.quit()
    if len(faites) >= len(cands):
        os.replace(sortie, source)
        print('terminé :', source)


if __name__ == '__main__':
    main()
