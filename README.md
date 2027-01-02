# Pom'chess

Le site et l'application des petits jeux d'échecs éducatifs, avec Pom', leur personnage.

Créé par **Mathieu Pouillon**.

En ligne : **https://pomchess.app** (GitHub Pages ; nom de domaine chez OVH, fichier `CNAME`).
Copie de test (branche `test`, non visible du public) : **https://pomchess.app/test/** (voir « Copie de test »).

Petits jeux pour faire découvrir les échecs aux enfants, en lien avec d'autres disciplines (calcul, repérage…).
Le site est statique (HTML, CSS, JavaScript), sans framework et sans publicité ; les comptes sont facultatifs.
Les réglages (thème, son, options des jeux) sont enregistrés dans le navigateur.

## Lancer le site

Ouvrir `index.html` dans un navigateur. Aucune installation n'est nécessaire.

## Jeux

- **Qui gagne ?** (`jeux/quigagne/`) : une position tirée d'une vraie partie de tournoi ; l'enfant règle la barre
  d'évaluation verticale, à droite de l'échiquier (à gauche sur téléphone et tablette avec le réglage « Barre à gauche
  de l'échiquier », pour les gauchers ; sur ordinateur, elle reste à droite, Pom' étant à gauche) (comme sur les sites d'échecs : le blanc vient du côté des Blancs et
  la barre se retourne avec l'échiquier ; plus il y a de blanc, plus les Blancs gagnent), de −5 (les Noirs gagnent) à
  +5 (les Blancs gagnent), en la faisant glisser ou au clavier (flèches, Page haut / bas), puis valide. À côté du
  chiffre, une appréciation (égalité, léger avantage, avantage, gros avantage). On compare à l'évaluation de Stockfish :
  à 0,3 près, 3 étoiles ; à 1 près, 2 ; à 2 près, 1. Pom' explique ensuite l'évaluation (texte lu par la voix du
  navigateur, avec des flèches et des cases sur l'échiquier) et donne le meilleur coup ; l'échelle montre la vraie
  évaluation (un trait doré sur la barre). Le dernier coup est rejoué au début, l'échiquier est tourné du côté du camp au
  trait (bouton pour le tourner) ; « Comment on est arrivé là ? » rejoue toute la partie (pause, coup par coup),
  et toucher la barre ramène à la position. Quatre niveaux (facile : l'évaluation suit le matériel ; moyen : proche
  du matériel, position calme ; difficile : plus fin ; expert : sacrifices, un seul bon coup…). Pas de chrono en mode
  libre ; défi (10 positions, 30 étoiles) et défi chrono (45 s par position). Positions, explications et atelier du
  coach : `outils/quigagne/` (voir son LISEZMOI). Logo : `jeux/quigagne/logo.webp`.
- **Le labyrinthe** (`jeux/labyrinthe/`) : une seule pièce (cavalier, fou, tour ou dame) doit rentrer à sa maison en
  contournant des obstacles (pierres, eau, lave ou buissons), par le chemin le plus court. Seuls les coups réguliers
  sont acceptés (le cavalier saute par-dessus les obstacles sans s'y poser). Obstacles posés au hasard ; un parcours
  en largeur garantit le chemin le plus court voulu (facile 2–3 coups, moyen 3–5, difficile 6–10, 8 au plus pour le
  cavalier) et un détour
  obligatoire. Les obstacles voisins se rejoignent (murs, mares, coulées, haies) et leur matière se change en cours
  de partie. On joue en touchant une case ou en faisant glisser la pièce. Mode libre (annuler, recommencer,
  solution), défi (10 labyrinthes à faire par le chemin le plus court) et défi chrono (30 s par labyrinthe). En défi,
  un labyrinthe passé, ou fait en trop de coups, montre le chemin le plus court (cases numérotées ; en trop de coups,
  la pièce revient d'abord au départ). Crok'Pom' fait de même (les pommes reviennent).
- **Capture le roi** (`jeux/roi/`) : le roi noir est seul sur l'échiquier ; avec une équipe blanche choisie par des
  icônes (deux tours ; une tour et deux fous ; une tour et deux cavaliers ; trois fous ; quatre fous ; deux dames ; roi et dame ; roi et tour ;
  roi et deux fous ; roi, fou et cavalier ; ou une au hasard), il faut le capturer en le moins de coups possible.
  Le roi noir doit bouger à chaque coup (mat ou pat : il est pris au coup suivant) et peut prendre une pièce non
  protégée ; si ce qui reste ne suffit plus, il s'échappe. Départ au hasard, jamais gagnable en un ou deux coups.
  L'ordinateur joue le roi : difficile, parfaitement ; facile, une fois sur deux une case sûre au hasard. Les étoiles
  comparent le nombre de coups au minimum théorique (★★★ jusqu'au minimum + 25 %, ★★ jusqu'au minimum + 75 %) ;
  le panneau n'affiche que ce minimum (au niveau facile, il précise « si le roi se défend parfaitement » : le roi s'y
  trompe souvent, et on peut alors faire mieux que le minimum).
  Quatre fous (deux sur les cases blanches, deux sur les noires) : il n'y a pas de table à cinq pièces (trop grosse) ;
  la valeur d'une position est la meilleure avec trois de ces fous (table des trois fous). C'est une estimation un
  peu prudente : le roi noir s'en sert pour se défendre et le panneau affiche « environ N coups ».
  Défis : 5 parties (jusqu'à 15 étoiles), défi chrono à 15 s par coup. Comme dans « Le cheval de la reine » : glisser
  les pièces ou clic-clic (choisir la pièce, puis la case ; un 2e clic sur la pièce la lâche), revoir les
  coups, « Recommencer » (même position) et « Solution » (difficile : une partie parfaite au minimum de coups). Le minimum et le jeu parfait viennent de
  tables de toutes les positions (analyse rétrograde, avec les 8 symétries de l'échiquier), calculées par
  `outils/tables-roi.js` avec `jeux/roi/tables.js` et rangées compressées dans `jeux/roi/tables/` (1,8 Mo en tout ;
  le jeu ne charge que celles de l'équipe choisie, et les recalcule si elles ne se chargent pas).
- **Mat ou pas mat ?** (`jeux/mat/`) : une position s'affiche, il faut dire si le camp qui a le trait est échec et mat.
  112 positions : mats classiques pour débutants (couloir, berger, lion, étouffée, Légal, Anastasie, Arabie,
  Boden, Damiano, épaulette…), fins de parties célèbres du domaine public (Morphy, Anderssen, Réti…),
  mats tirés de vraies parties jouées sur Lichess, et « presque mats » (fuite, prise, parade, pat).
  Chaque position commence par le dernier coup, joué en animation (ses deux cases restent marquées) : on voit quel
  camp vient de jouer, donc lequel a le trait. Pour une partie (célèbre ou Lichess, et leurs « presque mats »), c'est
  le vrai coup ; pour une position écrite à la main, `outils/positions-mat.js` (`inventerDernier`) invente un coup
  légal qui y mène : la pièce qui donne échec de préférence, sans prise, d'environ 3 cases, sans que le roi du camp
  qui a le trait soit en échec avant (`avant`, `dernier` dans `positions.js`).
  Chaque réponse est expliquée ; quand ce n'est pas mat, l'explication cite toutes les défenses (le roi s'enfuit, on prend
  l'attaquant, on bloque l'échec), la première étant montrée sur l'échiquier. Mode libre, défi (10 positions) et défi chrono
  (20 s par position). Bouton « pat » au-dessus de l'échiquier : ajoute un troisième bouton et les positions de pat (sinon absentes).
- **Trouve la case** (`jeux/cases/`) : une coordonnée s'affiche, il faut toucher la bonne case de l'échiquier.
  Mode libre, défi (10 cases) et défi chrono (le plus de cases en 20 s), orientation blancs / noirs / au hasard,
  et un mode tout-petits (animaux pour les colonnes, doigts pour les rangées).
- **Note le coup** (`jeux/notation/`) : le dernier coup est rejoué en animation sur l'échiquier (on voit la pièce
  prise disparaître ; bouton pour le revoir), la feuille de partie reprend les 3 coups d'avant et il faut écrire le
  dernier avec le clavier à l'écran (qu'on peut masquer pour utiliser celui de l'appareil) ou celui de l'ordinateur
  (++ accepté pour le mat). Niveau facile (coups simples et prises, 400 coups) ou difficile
  (échec, mat, pièce à préciser, roque, promotion, prise en passant ; 373 coups). Notation française ou anglaise,
  conseil ciblé en cas d'erreur et notation découpée en morceaux expliqués. Mode libre, défi (10 coups) et défi
  chrono (20 s par coup). Mode tout-petits : clavier et marges de l'échiquier avec les pièces dessinées, les animaux et les doigts.
- **Joue le coup** (`jeux/joue/`) : on choisit un champion ou une championne (portraits, des plus récents aux plus
  anciens, ou « au hasard »), une de ses parties se joue toute seule sur l'échiquier, vue de son côté (bouton pour
  retourner l'échiquier), et une dizaine de fois par partie c'est l'enfant qui joue à sa place (coups-clés choisis
  avec Stockfish, parfois plusieurs à la suite). Facile : le coup est écrit, il faut le jouer ; difficile : il faut le
  trouver. Après chaque coup trouvé, une explication simple : la menace adverse parée (pièce mise à l'abri,
  protégée, mat empêché…), le motif (fourchette, clouage, enfilade, découverte, sacrifice, échange, roi actif,
  opposition, pion passé, colonne ouverte, 7e rangée, avant-poste…), ce que le coup menace ou gagne, et pourquoi un
  autre coup était moins bon, avec des flèches sur l'échiquier ; à la fin, pourquoi l'adversaire abandonne. Indice (la pièce
  qui doit bouger brille) et « Montre-moi ». On joue en touchant les cases ou en faisant
  glisser la pièce ; les cases possibles sont montrées. On peut revoir les coups déjà joués (flèches sous
  l'échiquier, flèches du clavier, ou clic sur un coup de la feuille). Parties classiques de Steinitz à Kasparov, et parties
  récentes des champions et championnes d'aujourd'hui ; vitesse réglable, notation française ou anglaise.
- **Comment ça s'appelle ?** (`jeux/mots/`) : une illustration s'affiche (une pièce, l'échiquier, une case, un échec,
  les camps, la pendule… et au niveau difficile un coup ou une idée montrés sur l'échiquier avec des flèches : petit et
  grand roque, prise en passant, colonne, rangée, diagonale, centre, fourchette, enfilade, clouage, découverte,
  ouverture, gambit, sacrifice, échange, finale, fianchetto, avant-poste, opposition, pion passé, promotion, pat,
  partie nulle, zugzwang ; 37 termes en tout) et il faut écrire son nom lettre par lettre. Le déterminant est déjà écrit, des cases vides attendent les
  lettres. 9 langues avec leur clavier à l'écran : français, anglais, espagnol, portugais, néerlandais, arabe (de droite
  à gauche), russe, hindi (avec les signes des voyelles) et mandarin (tuiles de caractères, pinyin montré à la fin).
  Une lettre fausse n'est pas posée ; après 3 erreurs elle apparaît en pâle. « Indice » ne garde sur le clavier que les
  lettres du mot ; « Solution » montre le mot. Mode libre : une série = tous les mots du niveau, avec un bilan à la
  fin ; défi (10 mots, sans indice, « Passer » compte comme raté) et défi chrono (30 s par mot).
  Le mot est lu à voix haute juste après le son de réussite (si le son est activé) ; le bouton haut-parleur le lit à
  tout moment. En français et en anglais, c'est la voix de Pom', enregistrée (`outils/voix/`) ; dans les autres langues, la synthèse
  vocale du navigateur (bouton grisé si l'appareil n'a pas de voix pour la langue).
  Les termes sont dans `jeux/mots/termes.js` (les termes difficiles en arabe, hindi et mandarin sont à faire relire).
- **La balance** (`jeux/balance/`) : poser des pièces de chaque côté d'une balance qui penche selon leur valeur
  (pion 1, cavalier 3, fou 3, tour 5, dame 9). Mode libre, défis (10 balances à équilibrer) et défis chrono (20 s par balance).
- **Le cheval de la reine** (`jeux/cheval/`) : une dame et un cavalier seuls sur l'échiquier, posés au hasard (aucun
  des deux n'attaque l'autre au départ). Au-dessus de l'échiquier, on choisit sa pièce. Avec la dame (blanche), il faut
  attraper le cavalier noir en le moins de coups possible (★★★ en 5 coups ou moins, ★★ de 6 à 8, ★ au-delà) ; le
  cavalier prend la dame si elle se pose sur une case qu'il attaque. Avec le cavalier (blanc), il faut échapper à la
  dame noire le plus longtemps possible (facile : ★ pris en 5 coups ou moins, ★★ de 6 à 8, ★★★ 9 ou plus ; difficile :
  ★★★ si on tient aussi longtemps que possible face à une dame parfaite) ; prendre la dame ou tenir 30 coups, c'est
  gagné. L'ordinateur a deux niveaux : difficile, il joue parfaitement grâce à une table de toutes les positions
  calculée au chargement (analyse rétrograde : avec un jeu parfait, la dame attrape toujours le cavalier en 5 coups au
  plus) ; facile, le cavalier fuit au hasard vers une case sûre et la dame ne joue le meilleur coup qu'une fois sur deux.
  On joue en glissant sa pièce jusqu'à la case voulue (souris ou doigt, `js/glisser.js`) ou en clic-clic.
  L'objectif du moment (selon la pièce jouée) est la première étape de l'aide « ? ». Dans « Capture le roi », c'est
  celui de l'équipe choisie ; la pièce jouée n'y est plus choisie après son coup.
  Réglage « Cases dangereuses » : les coups où l'adversaire peut te prendre sont marqués en rouge. Sous l'échiquier,
  des boutons font revoir les coups (`js/revoir.js`) ; « Recommencer » reprend la même position ; « Solution » (difficile)
  déroule une partie parfaite des deux côtés. Le panneau rappelle le meilleur nombre de coups possible pour la position
  (jeu parfait de l'ordinateur ; au niveau facile, il se trompe souvent, d'où la précision « si le cavalier fuit parfaitement »).
  Mode 2 joueurs (sur le même écran, la dame blanche commence ; le cavalier gagne s'il prend la dame ou tient 30 coups).
  Défis (avec la dame ou le cavalier, au niveau choisi) : 5 parties d'affilée, jusqu'à 15 étoiles ; défi chrono : 10 s
  par coup (temps écoulé : partie à 0 étoile).
- **Dice chess** (`jeux/des/`) : compagnon pour jouer aux échecs avec des dés sur un vrai échiquier.
  Les Blancs puis les Noirs lancent 3 dés (ou 1 en version classique) ; chaque face montre une pièce
  (1 pion, 2 cavalier, 3 fou, 4 tour, 5 dame, 6 roi). Règles illustrées, mode face à face, historique, annulation,
  et la partie en cours est gardée dans le navigateur.
- **Quiz des ouvertures** (`jeux/ouvertures/`) : les premiers coups d'une ouverture connue se jouent tout seuls sur
  l'échiquier, vu côté Blancs ou côté Noirs au hasard (bouton « Tourner l'échiquier ») ; il faut la reconnaître parmi
  quatre noms (aux niveaux moyen et expert : les variantes dont la position ressemble le plus, de préférence de la même
  famille, jamais une ligne qui contient l'autre). Trois niveaux : facile (20 ouvertures de base, 1 à 3 coups), moyen (24 variantes principales, 4 à 6 coups),
  expert (16 variantes avancées, 6 coups ou plus). Sous l'échiquier, les flèches (et la liste des coups, cliquable)
  font revoir les coups à son rythme, et un bouton rejoue l'ouverture depuis le début. Mode libre, défi (10 ouvertures)
  et défi chrono (20 s, le chrono part quand les coups ont fini de se jouer). Après la réponse : le nom, l'idée de
  l'ouverture, « En savoir plus » (sa fiche, dans un nouvel onglet) et « Rejouer l'ouverture » : c'est alors le joueur qui
  joue les coups (les Blancs, les Noirs ou les deux ; l'ordinateur joue l'autre camp ; en venant du quiz, l'échiquier
  garde l'orientation qu'il avait et on joue la couleur d'en bas), en glissant les pièces ou en
  clic-clic ; un mauvais coup est refusé ; « Indice » éclaire la pièce à jouer et devient « Solution » (une flèche).
  En mode libre, un bouton au-dessus de l'échiquier ouvre la liste de toutes les ouvertures (nouvel onglet).
  Couleur jouée, « Tourner l'échiquier » et « Indice » sont au-dessus de l'échiquier (toujours à portée sur téléphone) ;
  en revenant au quiz, le score du mode libre est gardé.
  Les fiches (`jeux/ouvertures/fiche.html?o=<ouverture>`, ou toutes les ouvertures sans paramètre) : l'échiquier et les
  coups, l'idée, trois choses à retenir, les principales variantes (celles du quiz ont leur propre fiche ; chacune se
  montre sur l'échiquier), un lien vers « Rejouer l'ouverture » et des liens vers Lichess (page de l'ouverture à la
  bonne position, échiquier d'analyse, exercices). Tout vient de `jeux/ouvertures/donnees.js`, généré par
  `outils/ouvertures.js` : les textes y sont écrits pour le site (français et anglais), chaque coup est vérifié avec
  chess.js, et le nom Lichess de chaque ouverture vient de la liste libre lichess-org/chess-openings
  (`outils/ouvertures-lichess.json`) ; l'adresse des pages Lichess suit leur règle (accents et ponctuation retirés,
  espaces en `_`).
- **Mat en un** (`jeux/mat1/`) : de vraies parties de grands maîtres (souvent en blitz ou en rapide). L'échiquier,
  vu du côté du joueur, rejoue le dernier coup d'un grand maître : une gaffe qui laisse un mat en un coup (« Les Noirs
  viennent de jouer 33…Ce5?? »). Les joueurs ne sont montrés qu'une fois le problème résolu : la carte de la partie
  (titre, Elo, tournoi, année, cadence) et « Magnus Carlsen avait joué 33…Ce5?? ». Il faut trouver le mat et le jouer, en glissant la pièce ou en clic-clic (points sur les cases possibles,
  réglable ; choix de la pièce pour une promotion ; roquer en posant le roi sur sa tour). Un coup qui ne fait pas mat
  est montré puis expliqué, avec des flèches rouges : pas d'échec, pat, ou les défenses (le roi s'enfuit, on prend la
  pièce, on bloque l'échec). Après le mat : le motif (mat du couloir, étouffé, échec double, à la découverte…),
  pourquoi c'est mat (qui donne échec, pourquoi on ne peut pas prendre la pièce, qui surveille chaque case de fuite),
  les autres mats possibles, et ce qui s'est passé dans la vraie partie (le mat joué, ou raté, et le résultat), avec
  un lien vers la partie sur Lichess. « Revoir le coup » rejoue la gaffe ; une fois le problème résolu, il devient
  « Rejouer » (le même exercice, sans compter dans le score ni dans le défi). « Tourner l'échiquier ». Une fois résolu,
  sur téléphone et petite tablette, « Suivant » prend la place de l'indice au-dessus de l'échiquier : toujours au même
  endroit, sans faire défiler (sur ordinateur, il reste dans le cadre de l'explication).
  Mode libre (plusieurs essais, « Indice » éclaire la pièce qui mate, puis « Solution » montre le coup ; le score compte
  les mats trouvés du premier coup), défi (10 positions, un seul essai) et défi chrono (30 s par position, à partir de
  la fin de l'animation).
  Réglage « Commentaires » : sans eux, plus d'explications ni d'histoire de la partie (un coup raté donne seulement
  « Pas mat ! », les flèches restent ; après le mat, le verdict, les joueurs sur une ligne et « Suivant »), et sur
  téléphone tout tient sur un seul écran, sans faire défiler (vérifié de l'iPhone SE au grand iPhone, en libre et en défi).
  997 positions (508 grands maîtres) : 220 de la base des retransmissions Lichess (tournois sur échiquier, janvier
  2020 à octobre 2026) et 777 parties en ligne de Chess.com (surtout du blitz, dont des Titled Tuesday ; 24 mois pour
  les 62 grands maîtres des classements blitz et rapide, 12 mois pour les 764 autres grands maîtres actifs classés
  2500 ou plus) ; au plus 5 positions par joueur. `outils/mats-en-un-recherche.py` cherche, mois par mois, chaque coup d'un grand maître après lequel
  l'adversaire a un mat en un ; `outils/mats-en-un-chesscom.py` fait de même avec l'API publique de Chess.com, pour les
  grands maîtres (vrais noms, en lettres latines ; l'adversaire doit avoir un vrai nom dans son profil ;
  pas de gaffe jouée avec moins de 5 secondes à la pendule ; pas d'Elo affiché, les classements en ligne n'en sont pas) ;
  `outils/mats-en-un.py` ne garde que les vraies gaffes (un autre coup évitait le mat, et la position n'était pas déjà
  perdue d'après l'évaluation Lichess ou Stockfish), au plus 3 par joueur, les parties de blitz et de rapide en premier
  (sélection dans `outils/mats-en-un.json`), puis écrit `jeux/mat1/problemes.js` en vérifiant chaque mat, avec la
  raison de chaque coup qui ne mate pas et les explications (français et anglais).
- **La mer rouge** (`jeux/mer/`) : variante du jeu de cour « Petit poisson, puis-je traverser la mer rouge ? ». Huit
  pions peints chacun de trois couleurs (tête, corps, socle ; 8 des 10 combinaisons de 3 couleurs parmi bleu, rouge,
  jaune, vert, orange, au hasard) partent de leur rangée ; Pom' (sa tête et son chapeau, `pom.png`, tiré du dessin de
  Pom') nage dans la mer (rangées 3 à 7 teintées de rouge) et saute où il veut. Chaque tour, les pions demandent
  « Petit poisson, peut-on traverser la mer rouge ? » et Pom' répond « À condition d'avoir du… » et une couleur (tirée
  parmi celles des pions encore en mer ; lu à voix haute, réglage) : seuls les pions de cette couleur avancent, chacun
  une fois (une case, deux depuis la case de départ ; une case occupée bloque). Puis Pom' part à la chasse : il attrape
  un pion sans la couleur annoncée, qui a quitté sa case de départ et qu'aucun pion ne défend (en diagonale juste
  derrière lui), un au hasard s'il a le choix ; sinon il nage vers une case libre. Les pions arrivés (rangée 8) sont
  à l'abri. Réglage « Montrer les pions en danger » (un point d'exclamation). On apprend à déplacer les pions : on
  touche le pion puis sa case, ou on le fait glisser (`js/glisser.js`), même quand une seule case est possible. La
  réponse de Pom' attend la fin de la question (dans l'application, une nouvelle phrase coupe la précédente). Pom' ne
  réagit pas pendant la partie (il est déjà sur l'échiquier) : la page a `data-pom="fin"`, et `js/pom.js` ne le met
  alors jamais à côté de l'échiquier, seulement dans la fenêtre des résultats. Fin quand plus aucun pion n'est en mer :
  5 arrivés ou plus 3 étoiles, 3 ou 4 deux, 1 ou 2 une.
- **Tours contre fous** (`jeux/tours/`) : 4 tours blanches contre 4 fous noirs, posés au hasard (deux fous sur les
  cases claires, deux sur les foncées) sans qu'aucune prise soit possible au départ, pour un camp comme pour l'autre.
  Les tours commencent ; elles gagnent en prenant 3 fous, les fous en prenant 2 tours (une tour est plus forte qu'un
  fou : les tours ont plus à faire). Le camp qui ne peut plus bouger a perdu ; après 50 coups des tours sans
  vainqueur, match nul. Ces buts ont été choisis en faisant jouer l'ordinateur contre lui-même, à niveau égal (faible,
  moyen, fort) : avec une seule tour à prendre pour les fous (la première règle), les fous gagnaient presque tout ;
  avec toutes les pièces à prendre, les fins de partie s'éternisaient (2 tours ne coincent pas un fou seul) ; avec
  2 prises chacun, les tours gagnaient presque tout ; avec 3 fous / 2 tours, chaque camp gagne à peu près aussi
  souvent (19-21 entre faibles, 9-15 et 6 nuls entre moyens, 3-4 et 5 nuls entre forts), et le plus fort gagne
  toujours. Sous l'échiquier, les pièces qui restent et combien il en reste à prendre. On choisit son camp (les
  tours, les fous : l'échiquier est alors vu côté noir, ou 2 joueurs) et le niveau de l'ordinateur : difficile, il
  cherche 3 demi-coups à l'avance (alpha-bêta avec un budget de positions ; évaluation : tour 5, fou 3, pièces
  menacées, mobilité) ; facile, il prend souvent ce qui se présente sans risque et joue souvent au hasard.
  Étoiles : 3 pour une victoire en 20 coups ou moins, 2 au-delà, 1 pour un match nul. Réglage « Cases dangereuses »
  (pour un fou, une case n'est dangereuse que s'il n'y est pas protégé : la tour qui le prendrait serait reprise).
  Défis comme le cheval de la reine (5 parties, chrono 15 s par coup), revoir les coups (`js/revoir.js`), clic-clic
  ou glisser.
- **Crok'Pom'** (en anglais **Chomp'Pom'**, `jeux/crok/`) : une seule pièce (cavalier, fou, tour, dame ou roi ; au hasard par défaut) part d'une
  case au hasard et doit croquer toutes les pommes (`pomme.png` : la tête de Pom' sans son chapeau, avec sa tige et sa
  feuille, tirée du dessin de Pom') en le moins de coups possible. Une pomme est croquée quand la pièce s'arrête dessus ; elle ne bloque pas le
  passage. Les pommes sont posées en suivant un chemin de la pièce au hasard : un coup par pomme suffit toujours, le
  minimum est le nombre de pommes (facile 3, moyen 5, difficile 7). Aux niveaux moyen et difficile, la pièce a le choix
  entre plusieurs pommes au premier ou au deuxième coup (au premier et au deuxième en difficile) et une seule permet de
  toutes les croquer sans coup de trop : vérifié en comptant tous les ordres possibles (`compter`, `choix`), en
  quelques millisecondes. Annuler (la pomme revient), recommencer, solution (parcours en largeur sur la case et les
  pommes qui restent, depuis la position du moment), nouveau. Étoiles comme le labyrinthe : 3 au minimum, 2 jusqu'à
  2 coups de plus, sinon 1 (1 au plus avec la solution). Clic-clic ou glisser (`js/glisser.js`).
  Défis comme le labyrinthe : 10 énigmes (pièce au hasard, niveau choisi), réussies quand toutes les pommes sont
  croquées en un coup chacune ; défi chrono de 30, 45 ou 60 secondes par énigme (facile, moyen, difficile). Chaque
  pomme croquée fait « crac » : une vraie bouchée enregistrée, tirée au hasard parmi six (`jeux/crok/sons/`, de
  Koops sur Freesound, licence CC BY 4.0, crédit en bas de la page et dans `sons/LISEZMOI.md`), jamais deux fois de
  suite la même, un peu plus aiguë ou plus grave à chaque fois. Les fichiers sont annoncés par `Sons.annoncer` et
  décodés au premier geste ; tant qu'ils ne sont pas prêts, `Sons.croque` joue une bouchée synthétisée.
- **À l'aveugle** (`jeux/aveugle/`) : une partie complète contre l'ordinateur, sans voir l'échiquier. Il est caché en
  permanence par un échiquier vide, vu du même côté, dont les lettres et les chiffres restent toujours affichés (pour se
  repérer dans les cases), avec l'étiquette « Échiquier masqué » au milieu ; le bouton « Coup d'œil », entre l'échiquier et la feuille de partie, le montre tant qu'on le garde
  appuyé (ou la barre d'espace ; sur un petit écran, il s'affiche en grand par-dessus le haut de la page) et compte les
  coups d'œil. Les coups s'écrivent sur la feuille de partie comme dans « Note le coup » (clavier à l'écran ou de
  l'appareil, notation française ou anglaise ; on accepte aussi 0-0, e2e4, les + et # oubliés), ou se disent au micro
  (« cavalier f3 », « e prend d5 », « petit roque »). La reconnaissance vocale écrit des phrases ordinaires (« e prend
  d6 » devient « je prends des six ») : `voix.js` lit d'abord la phrase comme un coup, et sinon compare sa prononciation
  à celle de chaque coup possible dans la position (« e prend dé six », « pion prend dé six »… ; clé phonétique
  simplifiée du français ou de l'anglais, distance d'édition) et garde le plus proche ; si deux coups sont presque aussi
  proches, il propose les deux en boutons. Les façons de dire les coups possibles sont aussi données à la reconnaissance
  pour qu'elle les favorise, là où c'est possible (Chrome : `SpeechRecognition.phrases`, refusées par certains
  navigateurs, alors on recommence sans ; application Android 13+ : `EXTRA_BIASING_STRINGS`). Le coup compris est écrit
  dans la case, avec ce qui a été entendu, et on appuie sur « Jouer ». Un coup impossible ou ambigu est expliqué. Les coups de l'ordinateur
  s'écrivent sur la feuille et sont lus à voix haute (réglage « Lire les coups de l'ordinateur », le haut-parleur les
  répète). Avec la voix de Pom' : des morceaux enregistrés mis bout à bout (« Cavalier prend » + « F 3 »
  + « échec » ; en anglais « Knight takes » + « F 3 » + « check » ; `morceaux()` dans `jeux/aveugle/voix.js`, `Parole.enchainer`), chargés d'avance ; un coup qui ne se
  découpe pas ainsi (pièce désignée par sa case de départ complète, très rare) passe par la synthèse vocale. La feuille de partie n'a pas d'en-tête (pas de rois blanc et noir, contrairement à « Note le coup »).
  La partie en cours est gardée dans le navigateur dès que le joueur a joué un coup (réglage « Garder la partie en
  cours », activé par défaut ; clé `echecs.aveugle.partie`) : en revenant, une fenêtre propose de la continuer ou d'en
  commencer une nouvelle. Le niveau et la couleur choisis sont gardés aussi. Reprendre son coup, abandonner, nouvelle partie ; à la fin, l'échiquier est montré (victoire 3 étoiles,
  nulle 2, défaite 1). L'ordinateur est **Stockfish 18** (Stockfish.js, version « lite » sur un seul fil, 7 Mo, dans
  un Web Worker ; `moteur.js`, protocole UCI) : 4 niveaux, le « Skill Level » de Stockfish 3, 6, 9 et 12, avec une
  recherche limitée en profondeur et en temps. Réglage « Ordinateur adaptatif » : avant chaque coup, une courte
  évaluation à pleine force ; s'il gagne de plus de 1,5 pion, il baisse son Skill Level (jusqu'à 0), s'il perd, il
  le monte (jusqu'à +8) et cherche plus loin. Les règles (coups possibles, mat, pat, nulles) viennent de
  [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 (licence BSD, `lib/chess.js`, transformé en script classique).
  Stockfish est sous licence GPL v3 : voir `jeux/aveugle/stockfish/LISEZMOI.md` (licence, code source exact) ; le
  bas de la page renvoie au code source et à la licence. Dans l'application Android, la lecture passe par la voix du
  téléphone et la dictée par sa reconnaissance vocale (`Dictee.java`, permission micro demandée la première fois) ;
  dans un navigateur, la dictée dépend du navigateur (Chrome, Edge, Safari ; souvent avec une connexion Internet).

## Sources

- Problèmes Lichess : base de problèmes de Lichess (domaine public, CC0), extraits de l'échantillon publié
  dans le dépôt [lichess-org/lila-db-seed](https://github.com/lichess-org/lila-db-seed) (licence MIT).
  L'extrait utilisé est dans `outils/lichess-mats.json`.
- Parties célèbres : parties historiques du domaine public.
- Six positions d'une fiche d'exercices [Logiqboard](https://logiqboard.com) (positions seules ; explications rédigées pour ce site).
- Ouvertures Lichess : [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (domaine public, CC0),
  pour les coups de début de partie de « Note le coup ».
- Parties de « Joue le coup » (coups seulement) : 301 parties classiques de grands maîtres, sélection fournie par
  Mathieu Pouillon, complétée par 4 parties de [goatchess](https://github.com/goatchess/goatchess.github.io) ;
  parties récentes tirées des diffusions de tournois de la [base Lichess](https://database.lichess.org/#broadcasts)
  (dont 8 parties lentes gagnées par Javokhir Sindarov en 2026 : 2 du match du championnat du monde contre Gukesh,
  4 du tournoi des Candidats, Tata Steel et l'Olympiade ; ajoutées en fin de `parties-champions.pgn`, analysées seules
  avec `node outils/analyser-parties.js <stockfish> 488`, qui complète `analyse-parties.json`)
  (domaine public, CC0), et parties de Judit Polgar et d'Irina Krush tirées de goatchess et de
  [chessdatabase](https://github.com/Dragjon/chessdatabase) (licence MIT). Les moments où l'enfant joue sont choisis
  par `outils/parties-champions.js` à partir de l'analyse de [Stockfish](https://stockfishchess.org) 16.1
  (`outils/analyser-parties.js`, résultat dans `outils/analyse-parties.json`) ; les explications des coups et des
  abandons (menace adverse en amont, menace, suite, autre coup, avance en matériel) viennent de
  `outils/analyser-explications.js`
  (résultat dans `outils/explications.json`) et sont rédigées par le jeu. Les portraits sont dessinés par le
  site (`jeux/joue/portraits.js`), sans aucune photo. Les introductions des parties célèbres
  (`jeux/joue/intros.js`) sont rédigées pour ce site à partir de faits historiques.
- Positions de « Qui gagne ? » : parties de la [base des retransmissions Lichess](https://database.lichess.org/#broadcasts)
  (domaine public, CC0), évaluées avec [Stockfish](https://stockfishchess.org) 18 et classées par
  `outils/quigagne/chercher.py` ; explications rédigées pour ce site (brouillons de Claude relus par le coach).
- Positions de « Mat en un » : parties de la [base des retransmissions Lichess](https://database.lichess.org/#broadcasts)
  (domaine public, CC0) et parties en ligne lues avec l'[API publique de Chess.com](https://www.chess.com/news/view/published-data-api)
  (coups seulement, avec un lien vers chaque partie), vérifiées avec [python-chess](https://github.com/niklasf/python-chess) (licence GPL, utilisé
  seulement par les outils, pas par le site) ; positions d'avant la gaffe évaluées avec Stockfish quand Lichess n'en
  donne pas l'évaluation.
- Toutes les positions et tous les coups sont vérifiés avec [chess.js](https://github.com/jhlywa/chess.js) (licence BSD)
  par `outils/positions-mat.js`, `outils/coups-notation.js`, `outils/parties-champions.js` et `outils/ouvertures.js` ; chess.js n'est pas
  utilisé par le site lui-même.

## Atelier du coach

(« Qui gagne ? » a son propre atelier : `outils/quigagne/atelier/`, voir `outils/quigagne/LISEZMOI.md`.)

`outils/coach/index.html` est une page à part (publiée comme artefact Claude, privée) pour écrire ses propres
commentaires : on rejoue les parties de « Joue le coup », on choisit les coups que l'enfant doit trouver, on écrit
l'explication de chaque coup (avec des flèches), la raison de l'abandon et une introduction. Les commentaires sont
enregistrés dans la base de l'artefact, puis repris (style seulement) dans `outils/commentaires-coach.json`
(le texte d'origine est gardé à côté) et intégrés aux données du jeu par `outils/parties-champions.js` : ils
remplacent l'explication automatique, avec leurs flèches et leurs cases colorées, et décident des coups que l'enfant doit trouver (comme dans l'atelier : un coup coché « à jouer » est à trouver,
un coup décoché ne l'est plus, sans choix on garde le choix automatique ; un coup de l'adversaire ne l'est jamais). Un coup
commenté mais pas « à jouer » est joué tout seul, puis la partie s'arrête pour montrer le commentaire. On peut aussi
commenter les **coups de l'adversaire** (texte et flèches, sans interrupteur « à trouver ») : juste avant un coup à
trouver, le commentaire reste affiché (« Le mot du coach », avec ses flèches) pendant que l'enfant cherche, même après
une erreur ou un indice ; ailleurs, la partie s'arrête sur ce coup pour le montrer. Dans la
galerie, l'interrupteur « Commentées par le coach » ne montre que ces parties-là.
Au-dessus de l'échiquier de l'atelier, en petit, **Stockfish** analyse en temps réel la position affichée : les 3
meilleures lignes (MultiPV 3, jusqu'à la profondeur 24, une ligne chacune), leur évaluation (côté blanc) et une jauge ;
le bloc a une hauteur fixe et la feuille de partie défile seule : l'échiquier ne bouge pas quand on change de coup. On peut **tester des coups** : glisser une
pièce (souris, doigt ou stylet ; lâchée ailleurs que sur une case possible, elle revient), ou clic sur une pièce (ses
cases possibles s'affichent), puis sur sa case d'arrivée ; cliquer un coup d'une ligne la joue jusque-là.
L'essai s'affiche (« Essai après 12. Cf3 : … »), « Annuler » ou ← retire le dernier coup, « Revenir à la partie »
le quitte (changer de coup dans la partie aussi). Interrupteur pour arrêter l'analyse (retenu : `coach.stockfish`).
Moteur : Stockfish 18 « lite » en un seul fil (paquet npm `stockfish@18.0.8`, fichiers `stockfish-18-lite-single.js` et
`.wasm`, GPL v3), dans un Worker ; règles des coups : chess.js 0.13.4 (BSD), transformé en script classique
(`window.Chess`). Ces trois fichiers ne sont que dans l'artefact (`stockfish/`, `js/chess.js`), pas dans le dépôt.
Dans l'atelier comme dans le jeu, le clic droit dessine sur l'échiquier : glissé, une flèche ; sur une case, la case
colorée. La touche tenue choisit la couleur (sans touche : vert, Maj : orange, Ctrl ou Cmd : rouge, Alt : gris) et
refaire la même chose l'efface. Dans le jeu, ces dessins s'effacent quand la position change. Le labyrinthe a la même
possibilité (code commun : `Echiquier.annotations` dans `js/echiquier.js`) ; les dessins s'effacent quand la pièce bouge.
Sur un échiquier dessiné par `Echiquier.dessiner`, les dessins sont oubliés dès que la position change (un coup joué) : ils
ne reviennent pas au dessin suivant (« Le cheval de la reine », « Capture le roi »…).
« Mat ou pas mat ? » aussi ; les dessins s'effacent à chaque nouvelle position.

## L'aide des jeux

Les jeux n'affichent plus de consigne : ni fenêtre au lancement, ni ligne d'astuce, ni phrase du type « Ramène le fou
à sa maison », « À toi de jouer : choisis une pièce », « Écris le coup des Blancs », « Quelle est cette ouverture ? »,
« Comment ça s'appelle en français ? ». Les boutons qui étaient dans ces blocs ont changé de place : « Revoir le coup »
(Note le coup) est au-dessus de l'échiquier, à côté du niveau et du score ; le haut-parleur et le compteur (Comment ça
s'appelle ?) sont en haut de la carte du mot. Dans « Joue le coup », quand c'est à l'enfant de jouer, l'échiquier
s'entoure de vert (au niveau facile, le coup à jouer reste écrit), et l'histoire de la partie est repliée sur trois
lignes sur téléphone. Dans « Mat ou pas mat ? », le camp concerné se voit à la couleur du roi des boutons de réponse. À côté du bouton des
réglages, un petit bouton « ? » ouvre un tutoriel en quelques étapes (3 à 5 : le but, comment jouer, l'aide, les
étoiles et les défis, les raccourcis du clavier), avec « Précédent » / « Suivant » (ou les flèches du clavier ; Échap
ferme). Tout est dans `js/aide.js` (textes français et anglais). La première fois qu'on ouvre un jeu, le « ? » bat
doucement pour qu'on le remarque. Dice chess ouvre ses règles illustrées, qui existaient déjà.

## Sur téléphone, tout tient sur l'écran

- Les choix au-dessus de l'échiquier du labyrinthe et de « Capture le roi » tiennent sur une ligne : si la place
  manque, les groupes les plus larges se replient (seul le choix en cours, avec une petite flèche) et s'ouvrent en menu
  quand on les touche (`data-une-ligne`, `js/commun.js`).
- Sur téléphone (≤ 560 px de large), l'échiquier prend toute la largeur de l'écran : ce sont les boutons, les choix,
  les compteurs, les claviers et les textes qui se font petits (fin de `css/jeux.css`, et la fin de la feuille de
  style de chaque jeu). « Note le coup » ne montre que les deux derniers coups de la feuille, et le x est sur la
  rangée des pièces du clavier.
- Les rangées de boutons « Recommencer / Nouvelle partie / Solution » (Capture le roi, Le cheval de la reine) et les
  outils du labyrinthe ont l'attribut `data-icones-si-besoin` : si un texte ne tient pas dans son bouton (petit écran,
  ou « Solution » en plus au niveau difficile), toute la rangée ne montre plus que les dessins (`js/commun.js`) ; le
  texte reste pour les lecteurs d'écran, et le title des boutons le montre au survol.
- En dernier recours, si la page dépasse encore de l'écran, l'échiquier (ou l'illustration : l'élément `[data-ajuste]`
  de chaque jeu) rétrécit juste ce qu'il faut, sans descendre sous 210 px (`js/commun.js`). Les crédits du bas de
  page (« Créé par… », « Crédits des photos ») ne comptent pas : ils peuvent passer sous le bas de l'écran. Ce réglage se refait seulement
  quand la largeur change (rotation) : la barre d'adresse du téléphone, qui apparaît et disparaît, ne change que la
  hauteur, et ne doit pas faire rétrécir l'échiquier pendant qu'une explication est affichée.
- Vérifié : les jeux tiennent sans défiler sur 390 × 844, 360 × 740, 375 × 667 et sur ordinateur, avec l'échiquier
  en pleine largeur (sauf « Note le coup » sur 375 × 667, dont le clavier prend de la place).

## Couleurs posées sur l'échiquier

Les surlignages et les flèches (cases possibles, chemin, coup conseillé, flèches et rangées des leçons, illustrations
de « Comment ça s'appelle »…) ne prennent jamais la couleur de l'échiquier : `commun.css` définit `--e-vert` (bleu vif
sur l'échiquier vert, rouge ou bois ; vert sur le bleu) et `--e-rouge` (violet sur l'échiquier rouge), en « R V B »,
utilisées en `rgb(var(--e-vert) / .5)` ; `js/echiquier.js` les lit pour les flèches (« suite », « danger »).

## Fenêtre des résultats

Dans tous les jeux, toucher à côté de la fenêtre des résultats (fin de partie, de série ou de défi) la ferme : on
revient au jeu tel qu'il était (`js/commun.js`). La fenêtre de fin d'épreuve de l'aventure se ferme de même ; celle
de Dice chess, qui attend une réponse (« Qui a capturé le roi ? »), reste ouverte (`data-garder`).

## « Suivant » toujours à portée

Après une réussite, on passe à la suite sans faire défiler : si le bouton « Suivant » (« Partie suivante »,
« Continuer ») est hors de l'écran, sous une longue explication sur téléphone, une copie de ce bouton flotte en bas de
l'écran (`js/commun.js`, pour tous les jeux) ; elle disparaît dès que le vrai bouton est visible. Les fenêtres de
résultats tiennent dans l'écran (Pom' y rapetisse s'il le faut).

## Pom', le coach

Pom' (une pièce d'échecs avec une pomme pour tête et un chapeau melon couronné d'une croix) est le personnage principal
du site. Sur la page d'accueil, il entre par la gauche et dit bonjour dans sa bulle et fait une danse quand on le touche (il s'endort si on le
laisse, et se réveille quand on revient). Dans les jeux, il réagit : une bonne réponse, une animation de réussite à
1 étoile (à partir de 5 bonnes réponses d'affilée : 2 étoiles ; à partir de 10 : 3 étoiles) ; une erreur, une animation d'erreur ;
une partie gagnée (« Capture le roi », « Le cheval de la reine », le labyrinthe, la fin d'une partie de « Joue le coup »,
une ouverture rejouée, une victoire à « Dice chess »), l'animation du nombre d'étoiles obtenues ; la fin d'un défi aussi
(à 0 étoile, il encourage d'un pouce levé). Un indice : il réfléchit ; une solution : « Eurêka ! » (sur grand écran seulement : sur téléphone, il cacherait l'échiquier). Dans un défi chrono,
une réussite en cours n'est pas interrompue par la suivante. Dans « Comment ça s'appelle ? », il ne réagit qu'à la
troisième lettre fausse (quand la lettre est montrée). Sur un écran assez large, il se tient juste à gauche de
l'échiquier (ou de la balance, des dés), les pieds au niveau de son bas, aussi grand que la place le permet (470 px au
plus) ; il entre par la gauche et dit bonjour en arrivant, s'endort après 90 s sans jouer, et passe devant la fenêtre
des résultats. Sur un écran plus étroit (téléphone : 760 px de large ou moins, jamais à côté de l'échiquier ; tablette en hauteur
sans place à gauche), il surgit au milieu de l'échiquier le temps
d'une petite réaction à chaque réponse (70 % de la taille de l'échiquier ; il s'efface dès qu'on touche l'écran) ; à la
fin d'une partie ou d'un défi, il apparaît dans la fenêtre des résultats, sous les étoiles (sans fenêtre, sur
l'échiquier). En attendant, il ne prend aucune place dans la page (il ne fait donc pas rétrécir l'échiquier). Il ne
prend jamais les clics. Il est noir sur
fond clair et blanc en mode sombre ; si l'appareil demande moins d'animations, il reste immobile.
Le réglage « Pom' dans les jeux » de la page d'accueil, ou « Pom', le coach » dans les réglages de chaque jeu (ajouté
par `js/pom.js`, avant « Son »), le retire des jeux (clé `echecs.pom`) ; dans un jeu, il disparaît ou revient tout de suite.
Sur l'accueil, il arrive de hors de l'écran (ses bonds y sont allongés, il y est plus petit).

Le code : `js/pom.js` (le placement, les réactions, l'API `Pom.bonneReponse()`, `Pom.erreur()`, `Pom.etoiles(n)`,
`Pom.resultat(n)`, `Pom.hmm()`, `Pom.eureka()`) charge après la page `js/pom-moteur.js` (le dessin et les animations, 64 Ko
compressé). Ce dernier est **fabriqué** par `python3 outils/pom/construire.py` à partir de l'atelier
`outils/pom/animations-pom.html`, la seule source des animations (voir `outils/pom/LISEZMOI.md`) : on règle une
animation dans l'atelier, puis on relance le script.

## Comptes (facultatifs)

Le site et l'application marchent toujours sans compte. Un compte garde les réglages et la progression sur tous les
appareils ; il se crée avec Google, Facebook (Meta), LinkedIn ou une adresse e-mail (un code reçu par e-mail, sans
mot de passe). Le serveur est **Supabase** (projet `eimxxpcwxmvonkrldlfp`, serveurs à Francfort) ; sa clé publique est
dans `js/compte.js` (elle est faite pour être publique : ce sont les règles de la base qui protègent les données).

- **Trois types de comptes** : *joueur* (basique : tout le site), *élève* (le compte d'un parent, avec un profil par
  enfant ; chaque enfant rejoint la classe de son enseignant avec un code et n'a que les jeux ouverts par lui, les
  autres cartes de l'accueil ont un cadenas et le jeu est bloqué par une fenêtre), *enseignant*.
- **Page enseignant** (`enseignant/`) : ses classes (nom, code à 6 caractères à donner aux parents), et pour une classe
  la liste des élèves (profil créé le, dernière activité, en ligne si actif depuis moins de 2 minutes, XP, nombre de
  jeux ouverts), les jeux ouverts pour toute la classe (interrupteurs), et la fiche d'un élève (XP, niveau par jeu,
  et pour chaque jeu : comme la classe, ouvert pour lui, fermé pour lui). Un espace « Fiches pédagogiques » est en
  construction.
- **Page « Mon compte »** (`compte/compte.js`), connecté : un seul cadre, avec « Bonjour … » et le type de compte, qui
  joue sur cet appareil (compte élève : un bouton par enfant), « Gérer mes classes » (enseignant), les images des
  badges gagnés et « Voir tout », « Gérer mes données personnelles », et en bas « Recommencer l'aventure » (compte
  élève : celle de l'enfant qui joue ; avertissement et confirmation) et « Me déconnecter ». « Gérer mes données
  personnelles » ouvre, dans le même cadre (adresse `#donnees`, le bouton Retour du téléphone ramène à l'accueil du
  compte), les informations (prénom, nom), les enfants (ajout, code de classe, réglages du profil, recommencer son
  aventure), et les données (télécharger, supprimer le compte). La progression (XP par jeu) n'est plus affichée : elle reste enregistrée sur le
  serveur, pour les enseignants et dans « Télécharger mes données ».
- **Succès** (`compte/succes.js`) : sur la page du compte (dans son cadre, ou en haut quand on n'est pas connecté ; on
  y arrive aussi par « Mes succès », dans le menu du logo de l'accueil, qui montre sur la ligne du titre les images des
  3 derniers badges gagnés) : les images des badges gagnés, dans la langue
  du site (le premier à gagner, grisé, s'il n'y en a pas encore), et « Voir tout », qui mène à `compte/succes.html` :
  tous les badges ensemble, ceux gagnés d'abord (en couleur, avec leur date), puis ceux à gagner (grisés, avec un
  cadenas et le chapitre à terminer). Toucher un badge gagné le montre en grand. D'après la progression de
  l'aventure de cet appareil (celle du compte, ou de l'enfant qui joue).
- **Page du compte** (`compte/`) : connexion (seuls les fournisseurs activés dans Supabase sont proposés : Google et
  l'e-mail aujourd'hui ; Facebook et LinkedIn restent à configurer), création
  du compte (type, prénom, nom, accord pour les données, et pour un compte élève l'accord du parent), profils des
  enfants (qui joue sur cet appareil, rejoindre ou quitter une classe), progression, et les droits RGPD en libre
  service : corriger, télécharger ses données (JSON), supprimer son compte (tout est effacé).
- **Bouton Google intégré** : sur pomchess.app, le bouton « Continuer avec Google » est celui de Google
  (Google Identity Services, `accounts.google.com/gsi/client`, chargé seulement sur l'écran de connexion) : Google
  donne un jeton d'identité à la page, qui le passe à Supabase (`signInWithIdToken`, avec un nonce : haché pour
  Google, en clair pour Supabase). La connexion se fait donc sur pomchess.app, et Google affiche « Pom'chess » au lieu
  de l'adresse du serveur Supabase. Il faut `https://pomchess.app` dans les « Origines JavaScript autorisées » du
  client OAuth (console Google Cloud), le même client que celui déclaré dans Supabase. Ailleurs (application
  Android, essais en local, ancienne adresse), le bouton garde la redirection par Supabase.
  Côté Google : application « Pom'chess » publiée (statut En production), marque vérifiée (nom et logo, la tête de
  Pom' en 120 px), domaine pomchess.app vérifié dans Google Search Console (TXT `google-site-verification` chez OVH).
- `js/compte.js`, chargé par toutes les pages, très léger : il ne charge la bibliothèque Supabase (`js/lib/supabase.js`,
  supabase-js 2.118.0, licence MIT) que si quelqu'un est connecté. Il ajoute le compte à l'accueil (en haut du menu du logo), verrouille
  les jeux fermés d'un élève (tout de suite, d'après ce qui est gardé dans `echecs.compte.etat`), fait suivre les
  réglages (toutes les clés `echecs.*` du navigateur, envoyées 1,5 s après un changement ; ceux d'un autre appareil,
  plus récents, sont repris au chargement), et compte la progression à partir des réactions de Pom' (bonne réponse :
  5 XP ; fin de défi : 10 XP + 10 par étoile), envoyée par paquets (fonction `noter` de la base), avec la dernière
  activité de l'enfant (`je_joue`, chaque minute). Niveau d'un jeu : 1 + ⌊√(XP / 40)⌋ (provisoire, en attendant le
  vrai système d'XP et de succès).
- **Base de données** : `supabase/schema.sql`, à coller dans l'éditeur SQL de Supabase (on peut le relancer). Tables
  `comptes`, `enfants`, `classes`, `jeux_classe`, `jeux_enfant`, `progression` ; règles d'accès (RLS) vérifiées par le
  serveur : chacun ne voit que ses données, un parent celles de ses enfants, un enseignant ses classes, leurs élèves
  (prénom, nom, progression, pas l'e-mail du parent) ; un enfant ne change de classe qu'avec le code
  (`rejoindre_classe`). Les droits sur les tables sont accordés explicitement au rôle `authenticated` (les projets
  Supabase récents n'en donnent plus par défaut). Les règles ont été testées sur un PostgreSQL local avec une imitation
  du schéma `auth`, puis sur le vrai projet (dans une transaction annulée).
- **Réveil de Supabase** (`.github/workflows/reveil-supabase.yml`) : un projet gratuit sans activité pendant 7 jours
  est mis en pause (les comptes ne marchent plus ; le site, si). Le lundi et le jeudi, une tâche GitHub appelle
  `reveil()` (une fonction de `schema.sql` qui renvoie juste « vrai », ouverte à la clé publique) ; tant qu'elle
  n'existe pas dans la base, elle lit la table `comptes` (refus normal, mais la base a été interrogée). Si le projet
  ne répond pas (déjà en pause), la tâche échoue et GitHub envoie un e-mail : le relancer dans le tableau de bord
  Supabase. Elle ne tourne que depuis `main` ; on peut la lancer à la main (Actions → Réveil de Supabase).
- **Données personnelles** : `confidentialite.html` (RGPD) : données gardées, finalités, base légale, qui voit quoi,
  sous-traitants (Supabase, Brevo, fournisseurs de connexion, GitHub Pages, Google Fonts), durée, droits ; contact :
  pom.chess.7@gmail.com (adresse créée pour Pom'chess).
- **Signaler un problème** : un lien ajouté par `js/commun.js` dans les crédits de toutes les pages. Il ouvre un e-mail
  tout prêt vers pom.chess.7@gmail.com (dans l'appli Android, l'application d'e-mail du téléphone), avec la page, la
  version du site (`?v=` de `commun.js`), site ou appli, l'appareil et la taille de l'écran. Rien n'est envoyé tant
  que l'utilisateur n'envoie pas l'e-mail lui-même : pas de journal de plantage à déclarer au Play Store.
- **Application Android** : la permission Internet ne sert qu'aux comptes (seul `*.supabase.co` est joint).
  « Continuer avec Google » ouvre la fenêtre de connexion de Google d'Android (Credential Manager,
  `ConnexionGoogle.java`, pont `EchecsAndroid.connexionGoogle`) : elle donne un jeton d'identité pour le client OAuth
  « Web », que la page passe à Supabase (`signInWithIdToken`, avec un nonce), comme le bouton Google du site. Google ne
  l'accepte que si l'application est déclarée dans le même projet Google par un client OAuth « Android » : paquet
  `app.pomchess` (jusqu'à décembre 2026 : `io.github.pouillonmathieu.echecs`, client à redéclarer), empreinte SHA-1 de la clé qui signe l'application (clé de test :
  `5D:ED:24:FA:41:3A:63:80:D5:8B:67:5A:E9:54:CC:8B:8E:E3:44:25` ; pour le Play Store, ajouter un client avec
  l'empreinte de la clé d'App Signing de Google Play). Si la fenêtre n'aboutit pas (pas de services Google, pas de
  compte…), et pour Meta, LinkedIn et le lien de l'e-mail, la connexion se fait dans le navigateur du téléphone, qui
  revient à l'application par `pomchess://connexion?code=…` ; la page du compte échange ce code contre une session
  (PKCE).

Réglages à faire dans Supabase : *Authentication → URL Configuration* : Site URL `https://pomchess.app/`,
Redirect URLs `https://pomchess.app/**`, `https://pouillonmathieu.github.io/echecseducatifs/**` (l'ancienne adresse,
qui redirige maintenant vers le domaine) et `pomchess://connexion` ; *Authentication → Emails* : envoi par Brevo (SMTP, `connexion@pomchess.app`, 300 e-mails par
jour sur l'offre gratuite ; limite de Supabase montée à 100 e-mails par heure dans *Rate Limits*), et les modèles
« Magic Link » et « Confirm signup » de `supabase/courriels/` (le code `{{ .Token }}` à taper, et le lien) : voir
`supabase/courriels/LISEZMOI.md`.

## Réglages du site

Le menu Réglages de la page d'accueil vaut pour tous les jeux (il est gardé dans le navigateur) ; la langue et le
thème ne se choisissent que là (les jeux n'ont plus ces boutons) :
- **Langue** : français ou anglais (liens vers `index.html` et `en/index.html`, réglés par le script de l'accueil) ;
- **Thème** : automatique (celui de l'appareil), clair ou sombre (`Commun.brancherTheme`, clé `echecs.theme`) ;
- **Pièces** : classiques (dessin Cburnett) ou simples (`js/pieces.js`, clé `echecs.pieces.classiques`) ;
  les petits pions des icônes (symbole `#mini-pion`) suivent le même choix ;
- **Échiquier** : vert, bleu, rouge ou bois (`js/commun.js`, clé `echecs.plateau`, attribut `data-plateau` de `<html>`).
  Les couleurs sont les variables `--plateau-claire` et `--plateau-foncee` de `css/commun.css` (avec leur version
  pour le mode sombre) ; tous les échiquiers et toutes les icônes d'échiquier s'en servent.

Chaque réglage tient sur une ligne : son nom à gauche, ses choix à droite (`css/accueil.css`). Les pièces et les
couleurs d'échiquier ne montrent que leur dessin, et leur nom est en info-bulle. « Automatique » s'écrit « Auto »
(son nom complet est en info-bulle), et la phrase sous « Pom' dans les jeux » passe en info-bulle.

## Polices

Deux polices de Google Fonts (licence SIL OFL), choisies pour des enfants qui apprennent à lire (`css/commun.css`) :

- **Mali** pour le texte (`--police`), en graisse 500 par défaut (elle est fine) : le « a » et le « g » d'école, en une
  seule boucle, et des l, I et 1 bien distincts. Lexend, la police d'avant, était lisible aussi, mais trop répandue.
- **Grandstander** pour les titres (`--police-titre` : `h1`, `h2`, `h3`, `.titre` et les autres classes de titre), ronde
  et dessinée à la main comme Pom'. Aussi pour les quelques lettres dessinées dans des icônes, et les « Zzz » de Pom'.

L'application Android embarque les deux (`android/app/src/main/assets/appli/polices`, depuis Fontsource) pour
marcher hors ligne. La comparaison des propositions (vraies captures du site, lettres vérifiées une à une) a été faite
avant le choix : Livre d'images, Cour de récré, Cahier d'école, Bonbon, Atelier.

## Page d'accueil

Une seule page : une carte par jeu, avec une grande image (le logo, ou une icône simple en SVG) et le nom dessous ; la
phrase de chaque jeu reste dans la page pour les lecteurs d'écran, sans s'afficher. **L'aventure** vient en premier, sur
une case deux fois plus large, au format paysage, avec la vignette de Mathieu (`aventure/vignette.webp` : le verger, Pom'
qui bondit sur le sentier en faisant coucou, les jeux de l'aventure autour ; voir `outils/logos/LISEZMOI.md`), mise en évidence (un cadre doré, un halo qui respire, des
étincelles qui scintillent ; immobile si l'on a demandé moins d'animations) (à la hauteur des autres cartes de sa rangée ; seule sur sa rangée
sur téléphone), avec, dès qu'on a commencé, le chapitre en cours, les épreuves réussies et l'expérience. Autant de
colonnes que la largeur le permet (au moins 224 px chacune : 4 sur un ordinateur), 2 sur téléphone. Les jeux
suivent d'abord l'ordre où ils apparaissent dans l'aventure (Crok'Pom', le labyrinthe, Comment ça s'appelle, Capture
le roi, Tours contre fous), puis les autres. Le bouton
« maison » des jeux y ramène. L'ancienne page des mini-jeux (`jeux/index.html`) renvoie vers l'accueil.
En haut, le logo de Pom'chess (`logo.webp`) et le titre, deux fois plus grand que sur les autres pages. Le logo est
le bouton du menu : la ligne du compte (« Se connecter », ou le prénom ; ajoutée par `js/compte.js` dans
`[data-place-compte]`), puis les réglages du site (dont le son, `echecs.son`, et « Recommencer l'aventure »). En bas, les crédits (auteur, « sans publicité », données personnelles,
licence des pièces) sont repliés derrière « Crédits » (`<details class="credits">`, styles dans `css/commun.css`), qu'on touche
pour les ouvrir. Toutes les autres pages font de même avec leur signature (`footer.signature` : l'auteur, et selon la
page la voix de Pom', les bruits de pomme, Stockfish).
Les jeux qui ont un logo dessiné (`jeux/<jeu>/logo.svg` : Crok'Pom', le labyrinthe, Capture le roi, à l'aveugle ; `logo.webp` : le cheval de la reine, mat ou pas mat, mat en un, trouve la case, note le coup, tours contre fous, la balance, comment ça s'appelle ?, qui gagne ? ; voir
`outils/logos/LISEZMOI.md`) l'affichent à la place de l'icône, sur leur carte et sur les arrêts de l'aventure.

**Le profil du joueur** (`js/profil.js`, chargé par l'accueil) : à la première visite, Pom' fait une visite guidée de
l'accueil (même moteur et même voix que les tutoriels de l'aventure : `Aventure.visiter`, `js/aventure.js`) : il se
présente, demande « Quel est votre niveau aux échecs ? » (5 réponses, de « Je découvre le jeu » à « Je suis un joueur
confirmé (+ de 1400 elo) »), montre l'aventure (« commence ici », ou « pour réviser » à partir du 3e profil), les
mini-jeux faits pour ce niveau, la barre du niveau, de l'XP et des pièces, puis le menu. En haut de l'accueil, à droite du
titre : le niveau et l'XP de l'aventure, les pièces (un lien vers la page du compte) et la boutique (sa page :
`aventure/boutique.html`). Le profil (`echecs.profil`, 1 à 5) se change dans la page du compte (« Mon niveau aux
échecs » : Je découvre, Débutant, 800+, 1100+, 1400+, sous le niveau et l'XP, au-dessus des succès ; avec « Revoir la
présentation de Pom' », qui rouvre l'accueil avec `?visite`). D'après le tableau validé par Mathieu (feuille « Jeux par
niveau de joueur », recopiée dans `JEUX`) :
- les jeux faits pour ce niveau ont un halo doré et l'étiquette « Pour toi », et passent juste après l'aventure ;
- les jeux « non disponibles » pour ce niveau sont cachés (« Afficher tous les jeux » les montre, `echecs.accueil.tout`) ;
- le niveau de chaque jeu est réglé par défaut (Crok'Pom', labyrinthe, mots, Capture le roi, Tours contre fous, cheval
  de la reine, Joue le coup, quiz des ouvertures, à l'aveugle ; coordonnées et orientation de « Trouve la case », réponse
  « pat » de « Mat ou pas mat ? », « Note le coup » difficile), mais seulement là où l'enfant n'a rien choisi lui-même :
  les valeurs posées par le profil sont notées dans `echecs.profil.poses`, et un changement de profil ne remplace que
  celles-là ;
- au profil « + de 1400 elo », les tirages au hasard sont restreints (`Commun.hasardProfil`, `js/commun.js`) : pièce du
  labyrinthe (cavalier ou dame), équipe de « Capture le roi » (roi + 2 fous ou roi + fou + cavalier).
La visite vue est notée dans `echecs.accueil.visite`.

## L'aventure

Une initiation complète et progressive, avec les mini-jeux du site (à la manière des jeux éducatifs comme Duolingo).
`aventure/index.html` (la carte, `aventure/carte.js`, `aventure/aventure.css`), `aventure/lecon.html` (les leçons,
`aventure/lecon.js`, `aventure/lecon.css`) et `js/aventure.js` (le chemin, la progression, les récompenses, et la
fenêtre de fin d'épreuve dans les jeux).

- **Le chemin** (`CHAPITRES` dans `js/aventure.js`) : des chapitres (1. La tour, 2. Le fou, 3. Tours et fous, 4. La dame), chacun
  une suite d'épreuves et de coffres. Une épreuve s'ouvre quand celle d'avant est réussie et que les coffres d'avant
  sont ouverts (Pom' s'arrête devant un coffre : il faut l'ouvrir pour continuer) ; on peut refaire les
  épreuves réussies (pour plus d'étoiles). La dernière épreuve d'un chapitre a une couronne ; les révisions (épreuves
  d'un chapitre précédent) une petite flèche. Toucher une épreuve ouverte lance directement le jeu (pas de fenêtre
  intermédiaire) ; une épreuve fermée le dit dans une bulle. En revenant d'une épreuve, Pom' saute jusqu'à l'arrêt
  suivant ; s'il est plus loin (une épreuve rejouée), il se téléporte : il tourne sur lui-même en rapetissant dans un
  éclair doré, la carte file jusqu'à l'arrivée, et il réapparaît en grandissant (`Sons.teleporte`).
- **Les épreuves** : une leçon (la tour, le fou, le roi, la dame), ou un mini-jeu ouvert avec `?aventure=<id>` : ses réglages
  sont imposés (pas enregistrés), les choix au-dessus de l'échiquier, les défis, « Solution » et le retour à l'accueil
  disparaissent ; un bouton « carte » ramène à la carte. Crok'Pom' et le labyrinthe : un défi de 5 parties (ou labyrinthes) sans chrono
  (réussi à partir de 3 ; 3, 4, 5 → 1, 2, 3 étoiles), avec la pièce et le niveau de l'épreuve ; on peut y annuler le
  dernier coup (bouton « Annuler », dans l'aventure seulement). Une partie ratée ou passée montre la solution en
  numéros : l'enfant la rejoue sur l'échiquier (les numéros s'effacent un à un ; une mauvaise case fait battre le bon
  numéro), puis Pom' dit « Super, tu as compris ! » et « Suivant » apparaît. Certaines épreuves de Crok'Pom'
  et du labyrinthe (`difficileApres`) passent au niveau difficile après quelques parties réussies : Crok'Pom' des
  chapitres 2 et 4, moyen puis difficile après 3 réussites ; chapitre 3, révision tour ou fou du chapitre 4 et dernier
  labyrinthe du chapitre 4, après 2. Comment ça s'appelle :
  les mots de l'épreuve, dans la langue du site (toujours réussi ; une étoile ne s'en va que pour 3 lettres fausses
  de suite). Capture le roi : une partie
  avec l'équipe et le niveau de l'épreuve (réussie si le roi est capturé ; étoiles du jeu). Tours contre fous : une
  partie, camp et niveau imposés, contre un ordinateur plus doux (`debutant` au lieu de facile, `moyen` au lieu de
  difficile : réglés par des parties simulées, l'ordinateur facile jouant l'enfant gagne environ 8 fois sur 10 contre
  `debutant` et 1 fois sur 2 contre `moyen`). À la fin, le jeu appelle `Aventure.terminer({ reussi, etoiles })`.
  Une épreuve pas encore ouverte renvoie à la carte.
- **Les tutoriels** : la première fois qu'un jeu apparaît dans l'aventure (Crok'Pom', le labyrinthe, Comment ça
  s'appelle, Capture le roi, Tours contre fous), Pom' le présente en 4 étapes : la zone dont il parle est mise en
  lumière, le texte est lu à voix haute, et il fait une démonstration sur le vrai plateau (il joue un coup, touche
  une pièce, écoute le mot, tape une lettre) ; « Passer » arrête. La main de Pom' (son gant, index levé :
  `css/main-pom.svg`, décalqué de `outils/pom/gants16.json`) tapote sur l'action à faire, à chaque étape : la cible, ou
  une case précise (ta pièce, la maison, le roi noir, la case à trouver, la touche de la lettre), et pendant une
  démonstration, ce que Pom' touche. Une démonstration attend la fin de la phrase de Pom', et ne se rejoue pas en
  revenant à son étape. Pendant le tutoriel, le jeu ne se joue pas (le voile prend les touchers, seule la bulle
  répond : une partie ne peut plus se finir derrière lui) ; après une démonstration, l'épreuve repart de zéro (la page
  se recharge). Une étape peut n'apparaître que sur ordinateur (`si`), et un texte être affiché sans être lu
  (`<span class="sans-voix">`). On revient aux étapes déjà vues avec « ‹ » ou les points. Les jeux vus sont dans `tutos` (progression ;
  `tours-fous` : la première fois qu'on joue les fous, un mini-tutoriel de 2 étapes). Dans l'aventure, le bouton « ? »
  d'un jeu relance ce tutoriel (et non l'aide du mini-jeu). **Tous les mini-jeux** ont aussi leur tutoriel de Pom' hors
  de l'aventure, la première fois qu'on les ouvre (clé `libre-<jeu>` dans `tutos`), et le bouton « ? » le relance (l'aide
  en fenêtre de `js/aide.js` ne sert plus que pour un jeu sans tutoriel) : pour les cinq jeux de l'aventure, les mêmes
  étapes sans celle des parties de l'épreuve ; pour les onze autres, `js/tutos.js`. Pom' montre les sélecteurs du
  niveau là où ils sont, en haut de l'écran (« En haut, tu choisis la pièce et le niveau… »), et le bouton des réglages
  seulement pour ce qui est dedans (vitesse de « Joue le coup », nombre de dés). Un jeu qui a des défis finit sur le
  bouton « Défis » (« Assez d'entraînement ? Passe au mode défi pour gagner des points d'expérience ! »). Si une fenêtre
  du jeu s'ouvre quand même pendant le tutoriel, le tutoriel s'arrête pour ne pas la cacher. **Les défis rapportent de l'XP**, ajoutée à celle de l'aventure : à la fin d'un défi (ou d'une partie de « La
  mer rouge » et de « À l'aveugle » : `Pom.resultat`), 10 XP plus 10 par étoile, avec une bulle « +30 XP » (et
  « Niveau 3 ! ») ; `Aventure.gagnerXp`. Les autres fois, au début du jeu, Pom' dit le but dans une
  bulle au-dessus de l'échiquier (« Croque toutes les pommes ! », « Ramène la tour à sa maison. »… : `phraseDebut` ;
  « Capture le roi » au niveau difficile : « Cette fois, ça se complique : le roi noir joue toujours les meilleurs
  coups ! »). La bulle du tutoriel se place sous la zone montrée, sinon au-dessus, sinon contre le bord de l'écran
  où elle en cache le moins ; sur téléphone, ses boutons passent sous Pom' et le texte, les points des étapes sur leur
  propre ligne (« Passer » disparaît à la dernière étape).
  À la fin d'une épreuve, pendant l'animation de Pom', il dit une phrase tirée au hasard selon le résultat
  (`FELICITATIONS` : 4 pour une épreuve ratée, 3 pour 1 étoile, 3 pour 2, 4 pour 3 ; enregistrées comme les autres).
- **La lecture à voix haute** (`js/parole.js`) : les textes des leçons et des tutoriels sont lus, pour les enfants
  qui ne lisent pas encore, avec la voix de Pom' : chaque phrase est enregistrée une fois pour toutes (voix
  « Benjamin » d'ElevenLabs, `aventure/voix/fr/<clé>.mp3`, la clé venant du texte ; crédit en bas de la carte et des
  leçons ; en anglais, la voix « Daniel », britannique, `aventure/voix/en/` ; toutes enregistrées avec l'offre payante, usage commercial permis). Une phrase sans enregistrement (texte modifié depuis) est lue par la synthèse
  vocale du navigateur ou du téléphone. Pour réenregistrer après un changement de texte : `outils/voix/LISEZMOI.md`.
  Réglage « Lire les textes à voix haute » (clé `echecs.lecture`, oui par défaut), et un haut-parleur pour relire. Si
  le navigateur refuse de jouer un son avant un premier toucher, la phrase est redite au premier toucher.
- **Les leçons** : une info à la fois (la pièce arrive, des flèches montrent ses directions, elle glisse, ses cases
  s'allument, les amies qui l'arrêtent, la capture…), avec des exercices aux bons moments. La tour : « Touche une case
  où la tour peut aller » (et elle y va), « Déplace cette tour sur sa colonne », « … sur sa rangée », « … jusqu'en haut
  de l'échiquier » (la rangée 8 en surbrillance, plusieurs coups parmi 10 à 13 pièces blanches : un chemin existe, en
  2 à 4 coups), « Une seule de ces pièces noires peut être prise » (et elle la prend). Le fou : pareil, avec « Touche
  une case que ce fou ne pourra jamais atteindre » (l'autre couleur), précédé d'un fou seul de chaque couleur qui se
  promène (ses cases restent marquées), puis que l'enfant déplace trois fois. Le roi : une case où il peut aller, le
  but de « Capture le roi », les cases attaquées, une case sûre pour le roi noir (il y va), le bord ; puis, le roi
  coincé contre un bord par une tour, ramener la deuxième tour sur ce bord (loin du roi), et le roi, qui bouge quand
  même, à capturer. La dame : tour et fou à la fois (les cases de l'une, puis de l'autre, puis les siennes), « Touche une
  case où elle peut aller, mais pas une tour » (puis « … pas un fou »), un chemin jusqu'en haut, une prise. Jamais de pion sur la
  première ni la dernière rangée, et la pièce à prendre n'est jamais défendue. La pièce qui joue se déplace de trois
  façons : toucher sa case d'arrivée, la toucher puis toucher l'arrivée (clic-clic), ou la faire glisser
  (`js/glisser.js`). Les animations sont lentes (1,6 fois les durées écrites). Une erreur fait réessayer ; étoiles : 0 erreur 3, 1
  erreur 2, sinon 1. « Revoir » rejoue l'animation ; « ‹ » et les tirets du haut ramènent aux pas déjà vus (un
  exercice déjà réussi peut être refait, sans compter d'erreur, ou passé).
- **Les récompenses** : une épreuve réussie la première fois donne 10 XP par étoile + 10, et 5 pièces ; refaite, 5 XP
  par étoile. Le niveau suit la même règle que les jeux (niveau 2 à 40 XP, 3 à 160, 4 à 360…). Les coffres
  (ouverts quand on les a atteints) donnent des pièces OU un booster : 20 à 35 pièces, ou parfois (sans booster en
  cours) un booster ×1,5 pour 2 épreuves ou ×2 pour 1 ; le grand coffre de fin de chapitre : un booster ×2,5 pour 3
  épreuves (ou 100 pièces si on en a déjà un) et le badge du chapitre. La boutique (sa page : `aventure/boutique.html`, `boutique.js`, `boutique.css` ; la flèche
  ramène à la page d'où l'on vient, l'accueil ou la carte ; l'ancien lien `aventure/index.html#boutique` y mène) vend les
  boosters ×1,5 (« le petit booster »), ×2 et ×2,5 (« le super booster ») pour 1, 2 ou 3 épreuves (de 15 à 85
  pièces ; « encore 8 » sous une offre trop chère), un seul à la fois ; un booster multiplie l'XP des épreuves réussies. Les chapeaux de Pom' sont annoncés
  (à faire avec l'atelier des animations de Pom').
- **La carte** : les chapitres l'un sous l'autre, leur bandeau reste en haut de l'écran ; le chemin serpente (courbe
  pointillée, en couleur jusqu'où on est arrivé). Pom' (le vrai, `js/pom.js` le prend comme sur l'accueil) se tient à
  côté de la prochaine épreuve ; en revenant d'une épreuve réussie (`?fait=<id>`), il saute d'arrêt en arrêt jusqu'à
  la suivante et fait la fête. Toucher une épreuve ouvre sa fiche (ce qu'il faut faire, les étoiles, « Jouer ») ;
  toucher un coffre atteint ouvre sa fenêtre, où il frétille : on le touche encore pour l'ouvrir (le trésor apparaît
  sans texte : « +25 » ou « XP × 1,5 »). La pièce (une pomme sur une pièce d'or) et le booster (un éclair) sont des
  dessins de Mathieu : `aventure/piece.webp` et `aventure/booster.webp` (détourés ; sources dans
  `outils/logos/sources/aventure-piece.webp` et `aventure-booster.png`). La boutique de Mathieu (store jaune, mur rouge : `aventure/boutique.webp`,
  128 × 128, détourée et recadrée ; source `outils/logos/sources/boutique.png`) mène à la page de la boutique depuis la
  barre du haut, et orne sa vitrine. Les coffres sont les dessins de Mathieu (`aventure/coffre-*.webp` : fermé,
  entrouvert, ouvert avec le trésor, ouvert et vide ; détourés et alignés sur le socle ; sources dans
  `outils/logos/sources/coffres/`). À l'ouverture, le coffre fermé tremble, s'entrouvre puis s'ouvre en grand sur le
  trésor, avec une aura dorée qui tourne, des étincelles et un son de « grâce » (`Sons.grace` : un petit chœur
  « aaah » et des clochettes qui montent, avec de l'écho). Le grand coffre de fin de chapitre a son propre son, plus
  grandiose : un roulement de tambour pendant qu'il tremble (`Sons.roulement`), puis un coup de timbale, une cymbale,
  le chœur sur deux accords (« A-men »), une cascade d'étincelles et de grandes cloches (`Sons.grace(true)`).
  Page de démonstration (non reliée au site) : `aventure/coffre.html`. La barre du haut (niveau, XP, pièces, booster, boutique) reste
  collée en haut de l'écran, le bandeau du chapitre dessous ; ses infos sont posées directement sur la barre, sans
  pastille ni séparateur, et l'accueil (le logo de Pom'chess, `logo.webp`, et aussi le titre) et la boutique sont leurs
  images seules, sans cadre de bouton. Le booster montre son éclair, avec le nombre d'épreuves qui restent en pastille
  dorée, en exposant, puis son multiplicateur. Pas de menu des réglages : le son et « Recommencer l'aventure » sont dans
  le menu du logo de l'accueil. Sur la copie de test seulement, un cadenas après la boutique débloque toutes les
  épreuves et tous les coffres (`Aventure.debloquerTout`, sans rien marquer comme fait ; vert et ouvert quand c'est
  débloqué). Au retour d'une épreuve réussie, l'XP puis les pièces gagnées
  s'envolent vers leurs compteurs (mémorisées dans sessionStorage par la fenêtre de fin d'épreuve) ; de même les
  pièces d'un coffre. Après le dernier chapitre : « La suite du parcours est en construction ». La carte s'ouvre
  directement sur Pom (sans repasser par le haut : `history.scrollRestoration = 'manual'`, et elle le garde au centre
  pendant que les images du décor arrivent, tant que l'enfant ne fait pas défiler).
- **Le décor du chemin** : un chapitre peut avoir un fond dessiné en trois blocs : l'entrée en haut (porte du château),
  un fond répété autant qu'il faut selon la longueur du chapitre, l'arrivée en bas (la place du grand coffre). La
  jonction entre l'entrée et le fond, qui dépend de l'écran, est calculée par la page de la même façon (canvas) ; le centre reste calme (le chemin y passe), les décors sont sur les côtés ; en mode
  sombre, il est assombri ; le chemin parcouru est de la couleur du chapitre, la suite en pointillés clairs, les
  étoiles sur une pastille. Images : `aventure/decors/<chapitre>-haut|milieu|bas.webp`, faites avec
  `python3 outils/logos/decor.py <chapitre> <haut> <bas> <milieu> [<milieu 2> …]` (les blocs du milieu sont mis
  bout à bout, le dernier raccordé au premier, pour se répéter sans couture ; chaque raccord est une découpe qui passe,
  colonne par colonne, là où les deux images se ressemblent le plus : une haie vient entière de l'une ou de l'autre ;
  `<image>:miroir` la retourne, pour alterner les côtés ; la bande est calée en bas, et `fin:<f>` choisit où elle
  s'arrête au-dessus de l'arrivée ; `bas-coupe:<f>` retire le haut de l'arrivée, `haut-garde:<f>` le bas de l'entrée. Chapitre 1 : `decor.py tour <porte>
  <place> <prairie aux remparts> <prairie à l'étang>:miroir fin:0.64 bas-coupe:0.42 haut-garde:0.71`, pour ne pas empiler trois
  murets au-dessus de la place). Des éléments de décor (`aventure/decors/<nom>.webp`, faits avec
  `python3 outils/logos/element.py <image> <nom>` : fond blanc transparent, ombre douce changée en ombre brune
  transparente) sont posés en face d'un arrêt, de l'autre côté du chemin (`ELEMENTS` dans `aventure/carte.js` :
  numéro de l'arrêt, largeur en % du chapitre, à l'échelle du fond, miroir, et `x` pour une place fixe en % de la
  largeur quand l'arrêt est au milieu du chemin ; ombre légère) ; chapitre 1 : drapeau, bosquet, tour de guet,
  drapeau, bosquet retourné, statue de la tour. **Les drapeaux flottent**, ceux du fond compris : `outils/logos/drapeaux.json` donne la
  boîte de chaque drapeau dans une image du décor et sa façon de flotter (flamme, attachée à un mât ; bannière, pendue
  par le haut) ; `decor.py` et `element.py` les découpent (la toile seule : vert ou doré, et différente du fond autour ; le mât,
  la barre et la pierre voisine restent immobiles dans le fond), les
  enregistrent à part (`aventure/decors/drapeaux/`), bouchent le trou (diffusion des couleurs voisines) et écrivent leur
  place dans `aventure/decors/drapeaux.js`. La carte les repose par-dessus, découpés en bandes qui ondulent l'une après
  l'autre, du mât vers la pointe : le vent souffle toujours vers la droite (rien ne bouge si le système demande moins
  d'animations). Le grand coffre de la
  fin est posé au milieu de la place d'arrivée, puis le
  chapitre dans `DECORS` (`aventure/carte.js`), avec dans `PLACES` le haut du chemin (le premier arrêt juste sous la
  porte) et le bas du grand coffre (au milieu de la place), en % de la largeur, mesurés sur ses images. Chapitres 1
  (la tour : château, remparts, étang) et 2 (le fou : abbaye, cloître, jardin des moines, puits ; `decor.py fou <porte>
  <cour> <cloître> <jardin> uniforme`, l'option `uniforme` égalisant l'éclairage de l'herbe des blocs du milieu, dont
  la tache de soleil se voyait à chaque répétition, et `segments`) et 3 (tours et fous : la vallée de l'alliance,
  palissade entre une tour et un clocher de fou, camp d'entraînement, verger, moulin ; `decor.py tours-fous <porte>
  <place> <camp> <verger> uniforme segments herbe-bas:0.36 eclat` (l'entrée rappelle le chapitre précédent au-dessus de la
  palissade : cyprès, lavande, potagers et puits de l'abbaye ; en dessous, les premiers décors du camp) : ses blocs n'ont presque pas d'herbe libre en haut (une
  bande de 48 px, qui répétée faisait des rayures sous l'entrée et au-dessus de l'arrivée), alors l'herbe neutre est
  prise dans la prairie vide du haut de l'arrivée, suivie de sa copie retournée (le motif se répète moins), et
  éclairée comme l'herbe des blocs (avec `uniforme`), sinon chaque raccord fait une bande plus claire ; `eclat` (chapitres
  3 et 4, dont les images d'origine étaient plus ternes) : l'herbe ramenée à la luminosité et à la vivacité de celle du
  chapitre 2, une même correction pour toutes les images du chapitre ; décors :
  deux drapeaux de l'alliance (leur toile violette flotte), la statue de la tour et du fou près du dernier arrêt, et
  sur les bords mannequin d'entraînement, bottes de foin, panneau indicateur, avec la charrette de foin, le tonneau de
  pommes et la cible des chapitres 1 et 2 (`REMPLIR` : 22 % de la largeur entre deux, 100 px au moins) ; bottes de
  foin détourées avec `element.py … trous:200 clair:120` (leur ombre peinte, beige-gris, est plus foncée que d'habitude) ; drapeaux violets, `"teinte": "violet"` : la toile violette, refermée et
  élargie de 6 px pour son liseré doré, plus ce qui, tout près, se distingue du fond, comme les pointes du contour des
  fanions) et 4 (la dame : les jardins du palais, balustrade entre deux tours couronnées, avec le camp du chapitre 3
  au-dessus ; roseraie et fontaine, kiosque, labyrinthe de haies et étang aux cygnes ; place en étoile à huit branches ;
  `decor.py dame <porte> <place> <roseraie> <kiosque> uniforme segments herbe-bas:0.4 eclat` ; drapeaux framboise,
  `"teinte": "framboise"` ; décors : deux drapeaux de la dame, sa statue près du dernier arrêt, et sur les bords
  topiaire en forme de dame, massif de roses, réverbère couronné, vasque fleurie, avec le rosier et le cyprès du
  chapitre 2 ; pas de fontaine, il y en a deux dans le fond ; vasque, statue et massif détourés avec `element.py …
  plein` : leurs reflets blancs, enfermés dans le marbre, restent au lieu de devenir du fond). **Avec `segments`**, le milieu n'est plus une bande
  répétée (coupée n'importe où en haut, avec de grandes bandes d'herbe vide) : chaque bloc est recadré sur ses décors
  (`<chapitre>-seg-<n>.webp`) et la carte (`empiler`) les empile entiers, alternés, en choisissant combien en mettre et par
  lequel commencer, étirés ou tassés d'au plus 10 % ; si tous les blocs ne tiennent pas mais qu'il manque peu de
  place (moins d'un tiers de la hauteur), la carte écarte un peu les arrêts (`gap` du chemin) pour que chaque bloc soit
  montré au moins une fois (sur ordinateur, le chapitre 3 n'aurait sinon que le camp, sans le moulin) ; le reste, de l'herbe neutre (`<chapitre>-herbe.webp`), se répartit
  entre eux. La hauteur des blocs est dans `SEGMENTS`. Les drapeaux bleus du fou : `"teinte": "bleu"` dans
  `drapeaux.json`. Décors du chapitre 2 : drapeau du fou, chapelle (son fanion flotte), cyprès, statue du fou, à l'échelle de son
  fond, dessiné plus gros que celui de la tour (un puits : 22 % de large, 27 % de haut ; un cyprès : 7 % × 25 %) ;
  deux bancs de pierre fixes (en haut, et en bas à gauche, face à la statue ; `dy` : un décalage vers le bas, en % de
  la largeur), les ruches fixes en bas à droite, la chapelle (40 % de large, décalée à droite : `x`). Sur grand écran
  (chemin de 560 px et plus, où la carte a toujours sa largeur maximale), un élément fixe peut avoir une autre place,
  `large: { arret, x, dy }` (`x: 0` : en face de l'arrêt) : la chapelle y reprend sa première place, en face de son
  arrêt, plus bas (`dy: 22`), entre le chemin et les cyprès du fond. `placer` marque `data-repli` un élément principal posé avec la règle souple ; sur les bords,
  des éléments `remplir` (leur hauteur / leur largeur) : cyprès (23 % de large), rosier (22 %), tonneau et caisse de
  pommes (pas de rochers : ils jureraient avec ceux du fond ; `miroir: true` : toujours retourné, pour suivre la
  perspective du fond, comme les bancs et les ruches ; les autres le sont un sur deux). Ruches détourées avec `element.py … trous:300` : le sol et l'ombre
  enfermés entre les pieds du support sont du fond. La carte (`remplirBords`) les plante de haut en bas de chaque bord, à tour de
  rôle dans l'ordre de `ELEMENTS` (le cyprès y est trois fois ; les deux bords ne commencent pas au même ; jamais deux
  pareils à la suite ; un élément qui ne trouve pas de place sur 1,5 fois sa hauteur laisse passer le suivant), partout
  où il tient (contre le bord, ou un peu plus à l'intérieur), sans toucher les décors du fond, les arrêts, les autres
  éléments, avec un peu d'herbe libre entre deux, un sur deux retourné. Le chapitre 1 a aussi ses éléments `remplir` :
  tente de garde, pile de boulets, charrette de foin, rochers, cible de tir à l'arc, râtelier de lances (bouclier à la
  tour), espacés pour rester légers. La charrette, la cible et le râtelier ont deux dessins, un dans chaque sens (`-g`, `-d`),
  jamais retournés (`miroir: false` : la lumière et le bouclier restent justes) ; `famille` : deux dessins du même
  objet ne se suivent pas. Son milieu est une bande répétée, dont la grille des décors est dans `BANDES` (`decor.py`
  l'écrit). `REMPLIR`, par chapitre : `ecart`, l'herbe libre entre deux éléments d'un bord (28 % de la largeur au
  chapitre 1, 3 % au chapitre 2), `min`, cet écart au moins en pixels (120 au chapitre 1 : moins serré sur
  téléphone), `marge`, les cases libres exigées autour, `pas`, jusqu'où un élément peut s'avancer vers le chemin
  (par 3 % de la largeur). Un élément des bords ne touche pas les éléments fixes (tour de guet, drapeaux…). Le fanion
  de la tente flotte (`drapeaux.json`, comme ceux des fonds ; un élément des bords reçoit ses drapeaux comme un élément
  fixe). Profondeur : après le placement, la carte range tous les éléments de décor de haut en bas dans la page (même
  `z-index`), si bien que le plus bas passe toujours devant ; ils restent sous les arrêts. Sur un milieu fait de blocs, la carte (`placer`) ne pose pas un élément sur les décors du
  fond : `decor.py` écrit la grille des cases occupées de chaque bloc (16 colonnes, dans `SEGMENTS`), et un élément dont
  le bas tomberait dessus, ou dont le pied serait trop près d'un arrêt, est décalé de côté, sinon caché ; un élément
  `principal` (chapelle, statue, drapeau) reste toujours, au besoin avec une règle plus souple. `element.py … sol:<f>`
  efface peu à peu l'herbe peinte sous l'objet (à partir de la fraction f de sa hauteur), avec son contour et son
  ombre : le pied se fond dans l'herbe de la carte (fait pour les décors du fou).
- **Les badges** (`js/badges.js`, `css/badges.css`) : un par chapitre (« Maître de la tour »…), gagné en ouvrant
  le grand coffre de la fin du chapitre (date dans `badgesLe`). Une fois les gains du coffre apparus, la cérémonie
  en plein écran : roulement de tambour pendant qu'une boule de lumière gonfle, éclair, le badge jaillit en tournant
  comme une pièce, rayons dorés qui tournent, étoiles, feux d'artifice, confettis, fanfare de trompettes
  (`Sons.fanfare`), « Nouveau badge ! », son nom, et Pom' qui le dit à voix haute ; un reflet balaie le badge, qui
  flotte. Elle ne commence qu'une fois le coffre fini (gains apparus, confettis tombés, environ 2 s) : le petit
  badge des gains brille et grossit, la fenêtre du coffre s'efface, puis la cérémonie ; on revient ensuite au coffre. Le badge reste ensuite dans le bandeau du chapitre (le toucher le remontre en grand). Illustrations :
  `aventure/badges/<chapitre>-fr.webp` et `-en.webp` (`python3 outils/logos/badge.py <image> <chapitre> <fr|en>` :
  fond blanc rendu transparent, 768 × 768 ; puis ajouter le chapitre à `DESSINS` dans `js/badges.js`, et augmenter
  son numéro quand l'image change) ; un chapitre sans illustration a un badge dessiné en SVG (anneau doré, sa pièce
  sur sa couleur, couronne, ruban). Démonstration : `aventure/coffre.html`.
- **La progression** est dans le navigateur (clé `echecs.aventure`) : comme tous les réglages, elle suit le compte
  (ou le profil de l'enfant). L'XP gagnée est aussi notée dans la progression du compte, sous le jeu « aventure »
  (`Compte.noter`) ; dans l'aventure, les réactions de Pom' ne donnent pas d'XP en plus. Les enseignants ouvrent
  l'aventure comme un jeu.
- **Recommencer de zéro** : connecté, dans « Mon compte » (« Recommencer l'aventure », en bas du cadre, ou dans
  la carte de chaque enfant : sur le serveur, et sur cet appareil si c'est lui qui joue), avec un avertissement et
  une confirmation ; sans compte, sur la page « Mon compte », sous les succès (avertissement et confirmation aussi :
  l'aventure de cet appareil). Le menu du logo de l'accueil n'a plus ce bouton. L'XP déjà notée dans la progression du compte
  reste.

## Version anglaise

Les pages anglaises (dossier `en/`) sont générées par `python3 outils/anglais/generer.py` à partir des pages
françaises et du dictionnaire `outils/anglais/pages.json` : on ne les modifie pas à la main. Elles utilisent les mêmes
fichiers CSS et JS que le site français ; le code des jeux choisit sa langue avec `document.documentElement.lang`
(`Commun.t('texte français', 'English text')`). Une page est traduite quand elle a son entrée dans `pages.json` (toutes le sont) ; le
script signale tout texte sans traduction. Les textes générés ont aussi leur version anglaise : explications de « Mat ou pas mat ? »
(`outils/positions-mat.js`), introductions des parties célèbres (`titre_en`, `texte_en` dans `jeux/joue/intros.js`) et
commentaires du coach (`texte_en`, `fin_en` dans `outils/commentaires-coach.json`). Dans « Note le coup » et « Joue le
coup », la version anglaise n'utilise que la notation anglaise.

## Application Android

Le dossier `android/` contient l'application Android : tout le site embarqué, hors ligne (voir `android/README.md`).
Elle est reconstruite par GitHub à chaque modification du site et publiée dans la version « android » du dépôt
(<https://github.com/pouillonmathieu/echecseducatifs/releases/tag/android>, fichier `pomchess.apk`).
Pour le Play Store, le workflow « Bundle Play Store » (`.github/workflows/play-store.yml`, lancé à la main) fabrique
`pomchess.aab`, signé avec la clé d'importation gardée dans les secrets du dépôt. Identifiant : `app.pomchess`.

## Cache des navigateurs

Les fichiers CSS et JS sont appelés avec un numéro de version (`?v=AAAAMMJJHHMM`), les images des pages (`<img>` :
logos, illustrations) avec le début de leur empreinte (`?v=xxxxxxxx`, qui ne change que si l'image change). Après une modification, lancer
`python3 outils/version.py` puis `python3 outils/anglais/generer.py` : les navigateurs rechargent alors les fichiers
modifiés au lieu de garder l'ancienne version.

Les pages elles-mêmes, GitHub Pages laisse les navigateurs les garder 10 minutes (`Cache-Control: max-age=600`) :
après une mise à jour, une page déjà vue pouvait revenir dans sa version d'avant. `version.py` écrit donc aussi
`version.txt` (le même numéro) ; au chargement de chaque page (et au retour par « Précédent »), `js/commun.js` le lit
sans cache et le compare au `?v=` de son propre fichier : s'il est plus récent, la page se recharge, une seule fois
par version (`sessionStorage` `echecs.recharge`). Pas dans l'appli Android (le site y est embarqué).

## Organisation

```
index.html            accueil : l'aventure et les mini-jeux
logo.webp             le logo de Pom'chess (Pom' et son chapeau, détouré de l'icône de l'application), en haut de l'accueil
favicon.ico           l'icône de l'onglet (le même Pom', 16 à 64 px, avec un fin contour blanc pour les barres d'onglets sombres)
apple-touch-icon.png  l'icône sur l'écran d'accueil d'un iPhone ou d'un iPad (180 px, opaque, comme celle de l'application)
jeux/index.html       renvoie vers l'accueil (l'ancienne page des mini-jeux)
aventure/             l'aventure : la carte (index.html, carte.js), la boutique (boutique.html, boutique.js), les leçons (lecon.html, lecon.js), badges/
js/aventure.js        l'aventure : le chemin, la progression, les récompenses, la fin d'une épreuve dans un jeu
css/commun.css        couleurs (thèmes clair et sombre), typographie, boutons, réglages
css/jeux.css          composants partagés des jeux : défis, progression, résultats, confettis
css/accueil.css       page d'accueil
js/commun.js          préférences, thème clair/sombre, panneau de réglages, interrupteurs, « Signaler un problème »
js/pieces.js          pièces : valeurs, noms, deux dessins au choix (classiques Cburnett ou simples)
js/sons.js            petits sons synthétisés, et sons enregistrés annoncés par un jeu (Sons.annoncer)
js/ui.js              confettis, compteur animé, durées, étoiles
js/tout-petits.js     dessins des animaux (a à h) et des mains (1 à 8)
js/echiquier.js       échiquier partagé : affichage d'une position (FEN) et surlignage de cases
css/echiquier.css     style de cet échiquier
outils/positions-mat.js  génère jeux/mat/positions.js en vérifiant chaque position avec chess.js
outils/coups-notation.js génère jeux/notation/coups.js (ouvertures et problèmes Lichess rejoués avec chess.js)
outils/tables-roi.js calcule les tables de « Capture le roi » (jeux/roi/tables/)
outils/parties-champions.js génère jeux/joue/parties.js (parties de outils/parties-champions.pgn et moments à jouer)
outils/ouvertures.js  génère jeux/ouvertures/donnees.js (ouvertures, textes, variantes, liens Lichess)
outils/mats-en-un-recherche.py  cherche les mats en un laissés par des grands maîtres (retransmissions Lichess)
outils/mats-en-un-chesscom.py  la même chose dans les parties en ligne des grands maîtres sur Chess.com
outils/mats-en-un.py  choisit les vraies gaffes et génère jeux/mat1/problemes.js
outils/quigagne/        « Qui gagne ? » : chercher et classer les positions (Stockfish), les choisir, les expliquer, l'atelier du coach (voir son LISEZMOI)
js/revoir.js          revoir les coups (⏮ ◀ ▶ ⏭, flèches du clavier, lecture automatique)
js/glisser.js         glisser-déposer une pièce sur l'échiquier
js/aide.js            l'aide des jeux : le bouton « ? » et le tutoriel de chaque jeu, en étapes (français et anglais)
js/profil.js          le profil du joueur : visite guidée de l'accueil, jeux mis en avant, niveaux par défaut, page du compte
js/tutos.js           les tutoriels de Pom' des onze mini-jeux qui ne sont pas dans l'aventure
js/pom.js             Pom', le coach : sa place dans la page et ses réactions (charge js/pom-moteur.js)
js/pom-moteur.js      le dessin de Pom' et ses animations (fabriqué par outils/pom/construire.py, ne pas modifier)
outils/pom/           l'atelier des animations de Pom' et ses outils (voir son LISEZMOI)
android/              l'application Android (le site embarqué ; voir android/README.md)
js/compte.js          comptes facultatifs (Supabase) : bouton du compte, jeux verrouillés, réglages, progression
js/lib/supabase.js    bibliothèque supabase-js (chargée seulement si quelqu'un est connecté)
compte/               page « Mon compte » (connexion, création, enfants, données, succès ; succes.html)
enseignant/           page « Mes classes » des enseignants
confidentialite.html  données personnelles (RGPD)
supabase/schema.sql   la base de données des comptes (à coller dans l'éditeur SQL de Supabase)
outils/copie-test.py  assemble le site publié : main à la racine, test dans test/ (voir « Copie de test »)
jeux/<nom-du-jeu>/    un dossier par jeu (index.html + .css + .js ; le quiz des ouvertures a aussi fiche.html)
```

## Licence

© 2026 Mathieu Pouillon. Tous droits réservés. Aucune licence n'est accordée pour réutiliser ce code ou ces dessins.

Exception : les photos des champions (`jeux/joue/photos/`) viennent de Wikimedia Commons, de Flickr (trouvées avec
Openverse) et de la Library of Congress. Elles sont dans le domaine public ou sous licence libre (CC0, CC BY,
CC BY-SA), vérifiée photo par photo, et recadrées pour le site ; l'auteur, la licence et la page
d'origine de chacune sont dans `jeux/joue/photos.js` et affichés sur la page du jeu (« Crédits des photos »). Elles
restent soumises à leur propre licence. La liste est tenue dans `outils/photos-champions.json`
(`outils/photos-champions.py` copie les photos et écrit `photos.js`).

Exception : les pièces « classiques » (`js/pieces.js`, réglage « Pièces » de la page d'accueil) sont le jeu de
[Colin M. L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) publié sur Wikimedia Commons (fichiers
`Chess_klt45.svg`, etc.), sous licence [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (relevé sur Commons
via Openverse ; lichess le diffuse sous GPL v2+) ; le crédit est affiché au bas de la page d'accueil. Les tracés viennent des fichiers
SVG de [lichess-org/lila](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett), seules les couleurs
ont été reliées au thème clair/sombre. Les pièces « simples » sont dessinées pour le site.

## Nom de domaine

Le site est servi par GitHub Pages sous **pomchess.app** (domaine acheté chez OVH ; HTTPS obligatoire, le domaine
`.app` étant sur la liste HSTS des navigateurs). Zone DNS chez OVH : quatre enregistrements A vers GitHub Pages
(`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`), `www` en CNAME vers
`pouillonmathieu.github.io.`, le TXT `_github-pages-challenge-pouillonmathieu` (vérification du domaine pour GitHub) et le TXT
`google-site-verification` à la racine (pour Google). Ne pas
laisser d'autre A ou AAAA sur le domaine ou sur `www` : OVH remet parfois ceux de son hébergement (`213.186.33.x`,
`2001:41d0:…`), et GitHub refuse alors le domaine. L'ancienne adresse `pouillonmathieu.github.io/echecseducatifs/`
redirige vers le domaine.

## Copie de test

Les nouveautés se préparent sur la branche **`test`**, publiée sur **https://pomchess.app/test/** ; le site public
(branche `main`) ne change pas tant qu'elles n'y sont pas fusionnées.

- Publication : `.github/workflows/site.yml` (GitHub Pages, réglage du dépôt Settings → Pages → Source :
  « GitHub Actions »). Il prend `main` pour la racine et `test` pour `test/`, et les assemble avec
  `outils/copie-test.py`. Il tourne à chaque envoi sur `main` ; un envoi sur `test` le relance
  (`.github/workflows/copie-test.yml`), car l'environnement `github-pages` ne déploie que depuis `main`. La mise en ligne échoue
  parfois chez GitHub juste après l'envoi du paquet (« No artifacts named github-pages ») : `site.yml` la réessaie
  deux fois dans la même publication (après 30 s, puis 60 s), et `copie-test.yml` lance au besoin une nouvelle
  publication (jamais `gh run rerun`, qui ajoute un second paquet que la mise en ligne refuse).
- Sur la copie, chaque page reçoit `noindex` (les moteurs de recherche ne la gardent pas), une fine bande rouge
  « TEST » en haut de l'écran et « [Test] » devant le titre de l'onglet. Elle est cachée, pas protégée : qui a le lien
  peut l'ouvrir.
- Même adresse que le site public : la connexion marche telle quelle (Supabase accepte `https://pomchess.app/**`),
  mais le compte, la progression et les réglages du navigateur sont partagés avec le site public.
- L'application Android reste construite depuis `main` seulement.
- Mettre en ligne : fusionner `test` dans `main` (puis `version.py` et `generer.py` comme d'habitude).
