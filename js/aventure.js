/* L'aventure : une initiation aux échecs pas à pas, avec les mini-jeux du site.
   Pom' suit un chemin découpé en chapitres ; chaque arrêt est une épreuve (une leçon ou un mini-jeu aux réglages
   imposés), réussie pour passer à la suivante. Les épreuves donnent de l'expérience (XP) ; les coffres du chemin
   donnent des pièces ou un booster (XP × 1,5, × 2 ou × 2,5 pendant 1 à 3 épreuves), qu'on achète aussi à la boutique.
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
  // jeux : lecon (piece), crok / labyrinthe (pieces, niveau ; défi de 5 ; difficileApres : après n parties réussies,
  // on passe au niveau difficile), mots (termes), roi (equipe, niveau),
  // tours (camp, niveau) ; revision : une épreuve déjà vue dans un chapitre précédent ; boss : la dernière du chapitre
  const CHAPITRES = [
    {
      id: 'tour', titre: ['La tour', 'The rook'], piece: 'tour', couleur: '#2F8F5B', badge: ['Maître de la tour', 'Rook master'],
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
        { id: 'tour-crok-3', jeu: 'crok', pieces: ['tour'], niveau: 'moyen' },
        { id: 'tour-laby-3', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'difficile' },
        { id: 'tour-roi-2', jeu: 'roi', equipe: 'tours', niveau: 'facile' },
        { coffre: 'tour-c3' },
        { id: 'tour-roi-3', jeu: 'roi', equipe: 'tours', niveau: 'difficile', boss: true },
        { coffre: 'tour-fin', grand: true },
      ],
    },
    {
      id: 'fou', titre: ['Le fou', 'The bishop'], piece: 'fou', couleur: '#3D72B0', badge: ['Maître du fou', 'Bishop master'],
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
        { id: 'fou-rev-crok', jeu: 'crok', pieces: ['tour'], niveau: 'moyen', difficileApres: 3, revision: true },
        { id: 'fou-rev-laby', jeu: 'labyrinthe', pieces: ['tour'], niveau: 'difficile', revision: true },
        { id: 'fou-rev-roi', jeu: 'roi', equipe: 'tours', niveau: 'difficile', revision: true },
        { coffre: 'fou-c3' },
        { id: 'fou-crok-3', jeu: 'crok', pieces: ['fou'], niveau: 'moyen', difficileApres: 3 },
        { id: 'fou-laby-3', jeu: 'labyrinthe', pieces: ['fou'], niveau: 'difficile', boss: true },
        { coffre: 'fou-fin', grand: true },
      ],
    },
    {
      id: 'tours-fous', titre: ['Tours et fous', 'Rooks and bishops'], piece: 'tour-fou', couleur: '#8A55B8', badge: ['Chef d\'équipe', 'Team leader'],
      etapes: [
        { id: 'tf-tours-1', jeu: 'tours', camp: 'tours', niveau: 'facile' },
        { id: 'tf-roi-1', jeu: 'roi', equipe: 'tour-fous', niveau: 'facile' },
        { id: 'tf-rev-crok', jeu: 'crok', pieces: ['tour', 'fou'], niveau: 'moyen', difficileApres: 2, revision: true },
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
    {
      // la dame : une tour et un fou à la fois ; des révisions faciles après le premier coffre, plus dures avant la fin
      id: 'dame', titre: ['La dame', 'The queen'], piece: 'dame', couleur: '#C2415B', badge: ['Maître de la dame', 'Queen master'],
      etapes: [
        { id: 'dame-lecon', jeu: 'lecon', lecon: 'dame' },
        { id: 'dame-crok-1', jeu: 'crok', pieces: ['dame'], niveau: 'facile' },
        { id: 'dame-laby-1', jeu: 'labyrinthe', pieces: ['dame'], niveau: 'facile' },
        { id: 'dame-mots', jeu: 'mots', termes: ['dame', 'rangee', 'colonne', 'diagonale'] },
        { coffre: 'dame-c1' },
        { id: 'dame-rev-laby', jeu: 'labyrinthe', pieces: ['tour', 'fou'], niveau: 'moyen', revision: true },
        { id: 'dame-rev-roi', jeu: 'roi', equipe: 'tours', niveau: 'facile', revision: true },
        { id: 'dame-rev-tours', jeu: 'tours', camp: 'tours', niveau: 'facile', revision: true },
        { coffre: 'dame-c2' },
        { id: 'dame-crok-2', jeu: 'crok', pieces: ['dame'], niveau: 'moyen' },
        { id: 'dame-laby-2', jeu: 'labyrinthe', pieces: ['dame'], niveau: 'moyen' },
        { id: 'dame-roi-1', jeu: 'roi', equipe: 'dames', niveau: 'facile' },
        { coffre: 'dame-c3' },
        { id: 'dame-rev-tours-2', jeu: 'tours', camp: 'fous', niveau: 'difficile', revision: true },
        { id: 'dame-rev-crok', jeu: 'crok', pieces: ['tour', 'fou'], niveau: 'moyen', difficileApres: 2, revision: true },
        { id: 'dame-rev-roi-2', jeu: 'roi', equipe: 'tour-fous', niveau: 'difficile', revision: true },
        { coffre: 'dame-c4' },
        { id: 'dame-laby-3', jeu: 'labyrinthe', pieces: ['dame'], niveau: 'moyen', difficileApres: 2 },
        { id: 'dame-crok-3', jeu: 'crok', pieces: ['dame'], niveau: 'moyen', difficileApres: 3 },
        { id: 'dame-roi-2', jeu: 'roi', equipe: 'roi-dame', niveau: 'difficile', boss: true },
        { coffre: 'dame-fin', grand: true },
      ],
    },
  ];
  // tout le chemin, dans l'ordre : chaque élément sait son chapitre
  const CHEMIN = [];
  CHAPITRES.forEach((ch, n) => ch.etapes.forEach((e) => CHEMIN.push({ ...e, cle: e.id || e.coffre, chapitre: ch.id, numChapitre: n })));
  const parId = new Map(CHEMIN.map((e) => [e.cle, e]));
  const DEFIS = 5;  // parties par épreuve de Crok'Pom' et du labyrinthe
  const REUSSITE = 3; // bonnes réponses pour réussir

  // ---------- La progression ----------
  // { etapes: { id: étoiles (1 à 3) }, coffres: [id], xp, pieces, booster: { x, n } | null, badges: [chapitre],
  //   badgesLe: { chapitre: date (ms) où le badge a été gagné }, tutos: [jeu] (les jeux dont on a vu le tutoriel) }
  const CLE = 'echecs.aventure';
  const vide = () => ({ etapes: {}, coffres: [], xp: 0, pieces: 0, booster: null, badges: [], badgesLe: {}, tutos: [] });
  function lire() {
    try {
      const e = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (e && typeof e === 'object') return { ...vide(), ...e };
    } catch (err) { /* rien */ }
    return vide();
  }
  function ecrire(e) { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch (err) { /* stockage indisponible */ } }

  // Copie de test seulement (https://pomchess.app/test/, ou en local) : un réglage de la carte « Tout débloquer »
  // ouvre toutes les épreuves et tous les coffres, sans rien marquer comme fait (clé echecs.aventure.test). Sur le
  // site public, il n'existe pas, même si ce code y arrive.
  const COPIE_TEST = /^\/test\//.test(location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function toutDebloque() {
    if (!COPIE_TEST) return false;
    try { return localStorage.getItem('echecs.aventure.test') === 'tout'; } catch (err) { return false; }
  }
  function debloquerTout(oui) {
    try { if (oui) localStorage.setItem('echecs.aventure.test', 'tout'); else localStorage.removeItem('echecs.aventure.test'); } catch (err) { /* rien */ }
  }

  const reussie = (e, id) => (e.etapes[id] || 0) >= 1;
  const fait = (e, x) => (x.id ? reussie(e, x.id) : e.coffres.includes(x.coffre));
  // une épreuve (ou un coffre) est ouverte quand tout ce qui la précède est fait : épreuves réussies, coffres ouverts
  // (Pom' s'arrête devant un coffre : il faut l'ouvrir pour continuer)
  function ouverte(id, e = lire()) {
    if (toutDebloque()) return parId.has(id);
    for (const x of CHEMIN) {
      if (x.cle === id) return true;
      if (!fait(e, x)) return false;
    }
    return false;
  }
  // le prochain arrêt : une épreuve à réussir ou un coffre à ouvrir (null : l'aventure est finie)
  const prochaine = (e = lire()) => CHEMIN.find((x) => !fait(e, x)) || null;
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
  // un coffre : des pièces OU un booster (seulement si l'on n'en a pas déjà un) ; le grand coffre de fin de chapitre
  // donne aussi le badge
  function ouvrirCoffre(id) {
    const e = lire();
    const c = parId.get(id);
    if (!c || !c.coffre || e.coffres.includes(id) || !ouverte(id, e)) return null;
    const g = { pieces: 0, booster: null, badge: null };
    if (c.grand) {
      if (!e.booster) g.booster = { x: 2.5, n: 3 }; else g.pieces = 100;
      g.badge = c.chapitre;
      if (!e.badges.includes(c.chapitre)) { e.badges.push(c.chapitre); e.badgesLe = { ...(e.badgesLe || {}), [c.chapitre]: Date.now() }; }
    } else if (!e.booster && Math.random() < 0.35) {
      g.booster = Math.random() < 0.5 ? { x: 1.5, n: 2 } : { x: 2, n: 1 };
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
  const NOMS_PIECES = { tour: ['la tour', 'the rook'], fou: ['le fou', 'the bishop'], roi: ['le roi', 'the king'], dame: ['la dame', 'the queen'] };
  const NIVEAUX = { facile: ['facile', 'easy'], moyen: ['moyen', 'medium'], difficile: ['difficile', 'hard'] };
  const EQUIPES = {
    tours: ['deux tours', 'two rooks'], fous4: ['quatre fous', 'four bishops'], fous: ['trois fous', 'three bishops'],
    'tour-fous': ['une tour et deux fous', 'a rook and two bishops'], dames: ['deux dames', 'two queens'],
    'roi-dame': ['un roi et une dame', 'a king and a queen'],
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
      case 'lecon': return x.lecon === 'roi' ? t('Comment il se déplace, et pourquoi on le chasse', 'How it moves, and why we hunt it')
        : x.lecon === 'fou' ? t('Comment il se déplace', 'How it moves') : t('Comment elle se déplace', 'How it moves');
      case 'crok': {
        const niv = x.difficileApres ? t('moyen, puis difficile', 'medium, then hard') : tr(NIVEAUX[x.niveau]);
        return t(`Avec ${piecesTexte(x.pieces)} · ${niv} · ${DEFIS} parties`, `With ${piecesTexte(x.pieces)} · ${niv} · ${DEFIS} rounds`);
      }
      case 'labyrinthe': {
        const niv = x.difficileApres ? t('moyen, puis difficile', 'medium, then hard') : tr(NIVEAUX[x.niveau]);
        return t(`Avec ${piecesTexte(x.pieces)} · ${niv} · ${DEFIS} labyrinthes`, `With ${piecesTexte(x.pieces)} · ${niv} · ${DEFIS} mazes`);
      }
      case 'mots': return t(`${x.termes.length} mots à écrire`, `${x.termes.length} words to write`);
      case 'roi': return t(`Avec ${tr(EQUIPES[x.equipe])} · ${tr(NIVEAUX[x.niveau])}`, `With ${tr(EQUIPES[x.equipe])} · ${tr(NIVEAUX[x.niveau])}`);
      case 'tours': return t(`Tu joues ${x.camp === 'tours' ? 'les tours' : 'les fous'} · ${tr(NIVEAUX[x.niveau])}`, `You play the ${x.camp === 'tours' ? 'rooks' : 'bishops'} · ${tr(NIVEAUX[x.niveau])}`);
      default: return '';
    }
  }
  function butEpreuve(x) {
    switch (x.jeu) {
      case 'crok': return t(`Réussis ${REUSSITE} parties sur ${DEFIS} : toutes les pommes, un coup par pomme.`, `Win ${REUSSITE} rounds out of ${DEFIS}: all the apples, one move per apple.`);
      case 'labyrinthe': return t(`Réussis ${REUSSITE} labyrinthes sur ${DEFIS} par le chemin le plus court.`, `Solve ${REUSSITE} mazes out of ${DEFIS} by the shortest path.`);
      case 'mots': return t('Écris chaque mot. Une étoile s\'en va seulement quand tu te trompes 3 fois de suite.', 'Write each word. You only lose a star when you get it wrong 3 times in a row.');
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
  // la pièce (une pomme sur une pièce d'or) et le booster (un éclair) : dessins de Mathieu, aventure/piece.webp et
  // aventure/booster.webp (sources dans outils/logos/sources/)
  const ICONE_PIECE = `<img class="ico-piece-or" src="${RACINE}aventure/piece.webp" alt="" aria-hidden="true" draggable="false">`;
  const ICONE_BOOSTER = `<img class="ico-booster" src="${RACINE}aventure/booster.webp" alt="" aria-hidden="true" draggable="false">`;
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Le tutoriel d'un jeu, la première fois qu'il apparaît dans l'aventure ----------
  // Pom' présente le jeu en quelques étapes : la zone dont il parle est mise en lumière, le texte est lu à voix haute
  // (js/parole.js), et il fait une petite démonstration sur le vrai échiquier (il joue un coup, touche une pièce…).
  // Ensuite, l'épreuve repart de zéro (la page se recharge) ; le jeu est noté dans e.tutos. Pendant le tutoriel, le
  // jeu ne se joue pas (le voile prend les touchers ; rien n'est compté : terminer() ne fait rien). Le bouton « ? » le relance.
  const COL = 'abcdefgh';
  const caseDe = (n) => COL[n & 7] + ((n >> 3) + 1);
  // pendant une visite guidée, le doigt va d'abord sur l'élément, puis Pom' le touche
  const cliquer = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    if (!enVisite || !replacer) { el.click(); return; }
    doigtDemo = el; replacer();
    setTimeout(() => el.click(), 450);
  };
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  // (Tours contre fous : la première fois qu'on joue les fous, un mini-tutoriel, si l'on a déjà vu celui des tours)
  const cleTuto = (x) => (x.jeu === 'tours' && x.camp === 'fous' ? 'tours-fous' : x.jeu);
  // la dernière étape d'un mini-jeu qui a des défis : le bouton « Défis » (les défis rapportent de l'XP : gagnerXp)
  const ETAPE_DEFI = () => ({ cible: '#btn-defis', texte: t('Assez d\'entraînement ? Passe au mode défi pour gagner des points d\'expérience ! À toi !', 'Had enough practice? Switch to challenge mode to earn experience points! Your turn!') });
  // le doigt sur une case de l'échiquier (nom « e4 », ou numéro 0-63)
  const surCase = (c) => () => (c = typeof c === 'function' ? c() : c, c == null ? null : document.querySelector(`#echiquier [data-case="${typeof c === 'number' ? caseDe(c) : c}"]`));
  function tutoriel(x, complet = false) {
    // en mini-jeu (hors de l'aventure) : les mêmes étapes, sans les parties de l'épreuve ; la dernière montre les
    // réglages (le bouton en haut à droite), où l'on change de niveau
    if (x.libre) {
      // (les sélecteurs sont en haut de l'écran, à côté de « Défis » : Pom' les montre eux, pas le bouton des réglages)
      const LIBRE = {
        crok: ['#choix-piece, #choix-difficulte', t('En haut, tu choisis la pièce et le niveau : plus il y a de pommes, plus c\'est difficile.', 'At the top, you choose the piece and the level: the more apples, the harder it is.')],
        labyrinthe: ['#choix-piece, #choix-obstacle, #choix-difficulte', t('En haut, tu choisis la pièce, les obstacles et le niveau.', 'At the top, you choose the piece, the obstacles and the level.')],
        mots: ['.choix-langue, #reg-niveau', t('En haut, tu choisis la langue et le niveau.', 'At the top, you choose the language and the level.')],
        roi: ['#reg-equipe, #reg-niveau', t('En haut, tu choisis ton équipe et le niveau du roi noir.', 'At the top, you choose your team and the black king\'s level.')],
        tours: ['#reg-camp, #reg-niveau', t('En haut, tu choisis ton camp, les tours ou les fous, et le niveau.', 'At the top, you choose your side, rooks or bishops, and the level.')],
      };
      const SANS_FIN = {
        '#mot': t('Une lettre fausse ? La case tremble : essaie une autre lettre.', 'A wrong letter? The box shakes: try another letter.'),
        '.panneau-roi .compteur, #bareme': t('Moins tu joues de coups, plus tu gagnes d\'étoiles.', 'The fewer moves you play, the more stars you win.'),
        '.restes': t('Ici, tu vois combien de pièces il reste à prendre, de chaque côté.', 'Here you see how many pieces are left to take, on each side.'),
      };
      if (!LIBRE[x.jeu]) return window.TutosLibres && window.TutosLibres[x.jeu] ? window.TutosLibres[x.jeu]() : null; // (les autres jeux : js/tutos.js)
      const l = tutoriel({ ...x, libre: false }, true);
      if (!l) return null;
      return [...l.filter((e) => e.cible !== '#points').map((e) => (SANS_FIN[e.cible] ? { ...e, texte: SANS_FIN[e.cible] } : e)),
        { cible: LIBRE[x.jeu][0], texte: LIBRE[x.jeu][1] }, ETAPE_DEFI()];
    }
    const moi = x.jeu === 'tours' ? (x.camp === 'tours' ? 'les tours' : 'les fous') : '';
    if (x.jeu === 'tours' && x.camp === 'fous' && !complet && (lire().tutos || []).includes('tours')) {
      return [
        { cible: '#echiquier', texte: t('Cette fois, tu joues avec <b>les fous</b> ! Capture <b>deux tours</b> avant que les tours ne prennent <b>trois</b> de tes fous.', 'This time, you play the <b>bishops</b>! Capture <b>two rooks</b> before the rooks take <b>three</b> of your bishops.') },
        { cible: '.restes', texte: t(`Ici, tu vois combien de pièces il reste à prendre, de chaque côté. À toi, ${moi} !`, `Here you see how many pieces are left to take, on each side. Your turn!`) },
      ];
    }
    switch (x.jeu) {
      case 'crok': return [
        { cible: '#echiquier', pointeur: surCase(() => { const e = window.Crok.etat(); return window.Crok.nom(e.parcours[e.parcours.length - 1]); }), texte: t('Voici Crok\'Pom\'. Ta pièce a très faim : elle doit croquer <b>toutes les pommes</b>.', 'This is Chomp\'Pom\'. Your piece is very hungry: it has to munch <b>all the apples</b>.') },
        { cible: '#echiquier', texte: t('Touche une case pour déplacer la pièce. Quand elle <b>s\'arrête</b> sur une pomme, crac, elle la croque ! Regarde.', 'Tap a square to move the piece. When it <b>stops</b> on an apple, crunch, it eats it! Watch.'),
          demo: async () => { const C = window.Crok; const e = C.etat(); const ici = e.parcours[e.parcours.length - 1]; const sol = C.solution(e.enigme.piece, ici, C.restantes()); if (sol.length) cliquer(`#echiquier [data-case="${C.nom(sol[0])}"]`); await attendre(1400); } },
        { cible: '.compteurs-crok', texte: t('Le but : <b>un seul coup par pomme</b>. Ici, tu vois les pommes qui restent, tes coups, et le moins possible.', 'The goal: <b>one move per apple</b>. Here you see the apples left, your moves, and the fewest possible.') },
        { cible: '#points', texte: t(`Tu vas jouer ${DEFIS} parties. Réussis-en ${REUSSITE} pour gagner l'épreuve. À toi !`, `You'll play ${DEFIS} rounds. Win ${REUSSITE} to pass the challenge. Your turn!`) },
      ];
      case 'labyrinthe': return [
        { cible: '#echiquier', pointeur: surCase(() => window.Labyrinthe.etat().laby.maison), texte: t('Voici le labyrinthe. Ta pièce doit rentrer à <b>sa maison</b>.', 'This is the maze. Your piece has to get back to <b>its house</b>.') },
        { cible: '#echiquier', texte: t('Les obstacles lui barrent la route : elle doit les contourner. Touche une case pour l\'avancer. Regarde.', 'Obstacles are in the way: it has to go around them. Tap a square to move it. Watch.'),
          demo: async () => { const L = window.Labyrinthe; const e = L.etat(); const ici = e.parcours[e.parcours.length - 1]; const ch = L.chemin(e.laby.piece, ici, e.laby.maison, e.laby.obstacles); if (ch && ch[1]) cliquer(`#echiquier [data-case="${ch[1]}"]`); await attendre(1400); } },
        { cible: '.compteurs', texte: t('Arrive par le <b>chemin le plus court</b> : le compteur te dit combien de coups il faut.', 'Get there by the <b>shortest path</b>: the counter tells you how many moves it takes.') },
        { cible: '#points', texte: t(`${DEFIS} labyrinthes : réussis-en ${REUSSITE} pour gagner l'épreuve. À toi !`, `${DEFIS} mazes: solve ${REUSSITE} to pass the challenge. Your turn!`) },
      ];
      case 'mots': {
        // la touche de la prochaine lettre du mot (pour le doigt, et la démonstration)
        const touche = () => {
          const e = window.Mots && window.Mots.etat(); const c = e && e.cars[e.pos] && e.cars[e.pos].c;
          return c ? [...document.querySelectorAll('#clavier button')].find((b) => b.textContent.trim() === c) || null : null;
        };
        return [
          { cible: '#illus', pointeur: '#illus', texte: t('Regarde le dessin. <b>Comment ça s\'appelle ?</b>', 'Look at the picture. <b>What\'s it called?</b>') },
          { cible: '#btn-lire', pointeur: '#btn-lire', texte: t('Touche <b>Écouter</b> pour entendre le mot. Regarde.', 'Tap <b>Listen</b> to hear the word. Watch.'), demo: async () => { cliquer('#btn-lire'); await attendre(2200); } },
          { cible: '#clavier', pointeur: touche, texte: t('Puis écris-le avec les lettres du clavier. Regarde.', 'Then write it with the letters on the keyboard. Watch.'),
            demo: async () => {
              const b = touche(), e = window.Mots.etat(), c = e.cars[e.pos] && e.cars[e.pos].c;
              if (b) b.click(); else if (c) document.dispatchEvent(new KeyboardEvent('keydown', { key: c, bubbles: true }));
              await attendre(1200);
            } },
          { cible: '#clavier', pointeur: touche, si: () => window.matchMedia('(hover: hover) and (pointer: fine)').matches,
            texte: t('Si tu joues sur un ordinateur, tu peux aussi utiliser ton clavier.', 'If you\'re playing on a computer, you can also use your keyboard.') },
          { cible: '#mot', pointeur: '#mot', texte: t('Une lettre fausse ? La case tremble : essaie une autre lettre. À toi !', 'A wrong letter? The box shakes: try another letter. Your turn!') },
        ];
      }
      case 'roi': return [
        { cible: '#echiquier', pointeur: surCase(() => window.CaptureRoi.etat().kb), texte: t('Capture le roi ! Avec tes pièces blanches, tu dois <b>attraper le roi noir</b>.', 'Capture the king! With your white pieces, you have to <b>catch the black king</b>.') },
        { cible: '#echiquier', pointeur: surCase(() => window.CaptureRoi.etat().kb), texte: t('Après chacun de tes coups, c\'est aux Noirs de jouer. Le roi doit se déplacer. <b>Il est obligé !</b> <span class="sans-voix">(Il n\'y a pas d\'échec ni de pat dans ce jeu : on joue jusqu\'à la capture du roi.)</span>', 'After each of your moves, it\'s Black\'s turn. The king has to move. <b>It has no choice!</b> <span class="sans-voix">(There is no check or stalemate in this game: you play until the king is captured.)</span>') },
        { cible: '#echiquier', pointeur: surCase(() => window.CaptureRoi.etat().kb), texte: t('Un petit conseil : essaie de <b>coincer le roi contre un bord</b> pour l\'obliger à venir sur une case où tu pourras le capturer. Quand il est à ta portée, prends-le !', 'A little tip: try to <b>trap the king against an edge</b> to force it onto a square where you can capture it. When it\'s within reach, take it!') },
        { cible: '.panneau-roi .compteur, #bareme', texte: t('Moins tu joues de coups, plus tu gagnes d\'étoiles. À toi !', 'The fewer moves you play, the more stars you win. Your turn!') },
      ];
      case 'tours': return [
        { cible: '#echiquier', pointeur: surCase(() => { const T = window.Tours, e = T.etat(), i = e.pl.indexOf(x.camp === 'tours' ? T.TOUR : T.FOU); return i >= 0 ? T.nom(i) : null; }), texte: x.camp === 'tours' ? t('Tours contre fous ! Tu joues <b>les tours</b> : prends <b>3 fous</b> avant qu\'ils prennent 2 de tes tours.', 'Rooks vs bishops! You play <b>the rooks</b>: take <b>3 bishops</b> before they take 2 of your rooks.')
          : t('Tours contre fous ! Tu joues <b>les fous</b> : prends <b>2 tours</b> avant qu\'elles prennent 3 de tes fous.', 'Rooks vs bishops! You play <b>the bishops</b>: take <b>2 rooks</b> before they take 3 of your bishops.') },
        { cible: '#echiquier', pointeur: surCase(() => { const T = window.Tours, e = T.etat(), i = e.pl.indexOf(x.camp === 'tours' ? T.TOUR : T.FOU); return i >= 0 ? T.nom(i) : null; }), texte: t('Avant de bouger une pièce, assure-toi qu\'elle ne va pas <b>se faire capturer</b> !', 'Before you move a piece, make sure it won\'t <b>get captured</b>!') },
        { cible: '.restes', texte: t(`Ici, tu vois combien de pièces il reste à prendre, de chaque côté. À toi, ${moi} !`, `Here you see how many pieces are left to take, on each side. Your turn!`) },
      ];
      default: return null;
    }
  }
  // ---------- Au début de chaque jeu : Pom' dit le but en une petite phrase ----------
  function phraseDebut(x) {
    switch (x.jeu) {
      case 'crok': return t('Croque toutes les pommes !', 'Munch all the apples!');
      case 'labyrinthe': return x.pieces.length > 1 ? t('Ramène ta pièce à sa maison.', 'Bring your piece back to its house.')
        : x.pieces[0] === 'fou' ? t('Ramène le fou à sa maison.', 'Bring the bishop back to its house.')
        : x.pieces[0] === 'dame' ? t('Ramène la dame à sa maison.', 'Bring the queen back to her house.') : t('Ramène la tour à sa maison.', 'Bring the rook back to its house.');
      case 'roi': return x.niveau === 'difficile'
        ? t('Cette fois, ça se complique : le roi noir joue toujours les meilleurs coups !', 'This time it gets harder: the black king always plays the best moves!')
        : t('Attrape le roi, ne le laisse pas s\'échapper !', 'Catch the king, don\'t let it get away!');
      case 'mots': return t('Comment ça s\'appelle ? Écris le mot !', 'What\'s it called? Write the word!');
      case 'tours': return x.camp === 'tours' ? t('Capture trois fous !', 'Capture three bishops!') : t('Capture deux tours !', 'Capture two rooks!');
      default: return '';
    }
  }
  // une bulle au-dessus de l'échiquier (de ce qui en tient lieu), lue à voix haute ; elle s'en va toute seule, ou dès
  // qu'on touche l'écran
  function annoncer(x) {
    const phrase = phraseDebut(x);
    if (!phrase || document.querySelector('.annonce-pom')) return;
    const b = document.createElement('div');
    b.className = 'annonce-pom';
    b.setAttribute('role', 'status');
    b.innerHTML = `<img src="${RACINE}jeux/crok/pomme.png" alt="" aria-hidden="true"><span>${phrase}</span>`;
    document.body.appendChild(b);
    const zone = ['#echiquier', '#illus', '.jeu-mots', 'main.ecran'].map((s) => document.querySelector(s)).find((el) => el && el.getClientRects().length);
    const r = zone ? zone.getBoundingClientRect() : { left: 0, width: window.innerWidth, top: 80 };
    b.style.left = r.left + r.width / 2 + 'px';
    b.style.top = Math.max(8, r.top + 12) + 'px';
    if (window.Parole) window.Parole.dire(phrase);
    let parti = false;
    const partir = () => {
      if (parti) return;
      parti = true;
      document.removeEventListener('pointerdown', partir, true);
      b.classList.add('part');
      setTimeout(() => b.remove(), 400);
    };
    setTimeout(() => document.addEventListener('pointerdown', partir, true), 300);
    setTimeout(partir, Math.max(3800, 70 * phrase.length));
  }

  let enVisite = false;
  let doigtDemo = null, replacer = null; // (le doigt va là où une démonstration touche : cliquer)
  function visite(x, complet = false) {
    const etapes = tutoriel(x, complet);
    if (!etapes) return;
    visiter(etapes, {
      cle: x.libre ? `libre-${cleTuto(x)}` : cleTuto(x),
      // (la démonstration a joué un coup : le jeu repart de zéro ; sinon, dans l'aventure, Pom' dit le but. En mini-jeu,
      // si la partie s'est finie pendant le tutoriel, on laisse sa fenêtre de résultats)
      apres: (demo, interrompu) => {
        if (x.libre) { if (demo && !interrompu) location.reload(); return; }
        if (demo) location.reload(); else annoncer(x);
      },
    });
  }
  // Une visite guidée par Pom' : des étapes { cible, texte, demo?, choix?, surChoix? }. cible : un sélecteur CSS (s'il
  // désigne plusieurs éléments, la zone les entoure tous) ; cible et texte peuvent être des fonctions, appelées au moment
  // de montrer l'étape (pour suivre un choix fait plus tôt). choix : des boutons { texte, valeur } à la place de
  // « Suivant » ; surChoix(valeur) est appelé, puis on passe à l'étape suivante. cle : notée dans e.tutos à la fin.
  // apres(demo) : appelé à la fin (demo : une démonstration a joué, ou l'enfant a touché le jeu).
  const valeur = (v) => (typeof v === 'function' ? v() : v);
  // Une étape peut aussi avoir : si() (montrée seulement si elle rend vrai, par exemple sur un ordinateur), pointeur
  // (un sélecteur ou une fonction qui rend l'élément : un doigt animé le montre, l'action à faire), et du texte affiché
  // mais pas lu (<span class="sans-voix">…</span>). Une démonstration ne se joue qu'une fois par visite (en revenant
  // à son étape, on ne la rejoue pas), après la phrase de Pom'.
  function visiter(etapes, { cle = null, apres = null } = {}) {
    if (etapes) etapes = etapes.filter((e) => !e.si || e.si());
    if (!etapes || !etapes.length || enVisite) return false;
    enVisite = true;
    const P = window.Parole;
    // atteint : l'étape la plus loin déjà vue (on revient en arrière avec « ‹ » ou les points, puis on y retourne)
    let n = 0, atteint = 0, demoFaite = false, finie = false, tourV = 0, texteCourant = '';
    const demosVues = new Set();
    const v = document.createElement('div');
    v.className = 'visite';
    v.innerHTML = `<div class="visite-trou"></div>
      <div class="visite-doigt" hidden aria-hidden="true"></div>
      <div class="visite-bulle" role="dialog" aria-modal="true" aria-live="polite">
        <img class="visite-pom" src="${RACINE}jeux/crok/pomme.png" alt="" aria-hidden="true">
        <div class="visite-corps">
          <p class="visite-texte"></p>
          <div class="visite-choix" role="group" hidden></div>
          <div class="visite-actions">
            ${P && P.dispo ? `<button type="button" class="visite-ecouter" aria-label="${t('Écouter', 'Listen')}" title="${t('Écouter', 'Listen')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg></button>` : ''}
            <button type="button" class="visite-precedent" aria-label="${t('Précédent', 'Back')}" title="${t('Précédent', 'Back')}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
            <span class="visite-pas">${etapes.map((_, i) => `<button type="button" aria-label="${t(`Étape ${i + 1}`, `Step ${i + 1}`)}"></button>`).join('')}</span>
            <button type="button" class="bouton-secondaire visite-passer">${t('Passer', 'Skip')}</button>
            <button type="button" class="bouton-principal visite-suivant">${t('Suivant', 'Next')}</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(v);
    const trou = v.querySelector('.visite-trou'), bulle = v.querySelector('.visite-bulle'), zoneChoix = v.querySelector('.visite-choix');
    const doigt = v.querySelector('.visite-doigt');
    const cibles = (e) => { const s = valeur(e.cible); return s ? [...document.querySelectorAll(s)].filter((el) => el.getClientRects().length) : []; };
    function placer() {
      const els = cibles(etapes[n]);
      let r = null;
      for (const el of els) {
        const q = el.getBoundingClientRect();
        r = r ? { left: Math.min(r.left, q.left), top: Math.min(r.top, q.top), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) } : { left: q.left, top: q.top, right: q.right, bottom: q.bottom };
      }
      if (r) {
        trou.hidden = false;
        Object.assign(trou.style, { left: r.left - 8 + 'px', top: r.top - 8 + 'px', width: r.right - r.left + 16 + 'px', height: r.bottom - r.top + 16 + 'px' });
      } else trou.hidden = true;
      // le doigt : sur l'élément de l'action (le bout de l'index au milieu, un peu vers le bas)
      // (sans pointeur : sur la cible ; pointeur: null : pas de doigt ; pendant une démonstration : là où Pom' touche)
      const p = etapes[n].pointeur;
      const cibleDoigt = doigtDemo && doigtDemo.isConnected ? doigtDemo
        : p === undefined ? cibles(etapes[n])[0] || null
        : typeof p === 'function' ? p() : p ? document.querySelector(p) : null;
      const rd = cibleDoigt && cibleDoigt.getClientRects().length ? cibleDoigt.getBoundingClientRect() : null;
      doigt.hidden = !rd;
      // (le bout de l'index, en haut à 37 % de la largeur de la main, touche le milieu de l'élément)
      if (rd) Object.assign(doigt.style, { left: rd.left + rd.width / 2 - 16 + 'px', top: rd.top + rd.height / 2 - 2 + 'px' });
      // la bulle : sous la zone s'il y a la place, sinon au-dessus, sinon contre le bord de l'écran (en haut ou en
      // bas) où elle en cache le moins ; sans zone, au milieu de l'écran
      const h = bulle.offsetHeight, H = window.innerHeight;
      bulle.style.top = bulle.style.bottom = '';
      if (!r) bulle.style.top = Math.max(12, (H - h) / 2) + 'px';
      else if (r.bottom + 16 + h < H) bulle.style.top = r.bottom + 16 + 'px';
      else if (r.top - 16 - h > 0) bulle.style.top = r.top - 16 - h + 'px';
      else if (Math.max(0, 12 + h - r.top) < Math.max(0, r.bottom - (H - 12 - h))) bulle.style.top = '12px';
      else bulle.style.bottom = '12px';
    }
    const precedent = v.querySelector('.visite-precedent'), points = [...v.querySelectorAll('.visite-pas button')];
    const suivant = v.querySelector('.visite-suivant');
    function majPas(demo) {
      precedent.hidden = n === 0;
      precedent.disabled = demo;
      points.forEach((b, i) => {
        b.className = i < n ? 'fait' : i === n ? 'actuel' : i <= atteint ? 'vu' : '';
        b.disabled = demo || i > atteint || i === n;
      });
    }
    function aller(i) {
      if (i < 0 || i > atteint || i >= etapes.length) return;
      n = i;
      montrer();
    }
    function avancer() { if (n < etapes.length - 1) { n++; montrer(); } else finir(); }
    async function montrer() {
      const e = etapes[n], moi = ++tourV;
      doigtDemo = null;
      atteint = Math.max(atteint, n);
      texteCourant = valeur(e.texte);
      v.querySelector('.visite-texte').innerHTML = texteCourant;
      // un choix à faire : ses boutons remplacent « Suivant »
      zoneChoix.hidden = !e.choix;
      zoneChoix.innerHTML = e.choix ? e.choix.map((c, i) => `<button type="button" class="bouton-secondaire" data-i="${i}">${c.texte}</button>`).join('') : '';
      zoneChoix.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const c = e.choix[+b.dataset.i];
        if (e.surChoix) e.surChoix(c.valeur);
        avancer();
      }));
      suivant.hidden = !!e.choix;
      majPas(!!e.demo);
      suivant.textContent = n === etapes.length - 1 ? t('C\'est parti !', 'Let\'s go!') : t('Suivant', 'Next');
      v.querySelector('.visite-passer').hidden = n === etapes.length - 1; // (« C'est parti ! » fait la même chose)
      const els = cibles(e);
      if (els[0]) els[0].scrollIntoView({ block: 'nearest' });
      placer();
      // (le texte entre <span class="sans-voix"> est affiché, pas lu : outils/voix/phrases.py l'enlève aussi)
      const lu = texteCourant.replace(/<span class="sans-voix">[\s\S]*?<\/span>/g, '');
      if (P) P.dire(lu);
      if (e.demo && !demosVues.has(n)) {
        demosVues.add(n);
        suivant.disabled = true;
        // la démonstration attend que Pom' ait fini sa phrase (sinon, le mot lu par « Écouter » la couperait)
        await attendre(1800);
        for (let k = 0; k < 120 && document.documentElement.classList.contains('parole-en-cours'); k++) await attendre(100);
        await attendre(300);
        if (moi !== tourV || finie) return;
        try { await e.demo(); demoFaite = true; } catch (err) { /* rien */ }
        if (moi !== tourV || finie) return;
        placer();
        suivant.disabled = false;
        majPas(false);
      }
    }
    function finir(interrompu = false) {
      if (finie) return;
      finie = true;
      if (P) P.arreter();
      enVisite = false;
      observateur.disconnect();
      if (cle) {
        const e = lire();
        e.tutos = [...new Set([...(e.tutos || []), cle])];
        ecrire(e);
      }
      v.remove();
      window.removeEventListener('resize', placer);
      window.removeEventListener('scroll', placer, { capture: true });
      clearInterval(suivre);
      replacer = null; doigtDemo = null;
      if (apres) apres(demoFaite, interrompu);
    }
    // une fenêtre du jeu qui s'ouvre pendant le tutoriel (la partie jouée « pour du beurre » est finie : ses
    // résultats) : le tutoriel s'arrête, pour ne pas la cacher
    const ouverte = (el) => !el.hidden && el.getClientRects().length;
    const dejaOuvertes = new Set([...document.querySelectorAll('.voile')].filter(ouverte));
    const observateur = new MutationObserver(() => {
      if ([...document.querySelectorAll('.voile')].some((el) => ouverte(el) && !dejaOuvertes.has(el) && !v.contains(el))) finir(true);
    });
    observateur.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    // pendant le tutoriel, le jeu ne se joue pas : le voile prend les touchers (css/commun.css), seule la bulle
    // répond. (Avant, on pouvait jouer « pour du beurre » : une partie finie pendant le tutoriel l'arrêtait.)
    suivant.addEventListener('click', avancer);
    // sur téléphone et tablette : glisser le doigt vers la gauche = « Suivant », vers la droite = « Précédent »
    // (seulement quand le bouton correspondant est là et actif : pas pendant une démonstration ni sur un choix)
    let glisse = null;
    v.addEventListener('touchstart', (ev) => {
      const tt = ev.touches[0];
      glisse = ev.touches.length === 1 ? { x: tt.clientX, y: tt.clientY, t: Date.now() } : null;
    }, { passive: true });
    v.addEventListener('touchend', (ev) => {
      if (!glisse || finie) return;
      const tt = ev.changedTouches[0], dx = tt.clientX - glisse.x, dy = tt.clientY - glisse.y;
      const ok = Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - glisse.t < 900;
      glisse = null;
      if (!ok) return;
      if (dx < 0 && !suivant.hidden && !suivant.disabled) avancer();
      else if (dx > 0 && !precedent.hidden && !precedent.disabled) aller(n - 1);
    }, { passive: true });
    v.querySelector('.visite-passer').addEventListener('click', () => finir());
    precedent.addEventListener('click', () => aller(n - 1));
    points.forEach((b, i) => b.addEventListener('click', () => aller(i)));
    const ec = v.querySelector('.visite-ecouter');
    if (ec) ec.addEventListener('click', () => P.dire(texteCourant.replace(/<span class="sans-voix">[\s\S]*?<\/span>/g, ''), { force: true }));
    window.addEventListener('resize', placer);
    // (la page défile, un élément change de taille : la zone et le doigt suivent)
    window.addEventListener('scroll', placer, { capture: true, passive: true });
    const suivre = setInterval(placer, 400);
    replacer = placer;
    if (P && P.eveiller) P.eveiller(); // (le son ne repart pas en douceur entre deux étapes : js/parole.js)
    montrer();
    return true;
  }
  // la première fois, le tutoriel ; sinon, la phrase de Pom'
  if (epreuve && epreuve.jeu !== 'lecon') {
    const tuto = !(lire().tutos || []).includes(cleTuto(epreuve));
    const lancer = () => setTimeout(() => (tuto ? visite(epreuve) : annoncer(epreuve)), tuto ? 700 : 600);
    if (document.readyState === 'complete') lancer(); else window.addEventListener('load', lancer);
  }
  // dans un mini-jeu (hors de l'aventure), la première fois : le même tutoriel, adapté (clé « libre-<jeu> »)
  const jeuLibre = !epreuve && !parametre && (location.pathname.match(/\/jeux\/([a-z0-9]+)\//) || [])[1];
  function tutorielLibre() {
    if (!jeuLibre) return null;
    const lu = (cle, defaut) => { try { return localStorage.getItem(cle) || defaut; } catch (err) { return defaut; } };
    const x = { jeu: jeuLibre, libre: true };
    if (jeuLibre === 'tours') x.camp = lu('echecs.tours.camp', 'tours') === 'fous' ? 'fous' : 'tours';
    if (jeuLibre === 'roi') x.niveau = lu('echecs.roi.niveau', 'facile');
    return x;
  }
  if (jeuLibre && !(lire().tutos || []).includes(`libre-${jeuLibre}`)) {
    const lancer = () => setTimeout(() => { const x = tutorielLibre(); if (x && tutoriel(x)) visite(x); }, 700);
    if (document.readyState === 'complete') lancer(); else window.addEventListener('load', lancer);
  }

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

  // ce que Pom' dit à la fin d'une épreuve, selon les étoiles (0 : ratée), une phrase au hasard, lue avec son animation
  const FELICITATIONS = [
    [
      t('Ce n\'est pas grave, on apprend en se trompant. On réessaie ?', 'Never mind, we learn from our mistakes. Shall we try again?'),
      t('Presque ! Tu vas y arriver, j\'en suis sûr.', 'Almost! You\'ll get there, I\'m sure.'),
      t('Oh, dommage ! Respire un bon coup et recommence.', 'Oh, too bad! Take a deep breath and try again.'),
      t('Même les champions ratent parfois. Encore un essai !', 'Even champions miss sometimes. One more try!'),
    ],
    [
      t('Réussi ! Bravo, c\'est un bon début.', 'You did it! Well done, that\'s a good start.'),
      t('Une étoile ! La prochaine fois, tu peux en gagner encore plus.', 'One star! Next time, you can win even more.'),
      t('C\'est gagné ! En t\'entraînant, tu feras encore mieux.', 'You won! With practice, you\'ll do even better.'),
    ],
    [
      t('Bravo, deux étoiles ! Tu progresses vite.', 'Well done, two stars! You\'re learning fast.'),
      t('Très bien joué ! La troisième étoile n\'est pas loin.', 'Very well played! The third star isn\'t far away.'),
      t('Super ! Tu fais de vrais progrès.', 'Great! You\'re really improving.'),
    ],
    [
      t('Parfait ! Trois étoiles, quel talent !', 'Perfect! Three stars, what talent!'),
      t('Waouh, sans faute ! Je suis fier de toi.', 'Wow, not a single mistake! I\'m so proud of you.'),
      t('Incroyable ! Même le roi de l\'échiquier n\'aurait pas fait mieux.', 'Amazing! Even the king of the board couldn\'t have done better.'),
      t('Bravo ! C\'est la note parfaite.', 'Bravo! That\'s a perfect score.'),
    ],
  ];
  function feliciter(etoiles) {
    const l = FELICITATIONS[etoiles] || [];
    const phrase = l[Math.floor(Math.random() * l.length)];
    // (juste après la fanfare ou le son d'échec, pendant que Pom' saute ou encourage)
    if (phrase && window.Parole) setTimeout(() => window.Parole.dire(phrase), 700);
  }

  // la fin de l'épreuve : r = { reussi, etoiles (1 à 3 si réussi), resume (une phrase : le score) }
  let termine = false;
  function terminer(r) {
    if (!epreuve || termine || enVisite) return; // (pendant le tutoriel, on joue pour du beurre)
    termine = true;
    const etoiles = r.reussi ? Math.max(1, Math.min(3, r.etoiles | 0)) : 0;
    const avant = lire();
    const g = recompenser(epreuve.id, etoiles, r.reussi);
    // pour la carte : l'XP et les pièces gagnées s'envolent vers les compteurs (sessionStorage : cet onglet seulement)
    try { sessionStorage.setItem('aventure-gains', JSON.stringify({ id: epreuve.id, xp: g.xp, pieces: g.pieces, xpAvant: avant.xp, piecesAvant: avant.pieces })); } catch (err) { /* rien */ }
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
        ${r.reussi && g.booster ? `<p class="fin-booster">${ICONE_BOOSTER}${t(`Booster ${fois(g.booster.x)} : encore ${g.booster.n} épreuve${g.booster.n > 1 ? 's' : ''}`, `${fois(g.booster.x)} booster: ${g.booster.n} more challenge${g.booster.n > 1 ? 's' : ''}`)}</p>` : ''}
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
    feliciter(etoiles);
  }

  // ---------- Les défis des mini-jeux rapportent de l'XP, qui s'ajoute à celle de l'aventure ----------
  // (à la fin d'un défi, ou d'une partie de « La mer rouge » ou « À l'aveugle » : Pom.resultat(étoiles), hors de
  // l'aventure) : 10 XP, plus 10 par étoile ; une bulle « +30 XP » s'affiche, et « Niveau 3 ! » quand il monte
  const XP_DEFI = (etoiles) => 10 + 10 * Math.max(0, Math.min(3, etoiles | 0));
  function gagnerXp(xp) {
    if (!(xp > 0)) return;
    const e = lire();
    const avant = niveau(e.xp);
    e.xp += xp;
    ecrire(e);
    const apres = niveau(e.xp);
    const b = document.createElement('div');
    b.className = 'gain-xp-defi';
    b.setAttribute('role', 'status');
    b.innerHTML = `<b>+${xp}</b> XP${apres > avant ? `<span>${t(`Niveau ${apres} !`, `Level ${apres}!`)}</span>` : ''}`;
    document.body.appendChild(b);
    setTimeout(() => b.classList.add('part'), 3200);
    setTimeout(() => b.remove(), 3700);
  }
  function brancherXpDefis() {
    const P = window.Pom;
    if (epreuve || parametre || !P || P.__xpDefis || typeof P.resultat !== 'function') return;
    P.__xpDefis = true;
    const o = P.resultat;
    P.resultat = function (n, ...reste) {
      try { gagnerXp(XP_DEFI(n)); } catch (err) { /* rien */ }
      return o.call(this, n, ...reste);
    };
  }
  if (location.pathname.includes('/jeux/')) {
    brancherXpDefis();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancherXpDefis);
  }

  window.Aventure = {
    CHAPITRES, CHEMIN, DEFIS, REUSSITE, BOUTIQUE, ICONE_PIECE, ICONE_BOOSTER,
    get epreuve() { return epreuve; },
    // le bouton « ? » d'un jeu, dans l'aventure : le tutoriel de Pom' (js/aide.js)
    revoirTutoriel: () => { if (epreuve && epreuve.jeu !== 'lecon' && tutoriel(epreuve, true)) { visite(epreuve, true); return true; } return false; },
    // le tutoriel d'un mini-jeu, hors de l'aventure (pour les tests), et une visite guidée quelconque (le tutoriel de
    // l'accueil, js/profil.js)
    tutorielLibre: () => { const x = tutorielLibre(); if (x && tutoriel(x)) { visite(x); return true; } return false; },
    ETAPE_DEFI, gagnerXp, XP_DEFI,
    visiter,
    COPIE_TEST, toutDebloque, debloquerTout,
    lire, ecrire, ouverte, prochaine, niveau, seuil, fait, recompenser, ouvrirCoffre, acheter, fois,
    carte, adresse, nomEpreuve, detailEpreuve, butEpreuve, terminer, t, EN, RACINE,
    // pour les tests : tout effacer
    effacer: () => ecrire(vide()),
  };
})();
