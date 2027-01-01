/* Qui gagne ?
   Une position tirée d'une vraie partie de tournoi : qui a l'avantage, et de combien ? L'enfant règle la barre
   d'évaluation verticale, à côté de l'échiquier (le blanc vient du côté des Blancs : plus il y a de blanc, plus les
   Blancs gagnent), de −5 (les Noirs gagnent) à +5 (les Blancs gagnent), puis valide. On compare à l'évaluation de Stockfish :
   à 0,3 près, 3 étoiles ; à 1 près, 2 ; à 2 près, 1. Pom' explique ensuite l'évaluation (avec des flèches et des cases
   sur l'échiquier) et montre le meilleur coup.
   Quatre niveaux, selon la position (outils/quigagne/chercher.py) : facile (l'évaluation suit le matériel), moyen (proche
   du matériel, position calme), difficile (plus fin), expert (sacrifices, un seul bon coup…).
   Le dernier coup est rejoué au début ; l'échiquier est tourné du côté du camp au trait (bouton pour le tourner).
   « Comment on est arrivé là ? » rejoue les 10 derniers coups (|< : le début de la partie) ; toucher la barre ramène à la position.
   On ne propose d'abord que les positions vérifiées par le coach et lues par la voix de Pom' (pom: 1) ; quand
   l'enfant les a toutes faites (retenu par niveau), on lui demande s'il veut continuer avec les explications écrites
   par l'IA ou recommencer les positions de Pom'.
   Modes : libre (positions à la suite), défi (10 positions, 30 étoiles), défi chrono (45 s par position).
   Les positions viennent de positions.js (fabriqué par outils/quigagne/exporter.py). */
(function () {
  const { EN, t, Prefs, brancherReglages, brancherInterrupteur } = window.Commun;
  const { lancerPluie, compterJusqua, formaterDuree, allumerEtoiles } = window.UI;
  const Sons = window.Sons;
  const TOUTES = window.POSITIONS_QG || [];
  const $ = (id) => document.getElementById(id);
  const plateau = $('echiquier');
  const annotations = Echiquier.annotations(plateau);

  const NB_DEFIS = 10;
  const DUREE = 45;
  const NIVEAUX = ['facile', 'moyen', 'difficile', 'expert'];
  const lireNiveau = () => { try { const v = localStorage.getItem('echecs.quigagne.niveau'); return NIVEAUX.includes(v) ? v : 'facile'; } catch (e) { return 'facile'; } };
  const reglages = { niveau: lireNiveau(), coordonnees: Prefs.lire('echecs.quigagne.coordonnees', true), barreGauche: Prefs.lire('echecs.quigagne.barre-gauche', false) };

  const jeu = { mode: 'libre', position: null, repondu: false, pioche: [], etoiles: 0, partie: 0, orientation: 'blanc', estimation: 0, touche: false };
  const defi = { chrono: false, liste: [], numero: 0, resultats: [], debut: 0, fin: 0, raf: 0, dernierTic: 0 };

  // ---------- Nombres et mots ----------
  // (arrondi d'abord au dixième : −0,04 s'écrit 0,0, sans signe)
  const nombre = (x) => { const r = Math.round(x * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1).replace('.', EN ? '.' : ','); };
  // l'appréciation, à côté du chiffre : sensiblement égal, léger avantage, avantage, gros avantage
  function appreciation(x) {
    const a = Math.abs(x), b = x > 0;
    if (a <= 0.3) return t('Égalité', 'Equal');
    if (a <= 1) return b ? t('Léger avantage blanc', 'Slight edge for White') : t('Léger avantage noir', 'Slight edge for Black');
    if (a <= 2) return b ? t('Avantage blanc', 'White is better') : t('Avantage noir', 'Black is better');
    return b ? t('Gros avantage blanc', 'White is winning') : t('Gros avantage noir', 'Black is winning');
  }
  const etoilesPour = (ecart) => (ecart <= 0.3 + 1e-9 ? 3 : ecart <= 1 + 1e-9 ? 2 : ecart <= 2 + 1e-9 ? 1 : 0);

  // ---------- Les coups de la partie (sans moteur : on déplace les pièces) ----------
  const DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
  function grille(fen) {
    return fen.split(' ')[0].split('/').map((l) => l.replace(/\d/g, (d) => '.'.repeat(+d)).split(''));
  }
  const versFen = (g) => g.map((l) => l.join('').replace(/\.+/g, (m) => m.length)).join('/');
  const ici = (c) => [8 - +c[1], 'abcdefgh'.indexOf(c[0])];
  function jouerUci(g, u) {
    const [l1, c1] = ici(u.slice(0, 2)), [l2, c2] = ici(u.slice(2, 4));
    const p = g[l1][c1];
    if (p.toLowerCase() === 'k' && Math.abs(c2 - c1) === 2) { // roque : la tour saute aussi
      const [ct, cn] = c2 > c1 ? [7, 5] : [0, 3];
      g[l1][cn] = g[l1][ct]; g[l1][ct] = '.';
    }
    if (p.toLowerCase() === 'p' && c1 !== c2 && g[l2][c2] === '.') g[l1][c2] = '.'; // prise en passant
    g[l2][c2] = u[4] ? (p === 'P' ? u[4].toUpperCase() : u[4].toLowerCase()) : p;
    g[l1][c1] = '.';
  }
  // les positions successives de la partie (fen de placement), la première étant le départ
  function positionsPartie(p) {
    if (p._fens) return p._fens;
    const g = grille(DEPART), fens = [DEPART];
    for (const u of p.coups.split(' ')) { jouerUci(g, u); fens.push(versFen(g)); }
    p._fens = fens;
    return fens;
  }

  // ---------- Tirage ----------
  function melanger(tab) {
    const a = [...tab];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // les positions de Pom' déjà faites, et le choix de continuer avec l'IA, par niveau
  const lireJson = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const ecrireJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* rien */ } };
  const vues = lireJson('echecs.quigagne.vues-pom');
  const suiteIA = lireJson('echecs.quigagne.suite-ia');
  const duNiveauTout = () => TOUTES.filter((p) => p.niveau === reglages.niveau);
  const dePom = () => duNiveauTout().filter((p) => p.pom);
  const avecIA = () => !!suiteIA[reglages.niveau] || !dePom().length;
  const duNiveau = () => (avecIA() ? duNiveauTout() : dePom());
  function marquerVue(p) {
    if (!p.pom) return;
    const l = vues[p.niveau] || (vues[p.niveau] = []);
    if (!l.includes(p.id)) { l.push(p.id); ecrireJson('echecs.quigagne.vues-pom', vues); }
  }
  // null : toutes les positions de Pom' du niveau sont faites (on demande alors la suite)
  function piocher() {
    if (!avecIA()) {
      const faites = vues[reglages.niveau] || [];
      const reste = dePom().filter((p) => !faites.includes(p.id) && p !== jeu.position);
      if (!reste.length) return null;
      jeu.dernier = melanger(reste)[0].id;
      return reste.find((p) => p.id === jeu.dernier);
    }
    // avec l'IA : d'abord les positions pas encore vues, puis toutes, mélangées
    if (!jeu.pioche.length) {
      const nouvelles = duNiveauTout().filter((p) => !p.pom);
      const liste = jeu.nouvellesFaites || !nouvelles.length ? duNiveauTout() : nouvelles;
      jeu.nouvellesFaites = true;
      jeu.pioche = melanger(liste.map((p) => p.id)).filter((id) => id !== jeu.dernier || liste.length < 2);
    }
    jeu.dernier = jeu.pioche.pop();
    return TOUTES.find((p) => p.id === jeu.dernier);
  }
  function montrerSuivante() {
    const p = piocher();
    if (p) { afficher(p); return; }
    if (!jeu.position) afficher(melanger(dePom())[0]);
    ouvrirFinPom();
  }
  // toutes les positions de Pom' sont faites : continuer avec l'IA, ou recommencer
  function ouvrirFinPom() {
    const n = dePom().length;
    const niveau = { facile: t('facile', 'easy'), moyen: t('moyen', 'medium'), difficile: t('difficile', 'hard'), expert: t('expert', 'expert') }[reglages.niveau];
    $('fin-pom-titre').textContent = t('Bravo, tu as tout vu !', 'Well done, you\'ve seen them all!');
    $('fin-pom-intro').textContent = t(`Tu as fait les ${n} positions expliquées par Pom' au niveau ${niveau}.`, `You've done the ${n} positions explained by Pom' at the ${niveau} level.`);
    $('fin-pom-ia-titre').textContent = t('Continuer', 'Carry on');
    $('fin-pom-ia-sous').textContent = t('De nouvelles positions, expliquées par une IA (pas encore vérifiées)', 'New positions, explained by an AI (not checked yet)');
    $('fin-pom-refaire-titre').textContent = t('Recommencer', 'Start again');
    $('fin-pom-refaire-sous').textContent = t(`Refaire les ${n} positions de Pom'`, `Redo Pom's ${n} positions`);
    $('fin-pom').hidden = false;
    $('fin-pom-ia').focus({ preventScroll: true });
  }
  $('fin-pom-ia').addEventListener('click', () => {
    suiteIA[reglages.niveau] = true;
    ecrireJson('echecs.quigagne.suite-ia', suiteIA);
    $('fin-pom').hidden = true;
    jeu.pioche = [];
    jeu.nouvellesFaites = false;
    afficher(piocher());
  });
  $('fin-pom-refaire').addEventListener('click', () => {
    vues[reglages.niveau] = [];
    ecrireJson('echecs.quigagne.vues-pom', vues);
    $('fin-pom').hidden = true;
    afficher(piocher());
  });
  // défi : 10 positions du niveau, avec des avantages des deux côtés
  function tirerDefi() {
    const liste = melanger(duNiveau());
    return liste.slice(0, NB_DEFIS);
  }

  // ---------- Affichage d'une position ----------
  let jetonAnim = 0;
  const dessiner = (fen) => Echiquier.dessiner(plateau, fen, { orientation: jeu.orientation });
  function montrerPosition({ anime = false } = {}) {
    const p = jeu.position, jeton = ++jetonAnim;
    const fens = positionsPartie(p);
    const [de, a] = [p.dernier.slice(0, 2), p.dernier.slice(2, 4)];
    const finir = () => {
      if (jeton !== jetonAnim) return;
      dessiner(p.fen);
      Echiquier.marquer(plateau, [de], 'depart');
      Echiquier.marquer(plateau, [a], 'arrivee');
      if (jeu.repondu) montrerDessins();
    };
    if (!anime || matchMedia('(prefers-reduced-motion: reduce)').matches) { finir(); return; }
    dessiner(fens[fens.length - 2]);
    const caseDe = plateau.querySelector(`[data-case="${de}"]`), caseA = plateau.querySelector(`[data-case="${a}"]`);
    const piece = caseDe && caseDe.querySelector('.piece-e');
    if (!piece || !caseA || !piece.animate) { finir(); return; }
    setTimeout(() => {
      if (jeton !== jetonAnim) return;
      const r1 = caseDe.getBoundingClientRect(), r2 = caseA.getBoundingClientRect();
      caseDe.style.zIndex = 3;
      piece.animate([{ transform: 'translate(0, 0)' }, { transform: `translate(${r2.left - r1.left}px, ${r2.top - r1.top}px)` }],
        { duration: 520, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { Sons?.pose?.(3); finir(); };
    }, 400);
  }
  function montrerDessins() {
    const p = jeu.position;
    Echiquier.dessinerAnnotations(plateau, p.annotations || []);
  }

  function afficher(position) {
    arreterPartie(false);
    jeu.position = position;
    jeu.repondu = false;
    jeu.touche = false;
    annotations.effacer();
    jeu.orientation = position.trait;
    montrerPosition({ anime: true });
    const blancs = position.trait === 'blanc';
    $('trait-rond').classList.toggle('noir', !blancs);
    $('question-trait').textContent = blancs ? t('Trait aux Blancs', 'White to move') : t('Trait aux Noirs', 'Black to move');
    const num = Math.ceil(position.ply / 2);
    // (sur téléphone, le trait est sur cette ligne : le cadre de la question est caché pour laisser la place à l'échiquier)
    $('dernier-coup').innerHTML = `<span class="trait-court"><span class="trait-rond${blancs ? '' : ' noir'}"></span>${blancs ? t('Trait aux Blancs', 'White to move') : t('Trait aux Noirs', 'Black to move')} · </span>` +
      t('Dernier coup : ', 'Last move: ') + `<b>${num}.${blancs ? '..' : ''} ${traduireSan(position.dernierSan)}</b>`;
    const q = $('question');
    q.classList.remove('nouvelle'); void q.offsetWidth; q.classList.add('nouvelle');
    jeu.verrou = false;
    regler(0);
    $('barre-vraie').hidden = true;
    $('estimation').hidden = false;
    $('btn-valider').hidden = false;
    $('btn-partie').hidden = false;
    $('retour').hidden = true;
  }

  // la notation : en français, les pièces s'écrivent R D T F C (en anglais K Q R B N)
  const traduireSan = (s) => (EN ? s : s.replace(/[KQRBN]/g, (l) => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' }[l])));

  // ---------- La barre d'évaluation (verticale, à côté de l'échiquier) ----------
  // Comme la barre d'évaluation des sites d'échecs : le blanc vient du côté des Blancs (en bas quand l'échiquier est vu
  // des Blancs, en haut sinon) ; plus il y a de blanc, plus les Blancs gagnent. On la règle en la faisant glisser (ou en
  // la touchant), ou avec les flèches du clavier (haut / bas : dixième de point ; Page haut / bas : un point).
  const barre = $('barre-eval');
  const bas = () => jeu.orientation === 'blanc'; // le blanc en bas ?
  // une valeur (−5 à +5) -> sa place sur la barre, en % depuis le haut
  const place = (v) => { const f = (Math.max(-5, Math.min(5, v)) + 5) / 10; return (bas() ? 1 - f : f) * 100; };
  function dessinerBarre() {
    const v = jeu.estimation, f = ((v + 5) / 10) * 100;
    const b = $('barre-blanc');
    b.style.height = `${f}%`;
    b.style.top = bas() ? 'auto' : '0';
    b.style.bottom = bas() ? '0' : 'auto';
    $('barre-poignee').style.top = `${place(v)}%`;
    if (jeu.repondu && jeu.position) montrerVraie();
  }
  function regler(v) {
    jeu.estimation = Math.round(Math.max(-5, Math.min(5, v)) * 10) / 10;
    dessinerBarre();
    $('valeur').textContent = nombre(jeu.estimation);
    $('appreciation').textContent = appreciation(jeu.estimation);
    barre.setAttribute('aria-valuenow', jeu.estimation);
    barre.setAttribute('aria-valuetext', `${nombre(jeu.estimation)}, ${appreciation(jeu.estimation)}`);
  }
  function depuisPointeur(e) {
    const r = barre.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    regler((bas() ? 1 - f : f) * 10 - 5);
  }
  let glisse = false;
  barre.addEventListener('pointerdown', (e) => {
    if (jeu.repondu || jeu.verrou) return;
    if (enLecture()) arreterPartie(true); // (toucher la barre : on revient à la position à évaluer)
    glisse = true;
    jeu.touche = true;
    barre.setPointerCapture(e.pointerId);
    depuisPointeur(e);
    e.preventDefault();
  });
  barre.addEventListener('pointermove', (e) => { if (glisse) depuisPointeur(e); });
  const lacher = () => { glisse = false; };
  barre.addEventListener('pointerup', lacher);
  barre.addEventListener('pointercancel', lacher);
  barre.addEventListener('keydown', (e) => {
    if (jeu.repondu) return;
    const vers = { ArrowUp: 0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[e.key];
    if (vers === undefined && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (enLecture()) arreterPartie(true);
    jeu.touche = true;
    // (haut et bas suivent la barre telle qu'on la voit : la limite entre le noir et le blanc monte ou descend)
    if (e.key === 'Home') regler(bas() ? -5 : 5);
    else if (e.key === 'End') regler(bas() ? 5 : -5);
    else regler(jeu.estimation + (bas() ? vers : -vers));
  });
  // après la réponse : la vraie évaluation, un trait doré sur la barre
  function montrerVraie() {
    const p = jeu.position, ve = $('barre-vraie');
    ve.style.top = `${place(p.eval)}%`;
    ve.dataset.texte = nombre(p.eval);
    ve.hidden = false;
  }

  // ---------- Réponse ----------
  function valider(tempsEcoule = false) {
    if (jeu.repondu || !jeu.position) return;
    arreterPartie(true);
    jeu.repondu = true;
    const p = jeu.position;
    marquerVue(p);
    const ecart = Math.abs(jeu.estimation - p.eval);
    const n = tempsEcoule ? 0 : etoilesPour(ecart);
    montrerVraie();
    $('btn-valider').hidden = true;
    $('btn-partie').hidden = true;
    montrerExplication(p, n, ecart, tempsEcoule);
    if (n >= 2) { Sons.juste(); window.Pom?.bonneReponse(); } else if (n === 0) { Sons.echec(); window.Pom?.erreur(); } else Sons.juste();

    if (jeu.mode === 'libre') {
      jeu.etoiles += n;
      $('score-libre').textContent = jeu.etoiles;
      return;
    }
    arreterChrono();
    defi.resultats.push({ etoiles: n, eval: p.eval, estimation: tempsEcoule ? null : jeu.estimation, temps: (performance.now() - defi.debut) / 1000 });
    majPoints();
    if (defi.numero === NB_DEFIS - 1) $('btn-suivant').firstChild.textContent = t('Voir le résultat ', 'See the result ');
  }

  const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8Z"/></svg>';
  function montrerExplication(p, n, ecart, tempsEcoule) {
    const r = $('retour');
    r.className = `retour e${n}`;
    $('etoiles-position').innerHTML = [0, 1, 2].map((i) => ETOILE.replace('<svg', `<svg class="${i < n ? 'allumee' : ''}"`)).join('');
    $('verdict').textContent = tempsEcoule ? t('Temps écoulé !', 'Time\'s up!')
      : [t('Raté !', 'Missed!'), t('Pas loin !', 'Not far!'), t('Bien vu !', 'Well spotted!'), t('Parfait !', 'Perfect!')][n];
    $('detail-eval').innerHTML = t(`Stockfish dit <b>${nombre(p.eval)}</b> (${appreciation(p.eval).toLowerCase()}).`, `Stockfish says <b>${nombre(p.eval)}</b> (${appreciation(p.eval)}).`);
    $('explication').textContent = (EN ? p.explication_en : p.explication) || '';
    $('meilleur').innerHTML = p.meilleur ? t('Le meilleur coup : ', 'The best move: ') + `<b>${traduireSan(p.meilleur)}</b>` : '';
    $('source-partie').textContent = `${p.blancs} – ${p.noirs}, ${p.tournoi}${p.annee ? ` (${p.annee})` : ''}`;
    $('lien-lichess').hidden = !p.lichess;
    if (p.lichess) $('lien-lichess').href = p.lichess;
    r.hidden = false;
    // sur l'échiquier : la position, avec les flèches et les cases de l'explication
    montrerPosition();
    montrerDessins();
    $('btn-suivant').firstChild.textContent = t('Suivant ', 'Next ');
    $('btn-suivant').focus({ preventScroll: true });
    lireExplication(p, false);
  }
  $('btn-ecouter').addEventListener('click', () => { if (jeu.position) lireExplication(jeu.position, true); });

  // La voix de Pom' a lu les explications phrase par phrase (outils/voix/quigagne.py, même découpage) : on enchaîne
  // les phrases enregistrées ; s'il en manque une, la synthèse vocale du navigateur lit tout le texte.
  const phrases = (t) => t.split(/(?<=[.!?…](?:\s»\.?)?)\s+(?=[A-ZÀ-ÖØ-Þ«])/u).map((x) => x.trim()).filter(Boolean);
  function lireExplication(p, force) {
    const P = window.Parole;
    const texte = (EN ? p.explication_en : p.explication) || '';
    if (!P || !texte || (!force && !P.actif)) return;
    if (P.enchainer && P.enchainer(phrases(texte), { pause: 0.3, sinon: () => P.dire(texte, { force: true }) })) return;
    P.dire(texte, { force });
  }

  function suivant() {
    if (!jeu.repondu) return;
    if (window.Parole && window.Parole.arreter) window.Parole.arreter();
    if (jeu.mode === 'libre') { montrerSuivante(); return; }
    defi.numero++;
    if (defi.numero >= NB_DEFIS) { montrerResultats(); return; }
    lancerPosition();
  }

  // ---------- « Comment on est arrivé là ? » : les 10 derniers coups (|< pour voir le début de la partie) ----------
  const DERNIERS_COUPS = 10;
  const lecture = { i: 0, minuterie: 0, enPause: false };
  const enLecture = () => document.body.classList.contains('revoit-partie');
  const finPartie = () => positionsPartie(jeu.position).length - 1;
  const debutLecture = () => Math.max(0, finPartie() - DERNIERS_COUPS);
  function voirCoup(i) {
    const p = jeu.position, fens = positionsPartie(p), san = p.san.split(' ');
    lecture.i = Math.max(0, Math.min(fens.length - 1, i));
    dessiner(fens[lecture.i]);
    document.body.classList.toggle('lecture-finie', lecture.i === fens.length - 1);
    $('lp-debut').disabled = lecture.i === 0;
    $('lp-prec').disabled = lecture.i === 0;
    $('lp-suiv').disabled = lecture.i === fens.length - 1;
    if (lecture.i > 0) {
      const u = p.coups.split(' ')[lecture.i - 1];
      Echiquier.marquer(plateau, [u.slice(0, 2)], 'depart');
      Echiquier.marquer(plateau, [u.slice(2, 4)], 'arrivee');
      const n = Math.ceil(lecture.i / 2);
      $('lp-coup').textContent = `${n}.${lecture.i % 2 ? '' : '..'} ${traduireSan(san[lecture.i - 1])}`;
    } else $('lp-coup').textContent = t('Départ', 'Start');
  }
  function avancer() {
    clearTimeout(lecture.minuterie);
    if (lecture.enPause || !enLecture()) return;
    // (à la fin, on reste sur la position, avec les boutons pour revoir les coups)
    if (lecture.i >= finPartie()) { lecture.enPause = true; majPause(); return; }
    voirCoup(lecture.i + 1);
    Sons?.pose?.(1);
    lecture.minuterie = setTimeout(avancer, 750);
  }
  function majPause() {
    $('lp-pause').innerHTML = lecture.enPause ? '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7Z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>';
    $('lp-pause').setAttribute('aria-label', lecture.enPause ? t('Rejouer', 'Play') : t('Pause', 'Pause'));
    $('lp-pause').title = $('lp-pause').getAttribute('aria-label');
  }
  function lancerPartie() {
    if (!jeu.position || jeu.repondu) return;
    document.body.classList.add('revoit-partie');
    $('lecture-partie').hidden = false;
    lecture.enPause = false;
    majPause();
    annotations.effacer();
    voirCoup(debutLecture());
    lecture.minuterie = setTimeout(avancer, 600);
  }
  function arreterPartie(revenir) {
    clearTimeout(lecture.minuterie);
    if (!enLecture()) return;
    document.body.classList.remove('revoit-partie', 'lecture-finie');
    $('lecture-partie').hidden = true;
    if (revenir && jeu.position) montrerPosition();
  }
  const pause = () => { lecture.enPause = true; majPause(); clearTimeout(lecture.minuterie); };
  $('btn-partie').addEventListener('click', lancerPartie);
  $('lp-fin').addEventListener('click', () => arreterPartie(true));
  $('lp-pause').addEventListener('click', () => {
    lecture.enPause = !lecture.enPause;
    majPause();
    if (lecture.enPause) { clearTimeout(lecture.minuterie); return; }
    // (relancer depuis la fin : on revoit les 10 derniers coups)
    if (lecture.i >= finPartie()) voirCoup(debutLecture());
    lecture.minuterie = setTimeout(avancer, 450);
  });
  $('lp-debut').addEventListener('click', () => { pause(); voirCoup(0); });
  $('lp-prec').addEventListener('click', () => { pause(); voirCoup(lecture.i - 1); });
  $('lp-suiv').addEventListener('click', () => { pause(); voirCoup(lecture.i + 1); });

  // ---------- Tourner l'échiquier ----------
  $('btn-retourner').addEventListener('click', () => {
    jeu.orientation = jeu.orientation === 'blanc' ? 'noir' : 'blanc';
    dessinerBarre();
    if (enLecture()) voirCoup(lecture.i); else if (jeu.position) montrerPosition();
  });

  // ---------- Défis ----------
  function construirePoints() {
    $('points').innerHTML = Array.from({ length: NB_DEFIS }, (_, i) => `<li aria-label="Position ${i + 1}"></li>`).join('');
  }
  function majPoints() {
    $('points').querySelectorAll('li').forEach((li, i) => {
      const r = defi.resultats[i];
      li.className = r ? (r.etoiles >= 2 ? 'ok' : 'rate') : (i === defi.numero ? 'actuel' : '');
    });
  }
  function lancerPosition() {
    $('titre').textContent = t(`Position ${defi.numero + 1} sur ${NB_DEFIS}`, `Position ${defi.numero + 1} of ${NB_DEFIS}`);
    afficher(defi.liste[defi.numero]);
    majPoints();
    defi.debut = performance.now();
    if (defi.chrono) demarrerChrono();
  }
  function demarrerChrono() {
    arreterChrono();
    const barre = $('minuteur-barre');
    defi.fin = performance.now() + DUREE * 1000;
    defi.dernierTic = 0;
    const partie = jeu.partie;
    const boucle = (tps) => {
      if (partie !== jeu.partie || jeu.repondu) return;
      const reste = Math.max(0, defi.fin - tps) / 1000;
      barre.style.transform = `scaleX(${(reste / DUREE).toFixed(4)})`;
      document.body.classList.toggle('presse', reste <= 5);
      const s = Math.ceil(reste);
      if (reste <= 5 && s > 0 && s !== defi.dernierTic) { defi.dernierTic = s; Sons.tic(); }
      // le temps est écoulé : on garde l'estimation si l'enfant a touché la barre, sinon 0 étoile
      if (reste <= 0) { valider(!jeu.touche); return; }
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
    const score = defi.resultats.reduce((s, r) => s + r.etoiles, 0);
    const etoiles = score >= 24 ? 3 : score >= 16 ? 2 : score >= 8 ? 1 : 0;
    $('res-titre').textContent = score >= 27 ? t('Parfait !', 'Perfect!') : score >= 16 ? t('Bravo !', 'Well done!') : score >= 8 ? t('Bien joué !', 'Nice work!') : t('Continue, tu progresses !', 'Keep going, you\'re getting better!');
    allumerEtoiles($('etoiles'), etoiles);
    $('res-liste').innerHTML = defi.resultats.map((r, i) =>
      `<li class="${r.etoiles >= 2 ? 'ok' : 'rate'}" style="animation-delay:${700 + i * 70}ms" aria-label="Position ${i + 1}${t(' : ', ': ')}${r.etoiles} ${t('étoile(s)', 'star(s)')}">` +
      `<span class="res-rond">${'★'.repeat(r.etoiles) || '–'}</span><span class="res-t">${nombre(r.eval)}</span></li>`).join('');
    const total = defi.resultats.reduce((s, r) => s + r.temps, 0);
    $('res-temps').textContent = t('Temps total : ', 'Total time: ') + formaterDuree(total);
    $('resultats').hidden = false;
    $('btn-rejouer').focus({ preventScroll: true });
    compterJusqua($('res-score'), score);
    lancerPluie($('pluie'), etoiles >= 1 ? 70 : 30);
    Sons.victoire();
    window.Pom?.resultat(etoiles);
  }

  // ---------- Modes ----------
  function preparer(mode) {
    jeu.partie++;
    arreterChrono();
    $('resultats').hidden = true;
    $('pluie').innerHTML = '';
    jeu.mode = mode;
    document.body.dataset.mode = mode;
  }
  function lancerLibre() {
    preparer('libre');
    document.body.dataset.chrono = 'non';
    $('titre').textContent = t('Qui gagne ?', 'Who\'s winning?');
    jeu.etoiles = 0;
    jeu.pioche = [];
    jeu.nouvellesFaites = false;
    $('score-libre').textContent = '0';
    montrerSuivante();
  }
  function lancerDefi(chrono) {
    fermerChoix();
    preparer('defi');
    defi.chrono = chrono;
    document.body.dataset.chrono = chrono ? 'oui' : 'non';
    defi.liste = tirerDefi();
    defi.numero = 0;
    defi.resultats = [];
    $('minuteur-barre').style.transform = 'scaleX(1)';
    construirePoints();
    lancerPosition();
  }

  // ---------- Branchements ----------
  $('btn-valider').addEventListener('click', () => valider());
  $('btn-suivant').addEventListener('click', suivant);
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input:not([type=range]), textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('choix-defi').hidden || !$('resultats').hidden || !$('fin-pom').hidden) {
      if (e.key === 'Escape' && !$('choix-defi').hidden) fermerChoix();
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); if (jeu.repondu) suivant(); else valider(); }
  });
  function ouvrirChoix() { $('choix-defi').hidden = false; $('mode-defi').focus({ preventScroll: true }); }
  function fermerChoix() { $('choix-defi').hidden = true; }
  $('btn-defis').addEventListener('click', ouvrirChoix);
  $('btn-fermer-choix').addEventListener('click', () => { fermerChoix(); $('btn-defis').focus(); });
  $('choix-defi').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermerChoix(); });
  $('mode-defi').addEventListener('click', () => lancerDefi(false));
  $('mode-chrono').addEventListener('click', () => lancerDefi(true));
  $('btn-retour').addEventListener('click', lancerLibre);
  $('btn-menu').addEventListener('click', lancerLibre);
  $('btn-rejouer').addEventListener('click', () => lancerDefi(defi.chrono));

  // le niveau
  const boutonsNiveau = document.querySelectorAll('#reg-niveau button');
  const majNiveau = () => boutonsNiveau.forEach((b) => b.setAttribute('aria-pressed', b.dataset.niveau === reglages.niveau ? 'true' : 'false'));
  boutonsNiveau.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.niveau === reglages.niveau) return;
    reglages.niveau = b.dataset.niveau;
    try { localStorage.setItem('echecs.quigagne.niveau', reglages.niveau); } catch (e) { /* rien */ }
    majNiveau();
    lancerLibre();
  }));

  brancherReglages($('btn-reglages'), $('panneau-reglages'));
  const appliquer = () => document.body.classList.toggle('sans-coordonnees', !reglages.coordonnees);
  brancherInterrupteur($('reg-coordonnees'), reglages.coordonnees, (v) => { reglages.coordonnees = v; Prefs.ecrire('echecs.quigagne.coordonnees', v); appliquer(); });
  // la barre à gauche de l'échiquier, pour les gauchers, sur téléphone et tablette seulement (écran tactile) ; à droite
  // par défaut, et toujours sur ordinateur (Pom' se tient à gauche de l'échiquier ; sur tablette, il se décale)
  const tactile = window.matchMedia('(pointer: coarse)');
  const appliquerBarre = () => {
    $('plateau-et-barre').classList.toggle('barre-gauche', reglages.barreGauche && tactile.matches);
    window.dispatchEvent(new Event('resize'));
    if (jeu.repondu) montrerDessins();
  };
  brancherInterrupteur($('reg-barre-gauche'), reglages.barreGauche, (v) => { reglages.barreGauche = v; Prefs.ecrire('echecs.quigagne.barre-gauche', v); appliquerBarre(); });
  brancherInterrupteur($('reg-son'), Sons.actif, (v) => { Sons.actif = v; });
  window.addEventListener('resize', () => { if (jeu.repondu) montrerDessins(); });

  // pour le tutoriel de Pom' (js/tutos.js)
  window.QuiGagne = { etat: () => jeu };

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  appliquer();
  appliquerBarre();
  tactile.addEventListener?.('change', appliquerBarre);
  majNiveau();
  if (TOUTES.length) lancerLibre();
})();
