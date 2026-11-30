// Assemble les logos : les éléments dessinés par Mathieu (détourés) + le vrai Pom' (vectoriel, dessin du site),
// placé exactement comme dans ses brouillons.
const { chromium } = require('playwright');
const fs = require('fs');
const S = process.argv[2], sortie = process.argv[3];
const M = JSON.parse(fs.readFileSync(S + '/logos2/morceaux.json', 'utf8'));
const img = (k) => `<image x="${M[k].x}" y="${M[k].y}" width="${M[k].w}" height="${M[k].h}" href="${M[k].data}"/>`;
const imgPlace = (k, x, y, s) => `<image x="${x}" y="${y}" width="${M[k].w * s}" height="${M[k].h * s}" href="${M[k].data}"/>`;
const imgEchelle = (k, ox, oy, s) => `<image x="${ox + M[k].x * s}" y="${oy + M[k].y * s}" width="${M[k].w * s}" height="${M[k].h * s}" href="${M[k].data}"/>`;
const recettes = {
  roi: [
    ['pom', 'pom-corps', 478, 640, 1.0, 507, 440, 0],
    ['pom', 'pom-tete', 343, 440, 1.25, 415, 270, 0, 'sansYeux'],
    // les yeux inquiets de l'élément de Crok'Pom', à l'échelle du brouillon
    ['brut', imgPlace('yeux', 25 + 600 * 0.54, 351 + 60 * 0.54, 0.54)],
    ['pom', 'pom-chapeau', 476.7, 288.7, 1.25, 507, 160, 8.67],
    // les bras (traits noirs, comme sur le brouillon), derrière les barreaux
    ['brut', '<path d="M380 700C368 724 352 746 349 772C346 798 318 802 300 774C290 756 282 742 276 728M612 706C650 713 690 706 712 681C724 667 732 652 740 638" fill="none" stroke="#16181C" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>'],
    // les barreaux (élément), espacés comme sur le brouillon
    ['brut', imgEchelle('barreaux', -55.6, -56, 1.112)],
    // les poings du brouillon, devant les barreaux
    ['img', 'poing-g'], ['img', 'poing-d'],
  ],
  aveugle: [
    ['pom', 'pom-tete', 295, 515.6, 2.486, 415, 270, 0, 'sansYeux'],
    // le bandeau de l'élément, à l'échelle du brouillon (0,717)
    ['brut', imgEchelle('bandeau', 163.8, 239.2, 0.717)],
    ['pom', 'pom-chapeau', 450, 336.7, 2.2, 507, 160, -9.33],
    ['img', 'main'],
  ],
  crok: [
    ['img', 'tour'], ['img', 'traits'],
    ['pom', 'pom-corps', 750, 639, 1.06, 507, 440, 0],
    ['pom', 'pom-tete', 624, 435, 1.25, 415, 270, 0, 'sansYeux'],
    // les yeux inquiets de l'élément : leurs blancs tombent sur ceux de Pom'
    ['brut', imgPlace('yeux', 315.8 + 600 * 0.527, 356.3 + 60 * 0.527, 0.527)],
    ['pom', 'pom-chapeau', 810, 250, 1.25, 507, 160, 19],
    ['img', 'gouttes'],
  ],
  labyrinthe: [
    ['img', 'laby'],
    ['pom', 'pom-corps', 511, 756, 1.04, 507, 440, 0],
    ['pom', 'pom-tete', 384, 556, 1.25, 415, 270, 0],
    ['pom', 'pom-chapeau', 499, 418.5, 1.25, 507, 160, 0],
  ],
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<body>${fs.readFileSync(S + '/logos/pom-fige.svg', 'utf8')}</body>`);
  for (const [nom, couches] of Object.entries(recettes)) {
    const pieces = [];
    for (const c of couches) {
      if (c[0] === 'img') pieces.push(img(c[1]));
      else if (c[0] === 'brut') pieces.push(c[1]);
      else pieces.push(await p.evaluate(([id, x, y, s, ax, ay, rot, option]) => {
        const cache = (el) => { const st = (el.getAttribute('style') || '').replace(/\s/g, ''); return /display:none/.test(st) || /(^|;)opacity:0(;|$)/.test(st) || /visibility:hidden/.test(st); };
        const g = document.getElementById(id).cloneNode(true);
        g.removeAttribute('id');
        [...g.querySelectorAll('*')].forEach((el) => { if (el.isConnected && cache(el)) el.remove(); });
        g.querySelectorAll('.sourcil').forEach((el) => el.remove());
        if (option === 'sansYeux') g.querySelectorAll('.blanc-oeil, .pupille, .lueur, .contour-oeil, .paupiere, .bord-paupiere, .oeil-ferme, .pupille-oeil, .spirale').forEach((el) => el.remove());
        [g, ...g.querySelectorAll('*')].forEach((el) => {
          const st = el.getAttribute('style'); if (!st) return;
          const garde = st.split(';').map((v) => v.trim()).filter((v) => v && !/^(display:inline|visibility:visible|opacity:1|stroke-linecap:butt|stroke-linejoin:miter|transform:none|transform-origin|transform-box|fill-opacity:1|stroke:none|stroke-width:1px)/.test(v));
          if (garde.length) el.setAttribute('style', garde.join(';')); else el.removeAttribute('style');
        });
        return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(${-ax} ${-ay})">${g.outerHTML}</g>`;
      }, c.slice(1)));
    }
    let corps = pieces.join('\n');
    // les dégradés et découpes de Pom' dont on se sert
    const defs = await p.evaluate((corps) => {
      const source = document.querySelector('svg.pom-svg'); const vus = new Map(); let aVoir = corps;
      for (let t = 0; t < 5; t++) {
        const ids = [...aVoir.matchAll(/url\((?:&quot;|["'])?#([^"')&]+)(?:&quot;|["'])?\)|href="#([^"]+)"/g)].map((m) => m[1] || m[2]).filter((id) => !vus.has(id));
        if (!ids.length) break; aVoir = '';
        for (const id of ids) { const el = source.querySelector(`[id="${id}"]`); if (el) { vus.set(id, el.outerHTML); aVoir += el.outerHTML; } }
      }
      return [...vus.values()].join('');
    }, corps);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs>${defs}</defs>\n${corps}\n</svg>\n`;
    fs.writeFileSync(`${sortie}/${nom}.svg`, svg);
    console.log(nom, Math.round(svg.length / 1024), 'Ko');
  }
  // aperçu : brouillon | logo
  const p2 = await b.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1 });
  const cellule = (src) => `<div style="display:inline-block;width:480px;height:480px;margin:8px;background:#fff;border:1px solid #ddd;background-image:url(${src});background-size:contain"></div>`;
  const svgCell = (n) => `<div style="display:inline-block;width:480px;height:480px;margin:8px;background:#fff;border:1px solid #ddd">${fs.readFileSync(`${sortie}/${n}.svg`, 'utf8').replace('width="1000" height="1000"', 'width="480" height="480"')}</div>`;
  const d64 = (f) => 'data:image/' + (f.endsWith('png') ? 'png' : 'webp') + ';base64,' + fs.readFileSync(f).toString('base64');
  await p2.setViewportSize({ width: 1010, height: 505 });
  await p2.setContent(`<body style="margin:0;background:#eee">${cellule(d64(S + '/../images/8.png'))}${svgCell('roi')}</body>`);
  await p2.waitForTimeout(500);
  await p2.screenshot({ path: `${sortie}/comparaison.png` });
  await b.close();
})();
