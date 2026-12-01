# Logos des mini-jeux

Les dessins sont ceux de Mathieu (`sources/` : ses éléments et ses brouillons) ; seul Pom' est remplacé par son vrai
dessin vectoriel (celui du site, `js/pom-moteur.js`), placé exactement comme dans le brouillon. Les éléments dessinés
(la tour, le labyrinthe…) sont détourés (fond blanc rendu transparent) et rangés dans le SVG en images WebP.

1. `figer-pom.js` : fige Pom' dans sa pose de repos (styles recopiés dans le dessin) → `pom-fige.svg`
   (lancer un serveur à la racine du site : `python3 -m http.server 8765`).
2. Découper les éléments (fond transparent, morceaux utiles) → `morceaux.json`.
3. `assembler.js` : les morceaux + les parties de Pom' (corps, tête, chapeau), aux places mesurées sur le brouillon
   (le chapeau du brouillon de Crok'Pom' est le vrai chapeau, à l'échelle 1,25, tourné de 19° : recouvrement
   de 95 %) → `jeux/<jeu>/logo.svg` (1000 × 1000, fond transparent).

| Logo | Brouillon |
|---|---|
| `jeux/crok/logo.svg` | `sources/crok-brouillon.png` (éléments : `sources/crok-elements.png`) |
| `jeux/labyrinthe/logo.svg` | `sources/labyrinthe-brouillon.webp` (élément : `sources/labyrinthe-element.webp`) |
| `jeux/roi/logo.svg` | `sources/roi-brouillon.png` (élément : `sources/roi-barreaux.png` ; les yeux de l'élément de Crok'Pom', les poings du brouillon, les bras redessinés) |
| `jeux/aveugle/logo.svg` | `sources/aveugle-brouillon.png` (élément : `sources/aveugle-bandeau.png` ; la main est celle du brouillon) |

Placements mesurés : « À l'aveugle » : la tête à l'échelle 2,49 (la pomme du brouillon est plus grosse, par rapport au
chapeau, que celle de Pom'), le chapeau à 2,2 penché de −9,3° (recouvrement de 93 %), le bandeau à 0,717.

Les illustrations de Mathieu prises telles quelles (coins blancs rendus transparents, réduites à 512 × 512) :
`python3 outils/logos/illustration.py <image> <jeu>` → `jeux/<jeu>/logo.webp` (original : `sources/<jeu>-logo.*`).
Le cheval de la reine (`jeux/cheval/logo.webp`), Mat ou pas mat ? (`jeux/mat/logo.webp`).
