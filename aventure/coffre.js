/* Les coffres de l'aventure (dessins de Mathieu : aventure/coffre-*.webp, alignés sur le socle) et leur ouverture animée.
   Utilisé par la carte (aventure/carte.js) et par la page de démonstration (aventure/coffre.html).
     Coffre.coffre(ouvert, grand)            le dessin d'un coffre sur la carte (fermé, ou ouvert et vide)
     Coffre.ouverture(scene, grand, pluie)   joue l'ouverture dans l'élément scene (pluie : un conteneur .pluie) */
(function () {
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const BASE = SRC.split('?')[0].replace(/coffre\.js$/, '');
  const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // un coffre (dessins de Mathieu, aventure/coffre-*.webp, alignés sur le socle) : fermé, ou ouvert et vide ; le grand
  // coffre de fin de chapitre a une étoile
  const IMAGE_COFFRE = (etat) => `${BASE}coffre-${etat}.webp`;
  function coffre(ouvert, grand) {
    return `<span class="dessin-coffre" aria-hidden="true"><img src="${IMAGE_COFFRE(ouvert ? 'vide' : 'ferme')}" alt="" draggable="false">` +
      (grand ? '<svg viewBox="0 0 24 24" class="etoile-coffre"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8Z"/></svg>' : '') + '</span>';
  }
  // l'ouverture : le coffre fermé tremble, le couvercle se soulève (la lumière s'échappe), puis il s'ouvre en grand sur le
  // trésor ; une aura dorée tourne derrière lui, des étincelles jaillissent, et un son de « grâce » (Sons.grace)
  ['ferme', 'entrouvert', 'ouvert', 'vide'].forEach((e) => { const im = new Image(); im.src = IMAGE_COFFRE(e); });
  function ouverture(scene, grand, pluie) {
    scene.innerHTML = `<div class="aura" aria-hidden="true"><i class="rayons"></i><i class="halo"></i></div>
      <img class="coffre-anime" src="${IMAGE_COFFRE('ferme')}" alt="" draggable="false">
      <div class="etincelles" aria-hidden="true">${Array.from({ length: grand ? 22 : 14 }, (_, i) => `<i style="--a:${Math.round(360 * i / (grand ? 22 : 14) + Math.random() * 12)}deg;--d:${(0.15 + Math.random() * 0.35).toFixed(2)}s;--l:${Math.round(70 + Math.random() * 70)}px"></i>`).join('')}</div>`;
    scene.className = 'coffre-grand scene-coffre tremble';
    // le grand coffre : un roulement de tambour pendant qu'il tremble
    if (grand && window.Sons && window.Sons.roulement) window.Sons.roulement(reduit() ? 0.2 : 0.75);
    const img = scene.querySelector('.coffre-anime');
    setTimeout(() => {
      img.src = IMAGE_COFFRE('entrouvert');
      scene.classList.add('entrouvert');
      if (window.Sons && window.Sons.grace) window.Sons.grace(grand);
    }, reduit() ? 0 : 750);
    setTimeout(() => {
      img.src = IMAGE_COFFRE('ouvert');
      scene.classList.add('ouvert');
      if (pluie && window.UI) window.UI.lancerPluie(pluie, grand ? 80 : 45);
    }, reduit() ? 0 : 1050);
  }
  window.Coffre = { coffre, ouverture, image: IMAGE_COFFRE };
})();
