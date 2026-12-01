/* Les leçons de l'aventure (aventure/lecon.html) : Pom' présente une pièce (la tour, le fou, le roi).
   Quelques étapes animées sur l'échiquier (la pièce arrive, des flèches montrent ses directions, elle glisse, les cases
   qu'elle peut atteindre s'allument), puis de petites questions : « Touche une case où la tour peut aller ».
   Une mauvaise réponse n'empêche pas d'avancer (on réessaie) ; les étoiles comptent les erreurs (0 : 3 étoiles,
   1 : 2 étoiles, plus : 1). La leçon s'ouvre depuis la carte (?aventure=tour-lecon…) ; ?lecon=tour l'ouvre seule. */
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
  const LETTRE = { tour: 'R', fou: 'B', roi: 'K' };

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
  // la pièce glisse de `a` à `b` (et prend ce qui s'y trouve)
  async function glisser(a, b) {
    const j = jeton;
    const piece = cellule(a).querySelector('.piece-e');
    const ra = cellule(a).getBoundingClientRect(), rb = cellule(b).getBoundingClientRect();
    if (piece && !reduit()) {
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
  // une étape : { texte, montrer() (une animation, qui peut être rejouée) } ; une question : { question, pos,
  // bonnes: [cases], explication } (on touche une case)
  const TOUR = {
    titre: t('La tour', 'The rook'),
    etapes: [
      { texte: t('Voici <b>la tour</b> ! Elle ressemble au donjon d\'un château fort.', 'This is <b>the rook</b>! It looks like the tower of a castle.'),
        async montrer() { dessiner({ d4: 'R' }); cellule('d4').classList.add('l-apparait'); } },
      { texte: t('La tour se déplace <b>tout droit</b> : vers le haut, vers le bas, à gauche ou à droite.', 'The rook moves <b>straight</b>: up, down, left or right.'),
        async montrer() { dessiner({ d4: 'R' }); for (const b of ['d8', 'h4', 'd1', 'a4']) await fleche('d4', b); } },
      { texte: t('Elle va <b>aussi loin qu\'elle veut</b>, en un seul coup ! Toutes ces cases sont à sa portée.', 'It goes <b>as far as it likes</b> in one move! All these squares are within reach.'),
        async montrer() { dessiner({ d4: 'R' }); await attendre(300); await glisser('d4', 'd8'); await attendre(250); await glisser('d8', 'h8'); await attendre(250); await glisser('h8', 'h4'); await attendre(250); await glisser('h4', 'd4'); await attendre(200); marquer(portee('tour', 'd4', position)[0], 'l-point'); } },
      { texte: t('Une <b>colonne</b> va de haut en bas, une <b>rangée</b> de gauche à droite. La tour glisse sur sa colonne et sur sa rangée.', 'A <b>file</b> goes from top to bottom, a <b>rank</b> from left to right. The rook slides along its file and its rank.'),
        async montrer() { dessiner({ d4: 'R' }); for (let y = 0; y < 8; y++) { marquer([nomCase(3, y)], 'l-ligne'); await attendre(70); } await attendre(500); for (let x = 0; x < 8; x++) { marquer([nomCase(x, 3)], 'l-ligne'); await attendre(70); } } },
      { texte: t('Elle ne saute <b>jamais</b> par-dessus une pièce : elle s\'arrête avant ses amies… mais elle peut <b>prendre</b> une pièce adverse, en se posant à sa place.', 'It <b>never</b> jumps over a piece: it stops before its friends… but it can <b>capture</b> an enemy piece by landing on its square.'),
        async montrer() { dessiner({ d4: 'R', d6: 'P', f4: 'n' }); await attendre(300); const [v, p] = portee('tour', 'd4', position); marquer(v, 'l-point'); marquer(p, 'l-prise'); await attendre(1200); await glisser('d4', 'f4'); } },
    ],
    questions: () => [
      questionPortee('tour', t('Touche une case où la tour peut aller.', 'Tap a square the rook can go to.'), 0),
      questionPortee('tour', t('Attention aux autres pièces ! Touche une case où la tour peut aller.', 'Watch out for the other pieces! Tap a square the rook can go to.'), 2),
      questionPrise('tour'),
    ],
  };
  const FOU = {
    titre: t('Le fou', 'The bishop'),
    etapes: [
      { texte: t('Voici <b>le fou</b> ! Il porte un chapeau pointu, avec une petite fente.', 'This is <b>the bishop</b>! It wears a pointed hat with a little slit.'),
        async montrer() { dessiner({ d4: 'B' }); cellule('d4').classList.add('l-apparait'); } },
      { texte: t('Le fou se déplace <b>en diagonale</b> : en biais, comme une glissade sur un toit.', 'The bishop moves <b>diagonally</b>: on a slant, like sliding down a roof.'),
        async montrer() { dessiner({ d4: 'B' }); for (const b of ['h8', 'g1', 'a1', 'a7']) await fleche('d4', b); } },
      { texte: t('Lui aussi va <b>aussi loin qu\'il veut</b>, en un seul coup.', 'It too goes <b>as far as it likes</b> in one move.'),
        async montrer() { dessiner({ d4: 'B' }); await attendre(300); await glisser('d4', 'g7'); await attendre(250); await glisser('g7', 'd4'); await attendre(200); marquer(portee('fou', 'd4', position)[0], 'l-point'); } },
      { texte: t('Regarde : toutes ses cases ont <b>la même couleur</b> ! Une <b>diagonale</b>, c\'est une ligne de cases en biais. Un fou né sur une case foncée reste toujours sur les cases foncées.', 'Look: all its squares are <b>the same colour</b>! A <b>diagonal</b> is a slanted line of squares. A bishop born on a dark square always stays on the dark squares.'),
        async montrer() { dessiner({ d4: 'B', e6: 'B' }); await attendre(300); marquer(portee('fou', 'd4', position)[0], 'l-point'); await attendre(900); marquer(portee('fou', 'e6', position)[0], 'l-ligne'); } },
      { texte: t('Comme la tour, il ne saute jamais par-dessus une pièce, et il <b>prend</b> une pièce adverse en se posant à sa place.', 'Like the rook, it never jumps over a piece, and it <b>captures</b> an enemy piece by landing on its square.'),
        async montrer() { dessiner({ d4: 'B', f6: 'P', b6: 'r' }); await attendre(300); const [v, p] = portee('fou', 'd4', position); marquer(v, 'l-point'); marquer(p, 'l-prise'); await attendre(1200); await glisser('d4', 'b6'); } },
    ],
    questions: () => [
      questionPortee('fou', t('Touche une case où le fou peut aller.', 'Tap a square the bishop can go to.'), 0),
      questionPortee('fou', t('Attention aux autres pièces ! Touche une case où le fou peut aller.', 'Watch out for the other pieces! Tap a square the bishop can go to.'), 2),
      questionPrise('fou'),
    ],
  };
  const ROI = {
    titre: t('Le roi', 'The king'),
    etapes: [
      { texte: t('Voici <b>le roi</b>, la pièce la plus importante du jeu ! Il porte une croix sur sa couronne.', 'This is <b>the king</b>, the most important piece in the game! It has a cross on its crown.'),
        async montrer() { dessiner({ e4: 'K' }); cellule('e4').classList.add('l-apparait'); } },
      { texte: t('Il avance d\'<b>une seule case</b> à la fois, dans toutes les directions.', 'It moves <b>one square</b> at a time, in every direction.'),
        async montrer() { dessiner({ e4: 'K' }); for (const b of ['e5', 'f5', 'f4', 'f3', 'e3', 'd3', 'd4', 'd5']) await fleche('e4', b, vert(), 220); await attendre(200); marquer(portee('roi', 'e4', position)[0], 'l-point'); } },
      { texte: t('Aux échecs, on gagne en <b>attrapant le roi</b> adverse. Dans « Capture le roi », c\'est toi le chasseur : avec tes pièces, attrape le roi noir !', 'In chess, you win by <b>catching the enemy king</b>. In “Capture the king”, you\'re the hunter: catch the black king with your pieces!'),
        async montrer() { dessiner({ e5: 'k', a1: 'R', h2: 'R' }); cellule('e5').classList.add('l-apparait'); await attendre(600); await glisser('a1', 'a4'); await attendre(300); await glisser('h2', 'h6'); } },
      { texte: t('Le roi noir ne va <b>jamais</b> sur une case attaquée par tes pièces : là, il serait pris. Les cases rouges lui sont interdites.', 'The black king <b>never</b> goes to a square attacked by your pieces: it would be caught there. The red squares are off limits.'),
        async montrer() { dessiner({ e5: 'k', a4: 'R', h6: 'R' }); await attendre(300); const att = attaquees(position); const [v] = portee('roi', 'e5', position); marquer(v.filter((c) => att.has(c)), 'l-danger'); await attendre(700); marquer(v.filter((c) => !att.has(c)), 'l-point'); } },
      { texte: t('Pour l\'attraper, <b>coince-le contre un bord</b> : plus il a peu de cases, plus il est facile à prendre !', 'To catch it, <b>trap it against an edge</b>: the fewer squares it has, the easier it is to take!'),
        async montrer() { dessiner({ a5: 'k', b1: 'R', h4: 'R' }); await attendre(300); const att = attaquees(position); const [v] = portee('roi', 'a5', position); marquer(v.filter((c) => att.has(c)), 'l-danger'); marquer(v.filter((c) => !att.has(c)), 'l-point'); } },
    ],
    questions: () => [
      questionPortee('roi', t('Touche une case où ce roi peut aller.', 'Tap a square this king can go to.'), 0),
      questionRoiNoir(),
    ],
  };
  const LECONS = { tour: TOUR, fou: FOU, roi: ROI };

  // ---------- Les questions ----------
  const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
  const toutes = () => { const l = []; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) l.push(nomCase(x, y)); return l; };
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
  // la pièce au hasard (pas collée au bord), et `n` pièces en travers (blanches ou noires) sur ses lignes
  function questionPortee(piece, texte, n) {
    for (;;) {
      const de = auHasard(toutes().filter((c) => { const [x, y] = xy(c); return x > 0 && x < 7 && y > 0 && y < 7; }));
      const pos = { [de]: LETTRE[piece] };
      const surLigne = portee(piece, de, pos)[0];
      for (let i = 0; i < n; i++) {
        const p = i % 2 ? 'n' : 'P';
        const c = auHasard(surLigne.filter((x) => !pos[x] && placeOk(x, p)));
        if (c) pos[c] = p;
      }
      const [v, p] = portee(piece, de, pos);
      if (v.length < 3) continue;
      return { question: texte, pos, bonnes: v.concat(p),
        explication: n ? t('Elle s\'arrête avant ses amies, et peut prendre une pièce adverse.', 'It stops before its friends, and can capture an enemy piece.') : null,
        piece, de };
    }
  }
  // trois pièces noires : une seule à portée
  function questionPrise(piece) {
    for (;;) {
      const de = auHasard(toutes().filter((c) => { const [x, y] = xy(c); return x > 0 && x < 7 && y > 0 && y < 7; }));
      const pos = { [de]: LETTRE[piece] };
      const [v] = portee(piece, de, pos);
      const cible = auHasard(v);
      pos[cible] = auHasard(['n', 'p', 'q'].filter((p) => placeOk(cible, p)));
      const autres = toutes().filter((c) => !pos[c] && !v.includes(c));
      for (let i = 0; i < 2; i++) {
        const p = auHasard(['n', 'p', 'r']);
        pos[auHasard(autres.filter((c) => !pos[c] && placeOk(c, p)))] = p;
      }
      const p = portee(piece, de, pos)[1];
      // une seule pièce à portée, et elle n'est pas défendue (sinon, la prendre ne serait pas une bonne idée)
      if (p.length !== 1 || defendue(p[0], pos, de)) continue;
      return { question: t('Une seule de ces pièces noires peut être prise. Touche-la !', 'Only one of these black pieces can be captured. Tap it!'), pos, bonnes: p, prise: true, piece, de };
    }
  }
  // le roi noir, deux tours blanches : une case sûre pour lui
  function questionRoiNoir() {
    for (;;) {
      const k = auHasard(toutes().filter((c) => { const [x, y] = xy(c); return x > 0 && x < 7 && y > 0 && y < 7; }));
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
        pos, bonnes: surs, danger: v.filter((c) => att.has(c)), explication: t('Les tours attaquent toute leur colonne et toute leur rangée.', 'The rooks attack their whole file and rank.') };
    }
  }

  const parler = (html) => { if (window.Parole) window.Parole.dire(html); };

  // ---------- Déroulé ----------
  const L = LECONS[nomLecon] || TOUR;
  const QUESTIONS = L.questions();
  const total = L.etapes.length + QUESTIONS.length;
  let numero = 0, erreurs = 0, question = null, trouve = false;
  $('titre').textContent = L.titre;
  document.title = `${L.titre} · Pom'chess`;
  $('pas').innerHTML = Array.from({ length: total }, (_, i) => `<li class="${i >= L.etapes.length ? 'q' : ''}"></li>`).join('');

  function majPas() {
    $('pas').querySelectorAll('li').forEach((li, i) => { li.className = (i >= L.etapes.length ? 'q ' : '') + (i < numero ? 'fait' : i === numero ? 'actuel' : ''); });
  }
  async function etape() {
    const j = ++jeton;
    majPas();
    effacerMarques();
    $('retour').hidden = true;
    question = null;
    if (numero < L.etapes.length) {
      const e = L.etapes[numero];
      $('texte').innerHTML = e.texte;
      parler(e.texte);
      $('btn-revoir').hidden = false;
      $('btn-suivant').disabled = false;
      $('btn-suivant').querySelector('span').textContent = numero === L.etapes.length - 1 ? t('À toi !', 'Your turn!') : t('Suivant', 'Next');
      try { await e.montrer(); } catch (err) { if (err !== ANNULEE) throw err; }
      return;
    }
    // une question
    question = QUESTIONS[numero - L.etapes.length];
    trouve = false;
    dessiner(question.pos);
    $('texte').innerHTML = `<b>${t('Question', 'Question')} ${numero - L.etapes.length + 1}/${QUESTIONS.length}</b> · ${question.question}`;
    parler(question.question);
    $('btn-revoir').hidden = true;
    $('btn-suivant').disabled = true;
    $('btn-suivant').querySelector('span').textContent = numero === total - 1 ? t('Terminer', 'Finish') : t('Suivant', 'Next');
  }
  function repondre(c) {
    if (!question || trouve) return;
    const el = cellule(c);
    if (question.bonnes.includes(c)) {
      trouve = true;
      Sons.juste();
      window.Pom && window.Pom.bonneReponse();
      // toutes les bonnes cases s'allument
      marquer(question.bonnes, question.prise ? 'l-prise' : 'l-point');
      el.classList.add('l-juste');
      if (question.danger) marquer(question.danger, 'l-danger');
      $('retour').className = 'retour-lecon juste';
      $('retour').innerHTML = question.prise || question.bonnes.length === 1 ? t('Bravo !', 'Well done!')
        : t(`Bravo ! Il y avait ${question.bonnes.length} cases possibles : les voici.`, `Well done! There were ${question.bonnes.length} possible squares: here they are.`);
      $('retour').hidden = false;
      // à voix haute, sans le nombre (une phrase enregistrée une fois pour toutes : outils/voix/)
      parler(question.prise || question.bonnes.length === 1 ? $('retour').innerHTML : t('Bravo ! Voici toutes les cases possibles.', 'Well done! Here are all the possible squares.'));
      $('btn-suivant').disabled = false;
      $('btn-suivant').focus({ preventScroll: true });
      return;
    }
    erreurs++;
    Sons.refus();
    window.Pom && window.Pom.erreur();
    el.classList.remove('l-faux'); void el.offsetWidth; el.classList.add('l-faux');
    $('retour').className = 'retour-lecon faux';
    $('retour').textContent = question.explication || (question.prise ? t('Pas celle-là : elle est hors de portée. Essaie encore !', 'Not that one: it\'s out of reach. Try again!') : t('Pas là ! Essaie encore.', 'Not there! Try again.'));
    $('retour').hidden = false;
    parler($('retour').textContent);
  }
  function suivant() {
    if ($('btn-suivant').disabled) return;
    numero++;
    if (numero >= total) { finir(); return; }
    etape();
  }
  function finir() {
    jeton++;
    majPas();
    const etoiles = erreurs === 0 ? 3 : erreurs === 1 ? 2 : 1;
    const resume = erreurs === 0 ? t('Toutes les questions du premier coup !', 'Every question right the first time!')
      : t(`${erreurs} erreur${erreurs > 1 ? 's' : ''} pendant les questions.`, `${erreurs} mistake${erreurs > 1 ? 's' : ''} during the questions.`);
    if (A && A.epreuve) { A.terminer({ reussi: true, etoiles, resume }); return; }
    $('texte').innerHTML = `<b>${t('Bravo, leçon terminée !', 'Well done, lesson complete!')}</b> ${resume}`;
    $('btn-suivant').disabled = true;
  }

  // ---------- Branchements ----------
  plateau.addEventListener('click', (e) => { const c = e.target.closest('.case-e'); if (c) repondre(c.dataset.case); });
  $('btn-suivant').addEventListener('click', suivant);
  $('btn-revoir').addEventListener('click', () => { if (numero < L.etapes.length) etape(); });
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
  window.addEventListener('resize', () => { if (window.innerWidth !== largeur && numero < L.etapes.length) { largeur = window.innerWidth; etape(); } });

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  etape();
  // pour les tests
  window.Lecon = { etat: () => ({ numero, total, erreurs, question }), suivant, repondre, questionPortee, questionPrise, defendue };
})();
