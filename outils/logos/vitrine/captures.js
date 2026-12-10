// Les captures du Play Store, étape 1 : les écrans bruts, avec une progression d’exemple (chapitre 1 fini, chapitre 2
// commencé). Serveur local sur le port 8765 à la racine du dépôt, puis, dans un dossier de travail :
//   [LANGUE=en] node captures.js 393 760 3 tel3      (téléphone)      node captures.js 1180 820 2 tabp      (tablette, paysage)
// puis node cadres.js (même dossier).
const { chromium } = require('playwright');
const [W, H, DSF, dossier] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const LANGUE = process.env.LANGUE === 'en' ? 'en/' : ''; // LANGUE=en : les pages anglaises
const etat = {
  etapes: {}, coffres: [], xp: 1840, pieces: 37, booster: null, badges: ['tour'], badgesLe: { tour: Date.now() - 86400000 },
  tutos: ['crok', 'labyrinthe', 'roi', 'mots', 'tours', 'lecon', 'mat1', 'aveugle', 'cases', 'notation', 'joue'],
};
const tour = ['tour-lecon','tour-crok-1','tour-laby-1','tour-mots','tour-crok-2','tour-laby-2','roi-lecon','tour-roi-1','tour-crok-3','tour-laby-3'];
const PAGES = [
  ['accueil', 'index.html'],
  ['carte', 'aventure/index.html'],
  ['lecon', 'aventure/lecon.html?aventure=fou-lecon'],
  ['crok', 'jeux/crok/index.html?aventure=fou-crok-2'],
  ['laby', 'jeux/labyrinthe/index.html?aventure=fou-laby-2'],
  ['roi', 'jeux/roi/index.html?aventure=fou-roi-1'],
  ['succes', 'compte/succes.html'],
  ['tours', 'jeux/tours/index.html'],
  ['mat1', 'jeux/mat1/index.html'],
  ['aveugle', 'jeux/aveugle/index.html'],
  ['mots', 'jeux/mots/index.html'],
  ['enseignant', 'enseignant/index.html'],
];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, isMobile: W < 600 });
  await ctx.addInitScript((e) => {
    if (!localStorage.getItem('pret')) {
      localStorage.setItem('echecs.aventure', JSON.stringify(e)); localStorage.setItem('pret', '1');
      localStorage.setItem('echecs.theme', 'light');
    }
  }, (() => { const e = JSON.parse(JSON.stringify(etat));
    'tour-lecon tour-crok-1 tour-laby-1 tour-mots tour-crok-2 tour-laby-2 roi-lecon tour-roi-1 tour-crok-3 tour-laby-3 tour-roi-2 tour-roi-3'.split(' ').forEach((id, i) => e.etapes[id] = i % 5 === 2 ? 2 : 3);
    'fou-lecon fou-crok-1 fou-laby-1 fou-mots fou-crok-2 fou-laby-2'.split(' ').forEach((id, i) => e.etapes[id] = i === 2 ? 2 : 3);
    e.coffres = ['tour-c1','tour-c2','tour-c3','tour-fin','fou-c1']; return e; })());
  const p = await ctx.newPage();
  const err = []; p.on('pageerror', (x) => err.push(x.message));
  for (const [nom, u] of PAGES) {
    if (process.argv[6] && !process.argv[6].split(',').includes(nom)) continue;
    await p.goto('http://localhost:8765/' + LANGUE + u, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1800);
    await p.screenshot({ path: `${dossier}/${nom}.png` });
  }
  console.log('erreurs', err);
  await b.close();
})();
