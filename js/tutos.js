/* Les tutoriels de Pom' des mini-jeux qui ne sont pas dans l'aventure (ceux de Crok'Pom', du labyrinthe, de « Comment ça
   s'appelle ? », de « Capture le roi » et de « Tours contre fous » sont dans js/aventure.js, tutoriel). Même moteur :
   la visite guidée de js/aventure.js (Aventure.visiter), lue à voix haute (js/parole.js). Le tutoriel s'ouvre la
   première fois qu'on ouvre le jeu ; le bouton « ? » le relance. Chaque étape : { cible (sélecteur CSS ; plusieurs
   éléments : la zone les entoure tous), texte, et pointeur si le doigt doit montrer autre chose que la cible }. Les sélecteurs des niveaux sont en haut de l'écran : Pom' les montre
   eux ; le bouton des réglages, seulement pour ce qui est vraiment dedans. Un jeu qui a des défis finit sur le bouton
   « Défis » (Aventure.ETAPE_DEFI : ils rapportent de l'XP).
   Tous les textes sont enregistrés avec la voix de Pom' : outils/voix/phrases.py lit ce fichier. */
(function () {
  const EN = document.documentElement.lang === 'en';
  const t = (fr, en) => (EN ? en : fr);
  const defi = () => (window.Aventure && window.Aventure.ETAPE_DEFI ? [window.Aventure.ETAPE_DEFI()] : []);

  window.TutosLibres = {
    mat: () => [
      { cible: '#echiquier', texte: t('Voici « Mat ou pas mat ? ». Regarde la position : le roi du camp qui doit jouer est-il échec et mat ?', 'This is “Mate or not mate?”. Look at the position: is the king of the side to move checkmated?') },
      { cible: '#rep-mat, #rep-pas-mat', texte: t('Réponds avec ces boutons : « Échec et mat » ou « Pas mat ». Chaque réponse est expliquée.', 'Answer with these buttons: “Checkmate” or “Not mate”. Every answer is explained.') },
      { cible: '#reg-pat', texte: t('En haut, tu peux ajouter une troisième réponse : le pat.', 'At the top, you can add a third answer: stalemate.') },
      ...defi(),
    ],
    mat1: () => [
      { cible: '#echiquier', texte: t('Un champion vient de faire une gaffe : son adversaire peut faire échec et mat en un seul coup. Trouve ce coup !', 'A champion has just blundered: the opponent can checkmate in a single move. Find that move!') },
      { cible: '#echiquier', texte: t('Fais glisser la pièce, ou touche-la puis touche sa case.', 'Drag the piece, or tap it and then its square.') },
      { cible: '#btn-revoir, #btn-retourner', texte: t('Ces boutons rejouent la gaffe et tournent l\'échiquier.', 'These buttons replay the blunder and flip the board.') },
      { cible: '#btn-indice', texte: t('Bloqué ? « Indice » éclaire la pièce qui donne le mat.', 'Stuck? “Hint” lights up the piece that gives mate.') },
      ...defi(),
    ],
    cases: () => [
      { cible: '#consigne, #cadre', pointeur: () => { const c = window.Cases && window.Cases.etat().cible; return c ? document.querySelector(`#cadre [data-case="${c}"]`) : null; }, texte: t('Une case s\'affiche, par exemple e4 : touche-la sur l\'échiquier.', 'A square appears, for example e4: tap it on the board.') },
      { cible: '#cadre', texte: t('La lettre donne la colonne, de a à h, et le chiffre la rangée, de 1 à 8.', 'The letter gives the file, from a to h, and the number the rank, from 1 to 8.') },
      { cible: '#reg-orientation', texte: t('En haut, tu choisis de quel côté tu regardes l\'échiquier : celui des Blancs, des Noirs, ou au hasard.', 'At the top, you choose which side you look from: White\'s, Black\'s, or random.') },
      ...defi(),
    ],
    notation: () => [
      { cible: '#echiquier', texte: t('Le dernier coup se rejoue sur l\'échiquier : écris-le, comme sur une feuille de partie.', 'The last move is replayed on the board: write it down, like on a score sheet.') },
      { cible: '#feuille', texte: t('D\'abord la pièce en majuscule : R pour le roi, D la dame, T la tour, F le fou, C le cavalier, rien pour un pion. Puis la case d\'arrivée, par exemple Cf3.', 'First the piece in capitals: K for the king, Q the queen, R the rook, B the bishop, N the knight, nothing for a pawn. Then the destination square, for example Nf3.') },
      { cible: '#reg-niveau', texte: t('En haut, tu choisis le niveau : au niveau difficile, il y a aussi l\'échec, le mat, le roque et la promotion.', 'At the top, you choose the level: at the hard level, there is also check, mate, castling and promotion.') },
      ...defi(),
    ],
    joue: () => [
      { cible: '#grille-champions', texte: t('Choisis un champion ou une championne : une de ses vraies parties va se jouer sur l\'échiquier.', 'Choose a champion: one of their real games will play on the board.') },
      { texte: t('Aux moments importants, la partie s\'arrête : c\'est toi qui joues à sa place. Au niveau facile, le coup est écrit ; au niveau difficile, il faut le trouver.', 'At the key moments, the game stops: you play instead of the champion. At the easy level, the move is written; at the hard level, you have to find it.') },
      { cible: '#btn-reglages', texte: t('Dans les réglages, derrière ce bouton, tu choisis la vitesse de la partie. À toi !', 'In the settings, behind this button, you choose the speed of the game. Your turn!') },
    ],
    balance: () => [
      { cible: '#balance', texte: t('Voici la balance. Pose des pièces de chaque côté : elle penche du côté le plus lourd.', 'Here are the scales. Put pieces on each side: they tip towards the heavier side.') },
      { cible: '#balance', texte: t('Chaque pièce a une valeur : pion 1, cavalier 3, fou 3, tour 5, dame 9.', 'Each piece has a value: pawn 1, knight 3, bishop 3, rook 5, queen 9.') },
      { cible: '#balance', texte: t('Équilibre-la : les deux côtés doivent valoir autant ! Touche une pièce sur un plateau pour l\'enlever.', 'Balance them: both sides must be worth the same! Tap a piece on a pan to remove it.') },
      ...defi(),
    ],
    cheval: () => [
      { cible: '#echiquier', texte: t('Le cheval de la reine : la dame poursuit le cavalier.', 'The queen\'s horse: the queen chases the knight.') },
      { cible: '#reg-camp, #reg-niveau', texte: t('En haut, tu choisis ta pièce, la dame ou le cavalier, ou tu joues à deux, et le niveau.', 'At the top, you choose your piece, the queen or the knight, or two players, and the level.') },
      { cible: '#echiquier', texte: t('Attention : le cavalier prend la dame si elle se pose sur une case qu\'il attaque !', 'Careful: the knight takes the queen if she lands on a square it attacks!') },
      ...defi(),
    ],
    ouvertures: () => [
      { cible: '#echiquier', texte: t('Les premiers coups d\'une ouverture célèbre se jouent sur l\'échiquier : reconnais-la !', 'The first moves of a famous opening are played on the board: recognise it!') },
      { cible: '#reponses', texte: t('Choisis parmi les quatre noms. Après ta réponse, tu découvres l\'idée de l\'ouverture.', 'Choose one of the four names. After your answer, you discover the idea of the opening.') },
      { cible: '#reg-niveau', texte: t('En haut, tu choisis le niveau : facile, moyen ou expert.', 'At the top, you choose the level: easy, medium or expert.') },
      ...defi(),
    ],
    mer: () => [
      { cible: '#echiquier', texte: t('La mer rouge : fais traverser la mer à tes huit pions, sans te faire attraper par moi !', 'The Red Sea: get your eight pawns across the sea without me catching them!') },
      { cible: '#echiquier', texte: t('À chaque tour, les pions me demandent s\'ils peuvent traverser. Je réponds une couleur : seuls les pions de cette couleur peuvent avancer.', 'Each turn, the pawns ask me if they can cross. I answer with a colour: only the pawns wearing that colour can move.') },
      { cible: '#btn-fin-tour', texte: t('Touche les pions qui avancent, puis « Finir le tour ».', 'Tap the pawns that move, then “End the turn”.') },
      { cible: '#echiquier', texte: t('J\'attrape un pion qui n\'a pas la bonne couleur… sauf s\'il est défendu par un pion juste derrière lui, en diagonale. Fais des chaînes de pions ! À toi !', 'I catch a pawn that isn\'t wearing the right colour… unless it is defended by a pawn just behind it, diagonally. Build pawn chains! Your turn!') },
    ],
    aveugle: () => [
      { cible: '#cadre-aveugle', texte: t('À l\'aveugle : une vraie partie contre l\'ordinateur, sans voir l\'échiquier ! Garde la position dans ta tête.', 'Blindfold: a real game against the computer, without seeing the board! Keep the position in your head.') },
      { cible: '#cadre-feuille', texte: t('Écris ton coup sur la feuille de partie, par exemple Cf3, puis « Jouer ». Tu peux aussi le dire avec le micro.', 'Write your move on the score sheet, for example Nf3, then “Play”. You can also say it with the microphone.') },
      { cible: '#btn-oeil', texte: t('Garde le doigt appuyé sur ce bouton pour voir l\'échiquier un instant.', 'Hold your finger on this button to see the board for a moment.') },
      { cible: '#reg-niveau, #reg-couleur', texte: t('En haut, tu choisis le niveau de l\'ordinateur et ta couleur. À toi !', 'At the top, you choose the computer\'s level and your colour. Your turn!') },
    ],
    des: () => [
      { texte: t('Dice chess : les échecs avec des dés ! Joue sur un vrai échiquier, et lance les dés ici pour savoir quelles pièces tu peux jouer.', 'Dice chess: chess with dice! Play on a real board, and roll the dice here to find out which pieces you can play.') },
      { cible: '#btn-apprendre, #btn-regles', texte: t('Les règles illustrées t\'expliquent tout, étape par étape.', 'The illustrated rules explain everything, step by step.') },
      { cible: '#btn-reglages', texte: t('Dans les réglages, derrière ce bouton, tu choisis de jouer avec un ou trois dés. À toi !', 'In the settings, behind this button, you choose to play with one or three dice. Your turn!') },
    ],
    quigagne: () => [
      { cible: '#echiquier', texte: t('Qui gagne ? Voici une position d\'une vraie partie de tournoi. Qui a l\'avantage, les Blancs ou les Noirs ? Et de combien ?', 'Who\'s winning? Here is a position from a real tournament game. Who has the advantage, White or Black? And by how much?') },
      { cible: '#dernier-coup, #question', texte: t('Le dernier coup joué est marqué en jaune. L\'échiquier est tourné du côté du camp qui doit jouer.', 'The last move played is marked in yellow. The board is turned towards the side to move.') },
      { cible: '#barre-eval', pointeur: '#barre-poignee span', texte: t('Fais glisser la barre à côté de l\'échiquier : plus il y a de blanc, plus les Blancs gagnent ; plus il y a de noir, plus les Noirs gagnent. Un point, c\'est comme un pion de plus.', 'Slide the bar next to the board: the more white, the more White is winning; the more black, the more Black is winning. One point is like an extra pawn.') },
      { cible: '#estimation .lecture', texte: t('Ici, tu vois ton estimation en chiffres : +1, c\'est un pion d\'avance pour les Blancs, −1 pour les Noirs.', 'Here you see your estimate as a number: +1 is a pawn ahead for White, −1 for Black.') },
      { cible: '#btn-valider', texte: t('Puis valide. Plus tu es près de l\'évaluation de l\'ordinateur, plus tu gagnes d\'étoiles : à 0,3 près, trois étoiles !', 'Then confirm. The closer you are to the computer\'s evaluation, the more stars you win: within 0.3, three stars!') },
      { cible: '#btn-partie', texte: t('Pour mieux comprendre, « Comment on est arrivé là ? » rejoue les 10 derniers coups (et le bouton |< montre le début de la partie).', 'To understand better, “How did we get here?” replays the last 10 moves (and the |< button shows the start of the game).') },
      { cible: '#reg-niveau', texte: t('En haut, tu choisis le niveau. Au niveau facile, il suffit de bien compter les pièces.', 'At the top, you choose the level. At the easy level, you just need to count the pieces carefully.') },
      ...defi(),
    ],
  };
})();
