/* Les badges (succès) de l'aventure : un par chapitre, gagné en ouvrant le grand coffre de la fin du chapitre.
   Chargé après js/aventure.js (et js/pieces.js, pour les badges dessinés en SVG) ; styles : css/badges.css.
     Badges.liste(e)            tous les badges, dans l'ordre des chapitres : { id, nom, numero, titre, gagne, le }
                                (le : date où il a été gagné, en ms, si on la connaît)
     Badges.gagnes(e)           les badges gagnés, du plus récent au plus ancien
     Badges.html(id, cls)       le dessin du badge : l'illustration (aventure/badges/<chapitre>-<fr|en>.webp, voir
                                outils/logos/badge.py) ou, pour un chapitre qui n'en a pas encore, un badge en SVG
                                (anneau doré, la pièce du chapitre sur sa couleur, couronne et ruban)
     Badges.ceremonie(id, { revoir })
                                l'apparition du badge en plein écran, avec tous les honneurs : roulement de tambour,
                                éclair, le badge qui tourne et grossit, rayons, feux d'artifice, confettis, fanfare,
                                Pom' qui le dit à voix haute ; rend une promesse, tenue quand on la ferme
                                (revoir : depuis la page des succès, sans tambour) */
(function () {
  const A = window.Aventure;
  if (!A) return;
  const { t, EN, RACINE } = A;
  const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // les chapitres qui ont leur illustration (aventure/badges/<id>-fr.webp et -en.webp)
  const DESSINS = { tour: 1, fou: 1, 'tours-fous': 2, dame: 1 };
  const image = (id) => (DESSINS[id] ? `${RACINE}aventure/badges/${id}-${EN ? 'en' : 'fr'}.webp?v=${DESSINS[id]}` : null);
  const chapitre = (id) => A.CHAPITRES.find((c) => c.id === id);

  function liste(e = A.lire()) {
    const dates = e.badgesLe || {};
    return A.CHAPITRES.map((c, n) => ({
      id: c.id, nom: EN ? c.badge[1] : c.badge[0], numero: n + 1, titre: EN ? c.titre[1] : c.titre[0],
      couleur: c.couleur, gagne: (e.badges || []).includes(c.id), le: dates[c.id] || null,
    }));
  }
  // du plus récent au plus ancien (sans date : dans l'ordre où ils ont été gagnés, après ceux qui en ont une)
  function gagnes(e = A.lire()) {
    const ordre = e.badges || [];
    return liste(e).filter((b) => b.gagne)
      .sort((a, b) => (b.le || 0) - (a.le || 0) || ordre.indexOf(b.id) - ordre.indexOf(a.id));
  }

  // ---------- Le dessin ----------
  let numeroSvg = 0;
  function svg(id) {
    const c = chapitre(id);
    const k = `b${++numeroSvg}`;
    const couleur = c.couleur || '#2F8F5B';
    const nom = (EN ? c.badge[1] : c.badge[0]).toUpperCase();
    const pieces = c.piece === 'tour-fou'
      ? '<use href="#piece-tour-blanc" x="50" y="58" width="52" height="52"/><use href="#piece-fou-blanc" x="98" y="58" width="52" height="52"/>'
      : `<use href="#piece-${c.piece}-blanc" x="62" y="50" width="76" height="76"/>`;
    const rivets = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * 2 * Math.PI;
      return `<circle cx="${(100 + 72 * Math.cos(a)).toFixed(1)}" cy="${(92 + 72 * Math.sin(a)).toFixed(1)}" r="3.6"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 200" class="badge-svg" role="img" aria-label="${echapper(EN ? c.badge[1] : c.badge[0])}">
      <defs>
        <linearGradient id="${k}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE68A"/><stop offset=".5" stop-color="#F2B827"/><stop offset="1" stop-color="#C98A12"/></linearGradient>
        <radialGradient id="${k}f" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="${couleur}" stop-opacity=".55"/><stop offset="1" stop-color="${couleur}"/></radialGradient>
        <linearGradient id="${k}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0453A"/><stop offset="1" stop-color="#A51F1A"/></linearGradient>
      </defs>
      <circle cx="100" cy="92" r="82" fill="url(#${k}o)" stroke="#9A6A0C" stroke-width="3"/>
      <circle cx="100" cy="92" r="63" fill="#fff"/>
      <circle cx="100" cy="92" r="63" fill="url(#${k}f)" stroke="#9A6A0C" stroke-width="2.5"/>
      <g fill="#FFF1B8" opacity=".55">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M100 92 L96 34 L104 34Z" transform="rotate(${a} 100 92)"/>`).join('')}</g>
      <g fill="#C98A12" stroke="#9A6A0C" stroke-width="1">${rivets}</g>
      ${pieces}
      <path d="M66 22 72 2 86 14 100 -2 114 14 128 2 134 22Z" fill="url(#${k}o)" stroke="#9A6A0C" stroke-width="2.5" stroke-linejoin="round" transform="translate(0 6)"/>
      <path d="M10 150 30 144 26 176 6 182 16 164Z M190 150 170 144 174 176 194 182 184 164Z" fill="#9C1E19"/>
      <path d="M24 140 Q100 126 176 140 L176 172 Q100 158 24 172Z" fill="url(#${k}r)" stroke="#7E1612" stroke-width="2"/>
      <text x="100" y="161" text-anchor="middle" font-family="Grandstander, system-ui, sans-serif" font-weight="800" font-size="15" fill="#FFE68A" stroke="#7E1612" stroke-width=".6"${nom.length > 15 ? ' textLength="136" lengthAdjust="spacingAndGlyphs"' : ''}>${echapper(nom)}</text>
    </svg>`;
  }
  function html(id, cls = '') {
    const c = chapitre(id);
    if (!c) return '';
    const src = image(id);
    return src
      ? `<img class="badge-image ${cls}" src="${src}" alt="${echapper(EN ? c.badge[1] : c.badge[0])}" draggable="false">`
      : `<span class="badge-dessin ${cls}">${svg(id)}</span>`;
  }
  // (les pièces des badges en SVG)
  if (window.Echecs && window.Echecs.injecterSprite) {
    if (document.body) window.Echecs.injecterSprite();
    else document.addEventListener('DOMContentLoaded', () => window.Echecs.injecterSprite());
  }

  // ---------- La cérémonie ----------
  const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 1.5l2.6 7.9H23l-6.8 4.9 2.6 7.9L12 17.3l-6.8 4.9 2.6-7.9L1 9.4h8.4Z"/></svg>';
  const COULEURS_FEU = ['#FFD54A', '#FF7A59', '#7ED957', '#5BC0F8', '#C68BFF', '#FF9BD2'];
  // un feu d'artifice : des étincelles qui partent en rond d'un point de la scène
  function feu(scene, x, y) {
    const f = document.createElement('div');
    f.className = 'cb-feu';
    f.style.left = `${x}%`;
    f.style.top = `${y}%`;
    const c = COULEURS_FEU[Math.floor(Math.random() * COULEURS_FEU.length)];
    const n = 18;
    f.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--a:${Math.round((360 * i) / n)}deg;--l:${Math.round(60 + Math.random() * 50)}px;--c:${c}"></i>`).join('');
    scene.appendChild(f);
    setTimeout(() => f.remove(), 1600);
  }
  function ceremonie(id, { revoir = false } = {}) {
    const b = liste().find((x) => x.id === id);
    if (!b) return Promise.resolve();
    const S = window.Sons, P = window.Parole;
    const doux = reduit();
    const v = document.createElement('div');
    v.className = `ceremonie-badge${doux ? ' doux' : ''}${revoir ? ' revoir' : ''}`;
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-modal', 'true');
    v.setAttribute('aria-labelledby', 'cb-nom');
    const src = image(id);
    v.innerHTML = `
      <div class="cb-rayons" aria-hidden="true"><i></i><i></i></div>
      <div class="cb-flash" aria-hidden="true"></div>
      <div class="pluie cb-pluie" aria-hidden="true"></div>
      <div class="cb-feux" aria-hidden="true"></div>
      <div class="cb-contenu">
        <p class="cb-sur-titre">${revoir ? t('Ton badge', 'Your badge') : t('Nouveau badge !', 'New badge!')}</p>
        <div class="cb-badge"${src ? ` style="--masque:url('${src}')"` : ''}>
          <div class="cb-orbe" aria-hidden="true"></div>
          <div class="cb-tourne">${html(id, 'cb-dessin')}<i class="cb-reflet" aria-hidden="true"></i></div>
          <div class="cb-etincelles" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30 + Math.round(Math.random() * 14)}deg;--l:${Math.round(120 + Math.random() * 70)}px;--d:${(Math.random() * 0.25).toFixed(2)}s">${ETOILE}</i>`).join('')}</div>
        </div>
        <h2 class="cb-nom" id="cb-nom">${echapper(b.nom)}</h2>
        <p class="cb-detail">${t(`Tu as terminé le chapitre ${b.numero} : ${echapper(b.titre)}`, `You finished chapter ${b.numero}: ${echapper(b.titre)}`)}</p>
        <button class="bouton-principal cb-ok" type="button">${revoir ? t('Fermer', 'Close') : t('Génial !', 'Awesome!')}</button>
      </div>`;
    document.body.appendChild(v);
    document.documentElement.classList.add('ceremonie-ouverte');
    const minuteurs = [];
    const plus = (ms, f) => minuteurs.push(setTimeout(f, doux ? 0 : ms));
    // le badge arrive après le roulement de tambour (plus vite quand on le revoit)
    const arrivee = revoir ? 250 : 1150;
    if (!revoir && S && S.roulement) S.roulement(doux ? 0.3 : 1.1);
    requestAnimationFrame(() => v.classList.add('visible'));
    plus(arrivee, () => {
      v.classList.add('arrive');
      if (S && S.fanfare) S.fanfare();
      if (!doux) window.UI && window.UI.lancerPluie(v.querySelector('.cb-pluie'), revoir ? 50 : 110);
    });
    plus(arrivee + 500, () => {
      if (P && P.dire && !revoir) P.dire(t(`Bravo ! Tu as gagné le badge ${b.nom} !`, `Well done! You won the ${b.nom} badge!`));
    });
    // des feux d'artifice tout autour, de plus en plus espacés
    if (!doux) {
      const feux = v.querySelector('.cb-feux');
      [0, 350, 800, 1400, 2100, 3000, 4100].forEach((d, i) => plus(arrivee + 150 + d, () => {
        const gauche = i % 2 === 0;
        feu(feux, gauche ? 8 + Math.random() * 26 : 66 + Math.random() * 26, 8 + Math.random() * 40);
      }));
    }
    plus(arrivee + 1300, () => v.classList.add('pret'));
    return new Promise((fini) => {
      const ok = v.querySelector('.cb-ok');
      let ferme = false;
      const fermer = () => {
        if (ferme) return;
        ferme = true;
        minuteurs.forEach(clearTimeout);
        if (P && P.arreter && !revoir) P.arreter();
        v.classList.add('part');
        document.removeEventListener('keydown', clavier, true);
        setTimeout(() => { v.remove(); document.documentElement.classList.remove('ceremonie-ouverte'); fini(); }, doux ? 0 : 380);
      };
      function clavier(ev) {
        if (ev.key === 'Escape' || ((ev.key === 'Enter' || ev.key === ' ') && v.classList.contains('pret'))) { ev.preventDefault(); ev.stopPropagation(); fermer(); }
        else if (ev.key === 'Tab') { ev.preventDefault(); ok.focus({ preventScroll: true }); }
      }
      document.addEventListener('keydown', clavier, true);
      ok.addEventListener('click', fermer);
      // (toucher le fond ferme aussi, une fois le bouton apparu)
      v.addEventListener('click', (ev) => { if (ev.target === v && v.classList.contains('pret')) fermer(); });
      plus(arrivee + 1300, () => ok.focus({ preventScroll: true }));
    });
  }

  window.Badges = { liste, gagnes, html, image, ceremonie };
})();
