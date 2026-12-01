/* Petits sons synthétisés, et quelques sons enregistrés (fichiers MP3) qu'un jeu annonce avec Sons.annoncer.
   Le son ne démarre qu'après un premier geste de l'enfant, comme l'exigent les navigateurs. */
(function () {
  let ctx = null;
  let actif = true;
  try { actif = localStorage.getItem('echecs.son') !== 'non'; } catch (e) { /* stockage indisponible */ }

  function contexte() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function note(freq, debut, duree, type = 'sine', volume = 0.2) {
    const c = contexte();
    if (!c) return;
    const t = c.currentTime + debut;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + duree + 0.05);
  }

  // Sons enregistrés : téléchargés dès qu'un jeu les annonce, décodés au premier son joué. Une famille a plusieurs
  // variantes, jouées au hasard sans répéter la dernière. Tant qu'aucune n'est prête, le son synthétisé les remplace.
  const familles = {};
  function decoder(v) {
    if (!ctx || v.tampon || v.enCours || !v.donnees) return;
    v.enCours = true;
    try {
      const p = ctx.decodeAudioData(v.donnees.slice(0), (t) => { v.tampon = t; }, () => { /* fichier illisible */ });
      if (p && p.catch) p.catch(() => { /* rien */ });
    } catch (e) { /* rien */ }
  }
  // le décodage demande le contexte audio, qu'on ne peut ouvrir qu'après un geste : on le prépare au premier contact
  // avec la page, pour que la toute première bouchée soit déjà la vraie
  function preparer() {
    ['pointerdown', 'keydown'].forEach((t) => window.removeEventListener(t, preparer, true));
    if (!actif || !contexte()) return;
    Object.values(familles).forEach((f) => f.variantes.forEach(decoder));
  }
  function enregistre(nom, volume) {
    const f = familles[nom];
    const c = f && contexte();
    if (!c) return false;
    f.variantes.forEach(decoder);
    const pretes = f.variantes.map((v, i) => (v.tampon ? i : -1)).filter((i) => i >= 0 && i !== f.derniere);
    if (!pretes.length) return false;
    const i = pretes[Math.floor(Math.random() * pretes.length)];
    f.derniere = i;
    const src = c.createBufferSource();
    src.buffer = f.variantes[i].tampon;
    src.playbackRate.value = 0.94 + Math.random() * 0.12; // un peu plus aigu ou plus grave à chaque fois
    const g = c.createGain();
    g.gain.value = volume;
    src.connect(g).connect(c.destination);
    src.start();
    return true;
  }

  window.Sons = {
    // un jeu annonce ses sons enregistrés : Sons.annoncer('croque', [adresses des fichiers])
    annoncer(nom, adresses) {
      if (familles[nom] || !window.fetch) return;
      if (!Object.keys(familles).length) ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, preparer, true));
      familles[nom] = {
        derniere: -1,
        variantes: adresses.map((a) => {
          const v = {};
          fetch(a).then((r) => (r.ok ? r.arrayBuffer() : null)).then((d) => { v.donnees = d; decoder(v); }).catch(() => { /* hors ligne */ });
          return v;
        }),
      };
    },
    get actif() { return actif; },
    set actif(v) {
      actif = !!v;
      try { localStorage.setItem('echecs.son', actif ? 'oui' : 'non'); } catch (e) { /* rien */ }
    },
    // plus la pièce est lourde, plus le son est grave
    pose(valeur) { if (actif) note(700 - valeur * 48, 0, 0.2, 'triangle', 0.25); },
    retire() { if (actif) { note(520, 0, 0.08, 'sine', 0.15); note(390, 0.06, 0.1, 'sine', 0.12); } },
    bravo() { if (actif) [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.09, 0.32, 'triangle', 0.2)); },
    refus() { if (actif) note(170, 0, 0.16, 'square', 0.06); },
    echec() { if (actif) { note(392, 0, 0.2, 'triangle', 0.18); note(311, 0.17, 0.32, 'triangle', 0.18); } },
    // bruit de dés qui roulent : petits chocs filtrés
    des() {
      if (!actif) return;
      const c = contexte();
      if (!c) return;
      for (let i = 0; i < 7; i++) {
        const t = c.currentTime + i * 0.065 + Math.random() * 0.03;
        const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.035), c.sampleRate);
        const d = buf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 3);
        const src = c.createBufferSource();
        src.buffer = buf;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1800 + Math.random() * 2200;
        f.Q.value = 1.4;
        const g = c.createGain();
        g.gain.value = 0.5 - i * 0.05;
        src.connect(f).connect(g).connect(c.destination);
        src.start(t);
      }
    },
    // une pomme croquée : une vraie bouchée enregistrée (jeux/crok/sons), et, en attendant qu'elles soient prêtes,
    // un coup de dents synthétisé suivi de la chair qui craque (petits éclats de bruit aigus) et d'une deuxième bouchée
    croque() {
      if (!actif || enregistre('croque', 0.8)) return;
      const c = contexte();
      if (!c) return;
      const bouchee = (debut, force) => {
        const t0 = c.currentTime + debut;
        // le coup de dents : un petit choc grave
        const o = c.createOscillator();
        const go = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(180, t0);
        o.frequency.exponentialRampToValueAtTime(60, t0 + 0.07);
        go.gain.setValueAtTime(0.0001, t0);
        go.gain.exponentialRampToValueAtTime(0.3 * force, t0 + 0.005);
        go.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        o.connect(go).connect(c.destination);
        o.start(t0);
        o.stop(t0 + 0.12);
        // le craquement : des éclats de bruit, aigus et serrés, qui s'éteignent
        const n = 16;
        for (let i = 0; i < n; i++) {
          const t = t0 + 0.004 + i * 0.009 + Math.random() * 0.007;
          const buf = c.createBuffer(1, Math.floor(c.sampleRate * (0.008 + Math.random() * 0.018)), c.sampleRate);
          const d = buf.getChannelData(0);
          for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 2);
          const src = c.createBufferSource();
          src.buffer = buf;
          const f = c.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.value = 2200 + Math.random() * 4200;
          f.Q.value = 0.8;
          const g = c.createGain();
          g.gain.value = force * 0.75 * Math.pow(1 - i / n, 1.3);
          src.connect(f).connect(g).connect(c.destination);
          src.start(t);
        }
      };
      bouchee(0, 1);
      bouchee(0.2, 0.45);
    },
    juste() { if (actif) { note(784, 0, 0.12, 'triangle', 0.18); note(1175, 0.07, 0.22, 'triangle', 0.16); } },
    tic() { if (actif) note(1250, 0, 0.04, 'square', 0.035); },
    // un coffre s'ouvre : un « aaah » lumineux (un petit chœur : l'accord do-mi-sol-do, chaque note chantée par trois
    // voix un peu désaccordées, avec vibrato et la couleur de la voyelle « a »), des clochettes qui montent, et un écho
    grace() {
      if (!actif) return;
      const c = contexte();
      if (!c) return;
      const t0 = c.currentTime + 0.03;
      const sortie = c.createGain();
      sortie.gain.value = 0.9;
      sortie.connect(c.destination);
      // l'écho : une réverbération faite d'un bruit qui s'éteint en 2,5 s
      const duree = Math.floor(c.sampleRate * 2.5);
      const ir = c.createBuffer(2, duree, c.sampleRate);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < duree; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / duree, 3); }
      const echo = c.createConvolver();
      echo.buffer = ir;
      const mouille = c.createGain();
      mouille.gain.value = 0.5;
      sortie.connect(echo).connect(mouille).connect(c.destination);
      // le chœur
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => {
        for (const ecart of [-7, 0, 7]) {
          const tk = t0 + k * 0.07;
          const o = c.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = f;
          o.detune.value = ecart + (Math.random() - 0.5) * 4;
          const vib = c.createOscillator();
          vib.frequency.value = 4.6 + Math.random() * 0.8;
          const vibG = c.createGain();
          vibG.gain.value = 7;
          vib.connect(vibG).connect(o.detune);
          const doux = c.createBiquadFilter();
          doux.type = 'lowpass';
          doux.frequency.value = 2200;
          const a1 = c.createBiquadFilter();
          a1.type = 'peaking'; a1.frequency.value = 800; a1.Q.value = 2; a1.gain.value = 9;
          const a2 = c.createBiquadFilter();
          a2.type = 'peaking'; a2.frequency.value = 1150; a2.Q.value = 2.5; a2.gain.value = 6;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, tk);
          g.gain.exponentialRampToValueAtTime(0.022, tk + 0.45);
          g.gain.setValueAtTime(0.022, tk + 1.2);
          g.gain.exponentialRampToValueAtTime(0.0001, tk + 2.9);
          o.connect(doux).connect(a1).connect(a2).connect(g).connect(sortie);
          o.start(tk); o.stop(tk + 3);
          vib.start(tk); vib.stop(tk + 3);
        }
      });
      // les clochettes qui montent (son pur, plus un partiel de cloche)
      [1046.5, 1318.5, 1568, 2093, 2637, 3136, 4186].forEach((f, i) => {
        const tb = t0 + 0.3 + i * 0.08;
        for (const [mult, vol] of [[1, 0.06], [2.76, 0.018]]) {
          const o = c.createOscillator();
          o.type = 'sine';
          o.frequency.value = f * mult;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, tb);
          g.gain.exponentialRampToValueAtTime(vol, tb + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, tb + 1.3);
          o.connect(g).connect(sortie);
          o.start(tb); o.stop(tb + 1.4);
        }
      });
    },
    victoire() { if (actif) [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.11, 0.38, 'triangle', 0.17)); },
  };
})();
