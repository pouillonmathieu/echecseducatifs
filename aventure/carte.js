/* La carte de l'aventure (aventure/index.html) : les chapitres l'un sous l'autre, chacun avec son chemin qui serpente
   d'épreuve en épreuve (et de coffre en coffre). Pom' se tient à côté de la prochaine épreuve ; en revenant d'une
   épreuve réussie (?fait=<id>), il saute jusqu'à la suivante (ou s'y téléporte, si elle est loin : une épreuve
   rejouée). Toucher une épreuve ouverte lance le jeu ; toucher un coffre qu'on a atteint l'ouvre. En haut : le niveau, l'expérience, les pièces, le booster et la
   boutique. Le chemin et la progression sont dans js/aventure.js. */
(function () {
  const A = window.Aventure;
  const { t, EN } = A;
  const { lancerPluie, compterJusqua } = window.UI;
  const Sons = window.Sons;
  const $ = (id) => document.getElementById(id);
  const carte = $('carte');
  const pom = $('pom-accueil');
  const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COULEURS = Object.fromEntries(A.CHAPITRES.map((ch) => [ch.id, ch.couleur]));
  // le décor du chemin d'un chapitre (aventure/decors/<chapitre>-haut|milieu|bas.webp, outils/logos/decor.py) : l'entrée,
  // un fond répété autant qu'il faut, l'arrivée ; le numéro change quand les images changent
  const DECORS = { tour: 13, fou: 13, 'tours-fous': 9, dame: 5 };
  // les décors dont le milieu est fait de blocs entiers empilés (outils/logos/decor.py … segments) : la hauteur de chaque
  // bloc, en part de sa largeur ; les autres ont un fond répété (<chapitre>-milieu.webp)
  // (grille : les cases de 1/16 de la largeur où le bloc a des décors ; la carte n'y pose pas ses éléments)
  const SEGMENTS = {
    fou: [{ h: 779 / 1024, grille: '0000000000000000/0011000000000001/1111000000000101/1111000000000111/1111100000001111/1111100000001111/1111000000001111/1110000000000111/1110000000001111/0000000000001101/0000000000000111/0000000000000011/0000000000000000' }, { h: 574 / 1024, grille: '0000000000000100/0100000000001110/1110100000001110/1111100000001110/1111100000001111/1111000000000011/1110000000000111/0000000000000000/0000000000000000' }],
    'tours-fous': [{ h: 1014 / 1024, grille: '0000000000000000/0110000000000111/1111000000001111/1111100000011111/1011100000001111/1100000000000001/0111000000000000/1111100000001111/1111100000001111/1010000000000111/1010000000001010/1111000000000001/0101100000001111/0111000000001110/0001000000000110/0000000000000000' }, { h: 996 / 1024, grille: '0000000000001000/0110000000001110/1111000000001110/0111000000011110/0111000000011110/0001000000001000/0011100000000011/0111000000001111/0111100000001111/0111000000000111/0010000000000000/0111000000001111/1110000000001110/0000000000000110/0001000000000000/0000000000000000' }],
    dame: [{ h: 930 / 1024, grille: '0011000000000000/0111000000001100/0101100000011110/1111000000011110/0000000000000000/1110000000000011/1111100000001111/0111100000001001/1111000000000111/0000000000000000/0010000000000100/0111100000001110/0111100000001110/0010000000000110/0000000000000000' }, { h: 980 / 1024, grille: '0000000000000000/0111000000001110/0111000000011111/0111000000011111/1111100000001111/0110000000111111/1100000001111011/1111000001111111/1111100000011111/1111000000011111/0000000000000011/0110000000000000/0111000000001100/0111100000001110/0011000000000110/0000000000000000' }],
  };
  // pour chaque décor : le haut du chemin (le premier arrêt juste sous la porte de l'entrée) et le bas du grand coffre
  // (au milieu de la place d'arrivée), en % de la largeur du chapitre, mesurés sur les images
  const PLACES = { tour: ['calc(27% - 24px)', 'calc(5% - 40px)'], fou: ['calc(34.5% - 24px)', 'calc(7.4% - 40px)'], 'tours-fous': ['calc(28% - 24px)', 'calc(10.5% - 40px)'], dame: ['calc(28% - 24px)', 'calc(10.5% - 40px)'] };
  // la hauteur des images de l'entrée et de l'arrivée (pour une largeur de 1200) : leur place est connue avant qu'elles
  // arrivent, et le milieu se calcule juste du premier coup
  const HAUTEURS = { tour: [365, 298], fou: [600, 600], 'tours-fous': [600, 600], dame: [600, 600] };
  // le milieu fait d'une bande répétée (chapitre 1) : sa hauteur pour une largeur de 1, et la grille de ses décors (16
  // colonnes, cases carrées, comme celle des blocs : python3 outils/logos/decor.py … l'écrit) ; la bande est calée en bas
  const BANDES = { tour: { h: 1638 / 1024, grille: '1100000000001111/0100000000001111/1100000000000011/1100000000000000/1010000000000001/1111000000000011/1110000000000111/1000000000000001/1000000000000011/0000000000000111/1100000000001111/1100000000000011/1100000000000011/1111000000000011/1111000000000001/1100000000000011/0000000000000011/1000000000000111/1100000000001111/1110000000000111/0000000000000001/1100000000000001/1111000000000000/1111000000000011/1111000000000011/1110000000000011' } };
  // le remplissage des bords (remplirBords), par chapitre : ecart, l'herbe libre entre deux éléments d'un bord (en part
  // de la largeur) ; marge, les cases libres exigées autour d'un élément (le fond du chapitre 1 a des bords déjà chargés :
  // ses éléments ne vont que dans l'herbe bien dégagée) ; min : l'écart au moins, en pixels (sur téléphone) ; pas,
  // jusqu'où ils peuvent s'avancer vers le milieu (par 3 %)
  const LARGE = 560; // (au-delà, la carte a sa largeur maximale : un élément peut y avoir une autre place, large)
  const REMPLIR = { tour: { ecart: 0.28, min: 120, marge: 0, pas: 11 }, fou: { ecart: 0.03, min: 0, marge: 0, pas: 11 }, 'tours-fous': { ecart: 0.22, min: 100, marge: 0, pas: 11 }, dame: { ecart: 0.22, min: 100, marge: 0, pas: 11 } };
  // les éléments de décor (aventure/decors/<nom>.webp, outils/logos/element.py) posés à côté d'un arrêt (son numéro
  // dans le chapitre, coffres compris), du côté où le chemin laisse de la place : en face de l'arrêt ; largeur : en % de
  // celle du chapitre, comme le fond (une tour du fond fait environ 8 %, un arbre 10 %) ; x : sa place en % de la
  // largeur, au lieu d'en face de l'arrêt (pour un arrêt au milieu du chemin)
  const ELEMENTS = {
    fou: [
      // (le fond de ce chapitre est dessiné plus gros que celui de la tour : un puits y fait 22 % de large et 27 % de
      // haut, un cyprès 7 % × 25 % ; un élément qui tomberait sur un décor du fond est décalé, ou retiré : placer)
      { nom: 'drapeau-fou', arret: 0, largeur: 15, x: 20, principal: true },
      { nom: 'chapelle', arret: 6, largeur: 40, x: 74, large: { x: 0, dy: 22 }, principal: true },
      { nom: 'statue-fou', arret: 14, largeur: 18, principal: true },
      // deux bancs fixes (retournés, pour suivre la perspective du fond) : en haut, et en bas, à gauche, face à la statue
      // (dy : un décalage vers le bas, en % de la largeur, si besoin)
      { nom: 'banc', arret: 1, largeur: 19, miroir: true },
      { nom: 'banc', arret: 14, largeur: 19, x: 13, miroir: true, principal: true },
      // les ruches : en bas à droite
      { nom: 'ruches', arret: 13, largeur: 16, x: 84, miroir: true, principal: true },
      // sur les deux bords, partout où le fond laisse de la place, à tour de rôle dans cet ordre (le cyprès revient plus
      // souvent), jamais deux pareils à la suite sur un bord (remplir : leur hauteur / leur largeur)
      // (miroir : toujours retourné, pour suivre la perspective du fond ; les autres le sont un sur deux ; pas de rochers
      // ici : ils jureraient avec ceux du fond, dessinés autrement)
      { nom: 'cypres', largeur: 23, remplir: 400 / 242 },
      { nom: 'rosier', largeur: 22, remplir: 373 / 400 },
      { nom: 'cypres', largeur: 23, remplir: 400 / 242 },
      { nom: 'cypres', largeur: 23, remplir: 400 / 242 },
      { nom: 'tonneau', largeur: 16, remplir: 315 / 400 },
    ],
    dame: [
      // (le fond de ce chapitre est à l'échelle de celui du chapitre 3 ; pas de fontaine : il y en a deux dans le fond)
      { nom: 'drapeau-dame', arret: 0, largeur: 12, x: 20, principal: true },
      { nom: 'drapeau-dame', arret: 10, largeur: 12 },
      { nom: 'statue-dame', arret: 18, largeur: 27, principal: true },
      // sur les bords : les décors du jardin, avec le rosier et le cyprès du chapitre 2
      { nom: 'topiaire', largeur: 8, remplir: 400 / 218, miroir: false },
      { nom: 'massif', largeur: 13, remplir: 284 / 400 },
      { nom: 'reverbere', largeur: 5, remplir: 400 / 138, miroir: false },
      { nom: 'rosier', largeur: 11, remplir: 373 / 400 },
      { nom: 'vasque', largeur: 10, remplir: 400 / 330 },
      { nom: 'cypres', largeur: 10, remplir: 400 / 242 },
    ],
    'tours-fous': [
      // (le fond de ce chapitre est à peu près à l'échelle de celui de la tour : un arbre y fait 10 à 12 % de large)
      { nom: 'drapeau-tf', arret: 0, largeur: 12, x: 20, principal: true },
      { nom: 'drapeau-tf', arret: 8, largeur: 12 },
      { nom: 'statue-tf', arret: 13, largeur: 18, principal: true },
      // sur les bords : les décors du camp, avec la charrette de foin, le tonneau de pommes et la cible des chapitres 1 et 2
      { nom: 'mannequin', largeur: 6.5, remplir: 400 / 229 },
      { nom: 'foin', largeur: 12, remplir: 261 / 400 },
      { nom: 'charrette-g', famille: 'charrette', largeur: 15, remplir: 319 / 400, miroir: false },
      { nom: 'panneau', largeur: 9, remplir: 400 / 264, miroir: false },
      { nom: 'tonneau', largeur: 11, remplir: 315 / 400 },
      { nom: 'cible-g', famille: 'cible', largeur: 8, remplir: 400 / 366, miroir: false },
      { nom: 'mannequin', largeur: 6.5, remplir: 400 / 229 },
      { nom: 'charrette-d', famille: 'charrette', largeur: 15, remplir: 319 / 400, miroir: false },
      { nom: 'foin', largeur: 12, remplir: 261 / 400 },
      { nom: 'cible-d', famille: 'cible', largeur: 8, remplir: 400 / 365, miroir: false },
    ],
    tour: [
      { nom: 'drapeau-tour', arret: 2, largeur: 11 }, { nom: 'bosquet', arret: 4, largeur: 21, x: 76 },
      { nom: 'tour-de-guet', arret: 6, largeur: 24 }, { nom: 'drapeau-tour', arret: 10, largeur: 11 },
      { nom: 'bosquet', arret: 12, largeur: 19, x: 26, miroir: true }, { nom: 'statue-tour', arret: 14, largeur: 15 },
      // sur les bords, entre les décors du fond et le chemin (le fond de ce chapitre est dessiné plus petit : un arbre
      // y fait 10 % de large) ; la charrette, le râtelier et la cible ont deux dessins, un dans chaque sens (famille :
      // deux du même objet ne se suivent pas ; miroir: false : jamais retourné, la lumière et le bouclier restent justes)
      { nom: 'tente', largeur: 19, remplir: 372 / 400, miroir: false },
      { nom: 'boulets', largeur: 8, remplir: 291 / 400 },
      { nom: 'charrette-g', famille: 'charrette', largeur: 15, remplir: 319 / 400, miroir: false },
      { nom: 'rochers', largeur: 11, remplir: 252 / 400 },
      { nom: 'cible-g', famille: 'cible', largeur: 8, remplir: 400 / 366, miroir: false },
      { nom: 'ratelier-d', famille: 'ratelier', largeur: 9, remplir: 343 / 400, miroir: false },
      { nom: 'charrette-d', famille: 'charrette', largeur: 15, remplir: 319 / 400, miroir: false },
      { nom: 'cible-d', famille: 'cible', largeur: 8, remplir: 400 / 365, miroir: false },
      { nom: 'ratelier-g', famille: 'ratelier', largeur: 9, remplir: 400 / 381, miroir: false },
    ],
  };
  // les drapeaux du décor (aventure/decors/drapeaux.js, fait par outils/logos/drapeaux.py) : découpés des images et
  // reposés par-dessus, en bandes qui ondulent (le vent souffle toujours vers la droite) : une flamme, attachée à son
  // mât à gauche, ondule de plus en plus vers la pointe ; une bannière, pendue par le haut, se balance vers la droite
  let numeroDrapeau = 0;
  function drapeaux(nom, v) {
    const d = (window.DRAPEAUX || {})[nom];
    if (!d) return '';
    return d.drapeaux.map((f) => {
      const n = f.type === 'banniere' ? 8 : 10;
      const src = `${A.RACINE}aventure/decors/${f.src}?v=${v}`;
      const bandes = Array.from({ length: n }, (_, i) => `<i style="--i:${i}"><b style="background-image:url('${src}')"></b></i>`).join('');
      const dephasage = ((numeroDrapeau++ * 0.37) % 1.3).toFixed(2);
      return `<span class="drapeau ${f.type}" style="left:${f.x}%;top:${f.y}%;width:${f.l}%;height:${f.h}%;--n:${n};--d:${dephasage}s">${bandes}</span>`;
    }).join('');
  }
  const decor = (id) => {
    if (!DECORS[id]) return '';
    const im = (nom) => `${A.RACINE}aventure/decors/${id}-${nom}.webp?v=${DECORS[id]}`;
    const calque = (nom, ou) => {
      const d = (window.DRAPEAUX || {})[`${id}-${nom}`];
      return d ? `<div class="drapeaux-image" style="${ou}:0;aspect-ratio:${d.l}/${d.h}">${drapeaux(`${id}-${nom}`, DECORS[id])}</div>` : '';
    };
    const [hh, hb] = HAUTEURS[id] || [600, 600];
    return `<div class="decor" aria-hidden="true"><img class="decor-haut" src="${im('haut')}" width="1200" height="${hh}" alt="" draggable="false">
      <div class="decor-milieu${SEGMENTS[id] ? ' segments' : ''}" style="background-image:url('${im(SEGMENTS[id] ? 'herbe' : 'milieu')}')"></div>
      <img class="decor-bas" src="${im('bas')}" width="1200" height="${hb}" alt="" draggable="false">${calque('haut', 'top')}${calque('bas', 'bottom')}</div>`;
  };
  // le chemin serpente : décalage de chaque arrêt, en part de la demi-largeur
  const DECALAGES = [0, 0.42, 0.68, 0.42, 0, -0.42, -0.68, -0.42];

  // retour d'une épreuve réussie : d'où part Pom'
  const fait = new URLSearchParams(location.search).get('fait');
  if (fait) history.replaceState(null, '', location.pathname);

  // ---------- Dessins ----------
  const piece = (nom, couleur, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true"><use href="#piece-${nom}-${couleur}"/></svg>`;
  function icone(x) {
    switch (x.jeu) {
      case 'lecon': return piece(x.lecon, 'blanc', 'ico-lecon');
      case 'crok': return `<img src="${A.RACINE}jeux/crok/logo.svg" alt="" class="ico-logo" draggable="false">`;
      case 'labyrinthe': return `<img src="${A.RACINE}jeux/labyrinthe/logo.svg" alt="" class="ico-logo" draggable="false">`;
      case 'mots': return `<img src="${A.RACINE}jeux/mots/logo.webp" alt="" class="ico-logo ico-illus" draggable="false">`;
      case 'roi': return `<img src="${A.RACINE}jeux/roi/logo.svg" alt="" class="ico-logo" draggable="false">`;
      case 'tours': return `<img src="${A.RACINE}jeux/tours/logo.webp" alt="" class="ico-logo ico-illus" draggable="false">`;
      default: return '';
    }
  }
  const CADENAS = '<svg viewBox="0 0 24 24" class="cadenas-mini" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
  const COURONNE = '<svg viewBox="0 0 24 24" class="couronne" aria-hidden="true"><path d="M3 18 4.5 7l5 5L12 5l2.5 7 5-5L21 18Z"/></svg>';
  const REVISION = '<svg viewBox="0 0 24 24" class="pastille-revision" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2-4.9"/><path d="M5 4.5V8h3.5"/></svg>';
  // les coffres et leur ouverture animée : aventure/coffre.js
  const { coffre } = window.Coffre;
  const { ICONE_PIECE, ICONE_BOOSTER } = A;
  const MEDAILLE = (c) => `<svg viewBox="0 0 48 48" class="medaille" aria-hidden="true"><path d="M16 4h7l4 12h-7ZM32 4h-7l-4 12h7Z" fill="${c}"/><circle cx="24" cy="30" r="13" fill="#F2B827" stroke="#B07C10" stroke-width="2.5"/><path d="M24 22.5l2.2 4.6 5 .6-3.7 3.5 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.5 5-.6Z" fill="#FFF6D6"/></svg>`;
  const fois = A.fois;

  // ---------- La carte ----------
  let noeuds = new Map(); // id (épreuve ou coffre) → élément
  function construire() {
    const e = A.lire();
    const prochaine = A.prochaine(e);
    noeuds = new Map();
    carte.querySelectorAll('.chapitre, .fin-aventure-carte').forEach((n) => n.remove());
    A.CHAPITRES.forEach((ch, n) => {
      const epreuves = ch.etapes.filter((x) => x.id);
      const faites = epreuves.filter((x) => e.etapes[x.id]).length;
      const atteint = A.ouverte(epreuves[0].id, e);
      const sec = document.createElement('section');
      sec.className = 'chapitre' + (atteint ? '' : ' pas-encore');
      sec.style.setProperty('--c', COULEURS[ch.id]);
      sec.dataset.chapitre = ch.id;
      const badge = e.badges.includes(ch.id);
      const titre = EN ? ch.titre[1] : ch.titre[0];
      const pieces = ch.piece === 'tour-fou' ? piece('tour', 'blanc') + piece('fou', 'blanc') : piece(ch.piece, 'blanc');
      if (DECORS[ch.id]) {
        sec.classList.add('avec-decor');
        sec.style.setProperty('--entree', PLACES[ch.id][0]);
        sec.style.setProperty('--place', PLACES[ch.id][1]);
      }
      sec.innerHTML = `${decor(ch.id)}<header class="bandeau-chapitre">
          <span class="ch-pieces">${pieces}</span>
          <span class="ch-titre"><small>${t('Chapitre', 'Chapter')} ${n + 1}</small><b>${titre}</b></span>
          <span class="ch-progres" title="${t('Épreuves réussies', 'Challenges passed')}">${faites}/${epreuves.length}</span>
          ${badge ? `<button type="button" class="ch-badge" data-badge="${ch.id}" title="${EN ? ch.badge[1] : ch.badge[0]}" aria-label="${t('Revoir le badge', 'See the badge again')} ${EN ? ch.badge[1] : ch.badge[0]}">${window.Badges ? Badges.html(ch.id) : MEDAILLE(COULEURS[ch.id])}</button>` : ''}
        </header>
        <div class="chemin"><svg class="trace" aria-hidden="true"><path class="trace-fond"/><path class="trace-faite"/></svg></div>`;
      const chemin = sec.querySelector('.chemin');
      let numero = 0;
      ch.etapes.forEach((x, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.setProperty('--dx', DECALAGES[k % DECALAGES.length]);
        if (x.coffre) {
          const ouvert = e.coffres.includes(x.coffre);
          const pret = !ouvert && A.ouverte(x.coffre, e);
          b.className = `arret arret-coffre${x.grand ? ' grand' : ''}${ouvert ? ' ouvert' : pret ? ' pret' : ' ferme'}`;
          b.dataset.coffre = x.coffre;
          // le prochain arrêt est ce coffre : il faut l'ouvrir pour continuer
          b.innerHTML = `<span class="rond">${coffre(ouvert, x.grand)}</span>`;
          b.setAttribute('aria-label', ouvert ? t('Coffre ouvert', 'Opened chest') : pret ? t('Un coffre à ouvrir !', 'A chest to open!') : t('Un coffre, plus loin', 'A chest, further on'));
          noeuds.set(x.coffre, b);
        } else {
          numero++;
          const etoiles = e.etapes[x.id] || 0;
          const ouverte = A.ouverte(x.id, e);
          const actuelle = prochaine && prochaine.id === x.id;
          b.className = `arret${etoiles ? ' faite' : ''}${actuelle ? ' actuelle' : ''}${ouverte ? '' : ' fermee'}${x.boss ? ' boss' : ''}${x.revision ? ' revision' : ''}`;
          b.dataset.id = x.id;
          b.innerHTML = `${x.boss ? COURONNE : ''}<span class="rond">${icone(x)}${ouverte ? '' : CADENAS}${x.revision ? REVISION : ''}</span>` +
            (etoiles ? `<span class="mini-etoiles" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= etoiles ? 'pleine' : ''}"></i>`).join('')}</span>` : '') +
            (actuelle ? `<span class="bulle-depart">${etoiles ? t('Rejouer', 'Replay') : numero === 1 && n === 0 ? t('Commence ici !', 'Start here!') : t('À toi !', 'Your turn!')}</span>` : '');
          b.setAttribute('aria-label', `${A.nomEpreuve(x)} : ${A.detailEpreuve(x)}${etoiles ? t(` (${etoiles} étoile${etoiles > 1 ? 's' : ''})`, ` (${etoiles} star${etoiles > 1 ? 's' : ''})`) : ouverte ? '' : t(' (fermée)', ' (locked)')}`);
          noeuds.set(x.id, b);
        }
        chemin.appendChild(b);
      });
      if (DECORS[ch.id]) (ELEMENTS[ch.id] || []).filter((el) => !el.remplir).forEach((el) => {
        const im = document.createElement('div');
        im.className = 'element-decor' + (el.miroir ? ' miroir' : '');
        im.setAttribute('aria-hidden', 'true');
        im.innerHTML = `<img src="${A.RACINE}aventure/decors/${el.nom}.webp?v=${DECORS[ch.id]}" alt="" draggable="false">${drapeaux(el.nom, DECORS[ch.id])}`;
        im.querySelector('img').addEventListener('load', () => requestAnimationFrame(tracer), { once: true });
        im.dataset.arret = el.arret;
        if (el.x) im.dataset.x = el.x;
        if (el.dy) im.dataset.dy = el.dy;
        if (el.principal) im.dataset.principal = '1';
        if (el.large) im.dataset.large = JSON.stringify(el.large);
        im.style.width = `${el.largeur || 10}%`;
        chemin.appendChild(im);
      });
      carte.insertBefore(sec, pom);
    });
    // la suite du parcours : en construction
    const suite = document.createElement('div');
    suite.className = 'fin-aventure-carte en-construction';
    suite.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 54h44" class="sol"/><path d="M18 54V30M46 54V30" class="pied"/><rect x="8" y="18" width="48" height="14" rx="3" class="chantier"/><path d="M14 18l8 14M26 18l8 14M38 18l8 14M50 18l6 10" class="rayures"/><path d="M28 54l4-14 4 14Z" class="cone"/><path d="M29.4 49h5.2M30.6 45h2.8" class="cone-bande"/></svg>` +
      `<p>${!prochaine ? t('<b>Bravo, tu as fini tous les chapitres !</b>', '<b>Well done, you\'ve finished every chapter!</b>') + '<br>' : ''}${t('La suite du parcours est en construction : de nouveaux chapitres arrivent bientôt !', 'The rest of the path is under construction: new chapters are coming soon!')}</p>`;
    carte.insertBefore(suite, pom);
    majEntete(e, affichage);
    requestAnimationFrame(tracer);
  }

  // ---------- La jonction entre l'entrée et le fond répété ----------
  // Elle tombe à un endroit du fond qui dépend de la taille de l'écran (le fond est calé en bas) : on la calcule ici, sur
  // une bande de RACCORD px. Pour chaque colonne, on passe de l'entrée au fond là où ils se ressemblent le plus, le long
  // d'une ligne continue (comme outils/logos/decor.py pour les autres raccords), dans un canvas posé par-dessus : un
  // buisson vient entier de l'une ou de l'autre image au lieu d'apparaître en transparence. Si le navigateur refuse de
  // lire les pixels, le fondu en CSS reste.
  const RACCORD = 70;
  const chargees = new Map();
  const charger = (src) => {
    if (!chargees.has(src)) chargees.set(src, new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; }));
    return chargees.get(src);
  };
  async function raccorder(sec) {
    const haut = sec.querySelector('.decor-haut'), milieu = sec.querySelector('.decor-milieu');
    if (!haut || !milieu) return;
    try {
      const srcMilieu = milieu.style.backgroundImage.replace(/^url\(["']?|["']?\)$/g, '');
      const [ih, im] = await Promise.all([charger(haut.src), charger(srcMilieu)]);
      const W = haut.clientWidth, Hh = haut.clientHeight, Hm = milieu.clientHeight;
      if (!W || !Hh || !Hm) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // (la toile déborde de DEBORD px sous l'entrée, sur le fond : leurs bords ne se touchent pas, sans liseré au zoom
      // fractionnaire)
      const DEBORD = 3, HT = RACCORD + DEBORD;
      const cw = Math.round(W * dpr), ch = Math.round(HT * dpr);
      const fabriquer = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
      // l'entrée : ses RACCORD derniers px
      const a = fabriquer(), ca = a.getContext('2d');
      const kh = ih.naturalHeight / Hh;
      ca.drawImage(ih, 0, (Hh - RACCORD) * kh, ih.naturalWidth, RACCORD * kh, 0, 0, cw, Math.round(RACCORD * dpr));
      // le fond, au même endroit : le haut de .decor-milieu est RACCORD px au-dessus du bas de l'entrée ; le fond y est
      // répété depuis le bas (une période de P px)
      const b = fabriquer(), cb = b.getContext('2d');
      const P = W * im.naturalHeight / im.naturalWidth, km = im.naturalHeight / P;
      let y0 = ((0 - Hm) % P + P) % P; // (la ligne du fond tout en haut de .decor-milieu)
      let fait = 0;
      while (fait < HT) {
        const n = Math.min(HT - fait, P - y0);
        cb.drawImage(im, 0, y0 * km, im.naturalWidth, n * km, 0, Math.floor(fait * dpr), cw, Math.ceil(n * dpr) + 1);
        fait += n; y0 = 0;
      }
      const da = ca.getImageData(0, 0, cw, ch), db = cb.getImageData(0, 0, cw, ch);
      // l'écart entre les deux, sur une grille de 2 px ; la ligne de moindre écart, de gauche à droite
      const pas = 2, gw = Math.ceil(cw / pas), gh = Math.ceil(ch / pas), marge = Math.round(gh / 6);
      const cout = new Float64Array(gw * gh), dir = new Int8Array(gw * gh);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = ((y * pas) * cw + x * pas) * 4;
        let e = Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]);
        if (y < marge || y >= gh - marge) e += 1e5;
        cout[y * gw + x] = e;
      }
      for (let x = 1; x < gw; x++) for (let y = 0; y < gh; y++) {
        let m = cout[y * gw + x - 1], k = 0;
        if (y > 0 && cout[(y - 1) * gw + x - 1] < m) { m = cout[(y - 1) * gw + x - 1]; k = -1; }
        if (y < gh - 1 && cout[(y + 1) * gw + x - 1] < m) { m = cout[(y + 1) * gw + x - 1]; k = 1; }
        cout[y * gw + x] += m; dir[y * gw + x] = k;
      }
      const ligne = new Int32Array(gw);
      let best = 0;
      for (let y = 1; y < gh; y++) if (cout[y * gw + gw - 1] < cout[best * gw + gw - 1]) best = y;
      ligne[gw - 1] = best;
      for (let x = gw - 1; x > 0; x--) ligne[x - 1] = ligne[x] + dir[ligne[x] * gw + x];
      // au-dessus de la ligne : l'entrée ; en dessous : le fond (avec 3 px de fondu)
      const out = ca.createImageData(cw, ch), f = 3 * dpr;
      for (let x = 0; x < cw; x++) {
        const l = ligne[Math.min(gw - 1, Math.floor(x / pas))] * pas;
        for (let y = 0; y < ch; y++) {
          const t = Math.max(0, Math.min(1, (y - l) / f + 0.5)), i = (y * cw + x) * 4;
          // (une rangée qu'un des deux dessins n'a pas couverte, au zoom fractionnaire, est vide : on prend l'autre, sinon
          // elle sortirait noire ; si aucun ne l'a couverte, elle reste transparente : on voit l'entrée en dessous)
          const pa = da.data[i + 3] / 255, pb = db.data[i + 3] / 255, wa = (1 - t) * pa, wb = t * pb, s = wa + wb;
          if (s < 0.01) { out.data[i + 3] = 0; continue; }
          for (let c = 0; c < 3; c++) out.data[i + c] = (da.data[i + c] * wa + db.data[i + c] * wb) / s;
          out.data[i + 3] = Math.round(255 * Math.max(pa, pb));
        }
      }
      let toile = sec.querySelector('.decor-raccord');
      if (!toile) { toile = document.createElement('canvas'); toile.className = 'decor-raccord'; sec.querySelector('.decor').appendChild(toile); }
      toile.width = cw; toile.height = ch;
      toile.style.top = `${Hh - RACCORD}px`;
      toile.style.height = `${HT}px`;
      toile.getContext('2d').putImageData(out, 0, 0);
      sec.classList.add('raccorde');
    } catch (err) { /* (pixels illisibles, image absente) : le fondu en CSS reste */ }
  }

  // ---------- Le milieu fait de blocs entiers ----------
  // Les blocs (alternés) sont empilés entiers, rien n'est coupé ; pour remplir exactement la place, on choisit combien
  // en mettre et par lequel commencer, puis on les étire ou tasse d'au plus 10 %, et le reste (de l'herbe neutre, le fond
  // de .decor-milieu) se répartit entre eux. En haut, la place de la jonction avec l'entrée (RACCORD px), en bas celle
  // du fondu de l'arrivée (40 px), restent de l'herbe.
  function empiler(sec) {
    const m = sec.querySelector('.decor-milieu.segments'), r = SEGMENTS[sec.dataset.chapitre];
    if (!m || !r) return;
    // (si tous les blocs ne tiennent pas, mais qu'il ne manque pas beaucoup de place, on écarte un peu les arrêts : le
    // chapitre s'allonge d'au plus un tiers, et chaque bloc est montré au moins une fois)
    const chemin = sec.querySelector('.chemin');
    chemin.style.gap = '';
    const W = m.clientWidth;
    let H = m.clientHeight - RACCORD - 40;
    if (W <= 0 || H <= 0) return;
    const choisir = () => {
      let mieux = null;
      for (let debut = 0; debut < r.length; debut++) for (let n = 1; n <= 16; n++) {
        const suite = Array.from({ length: n }, (_, i) => (debut + i) % r.length);
        const S = suite.reduce((t, k) => t + r[k].h * W, 0);
        const e = Math.min(1.1, Math.max(0.9, H / S)), vide = H - e * S;
        if (vide < -1) break; // (trop haut, même tassé : des blocs de plus n'y tiendront pas)
        const cout = Math.abs(e - 1) + 1.5 * vide / H;
        if (!mieux || cout < mieux.cout) mieux = { cout, suite, e };
      }
      return mieux;
    };
    let mieux = choisir();
    if (mieux && mieux.suite.length < r.length) {
      const S = r.reduce((t, b) => t + b.h * W, 0), besoin = S * 0.95 - H;
      const n = chemin.querySelectorAll(':scope > .arret').length;
      if (besoin > 0 && besoin < H / 3 && n > 1) {
        chemin.style.gap = `${20 + besoin / (n - 1)}px`;
        H = m.clientHeight - RACCORD - 40;
        mieux = choisir() || mieux;
      }
    }
    if (!mieux) mieux = { suite: [0], e: H / (r[0].h * W) };
    const cle = `${mieux.suite.join(',')}|${mieux.e.toFixed(3)}|${W}`;
    if (m.dataset.cle === cle) return;
    m.dataset.cle = cle;
    const v = DECORS[sec.dataset.chapitre];
    m.innerHTML = mieux.suite.map((k) => `<img class="segment" data-bloc="${k}" src="${A.RACINE}aventure/decors/${sec.dataset.chapitre}-seg-${k + 1}.webp?v=${v}" style="height:${(r[k].h * W * mieux.e).toFixed(1)}px" alt="" draggable="false">`).join('');
  }

  // Un élément de décor (son pied en x, y dans .chemin), sur un milieu fait de blocs : s'il tombe sur un décor du fond (la
  // grille de son bloc, pour les 6 dixièmes du bas de l'élément), on le décale de côté, de plus en plus ;
  // s'il n'y a pas de place, on le cache. Son pied reste aussi à l'écart des arrêts (pts) qui sont à sa hauteur (le haut
  // de l'élément peut passer derrière un arrêt).
  function placer(sec, el, x, y, pts) {
    el.style.visibility = '';
    const blocs = [...sec.querySelectorAll('.segment')], r = SEGMENTS[sec.dataset.chapitre];
    const chemin = sec.querySelector('.chemin'), r0 = chemin.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight || w;
    const libre = (cx) => blocs.every((b) => {
      const rb = b.getBoundingClientRect(), g = r[+b.dataset.bloc].grille.split('/');
      const top = rb.top - r0.top, gauche = rb.left - r0.left;
      const cw = rb.width / 16, chh = rb.height / g.length;
      const x0 = cx - w * 0.45, x1 = cx + w * 0.45, y0 = y - h * 0.6, y1 = y;
      for (let i = Math.max(0, Math.floor((y0 - top) / chh)); i < Math.min(g.length, Math.ceil((y1 - top) / chh)); i++) {
        for (let j = Math.max(0, Math.floor((x0 - gauche) / cw)); j < Math.min(16, Math.ceil((x1 - gauche) / cw)); j++) if (g[i][j] === '1') return false;
      }
      return true;
    });
    const loinArret = (cx, haut) => cx - w / 2 > 4 && cx + w / 2 < r0.width - 4
      && pts.every(([px, py]) => py < y - h * haut || py > y + 34 || Math.abs(cx - px) > w * 0.4 + 34);
    const pas = r0.width * 0.03;
    const essais = blocs.length ? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map((k) => x + k * pas) : [x];
    // (un élément principal, s'il ne trouve pas de place, se contente d'un pied à l'écart des arrêts, puis de sa place)
    let cx = essais.find((c) => loinArret(c, 0.7) && libre(c));
    if (cx === undefined && el.dataset.principal) { cx = essais.find((c) => loinArret(c, 0.3) && libre(c)) ?? x; el.dataset.repli = '1'; } else delete el.dataset.repli;
    if (cx === undefined) { el.style.visibility = 'hidden'; return; }
    el.style.left = `${cx}px`;
    el.style.top = `${y}px`;
  }

  // Les éléments qui remplissent les bords (remplir) : de haut en bas du milieu, sur chaque bord, un élément partout où
  // il tient (contre le bord, ou un peu plus à l'intérieur), sans toucher les décors du fond, les arrêts, les autres
  // éléments, ni ceux déjà posés ; ils viennent à tour de rôle dans l'ordre de ELEMENTS (les deux bords ne commencent
  // pas au même), jamais deux pareils à la suite sur un bord ; un sur deux est retourné
  function remplirBords(sec, pts) {
    const chemin = sec.querySelector('.chemin');
    chemin.querySelectorAll('.element-decor.remplissage').forEach((e) => e.remove());
    const regles = (ELEMENTS[sec.dataset.chapitre] || []).filter((e) => e.remplir);
    const id = sec.dataset.chapitre, milieu = sec.querySelector('.decor-milieu');
    if (!regles.length || !milieu) return;
    const r0 = chemin.getBoundingClientRect(), rm = milieu.getBoundingClientRect(), pas = r0.width * 0.03;
    // les zones du fond, avec la grille de leurs décors : les blocs, ou les carreaux de la bande (calée en bas)
    const zones = [...sec.querySelectorAll('.segment')].map((b) => {
      const rb = b.getBoundingClientRect();
      return { top: rb.top - r0.top, gauche: rb.left - r0.left, largeur: rb.width, g: SEGMENTS[id][+b.dataset.bloc].grille.split('/') };
    });
    if (!zones.length && BANDES[id]) {
      const th = rm.width * BANDES[id].h, g = BANDES[id].grille.split('/');
      for (let y = rm.bottom - r0.top; y > rm.top - r0.top; y -= th) zones.push({ top: y - th, gauche: rm.left - r0.left, largeur: rm.width, g });
    }
    if (!zones.length) return;
    const boites = [...chemin.querySelectorAll('.element-decor:not(.remplissage)')].filter((e) => e.style.visibility !== 'hidden')
      .map((e) => { const b = e.getBoundingClientRect(); return [b.left - r0.left, b.top - r0.top, b.right - r0.left, b.bottom - r0.top]; });
    const { ecart: e0, min: emin, marge, pas: npas } = REMPLIR[id] || { ecart: 0.05, min: 0, marge: 0, pas: 7 };
    const libre = (cx, y, w, h) => zones.every(({ top, gauche, largeur, g }) => {
      const c = largeur / 16; // (cases carrées)
      const x0 = cx - w * 0.45 - marge * c, x1 = cx + w * 0.45 + marge * c, y0 = y - h * 0.6 - marge * c, y1 = y + marge * c;
      for (let i = Math.max(0, Math.floor((y0 - top) / c)); i < Math.min(g.length, Math.ceil((y1 - top) / c)); i++) {
        for (let j = Math.max(0, Math.floor((x0 - gauche) / c)); j < Math.min(16, Math.ceil((x1 - gauche) / c)); j++) if (g[i][j] === '1') return false;
      }
      return true;
    });
    const taille = (regle) => { const w = r0.width * regle.largeur / 100; return [w, w * regle.remplir]; };
    const haut = rm.top - r0.top + RACCORD, bas = rm.bottom - r0.top - 40;
    const poses = []; // [gauche, haut, droite, bas] des éléments déjà posés (leur bas 85 % : ils se chevauchent un peu)
    let n = 0;
    const ecart = Math.max(r0.width * e0, emin); // de l'herbe libre entre deux éléments
    ['g', 'd'].forEach((bord, ib) => {
      // l'élément attendu ; s'il ne trouve pas de place sur 1,5 fois sa hauteur, on passe au suivant
      let suivant = ib ? Math.floor(regles.length / 2) : 0, precedent = null, depuis = null;
      for (let y = haut + Math.min(...regles.map((rg) => taille(rg)[1])) * 0.6; y <= bas; y += 12) {
        let regle = regles[suivant];
        if ((regle.famille || regle.nom) === precedent) { suivant = (suivant + 1) % regles.length; regle = regles[suivant]; }
        const [w, h] = taille(regle);
        if (depuis === null) depuis = y;
        if (y - depuis > h * 1.5) { suivant = (suivant + 1) % regles.length; depuis = null; y -= 12; continue; }
        if (y - h * 0.6 < haut) continue;
        const cx = Array.from({ length: npas }, (_, k) => (bord === 'g' ? w * 0.25 + k * pas : r0.width - w * 0.25 - k * pas)).find((c) =>
          libre(c, y, w, h)
          && pts.every(([px, py]) => py < y - h * 0.7 || py > y + 34 || Math.abs(c - px) > w * 0.4 + 34)
          && boites.every(([a, b, c2, d]) => c + w * 0.45 < a || c - w * 0.45 > c2 || y < b - 6 || y - h * 0.85 > d)
          && poses.every(([a, b, c2, d]) => c + w * 0.42 + ecart < a || c - w * 0.42 - ecart > c2 || y - h * 0.85 > d + ecart || y + ecart < b));
        if (cx === undefined) continue;
        const el = document.createElement('div');
        el.className = `element-decor remplissage${(regle.miroir ?? n++ % 2) ? ' miroir' : ''}`;
        el.setAttribute('aria-hidden', 'true');
        el.style.cssText = `width:${regle.largeur}%;left:${cx}px;top:${y}px`;
        el.innerHTML = `<img src="${A.RACINE}aventure/decors/${regle.nom}.webp?v=${DECORS[id]}" alt="" draggable="false">${drapeaux(regle.nom, DECORS[id])}`;
        chemin.appendChild(el);
        poses.push([cx - w * 0.42, y - h * 0.85, cx + w * 0.42, y]);
        precedent = regle.famille || regle.nom;
        suivant = (suivant + 1) % regles.length;
        depuis = null;
      }
    });
  }

  // le tracé du chemin : une courbe qui passe par le centre de chaque arrêt ; en couleur jusqu'où on est arrivé
  function tracer() {
    carte.querySelectorAll('.chapitre.avec-decor').forEach(empiler);
    carte.querySelectorAll('.chapitre.avec-decor').forEach(raccorder);
    const e = A.lire();
    carte.querySelectorAll('.chapitre').forEach((sec) => {
      const chemin = sec.querySelector('.chemin');
      const r0 = chemin.getBoundingClientRect();
      const arrets = [...chemin.querySelectorAll('.arret')];
      const pts = arrets.map((b) => { const r = b.querySelector('.rond').getBoundingClientRect(); return [r.left + r.width / 2 - r0.left, r.top + r.height / 2 - r0.top]; });
      // les éléments de décor : en face de leur arrêt (symétrique par rapport au milieu), posés à sa hauteur
      chemin.querySelectorAll('.element-decor:not(.remplissage)').forEach((im) => {
        // (large : une autre place sur grand écran, où la carte a toujours la même largeur)
        const o = { ...im.dataset, ...(im.dataset.large && r0.width >= LARGE ? JSON.parse(im.dataset.large) : {}) };
        const p = pts[+o.arret];
        if (!p) return;
        placer(sec, im, o.x ? r0.width * o.x / 100 : r0.width - p[0], p[1] + 24 + r0.width * (+o.dy || 0) / 100, pts);
      });
      remplirBords(sec, pts);
      // le plus bas devant : les éléments de décor sont rangés de haut en bas (ils ont tous le même z-index, c'est leur
      // ordre qui décide lequel passe devant) ; ils restent sous les arrêts
      [...chemin.querySelectorAll('.element-decor')].sort((a, b) => (parseFloat(a.style.top) || 0) - (parseFloat(b.style.top) || 0))
        .forEach((e) => chemin.appendChild(e));
      const svg = chemin.querySelector('.trace');
      svg.setAttribute('viewBox', `0 0 ${r0.width} ${r0.height}`);
      svg.setAttribute('width', r0.width);
      svg.setAttribute('height', r0.height);
      const d = (liste) => liste.map(([x, y], i) => {
        if (!i) return `M${x} ${y}`;
        const [px, py] = liste[i - 1];
        const my = (py + y) / 2;
        return `C${px} ${my} ${x} ${my} ${x} ${y}`;
      }).join('');
      // jusqu'où : le dernier arrêt ouvert de ce chapitre
      let jusqua = -1;
      arrets.forEach((b, i) => { if (A.ouverte(b.dataset.id || b.dataset.coffre, e)) jusqua = i; });
      svg.querySelector('.trace-fond').setAttribute('d', d(pts));
      svg.querySelector('.trace-faite').setAttribute('d', jusqua > 0 ? d(pts.slice(0, jusqua + 1)) : '');
    });
    placerPom(depart || (A.prochaine() || {}).cle);
    // le bandeau du chapitre se colle sous la barre du haut (elle aussi collée en haut de l'écran)
    const barre = document.querySelector('.ecran-aventure > .barre');
    if (barre) document.documentElement.style.setProperty('--haut-barre', barre.getBoundingClientRect().height + 'px');
  }

  // ---------- En-tête ----------
  // affichage : { xp, pieces } montrés à la place des vrais (le temps que les gains s'envolent vers les compteurs)
  let affichage = null;
  function majXp(xp) {
    const n = A.niveau(xp);
    $('niveau').textContent = n;
    $('xp').textContent = xp;
    $('xp-plein').style.width = `${Math.round(100 * (xp - A.seuil(n)) / (A.seuil(n + 1) - A.seuil(n)))}%`;
    $('niveau').parentElement.title = t(`Niveau ${n} : ${xp} XP (niveau ${n + 1} à ${A.seuil(n + 1)} XP)`, `Level ${n}: ${xp} XP (level ${n + 1} at ${A.seuil(n + 1)} XP)`);
  }
  function majEntete(e = A.lire(), aff = affichage) {
    majXp(aff ? aff.xp : e.xp);
    $('pieces').textContent = aff ? aff.pieces : e.pieces;
    const b = $('booster');
    b.hidden = !e.booster;
    if (e.booster) {
      // le nombre d'épreuves qui restent, en exposant sur l'éclair
      b.innerHTML = `<span class="booster-ico">${ICONE_BOOSTER}<small>${e.booster.n}</small></span><b>${fois(e.booster.x)}</b>`;
      b.title = t(`Booster ${fois(e.booster.x)} : encore ${e.booster.n} épreuve${e.booster.n > 1 ? 's' : ''} réussie${e.booster.n > 1 ? 's' : ''}`, `${fois(e.booster.x)} booster: ${e.booster.n} more challenge${e.booster.n > 1 ? 's' : ''} passed`);
    }
  }

  // ---------- Pom' ----------
  // il se tient à côté d'un arrêt, du côté du milieu de la carte
  let depart = null;
  function positionPres(id) {
    const b = noeuds.get(id);
    if (!b) return null;
    const r = b.querySelector('.rond').getBoundingClientRect();
    const rc = carte.getBoundingClientRect();
    const h = pom.offsetHeight, w = pom.offsetWidth;
    const dx = parseFloat(b.style.getPropertyValue('--dx')) || 0;
    const cote = dx > 0.1 ? -1 : 1; // à gauche d'un arrêt de droite, à droite des autres
    const x = r.left + r.width / 2 - rc.left + cote * (r.width / 2 + w * 0.55) - w / 2;
    const y = r.bottom - rc.top - h + 4;
    return { x, y };
  }
  function placerPom(id) {
    const p = id && positionPres(id);
    if (!p) { pom.hidden = true; return; }
    pom.hidden = false;
    pom.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }
  // de l'épreuve réussie à la suivante : il saute d'arrêt en arrêt (coffres compris)
  async function avancer(de) {
    const vers = (A.prochaine() || {}).cle;
    const ids = A.CHEMIN.map((x) => x.cle);
    const i = ids.indexOf(de), j = vers ? ids.indexOf(vers) : ids.length - 1;
    if (i < 0 || j <= i) { depart = null; tracer(); return; }
    depart = null;
    centrer(de, false);
    await attendre(500);
    const etapes = ids.slice(i, j + 1).map(positionPres).filter(Boolean);
    if (reduit() || !pom.animate) { placerPom(vers); centrer(vers, true); return; }
    if (etapes.length > 2) {
      // loin (une épreuve rejouée) : il se téléporte. Il tourne sur lui-même en rapetissant dans un éclair, la carte
      // file jusqu'à l'arrivée, et il réapparaît en grandissant, avec un petit rebond.
      const [a, b] = [etapes[0], etapes[etapes.length - 1]];
      const en = (p, s, r = 0) => `translate(${p.x}px, ${p.y}px) scale(${s}) rotate(${r}deg)`;
      Sons.teleporte ? Sons.teleporte() : Sons.pose && Sons.pose(3);
      pom.classList.add('teleporte');
      await pom.animate([
        { transform: en(a, 1) }, { transform: en({ x: a.x, y: a.y - 30 }, 1.15, -20), offset: 0.3 }, { transform: en({ x: a.x, y: a.y - 60 }, 0, 360), opacity: 0 },
      ], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished;
      centrer(vers, true);
      await attendre(700);
      Sons.pose && Sons.pose(2);
      await pom.animate([
        { transform: en({ x: b.x, y: b.y - 60 }, 0, -360), opacity: 0 }, { transform: en({ x: b.x, y: b.y - 10 }, 1.2, 0), opacity: 1, offset: 0.6 }, { transform: en(b, 0.92) , offset: 0.8 }, { transform: en(b, 1) },
      ], { duration: 560, easing: 'ease-out', fill: 'forwards' }).finished;
      pom.classList.remove('teleporte');
      pom.getAnimations().forEach((x) => x.cancel());
      placerPom(vers);
      window.Pom && window.Pom.jouer(window.Pom.auHasard(2) || 'hourra');
      return;
    }
    for (let k = 1; k < etapes.length; k++) {
      const [a, b] = [etapes[k - 1], etapes[k]];
      Sons.pose && Sons.pose(2);
      centrer(ids[i + k], true);
      await pom.animate([
        { transform: `translate(${a.x}px, ${a.y}px)` },
        { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(a.y, b.y) - 46}px)`, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px)` },
      ], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }).finished;
      pom.style.transform = `translate(${b.x}px, ${b.y}px)`;
    }
    pom.getAnimations().forEach((a) => a.cancel());
    placerPom(vers);
    window.Pom && window.Pom.jouer(window.Pom.auHasard(2) || 'hourra');
  }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  function centrer(id, doux) {
    const b = noeuds.get(id);
    if (b) b.scrollIntoView({ block: 'center', behavior: doux && !reduit() ? 'smooth' : 'auto' });
  }
  pom.addEventListener('click', () => {
    const P = window.Pom;
    if (!P || !P.moteur || P.moteur.enCours === 'reveil' || reduit()) return;
    P.jouer(P.auHasard(1 + Math.floor(Math.random() * 3)));
  });

  const fermer = (v) => { v.hidden = true; };

  // ---------- Les coffres ----------
  const voileCoffre = $('coffre');
  function toucherCoffre(b) {
    const id = b.dataset.coffre;
    if (b.classList.contains('ferme')) {
      Sons.refus && Sons.refus();
      b.classList.remove('refus'); void b.offsetWidth; b.classList.add('refus');
      dire(b, t('Avance jusqu\'ici pour l\'ouvrir !', 'Get here to open it!'));
      return;
    }
    if (b.classList.contains('ouvert')) { dire(b, t('Déjà ouvert', 'Already opened')); return; }
    const e0 = A.lire();
    const g = A.ouvrirCoffre(id);
    if (!g) return;
    // le trésor gagné s'envolera vers les compteurs quand on fermera la fenêtre ; Pom' passe ensuite à la suite
    affichage = { xp: e0.xp, pieces: e0.pieces };
    apresCoffre = { id, g, b };
    const x = A.CHEMIN.find((y) => y.coffre === id);
    // le coffre arrive fermé et frétille : on le touche pour l'ouvrir ; ce qu'il contient (des pièces OU un booster,
    // et le badge du chapitre) apparaît avec l'ouverture, sans texte
    const scene = $('coffre-dessin');
    Coffre.attente(scene, x.grand);
    scene.setAttribute('role', 'button');
    scene.tabIndex = 0;
    scene.setAttribute('aria-label', t('Ouvrir le coffre', 'Open the chest'));
    scene.removeAttribute('aria-hidden');
    $('coffre-titre').textContent = x.grand ? t('Le grand trésor du chapitre !', 'The chapter\'s great treasure!') : t('Un trésor !', 'A treasure!');
    $('coffre-gains').innerHTML = '';
    $('coffre-detail').hidden = true;
    $('btn-coffre-ok').parentNode.hidden = true;
    apresCoffre.ouvert = false;
    voileCoffre.hidden = false;
    scene.focus({ preventScroll: true });
    construire();
  }
  async function ouvrirLeCoffre() {
    const a = apresCoffre;
    if (!a || a.ouvert) return;
    a.ouvert = true;
    const g = a.g, x = A.CHEMIN.find((y) => y.coffre === a.id), scene = $('coffre-dessin');
    scene.removeAttribute('role');
    scene.removeAttribute('tabindex');
    scene.removeAttribute('aria-label');
    scene.setAttribute('aria-hidden', 'true');
    $('coffre-detail').hidden = true;
    const ouvert = Coffre.ouverture(scene, x.grand, $('pluie-coffre'), true);
    $('coffre-gains').innerHTML = (g.pieces ? `<span class="gain gain-pieces">${ICONE_PIECE}<b>+${g.pieces}</b></span>` : '') +
      (g.booster ? `<span class="gain gain-booster" title="${t(`Pendant ${g.booster.n} épreuve${g.booster.n > 1 ? 's' : ''}`, `For ${g.booster.n} challenge${g.booster.n > 1 ? 's' : ''}`)}">${ICONE_BOOSTER}<b>XP ${fois(g.booster.x).replace('×', '× ')}</b></span>` : '') +
      (g.badge ? `<span class="gain gain-badge">${window.Badges ? Badges.html(g.badge) : MEDAILLE(COULEURS[g.badge])}</span>` : '');
    await ouvert;
    if (apresCoffre !== a) return;
    // le badge du chapitre : sa cérémonie, en plein écran, une fois les gains apparus
    // (le coffre finit d'abord : les gains apparaissent, les confettis tombent ; puis le petit badge des gains brille et
    // grossit, la fenêtre du coffre s'efface, et la cérémonie commence)
    if (g.badge && window.Badges) {
      await attendre(reduit() ? 300 : 2300);
      if (apresCoffre !== a) return;
      const petit = $('coffre-gains').querySelector('.gain-badge');
      if (petit) petit.classList.add('appel');
      if (Sons.juste) Sons.juste();
      await attendre(reduit() ? 0 : 1000);
      voileCoffre.classList.add('efface');
      await attendre(reduit() ? 0 : 450);
      $('pluie-coffre').innerHTML = '';
      await Badges.ceremonie(g.badge);
      voileCoffre.classList.remove('efface');
      if (petit) petit.classList.replace('appel', 'vu');
      if (apresCoffre !== a) return;
    }
    $('btn-coffre-ok').parentNode.hidden = false;
    $('btn-coffre-ok').focus({ preventScroll: true });
  }
  $('coffre-dessin').addEventListener('click', ouvrirLeCoffre);
  $('coffre-dessin').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ouvrirLeCoffre(); } });
  let apresCoffre = null;
  async function coffreFerme() {
    fermer(voileCoffre);
    const a = apresCoffre;
    apresCoffre = null;
    if (!a) return;
    const e = A.lire();
    const depuis = noeuds.get(a.id) || a.b;
    if (a.g.pieces) {
      await voler(depuis, `${ICONE_PIECE}<b>+${a.g.pieces}</b>`, document.querySelector('.stat-pieces'), 'volant-pieces');
      compter($('pieces'), affichage ? affichage.pieces : e.pieces - a.g.pieces, e.pieces);
    }
    affichage = null;
    majEntete(e);
    if (a.g.booster) { const bo = $('booster'); bo.classList.remove('nouveau'); void bo.offsetWidth; bo.classList.add('nouveau'); }
    await attendre(500);
    await avancer(a.id);
  }
  $('btn-coffre-ok').addEventListener('click', coffreFerme);
  // (fermer avant d'avoir ouvert le coffre : on l'ouvre d'abord)
  voileCoffre.addEventListener('click', (ev) => { if (ev.target === voileCoffre) { if (apresCoffre && !apresCoffre.ouvert) ouvrirLeCoffre(); else coffreFerme(); } });

  // une petite bulle au-dessus d'un arrêt
  function dire(b, texte) {
    carte.querySelectorAll('.bulle-arret').forEach((x) => x.remove());
    const s = document.createElement('span');
    s.className = 'bulle-arret';
    s.textContent = texte;
    b.appendChild(s);
    setTimeout(() => s.remove(), 1800);
  }

  // ---------- La boutique ----------
  const boutique = $('boutique');
  function majBoutique() {
    const e = A.lire();
    $('solde').textContent = e.pieces;
    const actif = $('boutique-actif');
    actif.hidden = !e.booster;
    if (e.booster) actif.textContent = t(`Ton booster ${fois(e.booster.x)} marche encore pendant ${e.booster.n} épreuve${e.booster.n > 1 ? 's' : ''} réussie${e.booster.n > 1 ? 's' : ''}.`, `Your ${fois(e.booster.x)} booster lasts ${e.booster.n} more passed challenge${e.booster.n > 1 ? 's' : ''}.`);
    const rangs = [1.5, 2, 2.5].map((x) => {
      const offres = A.BOUTIQUE.map((b, i) => ({ ...b, i })).filter((b) => b.x === x);
      return `<div class="rayon"><span class="rayon-x">${ICONE_BOOSTER}${fois(x)}</span>${offres.map((b) => `
        <button type="button" class="offre" data-i="${b.i}" ${e.booster || e.pieces < b.prix ? 'disabled' : ''}>
          <span class="offre-n">${b.n} ${b.n > 1 ? t('épreuves', 'challenges') : t('épreuve', 'challenge')}</span>
          <span class="offre-prix">${ICONE_PIECE}${b.prix}</span>
        </button>`).join('')}</div>`;
    });
    $('rayons').innerHTML = rangs.join('');
  }
  $('btn-boutique').addEventListener('click', () => { majBoutique(); boutique.hidden = false; boutique.querySelector('.fermer-fiche').focus({ preventScroll: true }); });
  // depuis le bouton de la boutique de l'accueil (aventure/index.html#boutique) : elle s'ouvre tout de suite
  if (location.hash === '#boutique') { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => $('btn-boutique').click(), 300); }
  boutique.addEventListener('click', (ev) => {
    if (ev.target === boutique || ev.target.closest('.fermer-fiche')) { fermer(boutique); return; }
    const o = ev.target.closest('.offre');
    if (!o || o.disabled) return;
    if (A.acheter(+o.dataset.i)) {
      Sons.juste && Sons.juste();
      majBoutique();
      majEntete();
      const b = $('booster');
      b.classList.remove('nouveau'); void b.offsetWidth; b.classList.add('nouveau');
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    [boutique].forEach((v) => { if (!v.hidden) fermer(v); });
    if (!voileCoffre.hidden) { if (apresCoffre && !apresCoffre.ouvert) ouvrirLeCoffre(); else coffreFerme(); }
  });

  // ---------- Copie de test seulement : « Tout débloquer » ----------
  // (toutes les épreuves et tous les coffres, sans rien marquer comme fait) : un cadenas dans la barre, après la
  // boutique. Le son et « Recommencer l'aventure » sont dans le menu du logo, sur l'accueil.
  if (A.COPIE_TEST) {
    $('btn-boutique').insertAdjacentHTML('afterend', `<button id="btn-tout" class="bouton-icone bouton-tout" type="button" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path class="anse" d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>
    </button>`);
    const tout = $('btn-tout');
    const maj = () => {
      const oui = A.toutDebloque();
      tout.setAttribute('aria-pressed', oui ? 'true' : 'false');
      tout.title = oui ? t('Tout est débloqué (copie de test) : toucher pour reverrouiller', 'Everything unlocked (test copy): tap to lock again')
        : t('Tout débloquer (copie de test seulement)', 'Unlock everything (test copy only)');
      tout.setAttribute('aria-label', tout.title);
    };
    maj();
    tout.addEventListener('click', () => { A.debloquerTout(!A.toutDebloque()); maj(); construire(); });
  }

  // ---------- Branchements ----------
  carte.addEventListener('click', (ev) => {
    // le badge d'un chapitre fini (dans son bandeau) : on le revoit en grand
    const badge = ev.target.closest('.ch-badge');
    if (badge && window.Badges) { Badges.ceremonie(badge.dataset.badge, { revoir: true }); return; }
    const b = ev.target.closest('.arret');
    if (!b) return;
    if (b.dataset.coffre) { toucherCoffre(b); return; }
    // une épreuve ouverte : on y va tout de suite ; fermée : Pom' le dit
    const x = A.CHEMIN.find((y) => y.id === b.dataset.id);
    if (x && A.ouverte(x.id)) { location.href = A.adresse(x); return; }
    Sons.refus && Sons.refus();
    b.classList.remove('refus'); void b.offsetWidth; b.classList.add('refus');
    dire(b, t('Réussis d\'abord l\'épreuve d\'avant !', 'Pass the challenge before first!'));
  });
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== largeur) { largeur = window.innerWidth; tracer(); } });
  document.fonts?.ready.then(tracer);
  // les réglages et la progression peuvent arriver du compte (un autre appareil) : la page se recharge alors (compte.js)

  // ---------- Les gains qui s'envolent vers les compteurs ----------
  // une étiquette apparaît sur l'arrêt, grossit, puis file vers son compteur, qui sursaute et compte jusqu'au total
  async function voler(depuis, html, cible, classe) {
    if (!depuis || !cible) return;
    const a = (depuis.querySelector('.rond') || depuis).getBoundingClientRect(), b = cible.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'gain gain-volant ' + classe;
    el.innerHTML = html;
    document.body.appendChild(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2;
    const x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
    el.style.left = x0 + 'px';
    el.style.top = y0 + 'px';
    if (!reduit() && el.animate) {
      Sons.juste && Sons.juste();
      await el.animate([
        { transform: 'translate(0, 0) scale(.3)', opacity: 0 },
        { transform: 'translate(0, -40px) scale(1.2)', opacity: 1, offset: 0.22 },
        { transform: 'translate(0, -40px) scale(1)', opacity: 1, offset: 0.5 },
        { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(.55)`, opacity: 0.85 },
      ], { duration: 1500, easing: 'ease-in-out' }).finished.catch(() => {});
    }
    el.remove();
    cible.classList.remove('bondit'); void cible.offsetWidth; cible.classList.add('bondit');
  }
  function compter(el, de, a, duree = 700, maj = null) {
    if (reduit()) { el.textContent = a; if (maj) maj(a); return; }
    const t0 = performance.now();
    (function pas(t1) {
      const p = Math.min(1, (t1 - t0) / duree);
      const v = Math.round(de + (a - de) * (1 - Math.pow(1 - p, 3)));
      if (maj) maj(v); else el.textContent = v;
      if (p < 1) requestAnimationFrame(pas);
    })(t0);
  }
  // au retour d'une épreuve réussie : l'XP, puis les pièces
  async function animerGains(id) {
    let g = null;
    try { g = JSON.parse(sessionStorage.getItem('aventure-gains') || 'null'); sessionStorage.removeItem('aventure-gains'); } catch (err) { /* rien */ }
    if (!g || g.id !== id || (!g.xp && !g.pieces)) { affichage = null; majEntete(); return; }
    const b = noeuds.get(id);
    centrer(id, false);
    await attendre(350);
    if (g.xp) {
      await voler(b, `<b>+${g.xp}</b> XP`, document.querySelector('.stat-niveau'), 'volant-xp');
      compter($('xp'), g.xpAvant, g.xpAvant + g.xp, 700, majXp);
      await attendre(450);
    }
    if (g.pieces) {
      await voler(b, `${ICONE_PIECE}<b>+${g.pieces}</b>`, document.querySelector('.stat-pieces'), 'volant-pieces');
      compter($('pieces'), g.piecesAvant, g.piecesAvant + g.pieces);
      await attendre(450);
    }
    affichage = null;
    setTimeout(() => majEntete(), 800);
  }

  // ---------- Démarrage ----------
  window.Echecs.injecterSprite();
  depart = fait && A.CHEMIN.some((x) => x.id === fait) ? fait : null;
  if (depart) {
    // les gains de l'épreuve ne sont pas encore comptés : ils vont s'envoler vers les compteurs
    try { const g = JSON.parse(sessionStorage.getItem('aventure-gains') || 'null'); if (g && g.id === depart) affichage = { xp: g.xpAvant, pieces: g.piecesAvant }; } catch (err) { /* rien */ }
  }
  construire();
  // la carte s'ouvre directement sur Pom (pas de passage par le haut) : le navigateur ne remet pas l'ancienne position,
  // et tant que les images du décor arrivent (elles font bouger la carte), on le garde au centre, sauf si l'enfant fait
  // déjà défiler
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const cible = depart || (A.prochaine() || {}).cle;
  let tenir = true;
  const garder = () => { if (tenir) centrer(cible, false); };
  centrer(cible, false);
  requestAnimationFrame(garder);
  const lacher = () => { tenir = false; };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => window.addEventListener(e, lacher, { once: true, passive: true }));
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(garder);
    ro.observe(carte);
    setTimeout(() => { tenir = false; ro.disconnect(); }, 4000);
  }
  const debut = depart;
  if (debut) {
    // il saute quand il est prêt (ou tout de suite, s'il ne vient pas), après l'envol des gains
    let parti = false;
    const go = async () => { if (!parti) { parti = true; tenir = false; await animerGains(debut); await avancer(debut); } };
    document.addEventListener('pom-pret', () => setTimeout(go, 200));
    setTimeout(go, 1500);
  }
  window.CarteAventure = { construire, tracer };
})();
