/* Les succès du joueur (pour l'instant : les badges de l'aventure, js/badges.js), d'après la progression de cet
   appareil (echecs.aventure, qui suit le compte quand on est connecté).
   - compte/index.html : les succès ([data-succes="images"], placés par compte/compte.js dans le cadre du compte, ou
     en haut de l'écran quand on n'est pas connecté) : les images des badges gagnés (dans la langue du site), et
     « Voir tout » ; s'il n'y en a pas encore, le premier à gagner, grisé.
   - compte/succes.html : tous les badges ensemble, ceux gagnés d'abord (en couleur, avec leur date, du plus récent
     au plus ancien), puis ceux à gagner (grisés, avec un cadenas et le chapitre à terminer).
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
  const DERNIERS = 3;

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
  const brancher = (el) => {
    if (el.dataset.branche) return;
    el.dataset.branche = '1';
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('button.case-badge');
      if (b) B.ceremonie(b.dataset.badge, { revoir: true });
    });
  };

  // ---------- Sur la page du compte : les derniers badges ----------
  function remplir() {
    document.querySelectorAll('[data-succes]').forEach((el) => {
      const tous = B.liste(), gagnes = B.gagnes();
      // (data-succes="images" : les images des badges gagnés seulement, et « Voir tout » ; data-titre : avec le titre)
      if (el.dataset.succes === 'images') {
        const titre = el.dataset.titre ? `<h2>${t('Mes succès', 'My achievements')}</h2>` : '';
        el.innerHTML = `${titre}${gagnes.length
          ? `<ul class="rangee-badges">${gagnes.map((b) => `<li><button type="button" class="case-badge" data-badge="${b.id}" aria-label="${echapper(b.nom)}" title="${echapper(b.nom)}">${B.html(b.id)}</button></li>`).join('')}</ul>`
          : `<ul class="rangee-badges"><li class="badge-a-gagner" title="${echapper(tous[0].nom)}">${B.html(tous[0].id)}</li></ul>`}
          <a class="bouton-secondaire voir-tout" href="succes.html">${t('Voir tout', 'See all')}</a>`;
        brancher(el);
        return;
      }
      const premier = tous[0];
      el.innerHTML = `<div class="tete-succes"><h2>${t('Mes succès', 'My achievements')}</h2>${compteur(gagnes.length, tous.length)}</div>
        ${gagnes.length
          ? `<ul class="liste-badges">${gagnes.slice(0, DERNIERS).map(caseBadge).join('')}</ul>`
          : `<div class="succes-vide">${B.html(premier.id)}<p>${t(`Pas encore de badge. Termine le premier chapitre de l'aventure pour gagner « ${echapper(premier.nom)} » !`, `No badge yet. Finish the first chapter of the adventure to win "${echapper(premier.nom)}"!`)}
            <br><a href="${aventure}">${t('Aller à l\'aventure', 'Go to the adventure')}</a></p></div>`}
        <a class="bouton-secondaire voir-tout" href="succes.html">${t('Voir tout', 'See all')}</a>`;
      brancher(el);
    });
  }
  remplir();

  // ---------- La page « Mes succès » : tous les badges ensemble ----------
  const page = $('tous-succes');
  if (page) {
    const tous = B.liste(), gagnes = B.gagnes();
    const badges = [...gagnes, ...tous.filter((b) => !b.gagne)];
    page.innerHTML = `<section class="carte-compte compte-succes">
        <div class="tete-succes"><h2>${t('Les badges de l\'aventure', 'Adventure badges')}</h2>${compteur(gagnes.length, tous.length)}</div>
        ${gagnes.length ? '' : `<p class="petit">${t('Pas encore de badge : termine les chapitres de l\'aventure pour les gagner !', 'No badge yet: finish the chapters of the adventure to win them!')} <a href="${aventure}">${t('Aller à l\'aventure', 'Go to the adventure')}</a></p>`}
        <ul class="liste-badges">${badges.map(caseBadge).join('')}</ul>
      </section>
      <p class="petit" style="text-align:center">${t('D\'autres succès arriveront avec les prochains chapitres de l\'aventure.', 'More achievements will come with the next chapters of the adventure.')}</p>`;
    brancher(page);
  }

  window.Succes = { remplir };
})();
