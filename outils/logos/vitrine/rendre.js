const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await p.goto('file://' + process.cwd() + '/vitrine.html');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  console.log(await p.evaluate(() => [...document.fonts].filter(f=>f.status==='loaded').map(f => f.family+f.weight).join(',')));
  await p.locator('.v').screenshot({ path: '../../../android/vitrine-1024x500.png' });
  await b.close();
})();
