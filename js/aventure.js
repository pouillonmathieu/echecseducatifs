/* L'aventure : une initiation aux échecs pas à pas, avec les mini-jeux du site.
   Pom' suit un chemin découpé en chapitres ; chaque arrêt est une épreuve (une leçon ou un mini-jeu aux réglages
   imposés), réussie pour passer à la suivante. Les épreuves donnent de l'expérience (XP) ; les coffres du chemin
   donnent des pièces et des boosters (XP × 1,5, × 2 ou × 2,5 pendant 1 à 3 épreuves), qu'on achète aussi à la boutique.
   - La carte : aventure/index.html (aventure/carte.js) ; les leçons : aventure/lecon.html (aventure/lecon.js).
   - Une épreuve s'ouvre avec ?aventure=<id> dans l'adresse du jeu. Ce fichier, chargé avant le script du jeu, met
     alors Aventure.epreuve (les réglages imposés) ; le jeu s'y plie, puis appelle Aventure.terminer({ reussi, etoiles })
     à la fin : la fenêtre de l'aventure montre le résultat et ce qu'on a gagné, et ramène à la carte.
   - La progression est gardée dans le navigateur (clé echecs.aventure) : comme tous les réglages, elle suit le compte
     quand on est connecté (js/compte.js). */
(function () {
  const EN = document.documentElement.lang === 'en';
  const t = (fr, en) => (EN ? en : fr);
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const RACINE = SRC.split('?')[0].replace(/js\/aventure\.js$/, '');

  // ---------- Le chemin ----------
  // une épreuve : { id, jeu, … réglages } ; un coffre : { coffre: id } (grand : celui de la fin du chapitre)
  // jeux : lecon (piece), crok / labyrinthe (pieces, niveau ; défi de 5), mots (termes), roi (equipe, niveau),
  // tours (camp, niveau) ; revision : une épreuve déjà vue dans un chapitre précédent ; boss : la dernière du chapitre
  const CHAPITRES = [
    {
      id: 'tour', titre: ['La tour', 'The rook'], piece: 'tour', badge: ['Maître de la tour', 'Rook master'],
      etapes: [
        { id: 'tour-lecon', jeu: 'lecon', lecon: 'tour' },
        { id: 'tour-crok-1', jeu: 'crok', pieces: ['tour'], niveau: 'facile' },
        { id: 'tour-laby-1', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'facile' },
        { id: 'tour-mots', jeu: 'mots', termes: ['tour', 'rangee', 'colonne'] },
        { coffre: 'tour-c1' },
        { id: 'tour-crok-2', jeu: 'crok', pieces: ['tour'], niveau: 'moyen' },
        { id: 'tour-laby-2', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'moyen' },
        { id: 'roi-lecon', jeu: 'lecon', lecon: 'roi' },
        { id: 'tour-roi-1', jeu: 'roi', equipe: 'tours', niveau: 'facile' },
        { coffre: 'tour-c2' },
        { id: 'tour-crok-3', jeu: 'crok', pieces: ['tour'], niveau: 'difficile' },
        { id: 'tour-laby-3', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'difficile' },
        { id: 'tour-roi-2', jeu: 'roi', equipe: 'tours', niveau: 'facile' },
        { coffre: 'tour-c3' },
        { id: 'tour-roi-3', jeu: 'roi', equipe: 'tours', niveau: 'difficile', boss: true },
        { coffre: 'tour-fin', grand: true },
      ],
    },
    {
      id: 'fou', titre: ['Le fou', 'The bishop'], piece: 'fou', badge: ['Maître du fou', 'Bishop master'],
      etapes: [
        { id: 'fou-lecon', jeu: 'lecon', lecon: 'fou' },
        { id: 'fou-crok-1', jeu: 'crok', pieces: ['fou'], niveau: 'facile' },
        { id: 'fou-laby-1', jeu: 'labyrinthe', pieces: ['fou'], niveau: 'facile' },
        { id: 'fou-mots', jeu: 'mots', termes: ['fou', 'diagonale', 'case'] },
        { coffre: 'fou-c1' },
        { id: 'fou-crok-2', jeu: 'crok', pieces: ['fou'], niveau: 'moyen' },
        { id: 'fou-laby-2', jeu: 'labyrinthe', pieces: ['fou'], niveau: 'moyen' },
        { id: 'fou-roi-1', jeu: 'roi', equipe: 'fous4', niveau: 'facile' },
        { coffre: 'fou-c2' },
        { id: 'fou-rev-crok', jeu: 'crok', pieces: ['tour'], niveau: 'difficile', revision: true },
        { id: 'fou-rev-laby', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'difficile', revision: true },
        { id: 'fou-rev-roi', jeu: 'roi', equipe: 'tours', niveau: 'difficile', revision: true },
        { coffre: 'fou-c3' },
        { id: 'fou-crok-3', jeu: 'crok', pieces: ['fou'], niveau: 'difficile' },
        { id: 'fou-laby-3', jeu: 'labyrinthe', pieces: ['fou'], niveau: 'difficile', boss: true },
        { coffre: 'fou-fin', grand: true },
      ],
    },
    {
      id: 'tours-fous', titre: ['Tours et fous', 'Rooks and bishops'], piece: 'tour-fou', badge: ['Chef d\'équipe', 'Team captain'],
      etapes: [
        { id: 'tf-tours-1', jeu: 'tours', camp: 'tours', niveau: 'facile' },
        { id: 'tf-roi-1', jeu: 'roi', equipe: 'tour-fous', niveau: 'facile' },
        { id: 'tf-rev-crok', jeu: 'crok', pieces: ['tour', 'fou'], niveau: 'difficile', revision: true },
        { coffre: 'tf-c1' },
        { id: 'tf-tours-2', jeu: 'tours', camp: 'fous', niveau: 'facile' },
        { id: 'tf-roi-2', jeu: 'roi', equipe: 'fous4', niveau: 'facile' },
        { id: 'tf-rev-laby', jeu: 'labyrinthe', pieces: ['tour', 'fou'], niveau: 'difficile', revision: true },
        { coffre: 'tf-c2' },
        { id: 'tf-tours-3', jeu: 'tours', camp: 'tours', niveau: 'difficile' },
        { id: 'tf-roi-3', jeu: 'roi', equipe: 'fous', niveau: 'facile' },
        { id: 'tf-rev-mots', jeu: 'mots', termes: ['tour', 'rangee', 'colonne', 'fou', 'diagonale', 'case'], revision: true },
        { coffre: 'tf-c3' },
        { id: 'tf-tours-4', jeu: 'tours', camp: 'fous', niveau: 'difficile' },
        { id: 'tf-roi-4', jeu: 'roi', equipe: 'tour-fous', niveau: 'difficile', boss: true },
        { coffre: 'tf-fin', grand: true },
      ],
    },
  ];
  // tout le chemin, dans l'ordre : chaque élément sait son chapitre
  const CHEMIN = [];
  CHAPITRES.forEach((ch, n) => ch.etapes.forEach((e) => CHEMIN.push({ ...e, chapitre: ch.id, numChapitre: n })));
  const parId = new Map(CHEMIN.map((e) => [e.id || e.coffre, e]));
  const DEFIS = 5;  // énigmes par épreuve de Crok'Pom' et du labyrinthe
  const REUSSITE = 3; // bonnes réponses pour réussir

  // ---------- La progression ----------
  // { etapes: { id: étoiles (1 à 3) }, coffres: [id], xp, pieces, booster: { x, n } | null, badges: [chapitre] }
  const CLE = 'echecs.aventure';
  const vide = () => ({ etapes: {}, coffres: [], xp: 0, pieces: 0, booster: null, badges: [] });
  function lire() {
    try {
      const e = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (e && typeof e === 'object') return { ...vide(), ...e };
    } catch (err) { /* rien */ }
    return vide();
  }
  function ecrire(e) { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch (err) { /* stockage indisponible */ } }

  const reussie = (e, id) => (e.etapes[id] || 0) >= 1;
  // une épreuve (ou un coffre) est ouverte quand tout ce qui la précède est réussi (les coffres n'empêchent pas d'avancer)
  function ouverte(id, e = lire()) {
    for (const x of CHEMIN) {
      if ((x.id || x.coffre) === id) return true;
      if (x.id && !reussie(e, x.id)) return false;
    }
    return false;
  }
  // la prochaine épreuve à faire (null : l'aventure est finie)
  const prochaine = (e = lire()) => CHEMIN.find((x) => x.id && !reussie(e, x.id)) || null;
  // niveau d'après l'expérience (comme les jeux : 1 au départ, puis 40, 160, 360, 640… XP)
  const niveau = (xp) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 40));
  const seuil = (n) => 40 * (n - 1) * (n - 1);

  // ---------- Récompenses ----------
  // une épreuve réussie : 10 XP par étoile, + 10 la première fois (moitié quand on la refait) ; le booster multiplie
  // et s'use d'une épreuve ; 5 pièces la première fois
  function recompenser(id, etoiles, reussi) {
    const e = lire();
    const avant = e.etapes[id] || 0;
    const g = { xp: 0, base: 0, x: 1, pieces: 0, premiere: false, mieux: etoiles > avant, niveauAvant: niveau(e.xp) };
    if (reussi) {
      g.premiere = !avant;
      g.base = g.premiere ? 10 * etoiles + 10 : 5 * etoiles;
      if (e.booster && e.booster.n > 0) {
        g.x = e.booster.x;
        e.booster.n--;
        if (e.booster.n <= 0) e.booster = null;
      }
      g.xp = Math.round(g.base * g.x);
      g.pieces = g.premiere ? 5 : 0;
      e.etapes[id] = Math.max(avant, etoiles);
      e.xp += g.xp;
      e.pieces += g.pieces;
      ecrire(e);
    }
    g.niveau = niveau(e.xp);
    g.booster = e.booster;
    return g;
  }
  // un coffre : des pièces, parfois un booster ; le grand coffre de fin de chapitre donne aussi le badge
  function ouvrirCoffre(id) {
    const e = lire();
    const c = parId.get(id);
    if (!c || !c.coffre || e.coffres.includes(id) || !ouverte(id, e)) return null;
    const g = { pieces: 0, booster: null, badge: null };
    if (c.grand) {
      g.pieces = 60;
      if (!e.booster) g.booster = { x: 2, n: 3 }; else g.pieces += 40;
      g.badge = c.chapitre;
      if (!e.badges.includes(c.chapitre)) e.badges.push(c.chapitre);
    } else if (!e.booster && Math.random() < 0.35) {
      g.pieces = 15;
      g.booster = { x: 1.5, n: 2 };
    } else {
      g.pieces = 20 + 5 * Math.floor(Math.random() * 4);
    }
    e.pieces += g.pieces;
    if (g.booster) e.booster = { ...g.booster };
    e.coffres.push(id);
    ecrire(e);
    return g;
  }
  // la boutique : un booster à la fois
  const BOUTIQUE = [
    { x: 1.5, n: 1, prix: 15 }, { x: 1.5, n: 2, prix: 25 }, { x: 1.5, n: 3, prix: 35 },
    { x: 2, n: 1, prix: 25 }, { x: 2, n: 2, prix: 45 }, { x: 2, n: 3, prix: 60 },
    { x: 2.5, n: 1, prix: 35 }, { x: 2.5, n: 2, prix: 60 }, { x: 2.5, n: 3, prix: 85 },
  ];
  function acheter(i) {
    const e = lire();
    const b = BOUTIQUE[i];
    if (!b || e.booster || e.pieces < b.prix) return false;
    e.pieces -= b.prix;
    e.booster = { x: b.x, n: b.n };
    ecrire(e);
    return true;
  }
  const fois = (x) => '×' + String(x).replace('.', EN ? '.' : ',');

  // ---------- Adresses ----------
  const carte = (fait) => `${RACINE}${EN ? 'en/' : ''}aventure/index.html${fait ? '?fait=' + encodeURIComponent(fait) : ''}`;
  const adresse = (x) => (x.jeu === 'lecon'
    ? `${RACINE}${EN ? 'en/' : ''}aventure/lecon.html?aventure=${x.id}`
    : `${RACINE}${EN ? 'en/' : ''}jeux/${x.jeu}/index.html?aventure=${x.id}`);

  // ---------- Les noms des épreuves ----------
  const NOMS_PIECES = { tour: ['la tour', 'the rook'], fou: ['le fou', 'the bishop'], roi: ['le roi', 'the king'] };
  const NIVEAUX = { facile: ['facile', 'easy'], moyen: ['moyen', 'medium'], difficile: ['difficile', 'hard'] };
  const EQUIPES = {
    tours: ['deux tours', 'two rooks'], fous4: ['quatre fous', 'four bishops'], fous: ['trois fous', 'three bishops'],
    'tour-fous': ['une tour et deux fous', 'a rook and two bishops'],
  };
  const tr = (paire) => (EN ? paire[1] : paire[0]);
  const piecesTexte = (p) => p.map((x) => tr(NOMS_PIECES[x])).join(t(' ou ', ' or '));
  function nomEpreuve(x) {
    switch (x.jeu) {
      case 'lecon': return t(`Découvre ${tr(NOMS_PIECES[x.lecon])}`, `Meet ${tr(NOMS_PIECES[x.lecon])}`);
      case 'crok': return EN ? 'Chomp\'Pom\'' : 'Crok\'Pom\'';
      case 'labyrinthe': return t('Le labyrinthe', 'The maze');
      case 'mots': return t('Comment ça s\'appelle ?', 'What\'s it called?');
      case 'roi': return t('Capture le roi', 'Capture the king');
      case 'tours': return t('Tours contre fous', 'Rooks vs bishops');
      default: return '';
    }
  }
  function detailEpreuve(x) {
    switch (x.jeu) {
      case 'lecon': return x.lecon === 'roi' ? t('Comment il se déplace, et pourquoi on le chasse', 'How it moves, and why we hunt it') : t('Comment elle se déplace', 'How it moves');
      case 'crok': case 'labyrinthe': return t(`Avec ${piecesTexte(x.pieces)} · ${tr(NIVEAUX[x.niveau])} · ${DEFIS} énigmes`, `With ${piecesTexte(x.pieces)} · ${tr(NIVEAUX[x.niveau])} · ${DEFIS} puzzles`);
      case 'mots': return t(`${x.termes.length} mots à écrire`, `${x.termes.length} words to write`);
      case 'roi': return t(`Avec ${tr(EQUIPES[x.equipe])} · ${tr(NIVEAUX[x.niveau])}`, `With ${tr(EQUIPES[x.equipe])} · ${tr(NIVEAUX[x.niveau])}`);
      case 'tours': return t(`Tu joues ${x.camp === 'tours' ? 'les tours' : 'les fous'} · ${tr(NIVEAUX[x.niveau])}`, `You play the ${x.camp === 'tours' ? 'rooks' : 'bishops'} · ${tr(NIVEAUX[x.niveau])}`);
      default: return '';
    }
  }
  function butEpreuve(x) {
    switch (x.jeu) {
      case 'crok': return t(`Réussis ${REUSSITE} énigmes sur ${DEFIS} : toutes les pommes, un coup par pomme.`, `Solve ${REUSSITE} puzzles out of ${DEFIS}: all the apples, one move per apple.`);
      case 'labyrinthe': return t(`Réussis ${REUSSITE} labyrinthes sur ${DEFIS} par le chemin le plus court.`, `Solve ${REUSSITE} mazes out of ${DEFIS} by the shortest path.`);
      case 'mots': return t('Trouve au moins la moitié des mots.', 'Find at least half of the words.');
      case 'roi': return t('Capture le roi noir.', 'Capture the black king.');
      case 'tours': return x.camp === 'tours' ? t('Prends 3 fous avant qu\'ils prennent 2 tours.', 'Take 3 bishops before they take 2 rooks.') : t('Prends 2 tours avant qu\'elles prennent 3 fous.', 'Take 2 rooks before they take 3 bishops.');
      case 'lecon': return t('Écoute Pom\', puis réponds à ses questions.', 'Listen to Pom\', then answer his questions.');
      default: return '';
    }
  }

  // ---------- Dans un jeu : l'épreuve du moment ----------
  const parametre = new URLSearchParams(location.search).get('aventure');
  let epreuve = null;
  if (parametre) {
    const x = parId.get(parametre);
    const ici = x && x.id && (x.jeu === 'lecon' ? /\/aventure\/lecon\.html$/.test(location.pathname) : location.pathname.includes(`/jeux/${x.jeu}/`));
    if (ici && ouverte(x.id)) {
      epreuve = { ...x, nb: DEFIS, reussite: REUSSITE };
      document.documentElement.dataset.aventure = x.jeu;
    } else if (ici) {
      location.replace(carte()); // pas encore ouverte : retour à la carte
    }
  }

  const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8Z"/></svg>';
  const ICONE_CARTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2Z"/><path d="M9 4.5v13M15 6.5v13"/></svg>';
  const ICONE_PIECE = '<svg viewBox="0 0 24 24" class="ico-piece-or" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z"/></svg>';
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // le bouton « carte » remplace celui de l'accueil, en haut à gauche
  function installer() {
    if (!epreuve) return;
    const barre = document.querySelector('header.barre');
    if (barre && !document.getElementById('btn-carte')) {
      const a = document.createElement('a');
      a.id = 'btn-carte';
      a.className = 'bouton-icone';
      a.href = carte();
      a.title = t('Retour à la carte de l\'aventure', 'Back to the adventure map');
      a.setAttribute('aria-label', a.title);
      a.innerHTML = ICONE_CARTE;
      barre.prepend(a);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();

  // la fin de l'épreuve : r = { reussi, etoiles (1 à 3 si réussi), resume (une phrase : le score) }
  let termine = false;
  function terminer(r) {
    if (!epreuve || termine) return;
    termine = true;
    const etoiles = r.reussi ? Math.max(1, Math.min(3, r.etoiles | 0)) : 0;
    const g = recompenser(epreuve.id, etoiles, r.reussi);
    if (window.Compte && window.Compte.noter) window.Compte.noter({ xp: g.xp, parties: 1, reussites: r.reussi ? 1 : 0, etoiles });
    const S = window.Sons;
    const voile = document.createElement('div');
    voile.className = 'voile fin-aventure';
    const gains = r.reussi ? [
      `<span class="gain gain-xp"><b>+${g.xp}</b> XP${g.x > 1 ? ` <small>(${fois(g.x)})</small>` : ''}</span>`,
      g.pieces ? `<span class="gain gain-pieces">${ICONE_PIECE}<b>+${g.pieces}</b></span>` : '',
    ].join('') : '';
    const monte = r.reussi && g.niveau > g.niveauAvant;
    const fin = epreuve.boss && r.reussi;
    voile.innerHTML = `<div class="pluie" aria-hidden="true"></div>
      <div class="carte-resultats" role="dialog" aria-modal="true" aria-labelledby="fin-aventure-titre">
        <div class="etoiles" aria-hidden="true">${ETOILE}${ETOILE}${ETOILE}</div>
        <h2 id="fin-aventure-titre" class="res-titre">${r.reussi ? (fin ? t('Chapitre terminé !', 'Chapter complete!') : etoiles === 3 ? t('Parfait !', 'Perfect!') : t('Réussi !', 'Passed!')) : t('Presque !', 'Almost!')}</h2>
        ${r.resume ? `<p class="fin-resume">${r.resume}</p>` : ''}
        ${r.reussi ? `<p class="gains">${gains}</p>` : `<p class="fin-but">${echapper(butEpreuve(epreuve))}<br>${t('Tu peux réessayer autant de fois que tu veux.', 'You can try again as many times as you like.')}</p>`}
        ${monte ? `<p class="fin-niveau">${t(`Niveau ${g.niveau} !`, `Level ${g.niveau}!`)}</p>` : ''}
        ${r.reussi && g.booster ? `<p class="fin-booster">${t(`Booster ${fois(g.booster.x)} : encore ${g.booster.n} épreuve${g.booster.n > 1 ? 's' : ''}`, `${fois(g.booster.x)} booster: ${g.booster.n} more challenge${g.booster.n > 1 ? 's' : ''}`)}</p>` : ''}
        <div class="res-actions">
          ${r.reussi
    ? `<a class="bouton-principal" id="btn-continuer" href="${carte(epreuve.id)}">${ICONE_CARTE}${t('Continuer', 'Continue')}</a>
             <button class="bouton-secondaire" type="button" id="btn-refaire">${t('Refaire', 'Play again')}</button>`
    : `<button class="bouton-principal" type="button" id="btn-refaire">${t('Réessayer', 'Try again')}</button>
             <a class="bouton-secondaire" href="${carte()}">${ICONE_CARTE}${t('Retour à la carte', 'Back to the map')}</a>`}
        </div>
      </div>`;
    document.body.appendChild(voile);
    voile.querySelectorAll('.etoiles svg').forEach((s, i) => { s.classList.toggle('pleine', i < etoiles); s.style.animationDelay = `${400 + i * 220}ms`; });
    voile.querySelector('#btn-refaire').addEventListener('click', () => location.reload());
    (voile.querySelector('#btn-continuer') || voile.querySelector('#btn-refaire')).focus({ preventScroll: true });
    if (r.reussi) {
      if (window.UI) window.UI.lancerPluie(voile.querySelector('.pluie'), etoiles === 3 ? 70 : 45);
      if (S) S.victoire();
    } else if (S) S.echec();
    if (window.Pom) window.Pom.resultat(etoiles);
  }

  window.Aventure = {
    CHAPITRES, CHEMIN, DEFIS, REUSSITE, BOUTIQUE,
    get epreuve() { return epreuve; },
    lire, ecrire, ouverte, prochaine, niveau, seuil, recompenser, ouvrirCoffre, acheter, fois,
    carte, adresse, nomEpreuve, detailEpreuve, butEpreuve, terminer, t, EN, RACINE,
    // pour les tests : tout effacer
    effacer: () => ecrire(vide()),
  };
})();
