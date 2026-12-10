// Les captures du Play Store, étape 2 : chaque écran dans un cadre vert avec sa légende (final/tel-N-nom.png en
// 1080 × 1920, final/tab-N-nom.png en 2880 × 1620). Lancé dans le dossier où captures.js a rangé tel3/ et tabp/ ;
// les JPEG de android/captures-play/ en sont tirés (qualité 92). LANGUE=en : version anglaise (pages en/).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const TEL = [
  ['carte', 'Une aventure pleine de surprises'],
  ['lecon', "Des leçons animées, lues par Pom'"],
  ['crok', 'Croque toutes les pommes !'],
  ['laby', 'Trouve le chemin le plus court'],
  ['roi', 'Attrape le roi !'],
  ['accueil', "15 mini-jeux pour s'entraîner"],
  ['mat1', 'Repère le mat en un coup'],
  ['succes', 'Gagne des coffres et des badges'],
];
const TEL_EN = [
  ['carte', 'An adventure full of surprises'],
  ['lecon', "Animated lessons, read aloud by Pom'"],
  ['crok', 'Chomp all the apples!'],
  ['laby', 'Find the shortest path'],
  ['roi', 'Catch the king!'],
  ['accueil', '15 mini-games to practise'],
  ['mat1', 'Spot the mate in one'],
  ['succes', 'Win chests and badges'],
];
const EN = process.env.LANGUE === 'en'; // LANGUE=en : légendes anglaises, fichiers final/en-…
const LISTE = EN ? TEL_EN : TEL;
const TAB = LISTE.slice(0, 6);
const css = `
html,body{margin:0}
.f{position:relative;overflow:hidden;background:radial-gradient(120% 80% at 20% 0%,#3fa86e 0%,#2F8F5B 45%,#1f6b43 100%);font-family:Grandstander,sans-serif}
.f::before,.f::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.07)}
.f::before{width:520px;height:520px;right:-180px;top:-160px}
.f::after{width:380px;height:380px;left:-150px;bottom:-120px}
.leg{position:absolute;color:#fff;font-weight:900;line-height:1.08;text-shadow:0 3px 0 rgba(0,0,0,.12);z-index:1}
.app{position:absolute;background:#1b1f1d;box-shadow:0 18px 50px rgba(0,0,0,.35);z-index:1}
.app img{display:block;width:100%}
.tel{width:540px;height:960px}
.tel .leg{left:40px;right:40px;top:58px;text-align:center;font-size:46px}
.tel .app{left:56px;width:428px;top:232px;padding:10px;border-radius:44px}
.tel .app img{border-radius:34px}
.tab{width:1440px;height:810px}
.tab .leg{left:60px;width:370px;top:50%;transform:translateY(-50%);font-size:52px}
.tab .app{right:60px;top:50%;transform:translateY(-50%);width:900px;padding:14px;border-radius:34px}
.tab .app img{border-radius:20px}
`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 2 });
  for (const [type, liste, dossier] of [['tel', LISTE, 'tel3'], ['tab', TAB, 'tabp']]) {
    let n = 0;
    for (const [nom, leg] of liste) {
      n++;
      await p.setContent(`<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Grandstander:wght@900&display=swap"><style>${css}</style></head>
        <body><div class="f ${type}"><div class="leg">${leg}</div><div class="app"><img src="data:image/png;base64,${fs.readFileSync(`${dossier}/${nom}.png`).toString('base64')}"></div></div></body></html>`, { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      await p.locator('.f').screenshot({ path: `final/${EN ? 'en-' : ''}${type}-${n}-${nom}.png` });
    }
  }
  await b.close();
})();
