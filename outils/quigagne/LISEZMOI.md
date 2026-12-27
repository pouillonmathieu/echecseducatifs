# Qui gagne ? : les positions, leurs explications et l'atelier du coach

Le jeu (`jeux/quigagne/`) montre une position tirée d'une vraie partie de tournoi : l'enfant estime l'évaluation de
Stockfish sur une échelle de −5 (les Noirs gagnent) à +5 (les Blancs gagnent). À 0,3 près : 3 étoiles ; à 1 près : 2 ;
à 2 près : 1. Pom' explique ensuite l'évaluation, avec des flèches et des cases sur l'échiquier.

## 1. Chercher les positions : `chercher.py`

    python3 outils/quigagne/chercher.py <stockfish> <sortie.jsonl> [--desequilibre | --facile] <parties.pgn.zst>…

- Les parties : la base des tournois retransmis de Lichess (https://database.lichess.org/#broadcasts), dans le
  domaine public (CC0) : de vraies parties sur échiquier, classiques ou rapides, entre joueurs classés 2000 et plus.
- Stockfish 18 (binaire officiel, https://github.com/official-stockfish/Stockfish/releases), profondeur 18 (puis 22 avec reevaluer.py), les 5
  meilleurs coups (MultiPV 5). Évaluation entre −5 et +5, pas de mat, au moins 20 demi-coups joués, pas d'échec,
  pas en plein échange (le meilleur coup ne reprend pas sur la case du dernier coup).
- Les niveaux (critères du coach) :
  - **facile** : l'évaluation est la balance matérielle (pion 1, cavalier et fou 3, tour 5, dame 9) à 0,5 près, et
    4 coups différents se valent (à 1 près) ;
  - **moyen** : à 1 pion près de la balance, et 5 coups différents se valent (à 0,5 près) : une position calme, où la
    différence s'explique (développement, roi, pions, espace) ;
  - **difficile** : 4 coups différents se valent à 1 près, et l'écart avec la balance va de 0,5 à 2,5 ;
  - **expert** : un sacrifice au dernier coup, un seul bon coup (1,5 d'écart avec le 2e), ou un écart de 2 et plus
    avec la balance.
- `--desequilibre` : seulement des positions où le matériel n'est pas égal ; `--facile` : en plus, un tri rapide
  (profondeur 10) ne garde pour l'analyse profonde que celles dont l'évaluation est proche du matériel.

Les positions candidates trouvées (toutes recherches confondues, sans doublon) sont gardées dans `candidats.jsonl`
(une position par ligne, avec la partie jusque-là et l'analyse), pour pouvoir en choisir d'autres plus tard.

### Réévaluer plus profondément : `reevaluer.py`

    python3 outils/quigagne/reevaluer.py <stockfish> [profondeur]

Réanalyse toutes les candidates (les positions du jeu d'abord) à la profondeur demandée (22 par défaut), met à jour
l'évaluation, les écarts, les lignes et le niveau, garde l'ancienne évaluation (`eval_avant`). Le travail se reprend
là où il s'est arrêté (`candidats-22.jsonl`), qui remplace `candidats.jsonl` à la fin. Ensuite, `choisir.py` sur
`candidats.jsonl` met à jour les évaluations des positions du jeu.

## 2. Choisir : `choisir.py`

    python3 outils/quigagne/choisir.py <candidats.jsonl>… <combien par niveau> [--faits faits.txt]

Par niveau, des positions de parties toutes différentes (une partie ne sert qu'une fois, tous niveaux confondus), des
deux camps au trait, des évaluations variées ; aux niveaux facile et moyen, des positions calmes (aucune pièce en
prise) ; au niveau facile, d'abord celles où le matériel n'est pas égal. Les positions déjà choisies sont gardées (avec
leur niveau). `exclues.json` : les positions écartées à la relecture, avec la raison. Écrit `positions.json`, avec pour
chaque position un résumé des faits (matériel, développement, roi, pions, mobilité, la meilleure suite).

## 3. Expliquer : `explications.json`, `ajouter-explications.py`

`explications.json` : `{ id: { fr, en, annotations } }`, les brouillons de Claude (2 ou 3 phrases, au tutoiement).
`ajouter-explications.py <fichier.json>` les ajoute ; ses « dessins » s'écrivent simplement : un coup (`Nf3`) devient
une flèche verte, `e4:danger` une case rouge, `g1f3:menace` une flèche orange.

## 4. L'atelier du coach : `atelier/`

`atelier/index.html` (publié comme artefact Claude privé, avec `atelier/positions.js`, et les fichiers de l'atelier de
« Joue le coup » : `js/chess.js`, `js/echiquier.js`, `js/pieces.js`, `stockfish/`) : le coach relit chaque position,
change son niveau, corrige l'explication (français et anglais), dessine des flèches et des cases (clic droit, ou au
clic sur tablette), la marque « relue » ou la retire. Stockfish analyse en direct (3 lignes), on peut tester des coups
et revoir la partie. Les **phrases-types** (`phrases.json` pour les premières) se réutilisent : « Insérer » les met à
l'endroit du curseur ; le coach en ajoute, les modifie, les retire. Tout est enregistré dans la base de l'artefact
(collections `positions` et `phrases`), puis repris par Claude dans `explications-coach.json`.

## 5. Exporter : `exporter.py`

    python3 outils/quigagne/exporter.py

Fabrique `jeux/quigagne/positions.js` (les explications du coach l'emportent sur les brouillons ; une position
retirée n'est pas exportée) et `atelier/positions.js`.
