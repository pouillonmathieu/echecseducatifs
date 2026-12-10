const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  // node rendre.js       : android/vitrine-1024x500.png (français)
  // node rendre.js en    : android/vitrine-1024x500-en.png (anglais)
  const en = process.argv[2] === 'en';
  await p.goto('file://' + process.cwd() + '/vitrine.html');
  if (en) await p.evaluate(() => { document.querySelector('.carte p').innerHTML = 'Learn chess<br>while having fun!'; });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  console.log(await p.evaluate(() => [...document.fonts].filter(f=>f.status==='loaded').map(f => f.family+f.weight).join(',')));
  await p.locator('.v').screenshot({ path: `../../../android/vitrine-1024x500${en ? '-en' : ''}.png` });
  await b.close();
})();
