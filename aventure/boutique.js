/* La boutique (aventure/boutique.html) : on y dépense les pièces gagnées dans l'aventure et les trésors. Pour l'instant,
   des boosters (ils multiplient l'XP pendant quelques épreuves réussies, un seul à la fois : js/aventure.js, BOUTIQUE et
   acheter) ; bientôt, des chapeaux pour Pom'. On y vient du bouton de la boutique de la carte et de l'accueil ; la
   flèche ramène à la page d'où l'on vient. */
(function () {
  const A = window.Aventure;
  const EN = document.documentElement.lang === 'en';
  const t = (fr, en) => (EN ? en : fr);
  const $ = (id) => document.getElementById(id);
  const fois = A.fois;

  // la flèche : la page d'avant (l'accueil ou la carte), sinon la carte
  try {
    const avant = document.referrer && new URL(document.referrer);
    if (avant && avant.origin === location.origin && avant.pathname !== location.pathname) $('btn-retour').href = avant.href.replace(/#.*$/, '');
  } catch (e) { /* adresse illisible : la carte */ }

  const NOMS = { 1.5: t('Le petit booster', 'The small booster'), 2: t('Le booster', 'The booster'), 2.5: t('Le super booster', 'The super booster') };
  function maj() {
    const e = A.lire();
    $('solde').textContent = e.pieces;
    const actif = $('boutique-actif');
    actif.hidden = !e.booster;
    if (e.booster) actif.innerHTML = A.ICONE_BOOSTER + t(`Ton booster ${fois(e.booster.x)} marche encore pendant ${e.booster.n} épreuve${e.booster.n > 1 ? 's' : ''} réussie${e.booster.n > 1 ? 's' : ''}.`, `Your ${fois(e.booster.x)} booster lasts ${e.booster.n} more passed challenge${e.booster.n > 1 ? 's' : ''}.`);
    $('etageres').innerHTML = [1.5, 2, 2.5].map((x) => {
      const offres = A.BOUTIQUE.map((b, i) => ({ ...b, i })).filter((b) => b.x === x);
      return `<article class="etagere">
        <div class="etagere-tete">${A.ICONE_BOOSTER}<div><h3>${NOMS[x]}</h3><p>${t(`L'XP ${fois(x)}`, `XP ${fois(x)}`)}</p></div></div>
        <div class="offres">${offres.map((b) => {
          const manque = b.prix - e.pieces;
          return `<button type="button" class="offre" data-i="${b.i}" ${e.booster || manque > 0 ? 'disabled' : ''}>
            <span class="offre-n">${b.n} ${b.n > 1 ? t('épreuves', 'challenges') : t('épreuve', 'challenge')}</span>
            <span class="offre-prix">${A.ICONE_PIECE}${b.prix}</span>
            ${!e.booster && manque > 0 ? `<span class="offre-manque">${t(`encore ${manque}`, `${manque} more`)}</span>` : ''}
          </button>`;
        }).join('')}</div>
      </article>`;
    }).join('');
  }
  $('etageres').addEventListener('click', (ev) => {
    const o = ev.target.closest('.offre');
    if (!o || o.disabled) return;
    const b = A.BOUTIQUE[+o.dataset.i];
    if (!A.acheter(+o.dataset.i)) return;
    if (window.Sons && Sons.juste) Sons.juste();
    maj();
    const m = $('achat-fait');
    m.innerHTML = A.ICONE_BOOSTER + t(`C'est acheté ! L'XP ${fois(b.x)} pendant ${b.n} épreuve${b.n > 1 ? 's' : ''} réussie${b.n > 1 ? 's' : ''}.`, `Bought! XP ${fois(b.x)} for ${b.n} passed challenge${b.n > 1 ? 's' : ''}.`);
    m.classList.remove('visible'); void m.offsetWidth; m.classList.add('visible');
  });
  maj();
  // (revenu sur la page par « précédent » : le solde a pu changer)
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) maj(); });
})();
