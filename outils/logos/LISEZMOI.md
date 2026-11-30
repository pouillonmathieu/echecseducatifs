# Logos des mini-jeux

Les dessins sont ceux de Mathieu (`sources/` : ses éléments et ses brouillons) ; seul Pom' est remplacé par son vrai
dessin vectoriel (celui du site, `js/pom-moteur.js`), placé exactement comme dans le brouillon. Les éléments dessinés
(la tour, le labyrinthe…) sont détourés (fond blanc rendu transparent) et rangés dans le SVG en images WebP.

1. `figer-pom.js` : fige Pom' dans sa pose de repos (styles recopiés dans le dessin) → `pom-fige.svg`
   (lancer un serveur à la racine du site : `python3 -m http.server 8765`).
2. Découper les éléments (fond transparent, morceaux utiles) → `morceaux.json`.
3. `assembler.js` : les morceaux + les parties de Pom' (corps, tête, chapeau), aux places mesurées sur le brouillon
   (le chapeau du brouillon de « Capture le roi » est le vrai chapeau, à l'échelle 1,25, tourné de 19° : recouvrement
   de 95 %) → `jeux/<jeu>/logo.svg` (1000 × 1000, fond transparent).

| Logo | Brouillon |
|---|---|
| `jeux/roi/logo.svg` | `sources/roi-brouillon.png` (éléments : `sources/roi-elements.png`) |
| `jeux/labyrinthe/logo.svg` | `sources/labyrinthe-brouillon.webp` (élément : `sources/labyrinthe-element.webp`) |
