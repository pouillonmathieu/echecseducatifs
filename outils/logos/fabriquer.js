// Fabrique les logos des mini-jeux (SVG) : Pom' (son vrai dessin, figé dans sa pose de repos) + des dessins faits ici.
//   node fabriquer.js <dossier de pom-fige.svg> <dossier de sortie>
const { chromium } = require('playwright');
const fs = require('fs');
const [dossier, sortie] = process.argv.slice(2);

const ROOK = () => {
  // la tour en colère, dans un repère 400 × 545 (x 0..400, y 0..545)
  const teeth = (x0, x1, y, h, n, haut) => {
    let d = `M${x0} ${y}`;
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) d += ` L${x0 + w * (i + 0.5)} ${y + (haut ? h : -h)} L${x0 + w * (i + 1)} ${y}`;
    return d + 'Z';
  };
  return `
  <g class="tour">
    <!-- le haut, avec ses créneaux -->
    <path d="M42 74V8H110V48H160V8H240V48H290V8H358V74L348 134H52Z" fill="#2A2E35" stroke="#2A2E35" stroke-width="16" stroke-linejoin="round"/>
    <path d="M70 26V62M176 26V40" stroke="#5B626E" stroke-width="10" stroke-linecap="round" opacity=".75"/>
    <rect x="18" y="132" width="364" height="46" rx="22" fill="#363B45"/>
    <path d="M44 146H150" stroke="#5B626E" stroke-width="8" stroke-linecap="round" opacity=".7"/>
    <!-- le corps -->
    <path d="M68 176H332C322 280 330 380 352 462H48C70 380 78 280 68 176Z" fill="#23272D"/>
    <path d="M96 210C92 280 94 360 84 440" stroke="#4D535D" stroke-width="11" stroke-linecap="round" fill="none" opacity=".8"/>
    <rect x="26" y="458" width="348" height="44" rx="22" fill="#363B45"/>
    <path d="M52 472H140" stroke="#5B626E" stroke-width="8" stroke-linecap="round" opacity=".7"/>
    <path d="M14 500H386C396 540 402 566 402 590Q402 616 376 616H24Q-2 616 -2 590C-2 566 4 540 14 500Z" fill="#23272D"/>
    <path d="M30 540C40 525 80 522 120 522" stroke="#4D535D" stroke-width="10" stroke-linecap="round" fill="none" opacity=".8"/>
    <!-- le visage en colère -->
    <g class="visage" transform="translate(0 34)">
      <path d="M110 214 196 252M290 214 204 252" stroke="#59606C" stroke-width="30" stroke-linecap="round"/>
      <path d="M118 236Q152 226 190 252Q194 284 162 294Q124 294 118 264Z" fill="#F4EFE2" stroke="#101215" stroke-width="5"/>
      <path d="M282 236Q248 226 210 252Q206 284 238 294Q276 294 282 264Z" fill="#F4EFE2" stroke="#101215" stroke-width="5"/>
      <circle cx="172" cy="268" r="14" fill="#0E1013"/><circle cx="176" cy="263" r="4" fill="#FFFFFF"/>
      <circle cx="242" cy="268" r="14" fill="#0E1013"/><circle cx="246" cy="263" r="4" fill="#FFFFFF"/>
      <path d="M110 214 196 252M290 214 204 252" stroke="#0E1013" stroke-width="18" stroke-linecap="round"/>
      <!-- la bouche ouverte, les dents pointues, la langue -->
      <path d="M126 316Q200 294 280 316Q276 364 202 372Q132 364 126 316Z" fill="#4B1B20" stroke="#101215" stroke-width="5"/>
      <path d="M182 366Q204 344 228 366Q206 374 182 366Z" fill="#C9A190"/>
      <path d="${teeth(134, 272, 312, 22, 6, true)}" fill="#F7F2E6" stroke="#101215" stroke-width="3" stroke-linejoin="round"/>
      <path d="${teeth(156, 248, 366, 15, 4, false)}" fill="#F7F2E6" stroke="#101215" stroke-width="3" stroke-linejoin="round"/>
    </g>
  </g>`;
};

// une goutte de sueur (pointe en haut), centrée en (x, y), de hauteur h, penchée de r degrés
const goutte = (x, y, h, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${h / 100})">
  <path d="M0 -50C14 -26 34 -4 34 18A34 34 0 0 1 -34 18C-34 -4 -14 -26 0 -50Z" fill="#2EA9E6" stroke="#1C7FB3" stroke-width="4"/>
  <path d="M-18 10C-18 -2 -10 -14 -4 -22" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round" fill="none" opacity=".85"/></g>`;
// des traits de vitesse
const traits = (liste, c = '#2A2E35', w = 7) => liste.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
// petits nuages de poussière
const poussiere = (liste) => liste.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#D8C9AE"><circle cx="0" cy="0" r="22"/><circle cx="24" cy="-8" r="17"/><circle cx="-22" cy="6" r="15"/><circle cx="8" cy="14" r="16"/></g>`).join('');

// le labyrinthe vu de haut et un peu de face : 11 × 11 cases, # mur (haie), . allée
const LABY = ['###########', '#.........#', '#.#######.#', '#.#.....#.#', '#.#.###.#.#', '#.#...#...#', '#.###.#####', '#...#.....#', '###.#####.#', '#.....#...#', '#####.#####'];
function labyrinthe() {
  const c = 80, n = 11, L = c * n;
  const mur = (r, k) => r < 0 || k < 0 || r >= n || k >= n || LABY[r][k] === '#';
  let allees = '', faces = '', cotes = '';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    if (mur(r, k)) continue;
    allees += `<rect x="${k * c - 0.6}" y="${r * c - 0.6}" width="${c + 1.2}" height="${c + 1.2}"/>`;
    if (mur(r - 1, k)) faces += `<rect x="${k * c}" y="${r * c}" width="${c}" height="26"/>`;
    if (mur(r, k - 1)) cotes += `<path d="M${k * c} ${r * c}h12v${c}h-12Z"/>`;
  }
  // la haie : bord un peu irrégulier (des petites bosses)
  const bosses = (x0, y0, x1, y1) => { let d = ''; const N = Math.round(Math.hypot(x1 - x0, y1 - y0) / 26); for (let i = 0; i <= N; i++) d += `<circle cx="${x0 + (x1 - x0) * i / N}" cy="${y0 + (y1 - y0) * i / N}" r="${7 + (i * 7 % 5)}"/>`; return d; };
  const sortie = 5 * c;
  return `<g transform="translate(60 64) scale(1 .84)">
    <rect x="0" y="${L - 20}" width="${L}" height="${140}" rx="26" fill="#1C9356"/>
    <rect x="${sortie}" y="${L - 20}" width="${c}" height="140" fill="#EDF1C4"/>
    <g fill="#69C98A">${bosses(8, 4, L - 8, 4)}${bosses(4, 8, 4, L)}${bosses(L - 4, 8, L - 4, L)}</g>
    <rect x="0" y="0" width="${L}" height="${L}" rx="26" fill="#69C98A"/>
    <g fill="#F6F8D4">${allees}</g>
    <g fill="#1F9E5E">${faces}</g>
    <g fill="#38AF6E" opacity=".9">${cotes}</g>
  </g>`;
}

// le bandeau d'« À l'aveugle » (en coordonnées du logo)
function bandeau() {
  return `<g class="bandeau" transform="translate(0 4)" stroke="#16181C" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M772 520C812 470 846 446 888 430C880 470 882 500 900 532C858 538 826 548 790 568Z" fill="#23A39B"/>
    <path d="M780 610C810 650 836 700 860 760C820 752 788 744 752 746C760 706 762 668 746 628Z" fill="#23A39B"/>
    <path d="M296 588C420 612 560 610 718 578C744 624 748 712 730 770C560 806 420 806 300 774C282 720 282 640 296 588Z" fill="#2AAFA6"/>
    <path d="M708 560C740 540 778 548 790 578C800 612 780 640 748 644C716 648 700 620 700 596C700 584 702 570 708 560Z" fill="#2AAFA6"/>
    <path d="M320 660C420 680 560 680 700 652M326 722C430 740 560 740 696 716M716 600C742 596 762 606 768 624" fill="none" stroke="#1B8A83" stroke-width="5"/>
    <path d="M804 500 852 462M790 640 828 720" fill="none" stroke="#1B8A83" stroke-width="5"/>
  </g>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(`<body>${fs.readFileSync(dossier + '/pom-fige.svg', 'utf8')}<svg id="essai" width="10" height="10"></svg></body>`);
  const morceaux = { ROOK: ROOK(), LABY: labyrinthe(), BANDEAU: bandeau() };
  const recettes = {
    // Capture le roi : la tour fonce sur Pom', qui en perd son chapeau
    roi: {
      avant: `<ellipse cx="300" cy="700" rx="180" ry="24" fill="#D9CDB8" opacity=".75"/>
        <g transform="translate(104 70) scale(.94) rotate(-14 200 300)">${morceaux.ROOK}</g>
        ${traits([[24, 268, 150, 252], [44, 318, 138, 306], [70, 372, 150, 362], [520, 214, 600, 200], [532, 262, 590, 254]], '#2A2E35', 7)}
        ${poussiere([[70, 612, 1], [120, 652, .7], [520, 640, .9], [566, 600, .6]])}
        <g fill="#CDBFA6"><circle cx="490" cy="402" r="11"/><circle cx="520" cy="384" r="7"/><circle cx="514" cy="430" r="8"/></g>`,
      pom: [
        { id: 'pom-corps', x: 742, y: 690, s: 1.15, ax: 507, ay: 440 },
        { id: 'pom-tete', x: 738, y: 520, s: 1.15, ax: 507, ay: 350, pupilles: -7, sourcils: 'inquiet' },
        { id: 'pom-chapeau', x: 790, y: 262, s: 1.15, ax: 507, ay: 160, rot: 18 },
      ],
      apres: `${goutte(600, 410, 70, -30)}${goutte(895, 470, 64, 25)}${goutte(912, 548, 54, 30)}
        ${traits([[470, 742, 600, 762], [452, 812, 590, 822], [490, 880, 598, 886]], '#2A2E35', 7)}`,
    },
    // Le labyrinthe : Pom' devant sa haie
    labyrinthe: {
      avant: morceaux.LABY,
      pom: [
        { id: 'pom-corps', x: 500, y: 772, s: 1.27, ax: 507, ay: 440 },
        { id: 'pom-tete', x: 500, y: 600, s: 1.27, ax: 507, ay: 350 },
        { id: 'pom-chapeau', x: 500, y: 372, s: 1.27, ax: 507, ay: 160 },
      ],
      apres: '',
    },
    // À l'aveugle : Pom' les yeux bandés, qui tâtonne
    aveugle: {
      avant: '',
      pom: [
        { id: 'pom-tete', x: 500, y: 765, s: 2.2, ax: 507, ay: 350 },
        { id: 'pom-chapeau', x: 500, y: 349, s: 2.2, ax: 507, ay: 160 },
      ],
      bandeauApresTete: true,
      main: { id: 'pom-main-pouce', boite: [20, 700, 470, 290], rot: 90, miroir: true },
      apres: '',
    },
  };
  for (const [nom, r] of Object.entries(recettes)) {
    const svg = await p.evaluate(({ r, BANDEAU }) => {
      const NS = 'http://www.w3.org/2000/svg';
      const cache = (el) => {
        const st = (el.getAttribute('style') || '').replace(/\s/g, '');
        return /display:none/.test(st) || /(^|;)opacity:0(;|$)/.test(st) || /visibility:hidden/.test(st);
      };
      const nettoyer = (g) => {
        [...g.querySelectorAll('*')].forEach((el) => { if (el.isConnected && cache(el)) el.remove(); });
        // les styles figés : on garde ce qui compte
        [g, ...g.querySelectorAll('*')].forEach((el) => {
          const st = el.getAttribute('style');
          if (!st) return;
          const garde = st.split(';').map((x) => x.trim()).filter((x) => x && !/^(display:inline|visibility:visible|opacity:1|stroke-linecap:butt|stroke-linejoin:miter|transform:none|transform-origin|transform-box|fill-opacity:1|stroke:none|stroke-width:1px)/.test(x));
          if (garde.length) el.setAttribute('style', garde.join(';')); else el.removeAttribute('style');
        });
        return g;
      };
      const morceau = (spec) => {
        const g = nettoyer(document.getElementById(spec.id).cloneNode(true));
        g.removeAttribute('id');
        g.querySelectorAll('.sourcil').forEach((x) => x.remove());
        // regard et sourcils inquiets
        if (spec.pupilles) g.querySelectorAll('.pupille, .lueur').forEach((c) => c.setAttribute('cx', +c.getAttribute('cx') + spec.pupilles));
        if (spec.sourcils === 'inquiet') g.insertAdjacentHTML('beforeend', '<path d="M440 286C452 274 472 266 492 262M522 262C542 266 562 274 574 286" fill="none" stroke="#111111" stroke-width="8" stroke-linecap="round"/><path d="M448 354C466 362 488 362 500 356M520 356C532 362 552 362 568 354" fill="none" stroke="#7A0E16" stroke-width="4" stroke-linecap="round" opacity=".6"/>');
        const w = document.createElementNS(NS, 'g');
        w.setAttribute('transform', `translate(${spec.x} ${spec.y}) rotate(${spec.rot || 0}) scale(${spec.s}) translate(${-spec.ax} ${-spec.ay})`);
        w.appendChild(g);
        return w.outerHTML;
      };
      let corps = r.avant;
      for (const spec of r.pom) {
        corps += morceau(spec);
        if (r.bandeauApresTete && spec.id === 'pom-tete') corps += BANDEAU;
      }
      if (r.main) {
        // la main du pouce, tournée, ajustée dans sa boîte
        const essai = document.getElementById('essai');
        const g = nettoyer(document.getElementById(r.main.id).cloneNode(true));
        g.removeAttribute('id');
        g.setAttribute('style', 'display:inline');
        const enveloppe = document.createElementNS(NS, 'g');
        enveloppe.appendChild(g);
        essai.appendChild(enveloppe);
        const bb = enveloppe.getBBox();
        essai.removeChild(enveloppe);
        const [x, y, w, h] = r.main.boite;
        const tourne = r.main.rot % 180 !== 0;
        const k = Math.min(w / (tourne ? bb.height : bb.width), h / (tourne ? bb.width : bb.height));
        corps += `<g transform="translate(${x + w / 2} ${y + h / 2})${r.main.miroir ? ' scale(1 -1)' : ''} rotate(${r.main.rot}) scale(${k}) translate(${-(bb.x + bb.width / 2)} ${-(bb.y + bb.height / 2)})">${g.outerHTML}</g>`;
      }
      corps += r.apres;
      // les dégradés et découpes dont on se sert
      const source = document.querySelector('svg.pom-svg');
      const defs = new Map();
      let aVoir = corps;
      for (let tour = 0; tour < 5; tour++) {
        const ids = [...aVoir.matchAll(/url\((?:&quot;|["'])?#([^"')&]+)(?:&quot;|["'])?\)|href="#([^"]+)"/g)].map((m) => m[1] || m[2]).filter((id) => !defs.has(id));
        if (!ids.length) break;
        aVoir = '';
        for (const id of ids) {
          const el = source.querySelector(`[id="${id}"]`);
          if (!el) continue;
          const c = el.cloneNode(true);
          defs.set(id, c.outerHTML);
          aVoir += c.outerHTML;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs>${[...defs.values()].join('')}</defs>${corps}</svg>`;
    }, { r, BANDEAU: morceaux.BANDEAU });
    fs.writeFileSync(`${sortie}/${nom}.svg`, svg);
    console.log(nom, svg.length, 'octets');
  }
  await b.close();
})();
