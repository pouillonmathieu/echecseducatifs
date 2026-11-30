// Fige Pom' dans sa pose de repos (styles calculés recopiés dans le dessin) : pom-fige.svg, pour outils/logos/fabriquer.js.
// Lancer un serveur à la racine du site (python3 -m http.server 8765), puis : node figer-pom.js <dossier>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 1300 } });
 await p.emulateMedia({ reducedMotion: 'reduce' });
 await p.goto('http://localhost:8765/aventure/index.html'); await p.waitForTimeout(2500);
 const svg = await p.evaluate(() => { const s = document.querySelector('#pom-accueil .pom-svg'); 
   // styles calculés incrustés
   const clone = s.cloneNode(true); const all = s.querySelectorAll('*'), call = clone.querySelectorAll('*');
   all.forEach((el, i) => { const cs = getComputedStyle(el); const st = ['fill','stroke','stroke-width','opacity','display','visibility','stroke-linecap','stroke-linejoin','fill-opacity','transform','transform-origin','transform-box'].map(k => `${k}:${cs.getPropertyValue(k)}`).join(';'); call[i].setAttribute('style', st); });
   clone.setAttribute('width', 900); clone.setAttribute('height', 1300); return clone.outerHTML; });
 require('fs').writeFileSync(process.argv[2] + '/pom-fige.svg', svg);
 await p.setContent(`<body style="margin:0;background:#fff">${svg}</body>`); await p.waitForTimeout(300);
 await p.screenshot({ path: process.argv[2] + '/pom-ref.png', clip: { x: 0, y: 0, width: 900, height: 1300 } });
 await b.close(); })();
