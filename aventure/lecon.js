/* Les leçons de l'aventure (aventure/lecon.html) : Pom' présente une pièce (la tour, le fou, le roi, la dame), une info à la
   fois (la pièce arrive, des flèches montrent ses directions, elle glisse, les cases qu'elle peut atteindre
   s'allument), avec des exercices aux bons moments : « Touche une case où la tour peut aller » (et elle y va),
   « Déplace cette tour sur sa colonne », « … jusqu'en haut de l'échiquier » (en contournant ses amies)…
   Une mauvaise réponse n'empêche pas d'avancer (on réessaie) ; les étoiles comptent les erreurs (0 : 3 étoiles,
   1 : 2 étoiles, plus : 1). On peut revenir aux pas déjà vus (« Précédent », ou un des tirets du haut). La leçon s'ouvre depuis la carte (?aventure=tour-lecon…) ; ?lecon=tour l'ouvre seule. */
(function () {
  const A = window.Aventure;
  const { t, EN } = window.Commun;
  const Sons = window.Sons;
  const $ = (id) => document.getElementById(id);
  const plateau = $('echiquier');
  const COL = 'abcdefgh';
  const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nomLecon = (A && A.epreuve && A.epreuve.lecon) || new URLSearchParams(location.search).get('lecon') || 'tour';

  // ---------- Petits outils d'échiquier ----------
  const xy = (c) => [COL.indexOf(c[0]), +c[1] - 1];
  const nomCase = (x, y) => COL[x] + (y + 1);
  const dedans = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
  const DIRS = {
    tour: [[0, 1], [0, -1], [1, 0], [-1, 0]],
    fou: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
    roi: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  };
  DIRS.dame = [...DIRS.tour, ...DIRS.fou];
  // position : { e4: 'R', d6: 'p' … } (majuscule : blanc). Cases atteintes par la pièce en `de` : [vides, prises]
  function portee(piece, de, pos) {
    const [x0, y0] = xy(de);
    const vides = [], prises = [];
    const blanc = pos[de] === pos[de].toUpperCase();
    for (const [dx, dy] of DIRS[piece]) {
      let x = x0 + dx, y = y0 + dy;
      while (dedans(x, y)) {
        const c = nomCase(x, y);
        if (pos[c]) {
          if ((pos[c] === pos[c].toUpperCase()) !== blanc) prises.push(c);
          break;
        }
        vides.push(c);
        if (piece === 'roi') break;
        x += dx; y += dy;
      }
    }
    return [vides, prises];
  }
  // cases attaquées par les tours blanches (pour le roi noir)
  function attaquees(pos) {
    const s = new Set();
    for (const [c, p] of Object.entries(pos)) {
      if (p === 'R') { const [v, pr] = portee('tour', c, pos); v.concat(pr).forEach((x) => s.add(x)); }
    }
    return s;
  }
  function fen(pos) {
    let f = '';
    for (let y = 7; y >= 0; y--) {
      let vide = 0;
      for (let x = 0; x < 8; x++) {
        const p = pos[nomCase(x, y)];
        if (p) { if (vide) f += vide; vide = 0; f += p; } else vide++;
      }
      if (vide) f += vide;
      if (y) f += '/';
    }
    return f;
  }
  const LETTRE = { tour: 'R', fou: 'B', roi: 'K', dame: 'Q' };

  // ---------- Dessin ----------
  let position = {};
  let jeton = 0; // change à chaque étape
  function dessiner(pos) {
    position = { ...pos };
    Echiquier.dessiner(plateau, fen(pos));
  }
  const cellule = (c) => plateau.querySelector(`[data-case="${c}"]`);
  const marquer = (cases, classe) => cases.forEach((c) => { const el = cellule(c); if (el) el.classList.add(classe); });
  const effacerMarques = () => {
    plateau.querySelectorAll('.case-e').forEach((c) => c.classList.remove('l-point', 'l-prise', 'l-ligne', 'l-danger', 'l-juste', 'l-faux', 'l-apparait'));
    const f = plateau.querySelector('.fleches-lecon');
    if (f) f.remove();
  };
  // une flèche qui se dessine de `a` à `b`
  // (la couleur des flèches suit le réglage de l'échiquier : --e-vert, jamais celle de ses cases)
  const vert = () => `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--e-vert').trim().split(/\s+/).join(', ') || '29, 111, 232'})`;
  function fleche(a, b, couleur = vert(), duree = 850) {
    let svg = plateau.querySelector('.fleches-lecon');
    const r0 = plateau.getBoundingClientRect();
    if (!svg) {
      plateau.insertAdjacentHTML('beforeend', `<svg class="fleches-lecon" viewBox="0 0 ${r0.width} ${r0.height}" aria-hidden="true"></svg>`);
      svg = plateau.querySelector('.fleches-lecon');
    }
    const ra = cellule(a).getBoundingClientRect(), rb = cellule(b).getBoundingClientRect();
    const x1 = ra.left + ra.width / 2 - r0.left, y1 = ra.top + ra.height / 2 - r0.top;
    let x2 = rb.left + rb.width / 2 - r0.left, y2 = rb.top + rb.height / 2 - r0.top;
    const d = Math.hypot(x2 - x1, y2 - y1) || 1;
    x2 -= (x2 - x1) / d * ra.width * 0.3; y2 -= (y2 - y1) / d * ra.width * 0.3;
    const l = Math.hypot(x2 - x1, y2 - y1);
    const w = ra.width * 0.16;
    const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${couleur}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${l}" stroke-dashoffset="${reduit() ? 0 : l}"/>` +
      `<path d="M0 ${-w * 1.4} L${w * 2} 0 L0 ${w * 1.4}Z" fill="${couleur}" transform="translate(${x2} ${y2}) rotate(${ang})" opacity="${reduit() ? 1 : 0}"/>`;
    svg.appendChild(g);
    if (reduit()) return attendre(0);
    const ligne = g.querySelector('line'), pointe = g.querySelector('path');
    ligne.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: duree, easing: 'ease-out', fill: 'forwards' });
    pointe.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: duree - 100, fill: 'forwards' });
    return attendre(duree);
  }
  // la pièce glisse de `a` à `b` (et prend ce qui s'y trouve) ; d'un coup si l'enfant l'y a déjà portée (instant)
  async function glisser(a, b, instant = false) {
    const j = jeton;
    const piece = cellule(a).querySelector('.piece-e');
    const ra = cellule(a).getBoundingClientRect(), rb = cellule(b).getBoundingClientRect();
    if (piece && !reduit() && !instant) {
      cellule(a).style.zIndex = 5;
      const cases = Math.max(Math.abs(rb.left - ra.left), Math.abs(rb.top - ra.top)) / ra.width;
      await piece.animate([{ transform: 'translate(0, 0)' }, { transform: `translate(${rb.left - ra.left}px, ${rb.top - ra.top}px)` }],
        { duration: 450 + cases * 150, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
    }
    if (j !== jeton) throw ANNULEE;
    const prise = !!position[b];
    const p = position[a];
    delete position[a];
    position[b] = p;
    effacerMarques();
    dessiner(position);
    Sons.pose(prise ? 6 : 4);
  }
  // (on change d'étape pendant une animation : elle s'arrête là)
  const ANNULEE = new Error('annulée');
  // (tout est 1,6 fois plus lent que les durées écrites dans les leçons : les enfants ont le temps de suivre)
  const LENT = 1.6;
  const attendre = (ms) => { const j = jeton; return new Promise((r) => setTimeout(r, reduit() ? Math.min(ms, 60) : ms * LENT)).then(() => { if (j !== jeton) throw ANNULEE; }); };

  // ---------- Les leçons ----------
  // Une suite de pas, un à la fois : une info ({ texte, montrer() : une animation, qu'on peut revoir }) ou un exercice
  // ({ action: () => question }). Une question : { question, pos, bonnes (les bonnes cases), de (la pièce qui joue),
  // aller (la pièce va sur la case touchée), prise, danger, explication (après une erreur), bravo, montrerTout (les
  // bonnes cases s'allument), chemin + cible (plusieurs coups pour atteindre une des cases cibles), piece }.
  const VOICI = { tour: 'R', fou: 'B', roi: 'K', dame: 'Q' };
  const apparait = (c) => { const el = cellule(c); if (el) el.classList.add('l-apparait'); };
  const TOUR = {
    titre: t('La tour', 'The rook'),
    pas: [
      { texte: t('Voici <b>la tour</b>. Elle ressemble au donjon d\'un château fort.', 'This is <b>the rook</b>. It looks like the tower of a castle.'),
        async montrer() { dessiner({ d4: 'R' }); apparait('d4'); } },
      { texte: t('La tour se déplace <b>tout droit</b> : vers le haut, vers le bas, à gauche ou à droite.', 'The rook moves <b>straight</b>: up, down, left or right.'),
        async montrer() { dessiner({ d4: 'R' }); for (const b of ['d8', 'h4', 'd1', 'a4']) await fleche('d4', b); } },
      { texte: t('Elle va <b>aussi loin qu\'elle veut</b>, en un seul coup !', 'It goes <b>as far as it likes</b> in one move!'),
        async montrer() { dessiner({ d4: 'R' }); await attendre(300); await glisser('d4', 'd8'); await attendre(250); await glisser('d8', 'h8'); await attendre(250); await glisser('h8', 'h4'); await attendre(250); await glisser('h4', 'd4'); } },
      { texte: t('Toutes ces cases sont <b>à sa portée</b>.', 'All these squares are <b>within its reach</b>.'),
        async montrer() { dessiner({ d4: 'R' }); await attendre(200); marquer(portee('tour', 'd4', position)[0], 'l-point'); } },
      { action: () => questionAller('tour', t('Touche une case où la tour peut aller.', 'Tap a square the rook can go to.')) },
      { texte: t('Une <b>colonne</b> va de haut en bas, une <b>rangée</b> de gauche à droite. La tour glisse sur sa colonne et sur sa rangée.', 'A <b>file</b> goes from top to bottom, a <b>rank</b> from left to right. The rook slides along its file and its rank.'),
        async montrer() { dessiner({ d4: 'R' }); for (let y = 0; y < 8; y++) { marquer([nomCase(3, y)], 'l-ligne'); await attendre(70); } await attendre(500); for (let x = 0; x < 8; x++) { marquer([nomCase(x, 3)], 'l-ligne'); await attendre(70); } } },
      { action: () => questionLigne('colonne') },
      { action: () => questionLigne('rangee') },
      { texte: t('La tour ne saute <b>jamais</b> par-dessus une pièce : elle s\'arrête devant ses amies…', 'The rook <b>never</b> jumps over a piece: it stops in front of its friends…'),
        async montrer() { dessiner({ d3: 'R', d7: 'P', g3: 'P' }); await attendre(400); await glisser('d3', 'd6'); marquer(['d8'], 'l-danger'); await attendre(900); await glisser('d6', 'd3'); await attendre(300); await glisser('d3', 'f3'); marquer(['h3'], 'l-danger'); } },
      { action: () => questionChemin('tour') },
      { texte: t('La tour peut <b>prendre</b> une pièce adverse, en se posant à sa place. C\'est ce qu\'on appelle une <b>capture</b>.', 'The rook can <b>capture</b> an enemy piece by landing on its square. That\'s called a <b>capture</b>.'),
        async montrer() { dessiner({ d4: 'R', d7: 'n' }); await attendre(300); marquer(['d7'], 'l-prise'); await attendre(1000); await glisser('d4', 'd7'); } },
      { action: () => questionPrise('tour') },
    ],
  };
  const FOU = {
    titre: t('Le fou', 'The bishop'),
    pas: [
      { texte: t('Voici <b>le fou</b>. Il porte un chapeau pointu, avec une petite fente.', 'This is <b>the bishop</b>. It wears a pointed hat with a little slit.'),
        async montrer() { dessiner({ d4: 'B' }); apparait('d4'); } },
      { texte: t('Le fou se déplace <b>en diagonale</b> : en biais, comme une glissade sur un toit.', 'The bishop moves <b>diagonally</b>: on a slant, like sliding down a roof.'),
        async montrer() { dessiner({ d4: 'B' }); for (const b of ['h8', 'g1', 'a1', 'a7']) await fleche('d4', b); } },
      { texte: t('Lui aussi va <b>aussi loin qu\'il veut</b>, en un seul coup !', 'It too goes <b>as far as it likes</b> in one move!'),
        async montrer() { dessiner({ d4: 'B' }); await attendre(300); await glisser('d4', 'g7'); await attendre(250); await glisser('g7', 'd4'); } },
      { texte: t('Toutes ces cases sont <b>à sa portée</b>.', 'All these squares are <b>within its reach</b>.'),
        async montrer() { dessiner({ d4: 'B' }); await attendre(200); marquer(portee('fou', 'd4', position)[0], 'l-point'); } },
      { action: () => questionAller('fou', t('Touche une case où le fou peut aller.', 'Tap a square the bishop can go to.')) },
      { texte: t('Une <b>diagonale</b>, c\'est une ligne de cases en biais.', 'A <b>diagonal</b> is a slanted line of squares.'),
        async montrer() { dessiner({ d4: 'B' }); for (let i = 0; i < 8; i++) { marquer([nomCase(i, i)], 'l-ligne'); await attendre(90); } } },
      { texte: t('Regarde : toutes ses cases ont <b>la même couleur</b> !', 'Look: all its squares are <b>the same colour</b>!'),
        async montrer() { dessiner({ d4: 'B' }); await attendre(300); marquer(portee('fou', 'd4', position)[0], 'l-point'); } },
      { texte: t('Un fou né sur une case foncée reste <b>toujours</b> sur les cases foncées.', 'A bishop born on a dark square <b>always</b> stays on dark squares.'),
        montrer: () => promenade('c1', ['e3', 'g5', 'd8', 'a5', 'c3']) },
      { action: () => questionPromenade('c1') },
      { texte: t('Et un fou né sur une case claire reste <b>toujours</b> sur les cases claires.', 'And a bishop born on a light square <b>always</b> stays on light squares.'),
        montrer: () => promenade('f1', ['d3', 'a6', 'c8', 'h3', 'f1']) },
      { action: () => questionPromenade('f1') },
      { action: () => questionJamais() },
      { texte: t('Comme la tour, il ne saute <b>jamais</b> par-dessus une pièce : il s\'arrête devant ses amies…', 'Like the rook, it <b>never</b> jumps over a piece: it stops in front of its friends…'),
        async montrer() { dessiner({ c1: 'B', f4: 'P', a5: 'P' }); await attendre(400); await glisser('c1', 'e3'); marquer(['g5', 'h6'], 'l-danger'); await attendre(900); await glisser('e3', 'c1'); await attendre(300); await glisser('c1', 'b2'); await attendre(200); await glisser('b2', 'a3'); } },
      { action: () => questionChemin('fou') },
      { texte: t('Il peut <b>prendre</b> une pièce adverse, en se posant à sa place : c\'est une <b>capture</b>.', 'It can take an enemy piece by landing on its square: that\'s a <b>capture</b>.'),
        async montrer() { dessiner({ c1: 'B', g5: 'n' }); await attendre(300); marquer(['g5'], 'l-prise'); await attendre(1000); await glisser('c1', 'g5'); } },
      { action: () => questionPrise('fou') },
    ],
  };
  const ROI = {
    titre: t('Le roi', 'The king'),
    pas: [
      { texte: t('Voici <b>le roi</b>, la pièce la plus importante du jeu. Il porte une croix sur sa couronne. Comme moi !', 'This is <b>the king</b>, the most important piece in the game. It has a cross on its crown. Just like me!'),
        async montrer() { dessiner({ e4: 'K' }); apparait('e4'); } },
      { texte: t('Il avance d\'<b>une seule case</b> à la fois, dans toutes les directions.', 'It moves <b>one square</b> at a time, in every direction.'),
        async montrer() { dessiner({ e4: 'K' }); for (const b of ['e5', 'f5', 'f4', 'f3', 'e3', 'd3', 'd4', 'd5']) await fleche('e4', b, vert(), 220); await attendre(200); marquer(portee('roi', 'e4', position)[0], 'l-point'); } },
      { action: () => questionAller('roi', t('Touche une case où ce roi peut aller.', 'Tap a square this king can go to.')) },
      { texte: t('Aux échecs, on gagne en <b>attrapant le roi</b> adverse.', 'In chess, you win by <b>catching the enemy king</b>.'),
        async montrer() { dessiner({ e5: 'k' }); apparait('e5'); } },
      { texte: t('Dans « Capture le roi », c\'est toi le chasseur : avec tes pièces, attrape le roi noir !', 'In “Capture the king”, you\'re the hunter: catch the black king with your pieces!'),
        async montrer() { dessiner({ e5: 'k', a1: 'R', h2: 'R' }); await attendre(600); await glisser('a1', 'a4'); await attendre(300); await glisser('h2', 'h6'); } },
      { texte: t('Le roi noir ne va <b>jamais</b> sur une case attaquée par tes pièces : là, il serait pris.', 'The black king <b>never</b> goes to a square attacked by your pieces: it would be caught there.'),
        async montrer() { dessiner({ e5: 'k', a4: 'R', h6: 'R' }); await attendre(300); for (const b of ['h4', 'a6']) { await fleche(b === 'h4' ? 'a4' : 'h6', b); } } },
      { texte: t('Les cases que j\'ai coloriées lui sont <b>interdites</b>.', 'The squares I\'ve coloured are <b>off limits</b>.'),
        async montrer() { dessiner({ e5: 'k', a4: 'R', h6: 'R' }); await attendre(300); const att = attaquees(position); const [v] = portee('roi', 'e5', position); marquer(v.filter((c) => att.has(c)), 'l-danger'); await attendre(700); marquer(v.filter((c) => !att.has(c)), 'l-point'); } },
      { action: () => questionRoiNoir() },
      { texte: t('Pour l\'attraper, <b>coince-le contre un bord</b> : moins il a de cases disponibles, plus il est facile à prendre !', 'To catch it, <b>trap it against an edge</b>: the fewer free squares it has, the easier it is to take!'),
        async montrer() { dessiner({ a5: 'k', b1: 'R', h4: 'R' }); await attendre(300); const att = attaquees(position); const [v] = portee('roi', 'a5', position); marquer(v.filter((c) => att.has(c)), 'l-danger'); marquer(v.filter((c) => !att.has(c)), 'l-point'); } },
      { action: () => questionRamener() },
      { action: () => questionCapture() },
    ],
  };
  const DAME = {
    titre: t('La dame', 'The queen'),
    pas: [
      { texte: t('Voici <b>la dame</b>. Avec sa grande couronne, c\'est la reine de l\'échiquier !', 'This is <b>the queen</b>. With her big crown, she\'s the ruler of the board!'),
        async montrer() { dessiner({ d4: 'Q' }); apparait('d4'); } },
      { texte: t('Elle se déplace <b>tout droit</b>, comme la tour…', 'She moves <b>straight</b>, like the rook…'),
        async montrer() { dessiner({ d4: 'Q' }); for (const b of ['d8', 'h4', 'd1', 'a4']) await fleche('d4', b); } },
      { texte: t('… et <b>en diagonale</b>, comme le fou !', '… and <b>diagonally</b>, like the bishop!'),
        async montrer() { dessiner({ d4: 'Q' }); for (const b of ['d8', 'h4', 'd1', 'a4']) await fleche('d4', b, vert(), 1); for (const b of ['h8', 'g1', 'a1', 'a7']) await fleche('d4', b); } },
      { texte: t('Elle va <b>aussi loin qu\'elle veut</b>, en un seul coup !', 'She goes <b>as far as she likes</b> in one move!'),
        async montrer() { dessiner({ d4: 'Q' }); await attendre(300); await glisser('d4', 'd8'); await attendre(250); await glisser('d8', 'h4'); await attendre(250); await glisser('h4', 'e1'); await attendre(250); await glisser('e1', 'e4'); } },
      { texte: t('Toutes ces cases sont <b>à sa portée</b> : c\'est la pièce la plus forte !', 'All these squares are <b>within her reach</b>: she\'s the strongest piece!'),
        async montrer() { dessiner({ d4: 'Q' }); await attendre(200); marquer(portee('dame', 'd4', position)[0], 'l-point'); } },
      { action: () => questionAller('dame', t('Touche une case où la dame peut aller.', 'Tap a square the queen can go to.')) },
      { texte: t('La dame, c\'est <b>une tour et un fou</b> en même temps !', 'The queen is <b>a rook and a bishop</b> at the same time!'),
        async montrer() {
          dessiner({ d4: 'R' }); await attendre(300); marquer(portee('tour', 'd4', position)[0], 'l-ligne'); await attendre(1100);
          dessiner({ d4: 'B' }); await attendre(300); marquer(portee('fou', 'd4', position)[0], 'l-ligne'); await attendre(1100);
          dessiner({ d4: 'Q' }); apparait('d4'); await attendre(300); marquer(portee('dame', 'd4', position)[0], 'l-point');
        } },
      { action: () => questionSaufPiece('tour') },
      { action: () => questionSaufPiece('fou') },
      { texte: t('Comme la tour et le fou, elle ne saute <b>jamais</b> par-dessus une pièce : elle s\'arrête devant ses amies…', 'Like the rook and the bishop, she <b>never</b> jumps over a piece: she stops in front of her friends…'),
        async montrer() { dessiner({ d2: 'Q', d6: 'P', g5: 'P' }); await attendre(400); await glisser('d2', 'd5'); marquer(['d7', 'd8'], 'l-danger'); await attendre(900); await glisser('d5', 'd2'); await attendre(300); await glisser('d2', 'f4'); marquer(['h6'], 'l-danger'); } },
      { action: () => questionChemin('dame') },
      { texte: t('La dame est <b>précieuse</b> : elle vaut presque autant que deux tours ! Fais bien attention à ne pas te la faire prendre.', 'The queen is <b>precious</b>: she\'s worth almost as much as two rooks! Be careful not to lose her.'),
        async montrer() { dessiner({ d4: 'Q', a1: 'R', h1: 'R' }); apparait('d4'); } },
      { texte: t('Elle peut <b>prendre</b> une pièce adverse, en se posant à sa place : c\'est une <b>capture</b>.', 'She can take an enemy piece by landing on its square: that\'s a <b>capture</b>.'),
        async montrer() { dessiner({ d4: 'Q', g7: 'n' }); await attendre(300); marquer(['g7'], 'l-prise'); await attendre(1000); await glisser('d4', 'g7'); } },
      { action: () => questionPrise('dame') },
    ],
  };
  const LECONS = { tour: TOUR, fou: FOU, roi: ROI, dame: DAME };

  // le fou seul fait plusieurs coups ; les cases où il se pose restent marquées (elles ont toutes la même couleur)
  async function promenade(de, cases) {
    dessiner({ [de]: 'B' });
    const traces = [de];
    marquer(traces, 'l-ligne');
    await attendre(500);
    for (const c of cases) {
      await glisser(de, c);
      traces.push(c);
      marquer(traces, 'l-ligne');
      de = c;
      await attendre(350);
    }
  }

  // ---------- Les questions ----------
  const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
  const toutes = () => { const l = []; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) l.push(nomCase(x, y)); return l; };
  const auMilieu = () => toutes().filter((c) => { const [x, y] = xy(c); return x > 0 && x < 7 && y > 0 && y < 7; });
  // un pion n'est jamais sur la première ni sur la dernière rangée
  const placeOk = (c, p) => !/[pP]/.test(p) || (xy(c)[1] > 0 && xy(c)[1] < 7);
  // une pièce noire en c est-elle défendue par une autre pièce noire ? (sans la pièce blanche qui part de `de`)
  function defendue(c, pos, de) {
    const [x, y] = xy(c);
    const occ = { ...pos };
    delete occ[de];
    for (const [d, p] of Object.entries(occ)) {
      if (d === c || p !== p.toLowerCase()) continue;
      const [dx, dy] = xy(d), ax = x - dx, ay = y - dy;
      if (p === 'n' && ((Math.abs(ax) === 1 && Math.abs(ay) === 2) || (Math.abs(ax) === 2 && Math.abs(ay) === 1))) return true;
      if (p === 'p' && Math.abs(ax) === 1 && ay === -1) return true; // un pion noir prend en descendant
      if (p === 'k' && Math.max(Math.abs(ax), Math.abs(ay)) === 1) return true;
      const ligne = ax === 0 || ay === 0, diag = Math.abs(ax) === Math.abs(ay);
      if ((p === 'r' && ligne) || (p === 'b' && diag) || (p === 'q' && (ligne || diag))) {
        const sx = Math.sign(ax), sy = Math.sign(ay);
        let cx = dx + sx, cy = dy + sy, libre = true;
        while (cx !== x || cy !== y) { if (occ[nomCase(cx, cy)]) { libre = false; break; } cx += sx; cy += sy; }
        if (libre) return true;
      }
    }
    return false;
  }
  // la pièce seule (pas collée au bord) : l'enfant touche une case où elle peut aller, et elle y va
  function questionAller(piece, texte) {
    const de = auHasard(auMilieu());
    const pos = { [de]: VOICI[piece] };
    return { question: texte, pos, de, piece, bonnes: portee(piece, de, pos)[0], aller: true };
  }
  // la tour sur sa colonne, ou sur sa rangée
  function questionLigne(sens) {
    const de = auHasard(auMilieu());
    const pos = { [de]: 'R' };
    const [x0, y0] = xy(de);
    const bonnes = portee('tour', de, pos)[0].filter((c) => (sens === 'colonne' ? xy(c)[0] === x0 : xy(c)[1] === y0));
    return sens === 'colonne'
      ? { question: t('Déplace cette tour sur sa <b>colonne</b>.', 'Move this rook along its <b>file</b>.'), pos, de, piece: 'tour', bonnes, aller: true,
        explication: t('Ce n\'est pas sa colonne. Essaie encore.', 'That\'s not its file. Try again.') }
      : { question: t('Déplace cette tour sur sa <b>rangée</b>.', 'Move this rook along its <b>rank</b>.'), pos, de, piece: 'tour', bonnes, aller: true,
        explication: t('Ce n\'est pas sa rangée. Essaie encore.', 'That\'s not its rank. Try again.') };
  }
  // jusqu'en haut de l'échiquier, en contournant ses amies (plusieurs coups)
  function questionChemin(piece) {
    const L = VOICI[piece], couleur = (c) => (xy(c)[0] + xy(c)[1]) % 2;
    for (;;) {
      const de = nomCase(piece === 'fou' ? 2 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 6), 0);
      const pos = { [de]: L };
      // (la dame va partout : il faut plus d'amies sur l'échiquier pour qu'elle ait à chercher son chemin)
      const n = piece === 'tour' ? 10 + Math.floor(Math.random() * 4) : piece === 'dame' ? 16 + Math.floor(Math.random() * 4) : 6 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const p = auHasard(['P', 'P', 'P', 'N']);
        const c = auHasard(toutes().filter((x) => !pos[x] && xy(x)[1] > 0 && xy(x)[1] < 7 && placeOk(x, p)));
        pos[c] = p;
      }
      const cible = toutes().filter((c) => xy(c)[1] === 7 && (piece !== 'fou' || couleur(c) === couleur(de)));
      // le plus court chemin (en coups), sans rien prendre : il doit y en avoir un, en 2 à 4 coups
      const dist = { [de]: 0 }, file = [de];
      while (file.length) {
        const c = file.shift();
        const p2 = { ...pos }; delete p2[de]; p2[c] = L;
        for (const d of portee(piece, c, p2)[0]) if (dist[d] === undefined) { dist[d] = dist[c] + 1; file.push(d); }
      }
      const best = Math.min(...cible.map((c) => dist[c] ?? 99));
      if (best < 2 || best > 4) continue;
      return { question: piece === 'tour' ? t('Déplace cette tour jusqu\'en <b>haut</b> de l\'échiquier.', 'Move this rook to the <b>top</b> of the board.')
        : piece === 'dame' ? t('Déplace cette dame jusqu\'en <b>haut</b> de l\'échiquier.', 'Move this queen to the <b>top</b> of the board.')
        : t('Déplace ce fou jusqu\'en <b>haut</b> de l\'échiquier.', 'Move this bishop to the <b>top</b> of the board.'),
      pos, de, piece, chemin: true, cible, bonnes: cible,
      explication: piece === 'tour' ? t('Elle ne saute pas par-dessus ses amies : essaie un autre chemin.', 'It doesn\'t jump over its friends: try another way.')
        : piece === 'dame' ? t('Elle ne saute pas par-dessus ses amies : essaie un autre chemin.', 'She doesn\'t jump over her friends: try another way.')
        : t('Il ne saute pas par-dessus ses amies : essaie un autre chemin.', 'It doesn\'t jump over its friends: try another way.') };
    }
  }
  // la dame : une case où elle peut aller, mais pas une tour (en diagonale), ou pas un fou (tout droit) ; elle y va
  function questionSaufPiece(autre) {
    const de = auHasard(auMilieu());
    const pos = { [de]: 'Q' };
    const bonnes = portee(autre === 'tour' ? 'fou' : 'tour', de, pos)[0];
    return autre === 'tour'
      ? { question: t('Touche une case où la dame peut aller, mais <b>pas une tour</b>.', 'Tap a square the queen can go to, but <b>not a rook</b>.'), pos, de, piece: 'dame', bonnes, aller: true,
        explication: t('Une tour ne va pas en biais : cherche une case en diagonale.', 'A rook can\'t go on a slant: look for a diagonal square.'),
        bravo: t('Bravo ! Une tour ne peut pas aller en diagonale, la dame oui.', 'Well done! A rook can\'t go diagonally, but the queen can.') }
      : { question: t('Touche une case où la dame peut aller, mais <b>pas un fou</b>.', 'Tap a square the queen can go to, but <b>not a bishop</b>.'), pos, de, piece: 'dame', bonnes, aller: true,
        explication: t('Un fou ne va pas tout droit : cherche une case sur sa colonne ou sur sa rangée.', 'A bishop can\'t go straight: look for a square on her file or rank.'),
        bravo: t('Bravo ! Un fou ne peut pas aller tout droit, la dame oui.', 'Well done! A bishop can\'t go straight, but the queen can.') };
  }
  // le fou et une case qu'il ne pourra jamais atteindre (l'autre couleur)
  function questionJamais() {
    const de = auHasard(auMilieu());
    const pos = { [de]: 'B' };
    const coul = (c) => (xy(c)[0] + xy(c)[1]) % 2;
    return { question: t('Touche une case que ce fou ne pourra <b>jamais</b> atteindre.', 'Tap a square this bishop can <b>never</b> reach.'), pos, de, piece: 'fou',
      bonnes: toutes().filter((c) => coul(c) !== coul(de)), montrerTout: true,
      bravo: t('Bravo ! Il ne pourra jamais aller sur ces cases.', 'Well done! It can never go to these squares.'),
      explication: t('Il peut y aller : regarde la couleur de la case.', 'It can get there: look at the colour of the square.') };
  }
  // l'enfant déplace le fou seul trois fois (n'importe où) : ses cases restent marquées, toutes de la même couleur
  function questionPromenade(de) {
    const fonce = (xy(de)[0] + xy(de)[1]) % 2 === 0;
    return { question: t('À toi ! Déplace ce fou <b>trois fois</b>, et regarde la couleur de ses cases.', 'Your turn! Move this bishop <b>three times</b>, and look at the colour of its squares.'),
      pos: { [de]: 'B' }, de, piece: 'fou', libre: 3, traces: [de], bonnes: [],
      bravo: fonce ? t('Tu vois ? Il reste toujours sur les cases <b>foncées</b>.', 'See? It always stays on the <b>dark</b> squares.')
        : t('Tu vois ? Il reste toujours sur les cases <b>claires</b>.', 'See? It always stays on the <b>light</b> squares.') };
  }
  // une symétrie de l'échiquier au hasard (le bord du roi : à gauche, à droite, en haut ou en bas)
  function symetrie() {
    const fx = Math.random() < 0.5, fy = Math.random() < 0.5, sw = Math.random() < 0.5;
    return (x, y) => { if (sw) [x, y] = [y, x]; return nomCase(fx ? 7 - x : x, fy ? 7 - y : y); };
  }
  const auHasardN = (n) => Math.floor(Math.random() * n);
  // le roi noir coincé contre un bord par une tour (sur la ligne d'à côté) ; l'autre tour, loin, doit venir sur ce bord
  // sans se mettre à côté du roi (il la prendrait) : alors toutes ses cases sont attaquées
  let coince = null; // la position obtenue, pour l'exercice suivant
  function questionRamener() {
    for (;;) {
      const ky = 1 + auHasardN(6), wy = auHasardN(8), ry = auHasardN(8), rx = 3 + auHasardN(5);
      if (Math.abs(wy - ky) < 2 || Math.abs(ry - ky) < 2 || ry === wy) continue;
      const S = symetrie();
      const roi = S(0, ky), de = S(rx, ry), bonne = S(0, ry);
      return { question: t('Quand il est coincé sur le bord, ramène la deuxième tour, en faisant attention à ce qu\'elle ne se fasse pas capturer.', 'Once it\'s stuck on the edge, bring the second rook over, taking care that it doesn\'t get captured.'),
        pos: { [roi]: 'k', [S(1, wy)]: 'R', [de]: 'R' }, de, piece: 'tour', bonnes: [bonne], aller: true, danger: portee('roi', roi, { [roi]: 'k' })[0],
        explication: t('Amène-la sur le bord où le roi est coincé, assez loin pour qu\'il ne puisse pas la prendre.', 'Bring it to the edge where the king is stuck, far enough away that it can\'t take it.'),
        bravo: t('Bravo ! Toutes ses cases sont attaquées : il est coincé.', 'Well done! All its squares are attacked: it\'s stuck.'),
        apres: (pos) => { coince = { pos, roi, tour: bonne, fuite: S(0, ky + (ry > ky ? -1 : 1)) }; } };
    }
  }
  // il bouge quand même (sur une case attaquée : il n'en a pas d'autre) ; l'enfant le prend
  function questionCapture() {
    if (!coince) {
      const q = questionRamener();
      const pos = { ...q.pos };
      delete pos[q.de];
      pos[q.bonnes[0]] = 'R';
      q.apres(pos);
    }
    const c = coince;
    return { question: t('Regarde, il ne peut plus s\'échapper ! Capture-le !', 'Look, it can\'t escape any more! Capture it!'),
      pos: c.pos, de: c.tour, piece: 'tour', bonnes: [c.fuite], prise: true, aller: true,
      avant: async () => { await attendre(500); marquer(portee('roi', c.roi, position)[0], 'l-danger'); await attendre(1100); await glisser(c.roi, c.fuite); },
      bravo: t('Bravo, tu as attrapé le roi !', 'Well done, you caught the king!') };
  }
  // trois pièces noires : une seule à portée (et pas défendue : la prendre est une bonne idée) ; elle la prend
  function questionPrise(piece) {
    for (;;) {
      const de = auHasard(auMilieu());
      const pos = { [de]: VOICI[piece] };
      const [v] = portee(piece, de, pos);
      const cible = auHasard(v);
      pos[cible] = auHasard(['n', 'p', 'q'].filter((p) => placeOk(cible, p)));
      const autres = toutes().filter((c) => !pos[c] && !v.includes(c));
      for (let i = 0; i < 2; i++) {
        const p = auHasard(['n', 'p', 'r']);
        pos[auHasard(autres.filter((c) => !pos[c] && placeOk(c, p)))] = p;
      }
      const p = portee(piece, de, pos)[1];
      if (p.length !== 1 || defendue(p[0], pos, de)) continue;
      return { question: t('Une seule de ces pièces noires peut être prise. Touche-la !', 'Only one of these black pieces can be captured. Tap it!'), pos, bonnes: p, prise: true, de, piece, aller: true };
    }
  }
  // le roi noir, deux tours blanches : une case sûre pour lui ; il y va
  function questionRoiNoir() {
    for (;;) {
      const k = auHasard(auMilieu());
      const pos = { [k]: 'k' };
      for (let i = 0; i < 2; i++) {
        const c = auHasard(toutes().filter((x) => !pos[x] && Math.max(Math.abs(xy(x)[0] - xy(k)[0]), Math.abs(xy(x)[1] - xy(k)[1])) > 2));
        pos[c] = 'R';
      }
      const att = attaquees(pos);
      if (att.has(k)) continue;
      const [v] = portee('roi', k, pos);
      const surs = v.filter((c) => !att.has(c));
      if (surs.length < 1 || surs.length > 4) continue;
      return { question: t('Le roi noir ne veut pas être pris. Touche une case où il peut aller sans danger.', 'The black king doesn\'t want to be caught. Tap a square it can go to safely.'),
        pos, de: k, piece: 'roi', bonnes: surs, aller: true, danger: v.filter((c) => att.has(c)), explication: t('Les tours attaquent toute leur colonne et toute leur rangée.', 'The rooks attack their whole file and rank.') };
    }
  }

  const parler = (html) => { if (window.Parole) window.Parole.dire(html); };

  // ---------- Déroulé ----------
  const L = LECONS[nomLecon] || TOUR;
  const total = L.pas.length;
  const estAction = (i) => !!(L.pas[i] && L.pas[i].action);
  // atteint : le pas le plus loin où l'on est allé (on peut revenir en arrière, puis y retourner) ;
  // reussis : les exercices déjà réussis (refaits, ils ne comptent plus d'erreurs, et « Suivant » reste permis)
  let numero = 0, atteint = 0, erreurs = 0, question = null, trouve = false, occupe = false;
  const reussis = new Set();
  $('titre').textContent = L.titre;
  document.title = `${L.titre} · Pom'chess`;
  $('pas').innerHTML = L.pas.map((p, i) => `<li class="${p.action ? 'q' : ''}"><button type="button" aria-label="${t(`Étape ${i + 1}`, `Step ${i + 1}`)}" title="${t(`Étape ${i + 1}`, `Step ${i + 1}`)}"></button></li>`).join('');

  function majPas() {
    $('pas').querySelectorAll('li').forEach((li, i) => {
      li.className = (estAction(i) ? 'q ' : '') + (i < numero ? 'fait' : i === numero ? 'actuel' : i <= atteint ? 'vu' : '');
      li.firstChild.disabled = i > atteint || i === numero;
    });
    $('btn-precedent').hidden = numero === 0;
  }
  function allerA(i) {
    if (i < 0 || i > atteint || i >= total) return;
    numero = i;
    etape();
  }
  const libelleSuivant = () => (numero === total - 1 ? t('Terminer', 'Finish') : estAction(numero + 1) ? t('À toi !', 'Your turn!') : t('Suivant', 'Next'));
  async function etape() {
    ++jeton;
    majPas();
    effacerMarques();
    $('retour').hidden = true;
    question = null;
    occupe = false;
    const e = L.pas[numero];
    $('btn-suivant').querySelector('span').textContent = libelleSuivant();
    if (!e.action) {
      $('texte').innerHTML = e.texte;
      parler(e.texte);
      $('btn-revoir').hidden = false;
      $('btn-suivant').disabled = false;
      try { await e.montrer(); } catch (err) { if (err !== ANNULEE) throw err; }
      return;
    }
    // un exercice (déjà réussi : on peut le refaire, ou passer)
    question = e.action();
    trouve = false;
    dessiner(question.pos);
    if (question.chemin) marquer(question.cible, 'l-ligne');
    if (question.traces) marquer(question.traces, 'l-ligne');
    $('texte').innerHTML = question.question;
    parler(question.question);
    $('btn-revoir').hidden = true;
    $('btn-suivant').disabled = !reussis.has(numero);
    // une petite animation avant de jouer (le roi bouge…)
    if (question.avant) {
      const j = jeton;
      occupe = true;
      try { await question.avant(); } catch (err) { if (err !== ANNULEE) throw err; return; }
      if (j !== jeton) return;
      occupe = false;
    }
    jouable();
  }
  function bravo() {
    trouve = true;
    reussis.add(numero);
    if (question.apres) question.apres({ ...position });
    jouable();
    Sons.juste();
    window.Pom && window.Pom.bonneReponse();
    $('retour').className = 'retour-lecon juste';
    $('retour').innerHTML = question.bravo || t('Bravo !', 'Well done!');
    $('retour').hidden = false;
    parler($('retour').innerHTML);
    $('btn-suivant').disabled = false;
    $('btn-suivant').focus({ preventScroll: true });
  }
  function rate(c, texte) {
    if (!reussis.has(numero)) erreurs++;
    Sons.refus();
    window.Pom && window.Pom.erreur();
    const el = cellule(c);
    el.classList.remove('l-faux'); void el.offsetWidth; el.classList.add('l-faux');
    $('retour').className = 'retour-lecon faux';
    $('retour').textContent = texte;
    $('retour').hidden = false;
    parler(texte);
  }
  const PAS_LA = () => t('Pas là ! Essaie encore.', 'Not there! Try again.');
  // la pièce qui joue : on peut la toucher (puis toucher sa case d'arrivée), ou la faire glisser
  const bouge = (q) => q && (q.aller || q.chemin || q.libre);
  const PIECE = { R: 'tour', B: 'fou', K: 'roi', Q: 'dame' };
  function jouable() {
    plateau.querySelectorAll('.case-e.jouable').forEach((x) => x.classList.remove('jouable'));
    if (bouge(question) && !trouve) { const el = cellule(question.de); if (el) el.classList.add('jouable'); }
  }
  async function repondre(c, instant = false) {
    if (!question || trouve || occupe) return;
    const q = question, j = jeton;
    // clic-clic : toucher la pièce la choisit (ou la repose)
    if (c === q.de) { if (bouge(q)) cellule(c).classList.toggle('depart'); return; }
    // une prise : une autre pièce blanche qui peut prendre devient celle qui joue
    if (q.prise && position[c] && PIECE[position[c]] && portee(PIECE[position[c]], c, position)[1].includes(q.bonnes[0])) {
      const avant = plateau.querySelector('.case-e.depart');
      if (avant) avant.classList.remove('depart');
      q.de = c;
      q.piece = PIECE[position[c]];
      jouable();
      cellule(c).classList.add('depart');
      return;
    }
    const choisie = plateau.querySelector('.case-e.depart');
    if (choisie) choisie.classList.remove('depart');
    // jusqu'en haut (ou trois coups n'importe où) : coup après coup, sur une case libre à sa portée
    if (q.chemin || q.libre) {
      if (!portee(q.piece, q.de, position)[0].includes(c)) {
        // la case est sur une de ses lignes, mais derrière une amie ?
        const vide = { [q.de]: position[q.de] };
        rate(c, portee(q.piece, q.de, vide)[0].includes(c) ? q.explication : PAS_LA());
        return;
      }
      $('retour').hidden = true;
      occupe = true;
      try { await glisser(q.de, c, instant); } catch (err) { if (err !== ANNULEE) throw err; return; }
      if (j !== jeton) return;
      occupe = false;
      q.de = c;
      if (q.libre) {
        q.traces.push(c);
        marquer(q.traces, 'l-ligne');
        jouable();
        if (--q.libre === 0) bravo();
        return;
      }
      marquer(q.cible, 'l-ligne');
      jouable();
      if (q.cible.includes(c)) { cellule(c).classList.add('l-juste'); bravo(); }
      return;
    }
    if (!q.bonnes.includes(c)) {
      rate(c, q.explication || (q.prise ? t('Pas celle-là : elle est hors de portée. Essaie encore !', 'Not that one: it\'s out of reach. Try again!') : PAS_LA()));
      return;
    }
    $('retour').hidden = true;
    if (q.montrerTout) { marquer(q.bonnes, 'l-point'); cellule(c).classList.add('l-juste'); }
    if (q.aller) {
      if (q.danger) marquer(q.danger, 'l-danger');
      occupe = true;
      try { await glisser(q.de, c, instant); } catch (err) { if (err !== ANNULEE) throw err; return; }
      if (j !== jeton) return;
      occupe = false;
      if (q.danger) marquer(q.danger, 'l-danger');
      cellule(c).classList.add('l-juste');
    }
    bravo();
  }
  function suivant() {
    if ($('btn-suivant').disabled) return;
    numero++;
    if (numero >= total) { finir(); return; }
    atteint = Math.max(atteint, numero);
    etape();
  }
  function finir() {
    jeton++;
    majPas();
    const etoiles = erreurs === 0 ? 3 : erreurs === 1 ? 2 : 1;
    const resume = erreurs === 0 ? t('Tous les exercices du premier coup !', 'Every exercise right the first time!')
      : t(`${erreurs} erreur${erreurs > 1 ? 's' : ''} pendant les exercices.`, `${erreurs} mistake${erreurs > 1 ? 's' : ''} during the exercises.`);
    if (A && A.epreuve) { A.terminer({ reussi: true, etoiles, resume }); return; }
    $('texte').innerHTML = `<b>${t('Bravo, leçon terminée !', 'Well done, lesson complete!')}</b> ${resume}`;
    $('btn-suivant').disabled = true;
  }

  // ---------- Branchements ----------
  plateau.addEventListener('click', (e) => { const c = e.target.closest('.case-e'); if (c) repondre(c.dataset.case); });
  // glisser-déposer la pièce qui joue (js/glisser.js) ; un simple toucher reste un clic
  window.Glisser({ plateau, prendre: (c) => bouge(question) && !trouve && !occupe && c === question.de, lacher: (de, vers) => repondre(vers, true) });
  $('btn-suivant').addEventListener('click', suivant);
  // revenir en arrière : le bouton « Précédent », ou un des tirets déjà vus
  $('btn-precedent').addEventListener('click', () => allerA(numero - 1));
  $('pas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) allerA([...$('pas').children].indexOf(b.parentNode)); });
  $('btn-revoir').addEventListener('click', () => { if (!estAction(numero)) etape(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.target.closest('button, a') && !$('btn-suivant').disabled) suivant(); });
  window.Commun.brancherReglages($('btn-reglages'), $('panneau-reglages'));
  window.Commun.brancherInterrupteur($('reg-son'), Sons.actif, (v) => { Sons.actif = v; });
  // la lecture à voix haute (js/parole.js) : par défaut ; le bouton haut-parleur relit le texte
  const P = window.Parole;
  window.Commun.brancherInterrupteur($('reg-lecture'), P.actif, (v) => { P.actif = v; if (v) P.dire($('texte').innerHTML); });
  $('reg-lecture').hidden = !P.dispo;
  $('btn-ecouter').hidden = !P.dispo;
  $('btn-ecouter').addEventListener('click', () => P.dire($('texte').innerHTML, { force: true }));
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== largeur && !estAction(numero)) { largeur = window.innerWidth; etape(); } });

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  etape();
  // pour les tests
  window.Lecon = { etat: () => ({ numero, atteint, total, erreurs, question }), suivant, allerA, questionPromenade, questionRamener, questionCapture, repondre, questionAller, questionLigne, questionChemin, questionJamais, questionPrise, questionRoiNoir, questionSaufPiece, defendue, LECONS };
})();
