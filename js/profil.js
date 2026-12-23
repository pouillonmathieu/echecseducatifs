/* Le profil du joueur, sur l'accueil : son niveau aux échecs (5 profils), choisi dans la visite guidée de Pom' à la
   première visite, ou plus tard dans le menu du logo (« Mon niveau »). Le profil :
   - met en avant (« Pour toi ») les jeux faits pour ce niveau, placés juste après l'aventure ;
   - cache ceux qui ne le sont pas du tout (« non disponible » dans le tableau ; « Afficher tous les jeux » les montre) ;
   - règle par défaut le niveau des jeux : seulement ceux que l'enfant n'a pas déjà réglés lui-même (les valeurs posées
     par le profil sont notées dans echecs.profil.poses, pour pouvoir les changer avec le profil sans toucher aux siennes).
   Le profil est dans echecs.profil (1 à 5), lu aussi par js/commun.js (Commun.profil, Commun.hasardProfil : tirages au
   hasard restreints, comme les pièces du labyrinthe ou les équipes de « Capture le roi » pour les joueurs confirmés).
   Le tableau des jeux par profil a été validé par Mathieu (feuille « Jeux par niveau de joueur »). */
(function () {
  const t = window.Commun ? Commun.t : (fr) => fr;
  const A = window.Aventure;
  const CLE = 'echecs.profil', CLE_POSES = 'echecs.profil.poses', CLE_VISITE = 'echecs.accueil.visite', CLE_TOUT = 'echecs.accueil.tout';
  const lire = (cle) => { try { return localStorage.getItem(cle); } catch (e) { return null; } };
  const ecrire = (cle, v) => { try { if (v === null) localStorage.removeItem(cle); else localStorage.setItem(cle, v); } catch (e) { /* rien */ } };

  // les réponses à « Quel est votre niveau aux échecs ? » (court : le réglage du menu)
  const PROFILS = [
    { texte: t('Je découvre le jeu', 'I\'m new to chess'), court: t('Je découvre', 'New') },
    { texte: t('Je connais les règles et sais jouer une partie complète', 'I know the rules and can play a whole game'), court: t('Règles', 'Rules') },
    { texte: t('Je ne donne plus trop facilement mes pièces et maîtrise quelques tactiques (800-1100 elo)', 'I don\'t give away my pieces too easily and know a few tactics (800-1100 elo)'), court: '800+' },
    { texte: t('Je connais la plupart des tactiques, et quelques coups d\'ouverture et/ou de finale (1100-1400 elo)', 'I know most tactics, and some opening and/or endgame moves (1100-1400 elo)'), court: '1100+' },
    { texte: t('Je suis un joueur confirmé (+ de 1400 elo)', 'I\'m an experienced player (1400+ elo)'), court: '1400+' },
  ];

  // Le tableau : pour chaque jeu, par profil (1 à 5) : '*' mis en avant, 'x' non disponible (caché), '' rien de
  // particulier ; et les réglages posés par défaut (clé : valeur, telle que le jeu l'écrit dans le navigateur).
  const N = (v) => ({ 'echecs.crok.niveau': v });
  const JEUX = {
    aventure: { etat: ['*', '*', '', '', ''] },
    crok: { etat: ['*', '*', '', '', ''], reglages: [N('facile'), N('moyen'), N('difficile'), N('difficile'), N('difficile')] },
    labyrinthe: { etat: ['*', '*', '', '', ''], reglages: ['facile', 'moyen', 'difficile', 'difficile', 'difficile'].map((v) => ({ 'echecs.laby.niveau': v })) }, // (profil 5 : cavalier ou dame, js/commun.js)
    mots: { etat: ['*', '*', '*', '*', ''], reglages: ['facile', 'facile', 'difficile', 'difficile', 'difficile'].map((v) => ({ 'echecs.mots.niveau': v })) },
    roi: { etat: ['*', '*', '*', '', ''], reglages: [{ 'echecs.roi.niveau': 'facile' }, { 'echecs.roi.niveau': 'facile' }, { 'echecs.roi.niveau': 'difficile' }, { 'echecs.roi.niveau': 'difficile' },
      { 'echecs.roi.niveau': 'difficile', 'echecs.roi.equipe': 'hasard' }] }, // (profil 5 : roi + 2 fous ou roi + fou + cavalier, js/commun.js)
    tours: { etat: ['*', '*', '*', '', ''], reglages: ['facile', 'facile', 'difficile', 'difficile', 'difficile'].map((v) => ({ 'echecs.tours.niveau': v })) },
    mer: { etat: ['*', '*', '', '', 'x'] },
    balance: { etat: ['', '*', '', '', 'x'] },
    cases: { etat: ['*', '*', '', '', ''], reglages: [['oui', 'blanc'], ['oui', 'hasard'], ['non', 'blanc'], ['non', 'blanc'], ['non', 'hasard']]
      .map(([c, o]) => ({ 'echecs.cases.coordonnees': c, 'echecs.cases.orientation': o, 'echecs.cases.orientation-defi': o })) },
    mat: { etat: ['', '*', '*', '', ''], reglages: ['non', 'non', 'oui', 'oui', 'oui'].map((v) => ({ 'echecs.mat.pat': v })) },
    mat1: { etat: ['x', '', '*', '*', ''] },
    notation: { etat: ['', '*', '*', '', ''], reglages: ['non', 'non', 'oui', 'oui', 'oui'].map((v) => ({ 'echecs.note.difficile': v })) },
    cheval: { etat: ['', '*', '*', '', ''], reglages: ['facile', 'facile', 'difficile', 'difficile', 'difficile'].map((v) => ({ 'echecs.cheval.niveau': v })) },
    joue: { etat: ['', '', '*', '*', '*'], reglages: [{}, ...['facile', 'facile', 'difficile', 'difficile'].map((v) => ({ 'echecs.joue.niveau': v }))] },
    ouvertures: { etat: ['x', '', '*', '*', '*'], reglages: [{}, ...['facile', 'facile', 'moyen', 'expert'].map((v) => ({ 'echecs.ouvertures.niveau': v }))] },
    aveugle: { etat: ['x', '', '', '*', '*'], reglages: [{}, ...['1', '1', '1', '3'].map((v) => ({ 'echecs.aveugle.niveau': v }))] },
    des: { etat: ['x', '', '*', '*', '*'] },
  };

  const profil = () => (window.Commun && Commun.profil ? Commun.profil() : 0);

  // les réglages par défaut du profil : seulement là où l'enfant n'a rien choisi lui-même (pas de valeur, ou celle que
  // le profil d'avant avait posée) ; une valeur posée par l'ancien profil et que le nouveau ne règle pas est retirée
  function appliquer(p) {
    let poses = {};
    try { poses = JSON.parse(lire(CLE_POSES) || '{}') || {}; } catch (e) { poses = {}; }
    const cles = new Set();
    Object.values(JEUX).forEach((j) => (j.reglages || []).forEach((r) => Object.keys(r).forEach((k) => cles.add(k))));
    const voulus = {};
    Object.values(JEUX).forEach((j) => Object.assign(voulus, (j.reglages || [])[p - 1] || {}));
    for (const k of cles) {
      const ici = lire(k);
      const libre = ici === null || (k in poses && ici === poses[k]);
      if (!libre) { delete poses[k]; continue; }
      if (k in voulus) { ecrire(k, voulus[k]); poses[k] = voulus[k]; } else if (k in poses) { ecrire(k, null); delete poses[k]; }
    }
    ecrire(CLE_POSES, JSON.stringify(poses));
  }
  function definir(p) {
    ecrire(CLE, String(p));
    appliquer(p);
    marquer();
    majMenu();
  }

  // ---------- L'accueil : jeux mis en avant, jeux cachés ----------
  const grille = document.querySelector('.grille-jeux');
  const cartes = grille ? [...grille.querySelectorAll('a.carte-jeu')] : [];
  cartes.forEach((a, i) => { a.dataset.ordre = i; });
  const idDe = (a) => { const m = (a.getAttribute('href') || '').match(/(?:^|\/)(?:jeux\/(\w+)|(aventure))\//); return m ? m[1] || m[2] : ''; };
  let boutonTout = null;
  function marquer() {
    if (!grille) return;
    const p = profil(), tout = lire(CLE_TOUT) === 'oui';
    let caches = 0;
    cartes.forEach((a) => {
      const etat = p && JEUX[idDe(a)] ? JEUX[idDe(a)].etat[p - 1] : '';
      a.classList.toggle('pour-toi', etat === '*');
      if (etat === '*') a.dataset.badge = t('Pour toi', 'For you'); else delete a.dataset.badge;
      const cache = etat === 'x';
      if (cache) caches++;
      a.hidden = cache && !tout;
      a.classList.toggle('hors-profil', cache);
    });
    // l'ordre : l'aventure, puis les jeux mis en avant, puis les autres (chacun dans l'ordre d'origine)
    const rang = (a) => (a.classList.contains('carte-aventure') ? 0 : a.classList.contains('pour-toi') ? 1 : 2);
    [...cartes].sort((a, b) => rang(a) - rang(b) || a.dataset.ordre - b.dataset.ordre).forEach((a) => grille.appendChild(a));
    // « Afficher tous les jeux » : quand le profil en cache
    if (!boutonTout) {
      boutonTout = document.createElement('button');
      boutonTout.type = 'button';
      boutonTout.className = 'lien-bouton voir-tous-jeux';
      boutonTout.addEventListener('click', () => { ecrire(CLE_TOUT, lire(CLE_TOUT) === 'oui' ? null : 'oui'); marquer(); });
      grille.after(boutonTout);
    }
    boutonTout.hidden = !caches;
    boutonTout.textContent = tout ? t('Masquer les jeux qui ne sont pas de ton niveau', 'Hide the games that aren\'t for your level')
      : t(`Afficher tous les jeux (${caches} de plus)`, `Show all games (${caches} more)`);
  }

  // ---------- Le menu du logo : « Mon niveau » ----------
  let menu = null;
  function brancherMenu() {
    const panneau = document.getElementById('panneau-reglages');
    const succes = document.getElementById('lien-succes');
    if (!panneau || menu) return;
    menu = document.createElement('div');
    menu.className = 'ligne-reglage-bloc reglage-profil';
    menu.innerHTML = `<span class="ligne-titre">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V14M10 20V10M16 20V6M22 20H2"/></svg>
        ${t('Mon niveau', 'My level')}
      </span>
      <div class="segments segments-profil" role="group" aria-label="${t('Mon niveau aux échecs', 'My chess level')}">
        ${PROFILS.map((x, i) => `<button type="button" data-profil="${i + 1}" title="${x.texte}"><small>${x.court}</small></button>`).join('')}
      </div>
      <button type="button" class="lien-bouton revoir-visite">${t('Revoir la présentation de Pom\'', 'Watch Pom\'s tour again')}</button>`;
    (succes ? succes.after(menu) : panneau.prepend(menu));
    menu.querySelectorAll('[data-profil]').forEach((b) => b.addEventListener('click', () => definir(+b.dataset.profil)));
    menu.querySelector('.revoir-visite').addEventListener('click', () => {
      const btn = document.getElementById('btn-reglages');
      if (btn && btn.getAttribute('aria-expanded') === 'true') btn.click(); // (ferme le menu)
      setTimeout(() => visite(), 250);
    });
    majMenu();
  }
  function majMenu() {
    if (!menu) return;
    const p = profil();
    menu.querySelectorAll('[data-profil]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.profil === p ? 'true' : 'false'));
  }

  // ---------- La visite guidée de Pom' (js/aventure.js, visiter), la première fois ----------
  function etapesAccueil() {
    return [
      { texte: t('Bonjour, moi c\'est Pom\' ! Bienvenue dans Pom\'chess. Je vais te montrer comment ça marche.', 'Hello, I\'m Pom\'! Welcome to Pom\'chess. Let me show you around.') },
      { texte: t('Quel est votre niveau aux échecs ?', 'What is your chess level?'),
        choix: PROFILS.map((x, i) => ({ texte: x.texte, valeur: i + 1 })), surChoix: definir },
      { cible: '.carte-aventure', texte: () => (profil() <= 2
        ? t('Commence par l\'aventure : je t\'apprends à jouer pas à pas, pièce par pièce, avec des épreuves et des trésors.', 'Start with the adventure: I\'ll teach you to play step by step, piece by piece, with challenges and treasures.')
        : t('L\'aventure reprend tout depuis le début, pièce par pièce : elle est là si tu veux réviser.', 'The adventure goes over everything from the start, piece by piece: it\'s here if you want to revise.')) },
      { cible: '.grille-jeux .carte-jeu.pour-toi:not(.carte-aventure)', texte: t('Et voici les mini-jeux. Ceux qui brillent sont faits pour toi : je les ai mis en premier, et réglés à ton niveau.', 'And here are the mini-games. The glowing ones are made for you: I\'ve put them first and set them to your level.') },
      { cible: '#btn-reglages', texte: t('Tu peux changer ton niveau à tout moment, ici, dans le menu. À toi de jouer !', 'You can change your level at any time, here in the menu. Your turn to play!') },
    ]; // (fin des étapes de l'accueil : outils/voix/phrases.py les lit jusqu'ici)
  }
  function visite() {
    if (!A || !A.visiter) return false;
    return A.visiter(etapesAccueil(), { apres: () => ecrire(CLE_VISITE, 'vu') });
  }

  brancherMenu();
  marquer();
  // la première fois (pas encore de profil, visite pas encore vue) : Pom' présente l'accueil
  if (!profil() && lire(CLE_VISITE) !== 'vu' && grille) {
    const lancer = () => setTimeout(visite, 600);
    if (document.readyState === 'complete') lancer(); else window.addEventListener('load', lancer);
  }
  window.Profil = { PROFILS, JEUX, profil, definir, appliquer, visite };
})();
