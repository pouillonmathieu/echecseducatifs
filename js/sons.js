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
    // Pom' se téléporte sur la carte de l'aventure : une petite gamme qui file vers l'aigu, scintillante
    teleporte() { if (actif) [0, 1, 2, 3, 4, 5, 6].forEach((i) => note(520 * Math.pow(2, i / 4), i * 0.045, 0.16, 'sine', 0.16)); },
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
    // un coffre s'ouvre : un « aaah » lumineux (un petit chœur : chaque note chantée par trois voix un peu désaccordées,
    // avec vibrato et la couleur de la voyelle « a »), des clochettes qui montent, et un écho.
    // grand : le grand coffre de fin de chapitre, plus « waouh » : un coup de timbale et une cymbale qui monte, puis le
    // chœur chante deux accords (fa majeur, puis do majeur : « A-men »), sur trois octaves, une cascade d'étincelles et
    // de grandes cloches (le roulement de tambour qui précède : Sons.roulement)
    grace(grand) {
      if (!actif) return;
      const c = contexte();
      if (!c) return;
      const t0 = c.currentTime + 0.03;
      const sortie = c.createGain();
      sortie.gain.value = grand ? 0.85 : 0.9;
      sortie.connect(c.destination);
      // l'écho : une réverbération faite d'un bruit qui s'éteint
      const longueur = Math.floor(c.sampleRate * (grand ? 3.5 : 2.5));
      const ir = c.createBuffer(2, longueur, c.sampleRate);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < longueur; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / longueur, 3); }
      const echo = c.createConvolver();
      echo.buffer = ir;
      const mouille = c.createGain();
      mouille.gain.value = grand ? 0.6 : 0.5;
      sortie.connect(echo).connect(mouille).connect(c.destination);
      // une voix du chœur (trois chanteurs par note)
      const choeur = (freqs, debut, monte, tient, eteint, vol) => freqs.forEach((f, k) => {
        for (const ecart of [-7, 0, 7]) {
          const tk = debut + k * 0.04;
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
          doux.frequency.value = f < 300 ? 1200 : 2400;
          const a1 = c.createBiquadFilter();
          a1.type = 'peaking'; a1.frequency.value = 800; a1.Q.value = 2; a1.gain.value = 9;
          const a2 = c.createBiquadFilter();
          a2.type = 'peaking'; a2.frequency.value = 1150; a2.Q.value = 2.5; a2.gain.value = 6;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, tk);
          g.gain.exponentialRampToValueAtTime(vol, tk + monte);
          g.gain.setValueAtTime(vol, tk + monte + tient);
          g.gain.exponentialRampToValueAtTime(0.0001, tk + monte + tient + eteint);
          o.connect(doux).connect(a1).connect(a2).connect(g).connect(sortie);
          const fin = tk + monte + tient + eteint + 0.1;
          o.start(tk); o.stop(fin);
          vib.start(tk); vib.stop(fin);
        }
      });
      // une clochette (son pur, plus un partiel de cloche)
      const cloche = (f, tb, vol, duree) => {
        for (const [mult, v] of [[1, vol], [2.76, vol * 0.3], [5.4, vol * 0.12]]) {
          if (f * mult > 16000) continue; // (inaudible, et hors de portée de certains appareils)
          const o = c.createOscillator();
          o.type = 'sine';
          o.frequency.value = f * mult;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, tb);
          g.gain.exponentialRampToValueAtTime(v, tb + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, tb + duree);
          o.connect(g).connect(sortie);
          o.start(tb); o.stop(tb + duree + 0.1);
        }
      };
      const bruit = (duree) => {
        const b = c.createBuffer(1, Math.floor(c.sampleRate * duree), c.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = b;
        return src;
      };
      if (!grand) {
        choeur([523.25, 659.25, 783.99, 1046.5], t0, 0.45, 0.75, 1.7, 0.022);
        [1046.5, 1318.5, 1568, 2093, 2637, 3136, 4186].forEach((f, i) => cloche(f, t0 + 0.3 + i * 0.08, 0.06, 1.3));
        return;
      }
      // le coup de timbale : un son grave qui plonge
      const timbale = c.createOscillator();
      timbale.type = 'sine';
      timbale.frequency.setValueAtTime(120, t0);
      timbale.frequency.exponentialRampToValueAtTime(42, t0 + 0.7);
      const gt = c.createGain();
      gt.gain.setValueAtTime(0.0001, t0);
      gt.gain.exponentialRampToValueAtTime(0.55, t0 + 0.01);
      gt.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      timbale.connect(gt).connect(sortie);
      timbale.start(t0); timbale.stop(t0 + 1.7);
      // la cymbale qui monte puis s'éteint lentement
      const cym = bruit(3.5);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5500;
      const gc = c.createGain();
      gc.gain.setValueAtTime(0.0001, t0);
      gc.gain.exponentialRampToValueAtTime(0.12, t0 + 0.12);
      gc.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.3);
      cym.connect(hp).connect(gc).connect(sortie);
      cym.start(t0);
      // « A- » : fa majeur, puis « -men » : do majeur, qui enfle et tient
      choeur([174.61, 220, 261.63, 349.23, 440, 523.25], t0 + 0.05, 0.3, 0.75, 0.5, 0.015);
      choeur([130.81, 196, 261.63, 329.63, 392, 523.25, 659.25, 783.99], t0 + 1.05, 0.5, 1.9, 2.2, 0.016);
      // la cascade d'étincelles : une gamme qui file vers l'aigu
      [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637, 3136, 3520, 4186, 4698.6].forEach((f, i) => cloche(f, t0 + 0.15 + i * 0.06, 0.035, 0.6));
      // les grandes cloches, sur l'accord final
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => cloche(f, t0 + 1.05 + i * 0.12, 0.07, 3));
    },
    // le roulement de tambour qui annonce le grand coffre (pendant qu'il tremble) : des coups de plus en plus serrés
    // et de plus en plus forts
    roulement(duree = 0.75) {
      if (!actif) return;
      const c = contexte();
      if (!c) return;
      const t0 = c.currentTime + 0.02;
      let t = 0, ecart = 0.09;
      while (t < duree) {
        const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.06), c.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
        const src = c.createBufferSource();
        src.buffer = b;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1800;
        f.Q.value = 0.8;
        const g = c.createGain();
        g.gain.value = 0.08 + 0.32 * (t / duree);
        src.connect(f).connect(g).connect(c.destination);
        src.start(t0 + t);
        t += ecart;
        ecart = Math.max(0.035, ecart * 0.9);
      }
    },
    // un nouveau badge (js/badges.js) : une fanfare de trompettes (ta-ta-ta-taaa, puis l'accord final qui tient)
    fanfare() {
      if (!actif) return;
      const cuivre = (f, d, l, v = 1) => { note(f, d, l, 'sawtooth', 0.045 * v); note(f, d, l, 'triangle', 0.13 * v); note(2 * f, d, l * 0.8, 'sine', 0.03 * v); };
      [[392, 0, 0.13], [392, 0.15, 0.13], [392, 0.3, 0.13], [523, 0.45, 0.55], [440, 1.0, 0.15], [523, 1.16, 0.15]].forEach((x) => cuivre(...x));
      [[659, 1.32, 1.5], [523, 1.32, 1.5, 0.6], [784, 1.32, 1.5, 0.6], [1047, 1.5, 1.3, 0.45]].forEach((x) => cuivre(...x));
      [1568, 2093, 2637, 3136].forEach((f, i) => note(f, 1.4 + i * 0.07, 0.5, 'sine', 0.05)); // et des clochettes
    },
    victoire() { if (actif) [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.11, 0.38, 'triangle', 0.17)); },
  };
})();
