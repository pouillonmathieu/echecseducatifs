/* Les succès du joueur (pour l'instant : les badges de l'aventure, js/badges.js), d'après la progression de cet
   appareil (echecs.aventure, qui suit le compte quand on est connecté).
   - compte/index.html : l'onglet « Succès » (les derniers badges gagnés, et « Voir tout ») ; compte/index.html#succes
     l'ouvre directement.
   - compte/succes.html : tous les succès, gagnés (avec leur date) et à gagner (grisés, avec un cadenas).
   Toucher un badge gagné le montre en grand (Badges.ceremonie, sans le roulement de tambour). */
(function () {
  const A = window.Aventure, B = window.Badges;
  if (!A || !B) return;
  const { t, EN } = A;
  const $ = (id) => document.getElementById(id);
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const date = (ms) => new Date(ms).toLocaleDateString(EN ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const CADENAS = '<svg viewBox="0 0 24 24" class="cadenas-badge" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
  const aventure = `${A.RACINE}${EN ? 'en/' : ''}aventure/index.html`;

  function caseBadge(b) {
    if (b.gagne) {
      const quand = b.le ? t(`Gagné le ${date(b.le)}`, `Won on ${date(b.le)}`) : t(`Chapitre ${b.numero} terminé`, `Chapter ${b.numero} finished`);
      return `<li><button type="button" class="case-badge" data-badge="${b.id}" aria-label="${echapper(b.nom)} · ${echapper(quand)}">
        ${B.html(b.id)}<b>${echapper(b.nom)}</b><small>${echapper(quand)}</small></button></li>`;
    }
    return `<li><div class="case-badge verrouille">${B.html(b.id)}${CADENAS}<b>${echapper(b.nom)}</b>
      <small>${t(`Termine le chapitre ${b.numero} de l'aventure : ${echapper(b.titre)}`, `Finish chapter ${b.numero} of the adventure: ${echapper(b.titre)}`)}</small></div></li>`;
  }
  const compteur = (n, total) => `<span class="compteur-badges">${t(`${n} badge${n > 1 ? 's' : ''} sur ${total}`, `${n} of ${total} badge${total > 1 ? 's' : ''}`)}</span>`;
  // (aucun badge : le premier à gagner, grisé)
  function vide(premier) {
    return `<div class="succes-vide">${B.html(premier.id)}<p>${t(`Pas encore de badge. Termine le premier chapitre de l'aventure pour gagner « ${echapper(premier.nom)} » !`, `No badge yet. Finish the first chapter of the adventure to win "${echapper(premier.nom)}"!`)}
      <br><a href="${aventure}">${t('Aller à l\'aventure', 'Go to the adventure')}</a></p></div>`;
  }
  const brancher = (el) => el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button.case-badge');
    if (b) B.ceremonie(b.dataset.badge, { revoir: true });
  });

  // ---------- L'onglet « Succès » du compte ----------
  const panneau = $('succes');
  if (panneau) {
    const tous = B.liste(), gagnes = B.gagnes();
    panneau.innerHTML = `<div class="tete-succes"><h2>${t('Mes succès', 'My achievements')}</h2>${compteur(gagnes.length, tous.length)}</div>
      ${gagnes.length ? `<p class="petit">${t('Mes derniers badges', 'My latest badges')}</p><ul class="liste-badges">${gagnes.slice(0, 3).map(caseBadge).join('')}</ul>` : vide(tous[0])}
      <a class="bouton-secondaire voir-tout" href="succes.html">${t('Voir tout', 'See all')}</a>`;
    brancher(panneau);
    const onglets = [$('onglet-compte'), $('onglet-succes')];
    const panneaux = [$('contenu'), panneau];
    function choisir(i, focus) {
      onglets.forEach((o, k) => { o.setAttribute('aria-selected', String(k === i)); o.tabIndex = k === i ? 0 : -1; });
      panneaux.forEach((p, k) => { p.hidden = k !== i; });
      if (focus) onglets[i].focus();
      history.replaceState(null, '', i ? '#succes' : location.pathname + location.search);
    }
    onglets.forEach((o, i) => {
      o.addEventListener('click', () => choisir(i));
      o.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); choisir(1 - i, true); }
      });
    });
    if (location.hash === '#succes') choisir(1);
  }

  // ---------- La page de tous les succès ----------
  const page = $('tous-succes');
  if (page) {
    const tous = B.liste(), gagnes = B.gagnes();
    const aGagner = tous.filter((b) => !b.gagne);
    page.innerHTML = `<section class="carte-compte compte-succes">
        <div class="tete-succes"><h2>${t('Les badges de l\'aventure', 'Adventure badges')}</h2>${compteur(gagnes.length, tous.length)}</div>
        ${gagnes.length ? `<ul class="liste-badges">${gagnes.map(caseBadge).join('')}</ul>` : `<p class="petit">${t('Pas encore de badge : termine les chapitres de l\'aventure pour les gagner !', 'No badge yet: finish the chapters of the adventure to win them!')} <a href="${aventure}">${t('Aller à l\'aventure', 'Go to the adventure')}</a></p>`}
      </section>
      ${aGagner.length ? `<section class="carte-compte compte-succes">
        <h2>${t('À gagner', 'To win')}</h2>
        <ul class="liste-badges">${aGagner.map(caseBadge).join('')}</ul>
      </section>` : ''}
      <p class="petit" style="text-align:center">${t('D\'autres succès arriveront avec les prochains chapitres de l\'aventure.', 'More achievements will come with the next chapters of the adventure.')}</p>`;
    brancher(page);
  }
})();
