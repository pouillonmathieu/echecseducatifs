// Pom' dans une pose choisie, figé (styles recopiés), posé sur une illustration :
//   node pom-pose.js <S> <fond.png> <sortie.png> '<pose json>' '<placement json>' [premier-plan.png (par-dessus Pom')]
// (pose.dos : Pom' de dos, sans visage ; placement.r : Pom' penché de r degrés autour du haut de la croix du chapeau ;
//  placement.W, placement.H : la taille de l'illustration, si elle n'est pas carrée (1024 × 1024 par défaut))
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [S, fond, sortie, poseJ, placeJ, premierPlan] = process.argv.slice(2);
  const pose = JSON.parse(poseJ), place = JSON.parse(placeJ);
  const W = place.W || 1024, H = place.H || 1024;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('http://localhost:8765/aventure/index.html'); await p.waitForTimeout(2500);
  const svg = await p.evaluate((pose) => {
    const m = Pom.moteur; m.arreter && m.arreter();
    m.dessiner({ ...m.POSE, ...pose });
    const s = document.querySelector('#pom-accueil .pom-svg');
    const clone = s.cloneNode(true); const all = s.querySelectorAll('*'), call = clone.querySelectorAll('*');
    all.forEach((el, i) => { const cs = getComputedStyle(el); call[i].setAttribute('style', ['fill', 'stroke', 'stroke-width', 'opacity', 'display', 'visibility', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'transform', 'transform-origin', 'transform-box'].map(k => `${k}:${cs.getPropertyValue(k)}`).join(';')); });
    // sans l'ombre au sol (on garde celle de l'illustration)
    clone.querySelectorAll('#pom-ombre').forEach(e => e.remove());
    // de dos (pose.dos) : sans visage, ni goutte, ni reflet de la pomme
    if (pose.dos) clone.querySelectorAll('#pom-visage, #pom-goutte-gene, #pom-question, #pom-tete .eclat').forEach(e => e.remove());
    // les yeux de 3/4 (pose.troisQuarts = { dx, sx, pupille, dxLoin, sxPres }) : Pom' tourne la tête vers la droite de l'image ; les
    // deux yeux glissent de dx vers la droite du visage, l'œil éloigné (à droite) s'aplatit (largeur sx), et les
    // pupilles regardent à droite (pupille : leur décalage depuis le centre de l'œil)
    const tq = pose.troisQuarts;
    if (tq) {
      const NS = 'http://www.w3.org/2000/svg';
      const envelopper = (el, tr) => { if (!el) return; const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', tr); el.parentNode.insertBefore(g, el); g.appendChild(el); };
      for (const [id, sid, loin] of [['pom-oeil-g', 'pom-sourcil-g', false], ['pom-oeil-d', 'pom-sourcil-d', true]]) {
        const oeil = clone.querySelector('#' + id);
        if (!oeil) continue;
        const blanc = oeil.querySelector('.blanc-oeil');
        const cx = +blanc.getAttribute('cx'), cy = +blanc.getAttribute('cy');
        const pup = oeil.querySelector('.pupille-oeil'), pc = pup.querySelector('.pupille');
        pup.setAttribute('style', (pup.getAttribute('style') || '').replace(/transform:[^;]*;?/, ''));
        pup.setAttribute('transform', `translate(${cx + tq.pupille - +pc.getAttribute('cx')} ${cy + 3 - +pc.getAttribute('cy')})`);
        // (l'œil proche s'aplatit un peu aussi : sxPres, 1 par défaut)
        const ex = loin ? tq.dx + (tq.dxLoin || 0) : tq.dx, sx = loin ? tq.sx : (tq.sxPres || 1);
        envelopper(oeil, `translate(${ex} 0) translate(${cx} ${cy}) scale(${sx} 1) translate(${-cx} ${-cy})`);
        envelopper(clone.querySelector('#' + sid), `translate(${ex} 0) translate(${cx} 288) scale(${sx} 1) translate(${-cx} -288)`);
      }
    }
    // sans bras (pose.sansBras) : on colle d'autres bras par-dessus (les mains d'un brouillon)
    if (pose.sansBras) clone.querySelectorAll('#pom-bras-g, #pom-bras-d').forEach(e => e.remove());
    // sans mains (pose.sansMains) : les bras seuls, on colle d'autres gants au bout (ceux d'un brouillon)
    if (pose.sansMains) { clone.querySelectorAll('#pom-bras-g, #pom-bras-d').forEach(g => g.children[2] && g.children[2].remove()); clone.querySelectorAll('#pom-main-seule-g, #pom-main-seule-d').forEach(e => e.remove()); }
    return clone.innerHTML;
  }, pose);
  const d64 = 'data:image/png;base64,' + fs.readFileSync(fond).toString('base64');
  const html = `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><image href="${d64}" width="${W}" height="${H}"/>
    <ellipse cx="${place.ombreX}" cy="${place.ombreY}" rx="${place.ombreRx}" ry="${place.ombreRy}" fill="rgba(60,30,10,.28)"/>
    <g transform="translate(${place.x} ${place.y}) rotate(${place.r || 0}) scale(${place.s}) translate(-507 -44)"><svg x="60" y="-300" width="900" height="1300" viewBox="60 -300 900 1300" overflow="visible">${svg}</svg></g>
    ${premierPlan ? `<image href="data:image/png;base64,${fs.readFileSync(premierPlan).toString('base64')}" width="${W}" height="${H}"/>` : ''}</svg></body>`;
  // (la page de l'aventure est ouverte en 1024 × 1024, comme toujours : Pom' y est au repos ; la photo prend la taille de l'illustration)
  await p.setViewportSize({ width: Math.max(W, 1024), height: Math.max(H, 1024) });
  await p.setContent(html); await p.waitForTimeout(400);
  await p.screenshot({ path: sortie, clip: { x: 0, y: 0, width: W, height: H } });
  await b.close();
})();
