// La tête et le chapeau de Pom', dessinés depuis le dessin vectoriel (js/pom-moteur.js), en grand et sur fond
// transparent : node outils/logos/vitrine/tete-pom.js <sortie.png>  (lancé depuis la racine du dépôt).
// icone.py en fait l'icône du Play Store, zoomée sur la tête.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const racine = process.cwd();
  const sortie = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 3 });
  await p.setContent(`<html><head><link rel="stylesheet" href="file://${racine}/css/pom.css"></head>` +
    '<body style="margin:0;background:transparent"><div id="z" style="width:1000px"></div></body></html>');
  await p.addScriptTag({ path: path.join(racine, 'js/pom-moteur.js') });
  const h = await p.evaluate(() => {
    const z = document.getElementById('z'); z.innerHTML = window.POM_DESSIN;
    const svg = z.querySelector('svg'); svg.style.width = '1000px'; svg.style.height = 'auto';
    try { window.creerPom(svg); } catch (e) { /* le dessin seul suffit */ }
    for (const id of ['pom-corps', 'pom-bras-g', 'pom-bras-d', 'pom-main-seule-g', 'pom-main-seule-d']) {
      const e = document.getElementById(id); if (e) e.style.display = 'none';
    }
    return document.body.scrollHeight;
  });
  await p.setViewportSize({ width: 1000, height: Math.ceil(h) });
  await p.screenshot({ path: sortie, omitBackground: true, fullPage: true });
  await b.close();
})();
