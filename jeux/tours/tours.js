/* Tours contre fous
   4 tours blanches contre 4 fous noirs, sur un échiquier sans autre pièce. Les tours commencent.
   - Les tours gagnent en prenant 3 fous ; les fous gagnent en prenant 2 tours (une tour est plus forte qu'un fou :
     les tours ont plus à faire).
   - Le camp qui ne peut plus bouger a perdu. Après 50 coups des tours sans vainqueur, c'est match nul.
   Ces buts ont été choisis en faisant jouer l'ordinateur contre lui-même (voir README.md) : une seule tour pour les
   fous, et ils gagnaient presque tout ; toutes les pièces, et les fins de partie s'éternisaient (2 tours ne coincent
   pas un fou seul) ; 2 prises chacun, et les tours gagnaient presque tout. Avec 3 fous / 2 tours, à niveau égal,
   chaque camp gagne aussi souvent que l'autre ; le meilleur joueur gagne ; entre bons joueurs, parfois match nul.
   Au départ, les pièces sont posées au hasard (deux fous sur les cases claires, deux sur les foncées), sans
   qu'aucune prise soit possible, ni pour les tours ni pour les fous.
   On choisit son camp : les tours, les fous (l'échiquier est alors vu du côté des noirs) ou 2 joueurs.
   L'ordinateur joue l'autre camp, avec deux niveaux :
   - difficile : il cherche plusieurs coups à l'avance (alpha-bêta, 3 demi-coups, avec un budget de positions) ;
   - facile : il prend ce qui se présente, et joue souvent un coup au hasard.
   Défis : 5 parties d'affilée, jusqu'à 15 étoiles ; défi chrono : 15 secondes par coup. On revoit les coups sous
   l'échiquier (js/revoir.js). On joue en clic-clic (la pièce, puis sa case) ou en faisant glisser (js/glisser.js). */
(function () {
  const { EN, t, Prefs, brancherReglages, brancherInterrupteur } = window.Commun;
  const { lancerPluie, compterJusqua, allumerEtoiles, formaterDuree, ICONES } = window.UI;
  const Sons = window.Sons;
  const $ = (id) => document.getElementById(id);
  const plateau = $('echiquier');
  const annotations = Echiquier.annotations(plateau);

  // ---------- Les coups ----------
  // une case = un nombre de 0 à 63 : colonne = c & 7 (a…h), rangée = c >> 3 (1…8)
  const COLONNES = 'abcdefgh';
  const nom = (c) => COLONNES[c & 7] + ((c >> 3) + 1);
  const numero = (n) => COLONNES.indexOf(n[0]) + (+n[1] - 1) * 8;
  const VIDE = 0, TOUR = 1, FOU = 2;
  const adverse = (p) => (p === TOUR ? FOU : TOUR);
  const claire = (c) => ((c & 7) + (c >> 3)) % 2 === 1;
  // les rayons de chaque pièce depuis chaque case (la tour en ligne, le fou en diagonale)
  const RAYONS = { [TOUR]: [], [FOU]: [] };
  for (let c = 0; c < 64; c++) {
    for (const [p, dirs] of [[TOUR, [[1, 0], [-1, 0], [0, 1], [0, -1]]], [FOU, [[1, 1], [1, -1], [-1, 1], [-1, -1]]]]) {
      RAYONS[p][c] = dirs.map(([a, b]) => {
        const r = [];
        let x = (c & 7) + a, y = (c >> 3) + b;
        while (x >= 0 && x < 8 && y >= 0 && y < 8) { r.push(y * 8 + x); x += a; y += b; }
        return r;
      });
    }
  }
  // tous les coups d'un camp : [de, vers, prise]
  function coupsDe(pl, camp) {
    const res = [];
    for (let c = 0; c < 64; c++) {
      if (pl[c] !== camp) continue;
      for (const r of RAYONS[camp][c]) for (const v of r) {
        if (pl[v] === VIDE) res.push([c, v, 0]);
        else { if (pl[v] !== camp) res.push([c, v, 1]); break; }
      }
    }
    return res;
  }
  const coupsPiece = (pl, c) => coupsDe(pl, pl[c]).filter(m => m[0] === c);
  // la case `cible` est-elle attaquée par une pièce de `camp` ?
  function attaquee(pl, camp, cible) {
    for (const r of RAYONS[camp][cible]) for (const v of r) {
      if (pl[v] === VIDE) continue;
      if (pl[v] === camp) return true;
      break;
    }
    return false;
  }
  // un fou est protégé si un autre fou pourrait reprendre sur sa case
  function protege(pl, c) {
    const p = pl[c];
    pl[c] = VIDE;
    const r = attaquee(pl, FOU, c);
    pl[c] = p;
    return r;
  }
  const compter = (pl, p) => pl.reduce((n, x) => n + (x === p), 0);
  // le but : les pièces adverses à prendre (aux tours : 3 fous ; aux fous : 2 tours)
  const BUT = { [TOUR]: 3, [FOU]: 2 };
  // `camp` a perdu ses pièces : l'adversaire en a pris assez
  const perdu = (pl, camp) => compter(pl, camp) <= 4 - BUT[adverse(camp)];

  // ---------- L'ordinateur ----------
  const GAGNE = 100000;
  // l'évaluation, du point de vue des tours (positive : bon pour les tours). Une tour vaut 5, un fou 3 (comme aux
  // échecs) : utile pour les échanges. Une pièce attaquée compte un peu en moins : entièrement si personne ne la
  // protège, sinon seulement si l'échange est perdant (un fou qui prend une tour protégée y gagne quand même).
  const VALEUR = { [TOUR]: 5000, [FOU]: 3000 };
  function evaluer(pl) {
    let s = 0;
    for (let c = 0; c < 64; c++) {
      const moi = pl[c];
      if (moi === VIDE) continue;
      const signe = moi === TOUR ? 1 : -1;
      s += signe * VALEUR[moi];
      const lui = adverse(moi);
      if (!attaquee(pl, lui, c)) continue;
      pl[c] = VIDE;
      const defendue = attaquee(pl, moi, c);
      pl[c] = moi;
      const perte = defendue ? Math.max(0, VALEUR[moi] - VALEUR[lui]) : VALEUR[moi];
      s -= signe * perte * 0.3;
    }
    return s + coupsDe(pl, TOUR).length * 2 - coupsDe(pl, FOU).length * 3;
  }
  let noeuds = 0, budget = Infinity;
  const TROP = {};
  // negamax avec élagage alpha-bêta : la valeur pour le camp qui joue
  function chercher(pl, camp, prof, alpha, beta) {
    if (++noeuds > budget) throw TROP;
    const liste = coupsDe(pl, camp);
    if (!liste.length) return -GAGNE; // bloqué : perdu
    if (prof === 0) return camp === TOUR ? evaluer(pl) : -evaluer(pl);
    liste.sort((a, b) => b[2] - a[2]); // les prises d'abord
    let meilleur = -Infinity;
    for (const [de, vers, prise] of liste) {
      const avant = pl[vers];
      pl[vers] = pl[de]; pl[de] = VIDE;
      // le but atteint : gagné (plus tôt, c'est mieux)
      const v = prise && perdu(pl, adverse(camp)) ? GAGNE + prof : -chercher(pl, adverse(camp), prof - 1, -beta, -alpha);
      pl[de] = pl[vers]; pl[vers] = avant;
      if (v > meilleur) meilleur = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return meilleur;
  }
  // la valeur de chaque coup, en cherchant `prof` demi-coups (de plus en plus profond tant que le budget tient)
  function noterCoups(pl, camp, profMax) {
    const liste = coupsDe(pl, camp);
    let notes = null;
    noeuds = 0;
    budget = 300000;
    for (let prof = 1; prof <= profMax; prof++) {
      try {
        notes = liste.map(([de, vers, prise]) => {
          const avant = pl[vers];
          pl[vers] = pl[de]; pl[de] = VIDE;
          try { return prise && perdu(pl, adverse(camp)) ? GAGNE + prof : -chercher(pl, adverse(camp), prof - 1, -Infinity, Infinity); }
          finally { pl[de] = pl[vers]; pl[vers] = avant; }
        });
      } catch (e) { if (e !== TROP) throw e; break; } // trop long : on garde la profondeur d'avant
    }
    budget = Infinity;
    return { liste, notes };
  }
  const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
  // (réglés par des parties simulées contre l'ordinateur facile, qui joue l'enfant : il gagne environ 8 fois sur 10 contre
  // « debutant » et 1 fois sur 2 contre « moyen », d'un côté comme de l'autre)
  let PRISE_SURE = 0.35, PRISE = 0.05, COUP_SUR = 0.5, MOYEN = 0.15;
  // niveaux de l'aventure, plus doux : 'debutant' (au lieu de facile), 'moyen' (au lieu de difficile)
  const DOSAGE = { facile: [0.75, 0.3, 0.8], debutant: [PRISE_SURE, PRISE, COUP_SUR] };
  function coupOrdinateur(pl, camp, niveau) {
    if (niveau === 'moyen') return coupOrdinateur(pl, camp, Math.random() < MOYEN ? 'difficile' : 'facile');
    if (niveau === 'difficile') {
      const { liste, notes } = noterCoups(pl, camp, 3);
      const max = Math.max(...notes);
      return auHasard(liste.filter((m, i) => notes[i] === max));
    }
    // facile
    const liste = coupsDe(pl, camp);
    const sur = (m) => { // la pièce jouée ne peut pas être prise tout de suite (un fou protégé ne risque rien)
      const avant = pl[m[1]];
      pl[m[1]] = pl[m[0]]; pl[m[0]] = VIDE;
      const ok = camp === TOUR ? !attaquee(pl, FOU, m[1]) : !attaquee(pl, TOUR, m[1]) || protege(pl, m[1]);
      pl[m[0]] = pl[m[1]]; pl[m[1]] = avant;
      return ok;
    };
    // une prise sans risque, souvent ; une prise tout court, parfois
    const [pSure, pPrise, pSur] = DOSAGE[niveau] || DOSAGE.facile;
    const prises = liste.filter(m => m[2]);
    const prisesSures = prises.filter(sur);
    if (prisesSures.length && Math.random() < pSure) return auHasard(prisesSures);
    if (prises.length && Math.random() < pPrise) return auHasard(prises);
    const surs = liste.filter(sur);
    if (surs.length && Math.random() < pSur) return auHasard(surs);
    return auHasard(liste);
  }

  // ---------- Réglages ----------
  const lire = (cle, defaut) => { try { return localStorage.getItem(cle) || defaut; } catch (e) { return defaut; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, v); } catch (e) { /* stockage indisponible */ } };
  const CAMPS = ['tours', 'fous', 'deux'];
  const reglages = {
    camp: CAMPS.includes(lire('echecs.tours.camp', 'tours')) ? lire('echecs.tours.camp', 'tours') : 'tours',
    niveau: lire('echecs.tours.niveau', 'facile') === 'difficile' ? 'difficile' : 'facile',
    danger: Prefs.lire('echecs.tours.danger', true),
    coordonnees: Prefs.lire('echecs.tours.coordonnees', true),
  };
  // une épreuve de l'aventure (js/aventure.js) : une partie, camp et niveau imposés (pas enregistrés), ordinateur plus doux
  const AV = window.Aventure && window.Aventure.epreuve;
  if (AV) { reglages.camp = AV.camp; reglages.niveau = AV.niveau; }
  const niveauOrdinateur = () => (AV ? { facile: 'debutant', difficile: 'moyen' }[reglages.niveau] : reglages.niveau);
  const LIMITE = 50;  // coups des tours : au-delà, match nul
  const NB_DEFIS = 5; // parties par défi
  const DUREE = 15;   // secondes par coup en défi chrono

  // ---------- La partie ----------
  const jeu = { mode: 'libre', pl: [], trait: TOUR, coupsTours: 0, coupsFous: 0, choisie: null, fini: false, partie: 0, dernier: null, issue: null, initial: null };
  const defi = { chrono: false, numero: 0, resultats: [], debut: 0, fin: 0, raf: 0, dernierTic: 0 };
  const deux = () => reglages.camp === 'deux';
  const monCamp = () => (reglages.camp === 'fous' ? FOU : TOUR);
  const humain = (camp) => deux() || camp === monCamp();
  const mesCoupsJoues = () => (reglages.camp === 'fous' ? jeu.coupsFous : jeu.coupsTours);

  // départ au hasard : 4 tours, 2 fous sur cases claires et 2 sur foncées, aucune prise possible
  function placer() {
    for (;;) {
      const pl = new Array(64).fill(VIDE);
      const tirer = (ok) => { for (;;) { const c = Math.floor(Math.random() * 64); if (pl[c] === VIDE && ok(c)) return c; } };
      for (let i = 0; i < 4; i++) pl[tirer(() => true)] = TOUR;
      for (let i = 0; i < 4; i++) pl[tirer((c) => claire(c) === (i < 2))] = FOU;
      if (coupsDe(pl, TOUR).some(m => m[2]) || coupsDe(pl, FOU).some(m => m[2])) continue;
      return pl;
    }
  }
  const photo = () => ({ pl: jeu.pl.slice(), dernier: jeu.dernier, trait: jeu.trait, coupsTours: jeu.coupsTours, coupsFous: jeu.coupsFous });
  function nouvellePartie(memePosition = false) {
    jeu.partie++;
    arreterChrono();
    if (memePosition !== true || !jeu.initial) jeu.initial = placer();
    jeu.pl = jeu.initial.slice();
    jeu.trait = TOUR;
    jeu.coupsTours = 0;
    jeu.coupsFous = 0;
    jeu.choisie = null;
    jeu.fini = false;
    jeu.issue = null;
    jeu.dernier = null;
    $('resultats').hidden = true;
    $('pluie').innerHTML = '';
    $('btn-suivante').hidden = true;
    $('etoiles-partie').textContent = '';
    annotations.effacer();
    revoir.depart(photo());
    majTextes();
    afficher();
    if (jeu.mode === 'defi') {
      $('titre').textContent = t(`Partie ${defi.numero + 1} sur ${NB_DEFIS}`, `Game ${defi.numero + 1} of ${NB_DEFIS}`);
      majPoints();
      defi.debut = performance.now();
    }
    tour();
  }

  function fen(pl) {
    let f = '';
    for (let r = 7; r >= 0; r--) {
      let vide = 0;
      for (let c = 0; c < 8; c++) {
        const p = pl[r * 8 + c];
        if (p) { if (vide) f += vide; vide = 0; f += p === TOUR ? 'R' : 'b'; } else vide++;
      }
      if (vide) f += vide;
      if (r) f += '/';
    }
    return f;
  }
  const aMoi = () => !jeu.fini && humain(jeu.trait);
  // après ce coup, la pièce jouée pourra-t-elle être prise ? (un fou protégé ne risque rien : la tour qui le
  // prendrait serait reprise, et les fous gagneraient)
  function dangereux(m) {
    const pl = jeu.pl.slice();
    pl[m[1]] = pl[m[0]]; pl[m[0]] = VIDE;
    return pl[m[1]] === TOUR ? attaquee(pl, FOU, m[1]) : attaquee(pl, TOUR, m[1]) && !protege(pl, m[1]);
  }

  // dessine une position : le direct (on peut jouer) ou un coup passé qu'on revoit
  function dessinerPhoto(ph, direct) {
    Echiquier.dessiner(plateau, fen(ph.pl), { orientation: reglages.camp === 'fous' ? 'noir' : 'blanc' });
    if (ph.dernier) {
      Echiquier.marquer(plateau, [nom(ph.dernier[0])], 'depart');
      Echiquier.marquer(plateau, [nom(ph.dernier[1])], 'arrivee');
    }
    if (direct && aMoi()) {
      // les pièces qui peuvent jouer ; la pièce choisie et ses cases
      for (let c = 0; c < 64; c++) if (jeu.pl[c] === jeu.trait) plateau.querySelector(`[data-case="${nom(c)}"]`).classList.add('jouable');
      if (jeu.choisie !== null) {
        Echiquier.marquer(plateau, [nom(jeu.choisie)], 'ma-piece');
        for (const m of coupsPiece(jeu.pl, jeu.choisie)) {
          const el = plateau.querySelector(`[data-case="${nom(m[1])}"]`);
          el.classList.add(m[2] ? 'possible-prise' : 'possible');
          if (reglages.danger && dangereux(m)) el.classList.add('dangereuse');
        }
      }
    }
    // les pièces qui restent
    const nbF = compter(ph.pl, FOU), nbT = compter(ph.pl, TOUR);
    $('reste-fous').innerHTML = Array.from({ length: 4 }, (_, i) => `<svg viewBox="0 0 100 100" class="${i < nbF ? '' : 'prise'}" aria-hidden="true"><use href="#piece-fou-noir"/></svg>`).join('');
    $('reste-tours').innerHTML = Array.from({ length: 4 }, (_, i) => `<svg viewBox="0 0 100 100" class="${i < nbT ? '' : 'prise'}" aria-hidden="true"><use href="#piece-tour-blanc"/></svg>`).join('');
    // combien il en reste à prendre pour gagner
    const aPrendre = (n, p) => Math.max(0, n - (4 - BUT[adverse(p)]));
    const resteT = aPrendre(nbT, TOUR), resteF = aPrendre(nbF, FOU);
    $('reste-tours').insertAdjacentHTML('beforeend', `<span class="a-prendre">${t(`encore ${resteT}`, `${resteT} to go`)}</span>`);
    $('reste-fous').insertAdjacentHTML('afterbegin', `<span class="a-prendre">${t(`encore ${resteF}`, `${resteF} to go`)}</span>`);
    $('reste-fous').setAttribute('aria-label', t(`${nbF} fou${nbF > 1 ? 's' : ''}, encore ${resteF} à prendre`, `${nbF} bishop${nbF > 1 ? 's' : ''}, ${resteF} more to take`));
    $('reste-tours').setAttribute('aria-label', t(`${nbT} tour${nbT > 1 ? 's' : ''}, encore ${resteT} à prendre`, `${nbT} rook${nbT > 1 ? 's' : ''}, ${resteT} more to take`));
    const n = deux() ? ph.coupsTours : reglages.camp === 'fous' ? ph.coupsFous : ph.coupsTours;
    $('coups').textContent = n;
    $('coups-mot').textContent = deux() ? (n > 1 ? t('coups des tours', 'rook moves') : t('coup des tours', 'rook move'))
      : n > 1 ? t('coups', 'moves') : t('coup', 'move');
  }
  const afficher = () => { if (revoir.enDirect()) dessinerPhoto(photo(), true); };
  const revoir = window.Revoir({ barre: $('navigation'), dessiner: dessinerPhoto });

  function majTextes() {
    const camp = reglages.camp;
    // l'objectif du moment (selon le camp) : la première étape de l'aide (le bouton « ? », js/aide.js)
    jeu.objectif = {};
    jeu.objectif.titre = camp === 'tours' ? t('Prends 3 fous !', 'Take 3 bishops!')
      : camp === 'fous' ? t('Prends 2 tours !', 'Take 2 rooks!') : t('À deux : les tours contre les fous', 'Two players: rooks against bishops');
    jeu.objectif.texte = camp === 'tours'
      ? t('Tu joues les 4 tours blanches. Prends 3 fous noirs avant qu\'ils prennent 2 de tes tours ! Attention : un fou protégé par un autre fou, si tu le prends, ta tour sera reprise.',
        'You play the 4 white rooks. Take 3 black bishops before they take 2 of your rooks! Careful: if you take a bishop protected by another bishop, your rook will be taken back.')
      : camp === 'fous'
        ? t('Tu joues les 4 fous noirs. Prends 2 tours blanches avant qu\'elles prennent 3 de tes fous ! Protège tes fous : un fou défendu par un autre fou ne peut pas être pris sans danger.',
          'You play the 4 black bishops. Take 2 white rooks before they take 3 of your bishops! Protect your bishops: a bishop defended by another bishop can\'t be taken safely.')
        : t(`L'un joue les tours blanches, l'autre les fous noirs. Les tours commencent. Les tours gagnent en prenant 3 fous, les fous en prenant 2 tours. Après ${LIMITE} coups des tours : match nul.`,
          `One player has the white rooks, the other the black bishops. The rooks start. The rooks win by taking 3 bishops, the bishops by taking 2 rooks. After ${LIMITE} rook moves: draw.`);
    $('bareme').textContent = camp === 'fous'
      ? t(`Prends 2 tours : 3 étoiles en ${PALIER} coups ou moins. Après ${LIMITE} coups des tours : match nul.`, `Take 2 rooks: 3 stars in ${PALIER} moves or fewer. After ${LIMITE} rook moves: draw.`)
      : camp === 'tours'
        ? t(`Prends 3 fous : 3 étoiles en ${PALIER} coups ou moins. Après ${LIMITE} coups : match nul.`, `Take 3 bishops: 3 stars in ${PALIER} moves or fewer. After ${LIMITE} moves: draw.`)
        : t(`Tours : 3 fous à prendre. Fous : 2 tours à prendre. Match nul après ${LIMITE} coups des tours.`, `Rooks: 3 bishops to take. Bishops: 2 rooks to take. Draw after ${LIMITE} rook moves.`);
  }
  function majEtat() {
    if (jeu.fini) return;
    let e;
    if (deux()) e = jeu.trait === TOUR ? t('Au tour des tours.', 'Rooks to move.') : t('Au tour des fous.', 'Bishops to move.');
    else if (humain(jeu.trait)) e = t('À toi !', 'Your move!');
    else e = jeu.trait === TOUR ? t('Les tours réfléchissent…', 'The rooks are thinking…') : t('Les fous réfléchissent…', 'The bishops are thinking…');
    $('etat').textContent = e;
  }

  // ---------- Coups du joueur : la pièce, puis sa case (ou en la faisant glisser) ----------
  const permis = (de, vers) => coupsPiece(jeu.pl, de).find(m => m[1] === vers);
  plateau.addEventListener('click', (e) => {
    const el = e.target.closest('.case-e');
    if (!el || !aMoi() || !revoir.enDirect()) return;
    const c = numero(el.dataset.case);
    if (jeu.pl[c] === jeu.trait) { jeu.choisie = jeu.choisie === c ? null : c; afficher(); return; }
    if (jeu.choisie !== null) {
      const m = permis(jeu.choisie, c);
      if (m) jouer(m);
      else { jeu.choisie = null; Sons.refus(); afficher(); }
    }
  });
  window.Glisser({
    plateau,
    prendre: (n) => aMoi() && revoir.enDirect() && jeu.pl[numero(n)] === jeu.trait,
    demarrer: (n) => { jeu.choisie = numero(n); afficher(); },
    lacher: (de, vers) => {
      if (!aMoi() || !revoir.enDirect()) return;
      const m = permis(numero(de), numero(vers));
      if (m) jouer(m); else { Sons.refus(); afficher(); }
    },
  });

  // à qui de jouer : le joueur (on attend son clic, avec le chrono en défi) ou l'ordinateur
  function tour() {
    majEtat();
    if (jeu.fini) return;
    if (humain(jeu.trait)) {
      if (jeu.mode === 'defi' && defi.chrono) demarrerChrono();
      return;
    }
    const p = jeu.partie;
    setTimeout(() => {
      if (p !== jeu.partie || jeu.fini) return;
      jouer(coupOrdinateur(jeu.pl.slice(), jeu.trait, niveauOrdinateur()));
    }, 550);
  }

  function jouer([de, vers, prise]) {
    arreterChrono();
    const camp = jeu.trait;
    jeu.pl[vers] = jeu.pl[de];
    jeu.pl[de] = VIDE;
    jeu.dernier = [de, vers];
    jeu.choisie = null;
    if (camp === TOUR) jeu.coupsTours++; else jeu.coupsFous++;
    if (prise) Sons.retire(); else Sons.pose(camp === TOUR ? 5 : 3);
    annotations.effacer();
    jeu.trait = adverse(camp);
    let issue = null;
    if (perdu(jeu.pl, TOUR)) issue = 'fous-gagnent';
    else if (perdu(jeu.pl, FOU)) issue = 'tours-gagnent';
    else if (!coupsDe(jeu.pl, jeu.trait).length) issue = jeu.trait === TOUR ? 'tours-bloquees' : 'fous-bloques';
    else if (camp === FOU && jeu.coupsTours >= LIMITE) issue = 'nul';
    if (issue) jeu.fini = true;
    revoir.ajouter(photo());
    afficher();
    if (issue) return finir(issue);
    // une prise du joueur : Pom' le félicite
    if (prise && humain(camp) && !deux()) window.Pom?.bonneReponse();
    tour();
  }

  // ---------- Chrono (défi) ----------
  function demarrerChrono() {
    arreterChrono();
    const barre = $('minuteur-barre');
    defi.fin = performance.now() + DUREE * 1000;
    defi.dernierTic = 0;
    const p = jeu.partie, coup = jeu.coupsTours + jeu.coupsFous;
    const boucle = (temps) => {
      if (p !== jeu.partie || jeu.fini || coup !== jeu.coupsTours + jeu.coupsFous) return;
      const reste = Math.max(0, defi.fin - temps) / 1000;
      barre.style.transform = `scaleX(${(reste / DUREE).toFixed(4)})`;
      document.body.classList.toggle('presse', reste <= 3);
      const s = Math.ceil(reste);
      if (reste <= 3 && s > 0 && s !== defi.dernierTic) { defi.dernierTic = s; Sons.tic(); }
      if (reste <= 0) { jeu.fini = true; jeu.choisie = null; afficher(); finir('temps'); return; }
      defi.raf = requestAnimationFrame(boucle);
    };
    defi.raf = requestAnimationFrame(boucle);
  }
  function arreterChrono() {
    cancelAnimationFrame(defi.raf);
    document.body.classList.remove('presse');
  }

  // ---------- Fin de partie ----------
  const PALIER = 20; // 3 étoiles si on gagne en 20 coups ou moins
  // qui a gagné : 'tours', 'fous' ou 'nul'
  const gagnant = (issue) => (issue === 'tours-gagnent' || issue === 'fous-bloques' ? 'tours'
    : issue === 'fous-gagnent' || issue === 'tours-bloquees' ? 'fous' : issue === 'nul' ? 'nul' : null);
  function etoilesPour(issue) {
    if (issue === 'temps') return 0;
    const g = gagnant(issue);
    if (g === 'nul') return 1;
    if (g !== reglages.camp) return 0;
    return mesCoupsJoues() <= PALIER ? 3 : 2;
  }
  const coupsTexte = (n) => (EN ? `${n} move${n > 1 ? 's' : ''}` : `${n} coup${n > 1 ? 's' : ''}`);
  function textesFin(issue, etoiles) {
    const camp = reglages.camp;
    if (issue === 'temps') return [t('Temps écoulé !', 'Time\'s up!'), t(`Il faut jouer en moins de ${DUREE} secondes.`, `You have to move within ${DUREE} seconds.`)];
    if (issue === 'nul') {
      const nbT = compter(jeu.pl, TOUR), nbF = compter(jeu.pl, FOU);
      return [t('Match nul !', 'Draw!'), t(`${LIMITE} coups des tours, et personne n'a atteint son but : il reste ${nbT} tour${nbT > 1 ? 's' : ''} et ${nbF} fou${nbF > 1 ? 's' : ''}.`, `${LIMITE} rook moves, and nobody reached their goal: ${nbT} rook${nbT > 1 ? 's' : ''} and ${nbF} bishop${nbF > 1 ? 's' : ''} are left.`)];
    }
    const g = gagnant(issue);
    const bloque = issue === 'tours-bloquees' || issue === 'fous-bloques';
    if (camp === 'deux') {
      if (g === 'tours') return [t('Les tours ont gagné !', 'The rooks win!'), bloque ? t('Les fous ne peuvent plus bouger.', 'The bishops can\'t move any more.') : t(`Elles ont pris 3 fous en ${coupsTexte(jeu.coupsTours)}.`, `They took 3 bishops in ${coupsTexte(jeu.coupsTours)}.`)];
      return [t('Les fous ont gagné !', 'The bishops win!'), bloque ? t('Les tours ne peuvent plus bouger.', 'The rooks can\'t move any more.') : t(`Ils ont pris 2 tours en ${coupsTexte(jeu.coupsFous)}.`, `They took 2 rooks in ${coupsTexte(jeu.coupsFous)}.`)];
    }
    if (camp === 'tours') {
      if (g === 'fous') return [t('Oh non !', 'Oh no!'), bloque ? t('Tes tours ne peuvent plus bouger.', 'Your rooks can\'t move any more.') : t('Les fous ont pris 2 de tes tours. Avant de bouger, regarde bien les diagonales des fous !', 'The bishops took 2 of your rooks. Before you move, look carefully at the bishops\' diagonals!')];
      return [etoiles === 3 ? t('Bravo, quelle chasse !', 'Well done, what a hunt!') : t('Gagné !', 'You win!'), bloque ? t('Les fous ne peuvent plus bouger.', 'The bishops can\'t move any more.') : t(`Tu as pris 3 fous en ${coupsTexte(jeu.coupsTours)}.`, `You took 3 bishops in ${coupsTexte(jeu.coupsTours)}.`)];
    }
    if (g === 'tours') return [t('Oh non !', 'Oh no!'), bloque ? t('Tes fous ne peuvent plus bouger.', 'Your bishops can\'t move any more.') : t('Les tours ont pris 3 de tes fous. Garde tes fous ensemble, pour qu\'ils se protègent !', 'The rooks took 3 of your bishops. Keep your bishops together so they protect each other!')];
    return [etoiles === 3 ? t('Bravo, bien visé !', 'Well done, good aim!') : t('Gagné !', 'You win!'), bloque ? t('Les tours ne peuvent plus bouger.', 'The rooks can\'t move any more.') : t(`Tu as pris 2 tours en ${coupsTexte(jeu.coupsFous)}.`, `You took 2 rooks in ${coupsTexte(jeu.coupsFous)}.`)];
  }
  function finir(issue) {
    arreterChrono();
    jeu.issue = issue;
    const etoiles = deux() ? 0 : etoilesPour(issue);
    const [titre, detail] = textesFin(issue, etoiles);
    $('etat').textContent = titre;
    const rate = !deux() && etoiles < 2;
    if (rate) Sons.echec(); else Sons.bravo();
    if (AV) {
      const p = jeu.partie;
      setTimeout(() => { if (p === jeu.partie) window.Aventure.terminer({ reussi: !rate, etoiles, resume: detail }); }, 900);
      return;
    }
    window.Pom?.etoiles(rate ? (etoiles === 1 ? 1 : 0) : deux() ? 2 : etoiles);
    // défi : on note la partie et on passe à la suivante
    if (jeu.mode === 'defi') {
      defi.resultats.push({ etoiles, coups: mesCoupsJoues(), temps: (performance.now() - defi.debut) / 1000 });
      majPoints();
      $('etoiles-partie').textContent = '★'.repeat(etoiles) + '☆'.repeat(3 - etoiles) + ' · ' + detail;
      const derniere = defi.numero === NB_DEFIS - 1;
      $('btn-suivante').firstChild.textContent = derniere ? t('Voir le résultat ', 'See the result ') : t('Partie suivante ', 'Next game ');
      $('btn-suivante').hidden = false;
      $('btn-suivante').focus({ preventScroll: true });
      return;
    }
    const p = jeu.partie;
    setTimeout(() => {
      if (p !== jeu.partie) return;
      $('res-titre').textContent = titre;
      $('res-detail').textContent = detail;
      $('res-detail').hidden = false;
      $('res-liste').hidden = true;
      $('res-temps').hidden = true;
      const c = deux() ? jeu.coupsTours : mesCoupsJoues();
      $('res-sur').textContent = deux() ? (c > 1 ? t('coups des tours', 'rook moves') : t('coup des tours', 'rook move')) : c > 1 ? t('coups', 'moves') : t('coup', 'move');
      compterJusqua($('res-score'), c);
      document.querySelector('.carte-resultats .etoiles').hidden = deux();
      allumerEtoiles($('etoiles'), etoiles);
      $('resultats').hidden = false;
      if (deux() || etoiles >= 2) { lancerPluie($('pluie'), etoiles === 3 || deux() ? 70 : 40); Sons.victoire(); }
      boutonsFin(false);
    }, 900);
  }

  // ---------- Défis ----------
  function majPoints() {
    $('points').querySelectorAll('li').forEach((li, i) => {
      const r = defi.resultats[i];
      li.className = r ? (r.etoiles >= 2 ? 'ok' : 'rate') : (i === defi.numero ? 'actuel' : '');
    });
  }
  function lancerDefi(chrono) {
    fermerChoix();
    jeu.mode = 'defi';
    document.body.dataset.mode = 'defi';
    document.body.dataset.chrono = chrono ? 'oui' : 'non';
    defi.chrono = chrono;
    defi.numero = 0;
    defi.resultats = [];
    $('minuteur-barre').style.transform = 'scaleX(1)';
    $('points').innerHTML = Array.from({ length: NB_DEFIS }, (_, i) => `<li aria-label="${t('Partie', 'Game')} ${i + 1}"></li>`).join('');
    nouvellePartie();
  }
  function lancerLibre() {
    jeu.mode = 'libre';
    document.body.dataset.mode = 'libre';
    document.body.dataset.chrono = 'non';
    $('titre').textContent = t('Tours contre fous', 'Rooks vs bishops');
    nouvellePartie();
  }
  function partieSuivante() {
    if (!jeu.fini || jeu.mode !== 'defi') return;
    if (defi.numero < NB_DEFIS - 1) { defi.numero++; nouvellePartie(); return; }
    resultatsDefi();
  }
  function resultatsDefi() {
    const total = defi.resultats.reduce((s, r) => s + r.etoiles, 0);
    const max = NB_DEFIS * 3;
    const etoiles = total >= 13 ? 3 : total >= 9 ? 2 : total >= 5 ? 1 : 0;
    $('res-titre').textContent = total === max ? t('Parfait !', 'Perfect!') : etoiles >= 2 ? t('Bravo !', 'Well done!') : etoiles === 1 ? t('Bien joué !', 'Nice work!') : t('Continue, tu progresses !', 'Keep going, you\'re getting better!');
    $('res-sur').textContent = `/ ${max} ★`;
    compterJusqua($('res-score'), total);
    document.querySelector('.carte-resultats .etoiles').hidden = false;
    allumerEtoiles($('etoiles'), etoiles);
    $('res-detail').hidden = true;
    const liste = $('res-liste');
    liste.hidden = false;
    liste.innerHTML = defi.resultats.map((r, i) =>
      `<li class="${r.etoiles >= 2 ? 'ok' : 'rate'}" style="animation-delay:${700 + i * 70}ms"><span class="res-rond">${r.etoiles >= 2 ? ICONES.ok : ICONES.rate}</span>` +
      `<span class="res-t">${'★'.repeat(r.etoiles)}${'☆'.repeat(3 - r.etoiles)}<br>${coupsTexte(r.coups)}</span></li>`).join('');
    $('res-temps').hidden = false;
    $('res-temps').textContent = t('Temps total : ', 'Total time: ') + formaterDuree(defi.resultats.reduce((s, r) => s + r.temps, 0));
    $('resultats').hidden = false;
    lancerPluie($('pluie'), etoiles >= 1 ? 70 : 30);
    Sons.victoire();
    window.Pom?.resultat(etoiles);
    boutonsFin(true);
  }
  // fin de partie : « Nouvelle partie » en vert ; en défi, c'est « Rejouer » (le défi) qui l'est
  function boutonsFin(enDefi) {
    $('btn-rejouer').classList.toggle('bouton-principal', enDefi);
    $('btn-rejouer').classList.toggle('bouton-secondaire', !enDefi);
    (enDefi ? $('btn-rejouer') : $('btn-nouvelle-res')).focus({ preventScroll: true });
  }
  function ouvrirChoix() { $('choix-defi').hidden = false; $('mode-defi').focus({ preventScroll: true }); }
  function fermerChoix() { $('choix-defi').hidden = true; }

  // ---------- Branchements ----------
  $('btn-nouvelle').addEventListener('click', () => nouvellePartie());
  $('btn-recommencer').addEventListener('click', () => nouvellePartie(true));
  $('btn-nouvelle-res').addEventListener('click', () => nouvellePartie());
  $('btn-suivante').addEventListener('click', partieSuivante);
  // « Rejouer » : la même position (mode libre) ou un nouveau défi
  $('btn-rejouer').addEventListener('click', () => (jeu.mode === 'defi' ? lancerDefi(defi.chrono) : nouvellePartie(true)));
  $('btn-revoir').addEventListener('click', () => { $('resultats').hidden = true; });
  $('btn-menu').addEventListener('click', lancerLibre);
  $('btn-retour').addEventListener('click', lancerLibre);
  $('btn-defis').addEventListener('click', ouvrirChoix);
  $('btn-fermer-choix').addEventListener('click', () => { fermerChoix(); $('btn-defis').focus(); });
  $('choix-defi').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermerChoix(); });
  $('mode-defi').addEventListener('click', () => lancerDefi(false));
  $('mode-chrono').addEventListener('click', () => lancerDefi(true));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('choix-defi').hidden) fermerChoix();
    else if (!$('resultats').hidden) $('resultats').hidden = true;
    else if (jeu.choisie !== null) { jeu.choisie = null; afficher(); }
  });

  const choix = (groupe, cle, quand) => {
    const boutons = document.querySelectorAll(`#${groupe} button`);
    const maj = () => boutons.forEach(b => b.setAttribute('aria-pressed', b.dataset[cle] === reglages[cle] ? 'true' : 'false'));
    boutons.forEach(b => b.addEventListener('click', () => {
      if (b.dataset[cle] === reglages[cle]) return;
      reglages[cle] = b.dataset[cle];
      ecrire(`echecs.tours.${cle}`, reglages[cle]);
      maj();
      quand();
    }));
    maj();
  };
  // en mode 2 joueurs : pas de niveau ni de défis
  const appliquerCamp = () => document.body.classList.toggle('deux-joueurs', deux());
  choix('reg-camp', 'camp', () => { appliquerCamp(); nouvellePartie(); });
  choix('reg-niveau', 'niveau', nouvellePartie);

  brancherReglages($('btn-reglages'), $('panneau-reglages'));
  const appliquerCoordonnees = () => document.body.classList.toggle('sans-coordonnees', !reglages.coordonnees);
  brancherInterrupteur($('reg-coordonnees'), reglages.coordonnees, (v) => { reglages.coordonnees = v; Prefs.ecrire('echecs.tours.coordonnees', v); appliquerCoordonnees(); });
  brancherInterrupteur($('reg-danger'), reglages.danger, (v) => { reglages.danger = v; Prefs.ecrire('echecs.tours.danger', v); afficher(); });
  brancherInterrupteur($('reg-son'), Sons.actif, (v) => { Sons.actif = v; });

  // pour les tests
  window.Tours = { regler: (a, b, c, d) => { PRISE_SURE = a; PRISE = b; COUP_SUR = c; MOYEN = d; DOSAGE.debutant = [a, b, c]; }, etat: () => jeu, defi: () => defi, reglages, coupsDe, coupOrdinateur, placer, attaquee, protege, TOUR, FOU, VIDE, nom, numero, jouer: (m) => jouer(m) };

  if (window.Aide) window.Aide.objectif = () => jeu.objectif;

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  appliquerCoordonnees();
  appliquerCamp();
  lancerLibre();
})();
