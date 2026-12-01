// Pom' dans une pose choisie, figé (styles recopiés), posé sur une illustration :
//   node pom-pose.js <S> <fond.png> <sortie.png> '<pose json>' '<placement json>' [premier-plan.png (par-dessus Pom')]
// (pose.dos : Pom' de dos, sans visage)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [S, fond, sortie, poseJ, placeJ, premierPlan] = process.argv.slice(2);
  const pose = JSON.parse(poseJ), place = JSON.parse(placeJ);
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
    // sans bras (pose.sansBras) : on colle d'autres bras par-dessus (les mains d'un brouillon)
    if (pose.sansBras) clone.querySelectorAll('#pom-bras-g, #pom-bras-d').forEach(e => e.remove());
    return clone.innerHTML;
  }, pose);
  const d64 = 'data:image/png;base64,' + fs.readFileSync(fond).toString('base64');
  const html = `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><image href="${d64}" width="1024" height="1024"/>
    <ellipse cx="${place.ombreX}" cy="${place.ombreY}" rx="${place.ombreRx}" ry="${place.ombreRy}" fill="rgba(60,30,10,.28)"/>
    <g transform="translate(${place.x} ${place.y}) scale(${place.s}) translate(-507 -44)"><svg x="60" y="-300" width="900" height="1300" viewBox="60 -300 900 1300" overflow="visible">${svg}</svg></g>
    ${premierPlan ? `<image href="data:image/png;base64,${fs.readFileSync(premierPlan).toString('base64')}" width="1024" height="1024"/>` : ''}</svg></body>`;
  await p.setContent(html); await p.waitForTimeout(400);
  await p.screenshot({ path: sortie, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
  await b.close();
})();
