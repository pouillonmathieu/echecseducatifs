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
   Crok'Pom' : `crok-traits.py` ajoute ensuite un fin liseré clair autour des traits de mouvement (gris foncé, dans
   les images de la tour et sous Pom'), pour qu'ils se voient sur la tuile sombre (`sources/crok-logo-sans-lisere.svg`
   → `jeux/crok/logo.svg`).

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
Le cheval de la reine (`jeux/cheval/logo.webp`), Mat ou pas mat ? (`jeux/mat/logo.webp`), Tours contre fous
(`jeux/tours/logo.webp`, aussi sur les arrêts de l'aventure, où il remplit le rond : `.ico-illus`), La balance (`jeux/balance/logo.webp` : Pom' pose un pion pour équilibrer 8 contre 7 ; `trous:5000` : le sol blanc
entre les pieds de la table devient transparent, pas les pièces blanches, les étiquettes ni les gants ; `ombre:680` :
l'ombre grise du sol devient du noir transparent, la même sur blanc, une vraie ombre en mode sombre :
`illustration.py balance-logo.jpg balance trous:5000 ombre:680`).

Le liseré de tous les détourages (le gris entre un trait noir et le blanc du fond) est du noir transparent : le même
gris sur blanc, et pas de halo clair sur la tuile sombre du mode sombre.

Mat ou pas mat ? : le Pom' de l'illustration est remplacé par le vrai Pom' dans une pose choisie.
- Le Pom' dessiné est effacé et le fond refait proprement (`mat-refaire-fond.py`) : le mur du fond et le mur de côté
  en aplats de leur couleur (médiane des alentours, ligne par ligne), l'arête du coin et le pied des murs redessinés,
  le sol uni ; la tour et la reine, au premier plan, ne sont pas touchées.
- `pom-pose.js` dessine le vrai Pom' (moteur du site, `Pom.moteur.dessiner(pose)`), figé, par-dessus, avec une ombre,
  puis remet la tour et la reine devant lui (calque de premier plan) : sa main passe derrière la tour.
  Pose `{ aG: 165, bG: -20, mainG: 'paume', aD: -62, bD: 24, mainD: 'paume', sourcils: 14, goutteGene: 1, regardX: 3 }`
  (un bras écarté, l'autre levé, les mains ouvertes, inquiet, une goutte), échelle 0,6, croix du chapeau en (497, 262).

Mat en un : l'illustration de Mathieu (`sources/mat1-logo.jpg` : le cheval blanc caché derrière un arbre tient la
corde d'un filet posé sur le sentier) avec le vrai Pom' qui se promène innocemment sur le sentier, vers le piège
(`pom-pose.js`), derrière les fleurs du coin en bas à gauche : elles sont remises devant lui (calque de premier
plan : `mat1-premier-plan.py`, tout ce qui n'est pas le sable du sentier, d'un seul tenant avec le coin).
Pose `{ joie: 1, derriereG: 1, derriereD: 1, teteRot: 8, chapRot: 6, pli: 4 }` (les mains dans le dos, les yeux
fermés de contentement, la tête penchée), placement `{ x: 255, y: 300, s: 0.66 }`, ombre en (255, 846) ; puis
`illustration.py` → `jeux/mat1/logo.webp`.

Note le coup : l'illustration de Mathieu sans Pom' (`sources/notation-logo.jpg` : la machine à écrire sur la table)
et son brouillon avec un faux Pom' (`sources/notation-brouillon.jpg`). Le vrai Pom' est **de dos** et **sans bras**
(`pose.dos` et `pose.sansBras` dans `pom-pose.js` : ni visage, ni reflet), à la taille et à la place du faux Pom'
(placement `{ x: 392, y: 85.4, s: 0.955 }`) ; les bras et les gants qui tapent à la machine sont ceux du brouillon
(`mains-brouillon.py` : le faux Pom' est ce qui change entre le brouillon et l'illustration sans Pom' ; on garde, entre
y = 520 et 720 (zones `0,520,392,636;392,520,1024,720` : à gauche, le coude seul, sans le bord du corps du faux Pom', plus large),
ce qui dépasse de la silhouette du vrai Pom', rendu aussi sur fond magenta pour l'avoir nette). Puis
`illustration.py` → `jeux/notation/logo.webp` (`illustration.py notation-logo.png notation "trous@894,937;152,938;642,948"` :
le blanc sous la table, entre ses pieds et ceux de Pom', devient transparent).

Trouve la case : même travail. L'illustration sans Pom' (`sources/cases-logo.jpg` : le tableau-échiquier sur son
chevalet) et le brouillon (`sources/cases-brouillon.jpg` : le faux Pom' montre le tableau avec une baguette). Le vrai
Pom' de face, sans bras, au même placement que pour Note le coup (le faux Pom' est le même), avec des **yeux de 3/4**
tournés vers le tableau (`pose.troisQuarts` dans `pom-pose.js` : les yeux glissent vers la droite du visage, l'œil
éloigné s'aplatit, les pupilles regardent à droite) : pose
`{ sansBras: 1, troisQuarts: { dx: 22, sx: 0.66, pupille: 9, dxLoin: -6, sxPres: 0.82 } }` (l'œil proche un peu ovale aussi). Les bras, les gants et la baguette du
brouillon (zones `0,500,240,742;0,500,262,700;236,690,261,711,c;0,500,320,560;0,560,296,622;468,556,500,630;500,340,1024,620;540,620,1024,720` : le bras et le gant de gauche, avec le bout du pouce, gant seul ; le bras droit depuis le
corps, et la baguette ; sans les bords du corps du faux Pom'). Puis `illustration.py` → `jeux/cases/logo.webp` (`illustration.py cases-logo.png cases "trous@537,816;682,830;774,838"` :
le blanc entre les pieds du chevalet devient transparent ; pas `trous:taille`, le gant gauche est aussi grand).

Joue le coup : l'illustration sans Pom' (`sources/joue-vide.jpg` : une main au-dessus de l'échiquier) et le brouillon
(`sources/joue-brouillon.jpg` : la main pince le faux Pom' par la couronne et le soulève). `joue-main.py` fait tout :
la main ouverte de l'illustration effacée (le ciel est uni), le vrai Pom' pincé par le chapeau, les bras levés, un peu
penché (placement `{ x: 505, y: 248, s: 0.62, r: -3 }`, `r` : l'angle autour du haut de la croix), avec une ombre sur
l'échiquier ; par-dessus, la main du brouillon (la peau, ongles compris, et son contour) et ses traits de mouvement
qui ne tombent pas sur le vrai Pom'. Le bout de l'index, caché par la pomme du faux Pom' dans le brouillon, est
pris dans le dessin sans Pom' (la main y est la même, au pixel près, à cet endroit). Puis `illustration.py <image> joue trous` → `jeux/joue/logo.webp` (`trous` :
le ciel enfermé entre les doigts devient transparent aussi ; l'intérieur de Pom' est passé juste sous le blanc pur,
pour que ses gants restent opaques).

La mer rouge : l'illustration sans Pom' (`sources/mer-vide.jpg` : la mer ouverte en deux, les poissons étonnés) et le
brouillon (`sources/mer-brouillon.jpg` : le faux Pom' flotte au milieu, les bras écartés). `mer-pom.py` y met le vrai
Pom', les bras levés, un peu penché, avec une ombre sur le sable (placement `{ x: 515, y: 255, s: 0.61, r: -7 }`), et
recadre l'image sur la scène (elle a de grandes marges blanches) ; puis `illustration.py <image> mer` →
`jeux/mer/logo.webp` (le haut du ciel, presque blanc, devient transparent : il se fond dans la carte).

Quiz des ouvertures : l'illustration sans Pom' (`sources/ouvertures-vide.jpg` : le plateau du jeu télévisé, le
fauteuil, le pupitre) et le brouillon (`sources/ouvertures-brouillon.jpg` : le faux Pom' assis, les mains sur le
pupitre). `ouvertures-pom.py` assoit le vrai Pom' dans le fauteuil (placement `{ x: 664, y: 37, s: 1.08 }` : plus
grand, sa croix sortirait du cadre, son chapeau étant plus haut que la couronne du faux Pom'). Les bras du brouillon
passent devant le corps (noir sur noir, impossibles à détourer) : ce sont les vrais bras du moteur, sans mains
(`pose.sansMains` dans `pom-pose.js`), visés vers les poignets des gants du brouillon, et les gants du brouillon, à plat
sur le pupitre (le blanc qui a changé par rapport au dessin vide, élargi à son contour). Calques : le fond, le corps
(rendu sans bras), le pupitre et l'accoudoir droit remis devant lui, les bras (la différence entre le rendu avec et
sans bras), puis les gants. Puis `illustration.py <image> ouvertures` → `jeux/ouvertures/logo.webp`.

L'aventure (la vignette de la carte de l'accueil, au format paysage 1376 × 768) : l'illustration sans Pom'
(`sources/aventure-vide.jpg` : le verger, le sentier, la tour, la dame et le fou sur le banc, la machine à écrire, le
poisson, le tableau-échiquier, la balance, le coffre, le cheval caché derrière l'arbre) et le brouillon
(`sources/aventure-brouillon.jpg` : le faux Pom' bondit sur le sentier en faisant coucou). `aventure-pom.py` y met le
vrai Pom' (coucou de la main droite, l'autre bras ballant, penché comme en plein bond : placement
`{ x: 347, y: 162, s: 0.47, r: -10 }`, `W` et `H` pour une image qui n'est pas carrée), une ombre sur le sentier, et les
traits de rebond du brouillon (la poussière et l'étincelle, jamais par-dessus le vrai Pom') → `aventure/vignette.webp`
(1100 × 614, sans transparence : elle remplit la case, `object-fit: cover`).

Comment ça s'appelle ? : l'illustration telle quelle (`sources/mots-logo.jpg` : Pom' écrit « POM'CHESS » à la craie au
tableau), recadrée au carré sur la scène (900 × 900 à partir de x 62, y 76) et gardée sur son fond blanc, sans
transparence → `jeux/mots/logo.webp` (512 × 512) : détouré, le Pom' noir et le tableau se perdraient sur la tuile sombre
du mode sombre.

Recadrage (Trouve la case, Note le coup) : l'image finale (1024 × 1024) est recadrée au plus près de Pom' et de
l'élément principal avant `illustration.py`, quitte à couper le bas des pieds et de l'ombre : Trouve la case
`(146, 84, 934, 872)`, Note le coup `(150, 82, 870, 802)` (images finales recadrées : `sources/cases-logo.png`,
`sources/notation-logo.png`).
