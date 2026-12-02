/* Crok'Pom'
   Une seule pièce (cavalier, fou, tour, dame ou roi ; au hasard par défaut) part d'une case au hasard. Des pommes
   (la tête de Pom', sans son chapeau) sont posées sur l'échiquier : la pièce croque une pomme quand elle s'arrête
   dessus (elle peut passer par-dessus sans la manger). But : croquer toutes les pommes en le moins de coups possible.
   Les pommes sont posées en suivant un chemin de la pièce : un coup par pomme suffit toujours, le moins possible
   est donc le nombre de pommes. Niveaux : 3, 5 ou 7 pommes. Aux niveaux moyen et difficile, la pièce a le choix entre
   plusieurs pommes au premier ou au deuxième coup (au premier et au deuxième en difficile), et un seul de ces choix
   permet de toutes les croquer sans coup de trop (vérifié en essayant tous les ordres possibles).
   Mode libre, défi (10 parties, réussies quand toutes les pommes sont croquées en un coup chacune) et défi chrono
   (30, 45 ou 60 secondes par partie selon le niveau).
   La pièce se déplace en touchant une case ou en la faisant glisser (js/glisser.js). */
(function () {
  const { EN, t, Prefs, brancherReglages, brancherInterrupteur } = window.Commun;
  const { lancerPluie, allumerEtoiles, compterJusqua, formaterDuree, ICONES } = window.UI;
  const Sons = window.Sons;
  // les fichiers du jeu sont à côté de ce script (la page anglaise est dans en/jeux/crok/, sans copie des fichiers)
  const ICI = (document.currentScript && document.currentScript.src) || location.href;
  const fichier = (nom) => new URL(nom, ICI).href;
  const POMME = fichier('pomme.png');
  // six vraies bouchées de pomme (Koops, Freesound, CC BY 4.0 : voir sons/LISEZMOI.md)
  Sons.annoncer('croque', [1, 2, 3, 4, 5, 6].map((n) => fichier(`sons/croque-${n}.mp3`)));
  const $ = (id) => document.getElementById(id);
  const plateau = $('echiquier');
  // une épreuve de l'aventure (js/aventure.js) : un défi sans chrono, avec ses pièces et son niveau
  const AV = window.Aventure && window.Aventure.epreuve;
  const NB_DEFIS = AV ? AV.nb : 10;
  const DUREES = { facile: 30, moyen: 45, difficile: 60 }; // secondes par énigme, au défi chrono

  // ---------- Échiquier et déplacements (une case = un nombre de 0 à 63 : rangée × 8 + colonne) ----------
  const COL = 'abcdefgh';
  const nom = (c) => COL[c & 7] + ((c >> 3) + 1);
  const numero = (n) => (+n[1] - 1) * 8 + COL.indexOf(n[0]);
  const dedans = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const DIRECTIONS = { tour: [[1, 0], [-1, 0], [0, 1], [0, -1]], fou: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
  DIRECTIONS.dame = DIRECTIONS.roi = [...DIRECTIONS.tour, ...DIRECTIONS.fou];
  const SAUTS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const PIECES = ['cavalier', 'fou', 'tour', 'dame', 'roi'];
  const NOMS = { cavalier: ['le cavalier', 'the knight'], fou: ['le fou', 'the bishop'], tour: ['la tour', 'the rook'], dame: ['la dame', 'the queen'], roi: ['le roi', 'the king'] };
  // l'échiquier est vide : les pommes ne bloquent pas (on passe par-dessus sans les manger)
  function calculerCoups(piece, c) {
    const f = c & 7, r = c >> 3, res = [];
    if (piece === 'cavalier') {
      for (const [a, b] of SAUTS) if (dedans(f + a, r + b)) res.push((r + b) * 8 + f + a);
      return res;
    }
    for (const [a, b] of DIRECTIONS[piece]) {
      let g = f + a, s = r + b;
      while (dedans(g, s)) { res.push(s * 8 + g); if (piece === 'roi') break; g += a; s += b; }
    }
    return res;
  }
  const COUPS = Object.fromEntries(PIECES.map(p => [p, Array.from({ length: 64 }, (_, c) => calculerCoups(p, c))]));

  // ---------- Énigmes ----------
  const NIVEAUX = { facile: 3, moyen: 5, difficile: 7 };
  const auHasard = (t) => t[Math.floor(Math.random() * t.length)];
  // nombre de façons de croquer les pommes `reste` depuis `pos` avec un coup par pomme
  function compter(piece, pos, reste, memo = new Map()) {
    if (!reste.length) return 1;
    const cle = pos + ':' + reste.join(',');
    if (memo.has(cle)) return memo.get(cle);
    const atteint = COUPS[piece][pos];
    let n = 0;
    for (const a of reste) if (atteint.includes(a)) n += compter(piece, a, reste.filter(x => x !== a), memo);
    memo.set(cle, n);
    return n;
  }
  // les pommes qu'on peut croquer tout de suite, et celles qui permettent ensuite de croquer toutes les autres
  function choix(piece, pos, reste) {
    const atteint = COUPS[piece][pos];
    const possibles = reste.filter(a => atteint.includes(a));
    return { possibles, bons: possibles.filter(a => compter(piece, a, reste.filter(x => x !== a)) > 0) };
  }
  // un piège : plusieurs pommes à portée, une seule est le bon choix
  const piege = (c) => c.possibles.length >= 2 && c.bons.length === 1;
  function generer(piece, niveau) {
    const nb = NIVEAUX[niveau];
    let secours = null;
    for (let essai = 0; essai < 20000; essai++) {
      // un chemin de la pièce au hasard : chaque arrivée reçoit une pomme
      const depart = Math.floor(Math.random() * 64);
      const prises = new Set([depart]);
      const pommes = [];
      let pos = depart;
      for (let i = 0; i < nb; i++) {
        const libres = COUPS[piece][pos].filter(c => !prises.has(c));
        if (!libres.length) break;
        pos = auHasard(libres);
        prises.add(pos);
        pommes.push(pos);
      }
      if (pommes.length < nb) continue;
      const E = { piece, depart, pommes, optimal: nb };
      if (niveau === 'facile') return E;
      if (!secours) secours = E;
      const c1 = choix(piece, depart, pommes);
      const p1 = piege(c1);
      let p2 = false;
      if (c1.bons.length === 1) p2 = piege(choix(piece, c1.bons[0], pommes.filter(x => x !== c1.bons[0])));
      if (niveau === 'moyen' ? p1 || p2 : p1 && p2) return E;
    }
    return secours; // (jamais vu en pratique : quelques centaines d'essais suffisent)
  }

  // le plus court chemin depuis `pos` pour croquer les pommes `reste` (parcours en largeur sur la case et les
  // pommes qui restent ; la pièce peut passer par des cases sans pomme)
  function solution(piece, pos, reste) {
    if (!reste.length) return [];
    const indice = new Map(reste.map((a, i) => [a, i]));
    const plein = (1 << reste.length) - 1;
    const cle = (p, m) => p * 256 + m;
    const avant = new Map([[cle(pos, plein), null]]);
    let file = [[pos, plein]];
    while (file.length) {
      const suivante = [];
      for (const [p, m] of file) {
        for (const c of COUPS[piece][p]) {
          const i = indice.get(c);
          const m2 = i !== undefined && m & (1 << i) ? m & ~(1 << i) : m;
          const k = cle(c, m2);
          if (avant.has(k)) continue;
          avant.set(k, cle(p, m));
          if (m2 === 0) {
            const res = [];
            for (let x = k; x !== null && x !== cle(pos, plein); x = avant.get(x)) res.unshift(Math.floor(x / 256));
            return res;
          }
          suivante.push([c, m2]);
        }
      }
      file = suivante;
    }
    return null;
  }

  // ---------- État ----------
  const lireTexte = (cle, defaut) => { try { return localStorage.getItem(cle) || defaut; } catch (e) { return defaut; } };
  const ecrireTexte = (cle, v) => { try { localStorage.setItem(cle, v); } catch (e) { /* stockage indisponible */ } };
  const reglages = {
    piece: 'hasard', // au hasard à chaque visite
    niveau: lireTexte('echecs.crok.niveau', 'moyen'),
    possibles: Prefs.lire('echecs.crok.possibles', false),
    coordonnees: Prefs.lire('echecs.crok.coordonnees', true),
  };
  if (!NIVEAUX[reglages.niveau]) reglages.niveau = 'moyen';
  const jeu = { mode: 'libre', enigme: null, parcours: [], fini: false, aide: false, voir: false, anim: false, solution: null, partie: 0, rejoue: null, coupe: null };
  const defi = { chrono: false, numero: 0, resultats: [], debut: 0, fin: 0, duree: 45, raf: 0, dernierTic: 0, niveau: 'moyen' };
  const ici = () => jeu.parcours[jeu.parcours.length - 1];
  // les pommes qui restent : on rejoue le parcours (une pomme est croquée quand la pièce s'arrête dessus)
  const restantes = (parcours = jeu.parcours) => jeu.enigme.pommes.filter(a => !parcours.slice(1).includes(a));

  // ---------- Affichage ----------
  const cellule = (c) => plateau.querySelector(`[data-case="${nom(c)}"]`);
  const annotations = Echiquier.annotations(plateau);
  function dessiner() {
    Echiquier.dessiner(plateau, '8/8/8/8/8/8/8/8');
    annotations.effacer();
    for (const a of restantes()) poserPomme(a);
    poserPiece(ici());
    majMarques();
  }
  function poserPomme(a) {
    const el = cellule(a);
    el.insertAdjacentHTML('beforeend', `<img class="pomme" src="${POMME}" alt="" draggable="false">`);
    el.classList.add('avec-pomme');
    el.setAttribute('aria-label', `${nom(a)}${t(' : une pomme', ': an apple')}`);
  }
  function poserPiece(c) {
    const ancienne = plateau.querySelector('.piece-crok');
    if (ancienne) ancienne.remove();
    cellule(c).insertAdjacentHTML('beforeend',
      `<svg class="piece-e piece-crok" viewBox="0 0 100 100" aria-hidden="true"><use href="#piece-${jeu.enigme.piece}-noir"/></svg>`);
  }
  // numéros du chemin parcouru, cases possibles, solution, compteurs
  function majMarques() {
    plateau.querySelectorAll('.etape').forEach(e => e.remove());
    Echiquier.effacer(plateau, 'possible', 'chemin');
    // (pendant le rejeu de la solution, les coups rejoués n'ont pas de numéro : ceux de la solution s'effacent)
    jeu.parcours.slice(1, jeu.coupe ?? undefined).forEach((c, i) => {
      cellule(c).insertAdjacentHTML('beforeend', `<span class="etape" aria-hidden="true">${i + 1}</span>`);
      cellule(c).classList.add('chemin');
    });
    if (jeu.solution) {
      jeu.solution.slice(jeu.parcours.length).forEach((c, i) => {
        cellule(c).insertAdjacentHTML('beforeend', `<span class="etape solution" aria-hidden="true">${jeu.parcours.length + i}</span>`);
      });
    }
    if (!jeu.fini && (reglages.possibles || jeu.voir)) Echiquier.marquer(plateau, COUPS[jeu.enigme.piece][ici()].map(nom), 'possible');
    const joues = jeu.parcours.length - 1;
    $('nb-coups').textContent = joues;
    $('nb-coups').parentElement.classList.toggle('depasse', joues > jeu.enigme.optimal);
    $('nb-pommes').textContent = restantes().length;
    const rejeu = jeu.rejoue != null;
    $('btn-annuler').disabled = joues < 1 || jeu.fini || rejeu;
    $('btn-annuler-defi').disabled = joues < 1 || jeu.fini || rejeu;
    $('btn-recommencer').disabled = joues < 1 && !jeu.solution;
    $('btn-solution').disabled = jeu.fini || rejeu;
    $('btn-passer').disabled = jeu.fini || rejeu;
  }

  // ---------- Partie ----------
  function nouveau() {
    const piece = AV ? auHasard(AV.pieces) : reglages.piece === 'hasard' || jeu.mode === 'defi' ? auHasard(PIECES) : reglages.piece;
    // (dans l'aventure, certaines épreuves passent au niveau difficile après quelques parties réussies)
    const monte = AV && AV.difficileApres && defi.resultats.filter((r) => r.ok).length >= AV.difficileApres;
    jeu.enigme = generer(piece, monte ? 'difficile' : jeu.mode === 'defi' ? defi.niveau : reglages.niveau);
    demarrer();
  }
  function demarrer() {
    jeu.partie++;
    jeu.parcours = [jeu.enigme.depart];
    jeu.fini = false;
    jeu.aide = false;
    jeu.voir = false;
    jeu.anim = false;
    jeu.solution = null;
    jeu.rejoue = jeu.coupe = null;
    $('btn-suivant').hidden = false;
    $('resultats').hidden = true;
    $('pluie').innerHTML = '';
    $('retour').hidden = true;
    $('nb-optimal').textContent = jeu.enigme.optimal;
    dessiner();
  }
  const permis = (c) => COUPS[jeu.enigme.piece][ici()].includes(c);
  function toucher(c) {
    if (jeu.fini || jeu.anim) return;
    if (c === ici()) { // la pièce : on montre (ou cache) où elle peut aller
      jeu.voir = !jeu.voir;
      majMarques();
      return;
    }
    if (!permis(c)) { refuser(c); return; }
    if (jeu.rejoue != null && c !== attendu()) { pasCeluiLa(c); return; }
    jouer(c, true);
  }
  function refuser(c) {
    Sons.refus();
    const el = cellule(c);
    if (el) { el.classList.remove('refus'); void el.offsetWidth; el.classList.add('refus'); }
    jeu.voir = true; // on montre les cases possibles
    majMarques();
  }
  function jouer(c, animer) {
    const de = ici();
    const fin = () => {
      jeu.anim = false;
      const croquee = restantes().includes(c);
      jeu.parcours.push(c);
      annotations.effacer(); // les dessins au clic droit s'effacent quand la pièce bouge
      if (jeu.solution && jeu.solution[jeu.parcours.length - 1] !== c) jeu.solution = null; // on a quitté la solution
      poserPiece(c);
      if (croquee) croquer(c); else Sons.pose(3);
      majMarques();
      if (!restantes().length) fini();
    };
    jeu.voir = false;
    Echiquier.effacer(plateau, 'possible');
    if (!animer) { fin(); return; }
    jeu.anim = true;
    glisser(de, c, fin);
  }
  // la pomme est croquée : une bouchée, puis elle disparaît
  function croquer(c) {
    Sons.croque();
    const el = cellule(c);
    const img = el.querySelector('.pomme');
    el.classList.remove('avec-pomme');
    el.removeAttribute('aria-label');
    if (!img) return;
    img.classList.add('croquee');
    setTimeout(() => img.remove(), 600);
  }
  // la pièce glisse jusqu'à sa nouvelle case
  function glisser(de, a, fin) {
    const piece = plateau.querySelector('.piece-crok');
    const r1 = cellule(de).getBoundingClientRect();
    const r2 = cellule(a).getBoundingClientRect();
    const dx = r2.left - r1.left, dy = r2.top - r1.top;
    if (!piece || !piece.animate) { fin(); return; }
    const cases = Math.max(Math.abs(dx), Math.abs(dy)) / r1.width;
    cellule(de).style.zIndex = 3;
    const p = jeu.partie;
    const anim = piece.animate([
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${dx / 2}px, ${dy / 2}px) scale(1.12)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)` },
    ], { duration: Math.min(650, 260 + cases * 70), easing: 'ease-in-out', fill: 'forwards' });
    anim.onfinish = () => {
      const el = cellule(de);
      if (el) el.style.zIndex = '';
      if (p === jeu.partie) fin();
    };
  }

  // ---------- Fin ----------
  const etoilesPour = (n, opt) => (n === opt ? 3 : n <= opt + 2 ? 2 : 1);
  function fini() {
    if (jeu.rejoue != null) { setTimeout(finRejeu, 350); return; }
    jeu.fini = true;
    majMarques();
    const n = jeu.parcours.length - 1;
    const opt = jeu.enigme.optimal;
    if (jeu.mode === 'defi') { setTimeout(() => finEnigmeDefi(n, false), 350); return; }
    let etoiles = etoilesPour(n, opt);
    if (jeu.aide) etoiles = Math.min(etoiles, 1);
    const p = jeu.partie;
    const [le, the] = NOMS[jeu.enigme.piece];
    setTimeout(() => {
      if (p !== jeu.partie) return;
      $('res-titre').textContent = n === opt && !jeu.aide ? t('Parfait !', 'Perfect!') : t('Bravo !', 'Well done!');
      $('res-detail').innerHTML = EN
        ? `${the[0].toUpperCase() + the.slice(1)} ate all ${opt} apples in <b>${n} move${n > 1 ? 's' : ''}</b>.<br>` +
          (n === opt ? 'One move per apple: you can\'t do better!' : `It can be done in <b>${opt} moves</b>, one per apple.`) +
          (jeu.aide ? '<br><small>With help from the solution.</small>' : '')
        : `${le[0].toUpperCase() + le.slice(1)} a croqué les ${opt} pommes en <b>${n} coup${n > 1 ? 's' : ''}</b>.<br>` +
          (n === opt ? 'Un coup par pomme : impossible de faire mieux !' : `On peut le faire en <b>${opt} coups</b>, un par pomme.`) +
          (jeu.aide ? '<br><small>Avec l\'aide de la solution.</small>' : '');
      allumerEtoiles($('etoiles'), etoiles);
      $('resultats').hidden = false;
      $('btn-res-nouveau').focus({ preventScroll: true });
      lancerPluie($('pluie'), etoiles === 3 ? 70 : 35);
      if (etoiles === 3) Sons.victoire(); else Sons.bravo();
      window.Pom?.etoiles(etoiles);
    }, 650);
  }

  // (dans l'aventure, on peut aussi reprendre un coup pendant le défi)
  function annuler() {
    if ((jeu.mode !== 'libre' && !AV) || jeu.parcours.length < 2 || jeu.fini || jeu.anim || jeu.rejoue != null) return;
    jeu.parcours.pop();
    dessiner(); // (la pomme croquée au dernier coup revient)
    Sons.retire();
  }
  function montrerSolution() {
    if (jeu.mode !== 'libre' || jeu.fini || jeu.anim) return;
    jeu.solution = [...jeu.parcours, ...solution(jeu.enigme.piece, ici(), restantes())];
    jeu.aide = true;
    majMarques();
  }

  // ---------- Défis ----------
  const ICONE_JUSTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ICONE_FAUX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  function construirePoints() {
    $('points').innerHTML = Array.from({ length: NB_DEFIS }, (_, i) => `<li aria-label="${t('Partie', 'Round')} ${i + 1}"></li>`).join('');
  }
  function majPoints() {
    $('points').querySelectorAll('li').forEach((li, i) => {
      const r = defi.resultats[i];
      li.className = r ? (r.ok ? 'ok' : 'rate') : (i === defi.numero ? 'actuel' : '');
    });
  }
  function lancerDefi(chrono) {
    fermerChoix();
    preparer('defi');
    defi.chrono = chrono;
    defi.niveau = AV ? AV.niveau : reglages.niveau;
    defi.duree = DUREES[defi.niveau];
    document.body.dataset.chrono = chrono ? 'oui' : 'non';
    defi.numero = 0;
    defi.resultats = [];
    $('minuteur-barre').style.transform = 'scaleX(1)';
    construirePoints();
    lancerEnigmeDefi();
  }
  function lancerEnigmeDefi() {
    $('titre').textContent = t(`Partie ${defi.numero + 1} sur ${NB_DEFIS}`, `Round ${defi.numero + 1} of ${NB_DEFIS}`);
    nouveau();
    majPoints();
    defi.debut = performance.now();
    if (defi.chrono) demarrerChrono();
  }
  // n : coups joués (null si passé ou temps écoulé). Réussi = toutes les pommes, un coup par pomme.
  function finEnigmeDefi(n, tempsEcoule) {
    if (jeu.mode !== 'defi' || jeu.rejoue != null) return;
    arreterChrono();
    jeu.fini = true;
    jeu.anim = false;
    const opt = jeu.enigme.optimal;
    const ok = n === opt;
    defi.resultats.push({ ok, n, opt, temps: (performance.now() - defi.debut) / 1000 });
    majPoints();
    if (ok) Sons.juste(); else Sons.echec();
    if (ok) window.Pom?.bonneReponse(); else if (n === null) window.Pom?.erreur();
    $('verdict').innerHTML = (ok ? ICONE_JUSTE : ICONE_FAUX) +
      `<span>${tempsEcoule ? t('Temps écoulé !', 'Time\'s up!') : n === null ? t('Passé', 'Skipped') : ok ? t('Parfait !', 'Perfect!') : t('Tout croqué !', 'All munched!')}</span>`;
    $('retour-detail').innerHTML = EN
      ? (n === null ? `It could be done in <b>${opt} moves</b>, one per apple: follow the numbers.`
        : ok ? `${opt} moves, one per apple: you can't do better.` : `${n} moves, but it could be done in <b>${opt}</b>, one per apple: follow the numbers.`)
      : n === null ? `On pouvait le faire en <b>${opt} coups</b>, un par pomme : suis les numéros.`
        : ok ? `${opt} coups, un par pomme : impossible de faire mieux.` : `${n} coups, mais on pouvait le faire en <b>${opt}</b>, un par pomme : suis les numéros.`;
    $('retour').className = `retour ${ok ? 'juste' : 'faux'}`;
    $('retour').hidden = false;
    // pas fini : on montre le chemin le plus court depuis là où en est la pièce
    if (n === null && restantes().length) jeu.solution = [...jeu.parcours, ...solution(jeu.enigme.piece, ici(), restantes())];
    // tout croqué, mais en trop de coups : on remet les pommes et on montre le plus court, depuis le départ
    if (n !== null && !ok) {
      jeu.parcours = [jeu.enigme.depart];
      dessiner();
      jeu.solution = [jeu.enigme.depart, ...solution(jeu.enigme.piece, jeu.enigme.depart, jeu.enigme.pommes)];
    }
    majMarques();
    $('btn-suivant').firstChild.textContent = defi.numero === NB_DEFIS - 1 ? t('Voir le résultat ', 'See the result ') : t('Suivant ', 'Next ');
    $('btn-suivant').focus({ preventScroll: true });
    // dans l'aventure, l'enfant rejoue la solution
    if (!ok) lancerRejeu();
  }
  // ---------- Dans l'aventure : on rejoue la solution ----------
  // Après une partie ratée (ou passée), l'enfant rejoue les coups de la solution en suivant les numéros, qui
  // s'effacent un à un ; puis Pom' l'encourage, et « Suivant » apparaît. jeu.rejoue : l'endroit du parcours où
  // le rejeu commence (null : pas de rejeu) ; jeu.coupe : pareil, mais gardé après le rejeu (les numéros
  // des coups rejoués restent effacés).
  const attendu = () => jeu.solution && jeu.solution[jeu.parcours.length];
  function lancerRejeu() {
    if (!AV || !jeu.solution) return;
    jeu.rejoue = jeu.coupe = jeu.parcours.length;
    jeu.fini = false;
    $('btn-suivant').hidden = true;
    majMarques();
  }
  // la case touchée n'est pas la suivante de la solution : le bon numéro bat
  function pasCeluiLa(c) {
    refuser(c);
    const a = attendu();
    const el = a != null && cellule(a) && cellule(a).querySelector('.etape.solution');
    if (el) { el.classList.remove('attendue'); void el.offsetWidth; el.classList.add('attendue'); }
  }
  function finRejeu() {
    jeu.fini = true;
    jeu.rejoue = null;
    majMarques();
    Sons.juste();
    window.Pom?.bonneReponse();
    const bravo = t('Super, tu as compris !', 'Great, you\'ve got it!');
    $('verdict').innerHTML = ICONE_JUSTE + `<span>${bravo}</span>`;
    $('retour-detail').innerHTML = '';
    $('retour').className = 'retour juste';
    $('btn-suivant').hidden = false;
    $('btn-suivant').focus({ preventScroll: true });
    window.Parole?.dire(bravo);
  }
  function suivant() {
    if (jeu.mode !== 'defi' || !jeu.fini || $('retour').hidden) return;
    defi.numero++;
    if (defi.numero >= NB_DEFIS) { montrerResultats(); return; }
    lancerEnigmeDefi();
  }
  function demarrerChrono() {
    arreterChrono();
    const barre = $('minuteur-barre');
    defi.fin = performance.now() + defi.duree * 1000;
    defi.dernierTic = 0;
    const p = jeu.partie;
    const boucle = (ms) => {
      if (p !== jeu.partie || jeu.fini) return;
      const reste = Math.max(0, defi.fin - ms) / 1000;
      barre.style.transform = `scaleX(${(reste / defi.duree).toFixed(4)})`;
      document.body.classList.toggle('presse', reste <= 5);
      const sec = Math.ceil(reste);
      if (reste <= 5 && sec > 0 && sec !== defi.dernierTic) { defi.dernierTic = sec; Sons.tic(); }
      if (reste <= 0) { jeu.partie++; finEnigmeDefi(null, true); return; } // (une pièce en route s'arrête là)
      defi.raf = requestAnimationFrame(boucle);
    };
    defi.raf = requestAnimationFrame(boucle);
  }
  function arreterChrono() {
    cancelAnimationFrame(defi.raf);
    document.body.classList.remove('presse');
  }
  function montrerResultats() {
    arreterChrono();
    const score = defi.resultats.filter(r => r.ok).length;
    if (AV) {
      window.Aventure.terminer({ reussi: score >= AV.reussite, etoiles: score - AV.reussite + 1,
        resume: t(`<b>${score}</b> partie${score > 1 ? 's' : ''} réussie${score > 1 ? 's' : ''} sur ${NB_DEFIS}.`, `<b>${score}</b> round${score > 1 ? 's' : ''} won out of ${NB_DEFIS}.`) });
      return;
    }
    const etoiles = score === NB_DEFIS ? 3 : score >= 7 ? 2 : score >= 4 ? 1 : 0;
    $('resd-titre').textContent = score === NB_DEFIS ? t('Parfait !', 'Perfect!') : score >= 7 ? t('Bravo !', 'Well done!') : score >= 4 ? t('Bien joué !', 'Nice work!') : t('Continue, tu progresses !', 'Keep going, you\'re getting better!');
    allumerEtoiles($('etoiles-defi'), etoiles);
    $('res-liste').innerHTML = defi.resultats.map((r, i) =>
      `<li class="${r.ok ? 'ok' : 'rate'}" style="animation-delay:${700 + i * 70}ms" aria-label="${t('Partie', 'Round')} ${i + 1}${t(' : ', ': ')}${r.n === null ? t('pas fini', 'not finished') : EN ? `${r.n} moves, fewest ${r.opt}` : `${r.n} coups, le moins possible ${r.opt}`}">` +
      `<span class="res-rond">${r.ok ? ICONES.ok : ICONES.rate}</span><span class="res-t">${r.n === null ? '–' : r.n} / ${r.opt}</span></li>`).join('');
    const total = defi.resultats.reduce((x, r) => x + r.temps, 0);
    $('res-temps').textContent = t('Temps total : ', 'Total time: ') + formaterDuree(total);
    $('resultats-defi').hidden = false;
    $('btn-rejouer-defi').focus({ preventScroll: true });
    compterJusqua($('res-score'), score);
    lancerPluie($('pluie-defi'), etoiles >= 1 ? 70 : 30);
    Sons.victoire();
    window.Pom?.resultat(etoiles);
  }

  // ---------- Modes ----------
  function preparer(mode) {
    jeu.partie++;
    arreterChrono();
    $('resultats').hidden = true;
    $('resultats-defi').hidden = true;
    $('pluie').innerHTML = '';
    $('pluie-defi').innerHTML = '';
    jeu.mode = mode;
    document.body.dataset.mode = mode;
  }
  function lancerLibre() {
    preparer('libre');
    document.body.dataset.chrono = 'non';
    $('titre').textContent = t('Crok\'Pom\'', 'Chomp\'Pom\'');
    nouveau();
  }
  function ouvrirChoix() {
    $('choix-niveau').textContent = EN ? `${{ facile: 'easy', moyen: 'medium', difficile: 'hard' }[reglages.niveau]} level` : `niveau ${reglages.niveau}`;
    $('duree-chrono').textContent = t(`${DUREES[reglages.niveau]} secondes par partie`, `${DUREES[reglages.niveau]} seconds per round`);
    $('choix-defi').hidden = false;
    $('mode-defi').focus({ preventScroll: true });
  }
  function fermerChoix() { $('choix-defi').hidden = true; }

  // ---------- Branchements ----------
  plateau.addEventListener('click', (e) => {
    const c = e.target.closest('.case-e');
    if (c) toucher(numero(c.dataset.case));
  });
  window.Glisser({
    plateau,
    prendre: (n) => !jeu.fini && !jeu.anim && numero(n) === ici(),
    demarrer: () => { jeu.voir = true; majMarques(); },
    lacher: (de, vers) => {
      const c = numero(vers);
      if (jeu.fini || jeu.anim) return;
      if (!permis(c)) { refuser(c); return; }
      if (jeu.rejoue != null && c !== attendu()) { pasCeluiLa(c); return; }
      jouer(c, false);
    },
  });
  $('btn-annuler').addEventListener('click', annuler);
  $('btn-annuler-defi').addEventListener('click', annuler);
  $('btn-annuler-defi').hidden = !AV; // (dans l'aventure seulement)
  $('btn-recommencer').addEventListener('click', () => { if (!jeu.anim) demarrer(); });
  $('btn-solution').addEventListener('click', () => window.Pom?.eureka());
  $('btn-solution').addEventListener('click', montrerSolution);
  $('btn-nouveau').addEventListener('click', nouveau);
  $('btn-res-nouveau').addEventListener('click', nouveau);
  $('btn-res-rejouer').addEventListener('click', demarrer);
  $('btn-passer').addEventListener('click', () => { if (jeu.mode === 'defi' && !jeu.fini && jeu.rejoue == null) { jeu.partie++; finEnigmeDefi(null, false); } });
  $('btn-suivant').addEventListener('click', suivant);
  $('btn-defis').addEventListener('click', ouvrirChoix);
  $('btn-fermer-choix').addEventListener('click', () => { fermerChoix(); $('btn-defis').focus(); });
  $('choix-defi').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermerChoix(); });
  $('mode-defi').addEventListener('click', () => lancerDefi(false));
  $('mode-chrono').addEventListener('click', () => lancerDefi(true));
  $('btn-retour').addEventListener('click', lancerLibre);
  $('btn-menu').addEventListener('click', lancerLibre);
  $('btn-rejouer-defi').addEventListener('click', () => lancerDefi(defi.chrono));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return;
    if (!$('choix-defi').hidden) { if (e.key === 'Escape') fermerChoix(); return; }
    if (!$('resultats').hidden || !$('resultats-defi').hidden) return;
    if (e.key === 'Backspace' || e.key.toLowerCase() === 'z') { e.preventDefault(); annuler(); }
    if (e.key === 'Enter' && jeu.mode === 'defi' && jeu.fini && !e.target.closest('button')) { e.preventDefault(); suivant(); }
  });

  // ---------- Choix de la pièce et du niveau ----------
  const boutonsPiece = [...$('choix-piece').querySelectorAll('button')];
  const majPiece = () => boutonsPiece.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valeur === reglages.piece)));
  boutonsPiece.forEach(b => b.addEventListener('click', () => { reglages.piece = b.dataset.valeur; majPiece(); if (jeu.mode === 'libre') nouveau(); }));
  const boutonsNiveau = [...$('choix-difficulte').querySelectorAll('button')];
  const majNiveau = () => boutonsNiveau.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.niveau === reglages.niveau)));
  boutonsNiveau.forEach(b => b.addEventListener('click', () => {
    if (reglages.niveau === b.dataset.niveau) return;
    reglages.niveau = b.dataset.niveau;
    ecrireTexte('echecs.crok.niveau', reglages.niveau);
    majNiveau();
    if (jeu.mode === 'libre') nouveau();
  }));

  // ---------- Réglages ----------
  brancherReglages($('btn-reglages'), $('panneau-reglages'));
  brancherInterrupteur($('reg-possibles'), reglages.possibles, (v) => { reglages.possibles = v; Prefs.ecrire('echecs.crok.possibles', v); majMarques(); });
  const appliquerCoord = () => document.body.classList.toggle('sans-coordonnees', !reglages.coordonnees);
  brancherInterrupteur($('reg-coordonnees'), reglages.coordonnees, (v) => { reglages.coordonnees = v; Prefs.ecrire('echecs.crok.coordonnees', v); appliquerCoord(); });
  brancherInterrupteur($('reg-son'), Sons.actif, (v) => { Sons.actif = v; });

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  majPiece();
  majNiveau();
  appliquerCoord();
  if (AV) lancerDefi(false); else lancerLibre();
  // pour les tests
  window.Crok = { generer, compter, choix, solution, COUPS, nom, numero, etat: () => jeu, defi: () => defi, restantes };
})();
