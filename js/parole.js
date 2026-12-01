/* Lire les textes à voix haute, pour les enfants qui ne lisent pas encore (leçons et tutoriels de l'aventure).
   C'est la voix de Pom' : chaque phrase est enregistrée une fois pour toutes (voix « Benjamin » d'ElevenLabs,
   outils/voix/LISEZMOI.md) dans aventure/voix/<langue>/<clé>.mp3, la clé venant du texte lui-même (fnv1a 32 bits
   du texte sans balises). Une phrase sans enregistrement (un texte modifié depuis, par exemple) est lue par la
   synthèse vocale du navigateur ; dans l'application Android, android/…/assets/appli/appli.js remplace celle-ci
   par la voix du téléphone.
   Réglage « Lire les textes à voix haute » : clé echecs.lecture (oui par défaut).
     Parole.dire(texte ou html)   lit le texte (coupe ce qui était en cours)
     Parole.arreter()
     Parole.actif                  le réglage (lecture et écriture)
     Parole.dispo                  on peut lire à voix haute sur cet appareil
   Les navigateurs refusent souvent de jouer un son avant que l'enfant ait touché la page : la phrase en attente
   est alors redite au premier toucher. */
(function () {
  const EN = document.documentElement.lang === 'en';
  const LANGUE = EN ? 'en-GB' : 'fr-FR';
  const synthese = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let actif = true;
  try { actif = localStorage.getItem('echecs.lecture') !== 'non'; } catch (e) { /* rien */ }

  // ---- les enregistrements : la liste des clés (voix.json), chargée une fois ----
  const script = document.currentScript;
  const DOSSIER = script && script.src ? new URL(`../aventure/voix/${EN ? 'en' : 'fr'}/`, script.src).href : null;
  let liste = null; // les clés, une fois voix.json chargé
  const enregistrees = (DOSSIER
    ? fetch(DOSSIER + 'voix.json').then((r) => (r.ok ? r.json() : [])).then((l) => new Set(l)).catch(() => new Set())
    : Promise.resolve(new Set())).then((l) => (liste = l));
  const lecteur = new Audio();
  lecteur.preload = 'auto';

  // du html au texte lu : sans balises ni émojis, espaces réduits (comme outils/voix/phrases.py)
  function texte(html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  }
  function cle(t) {
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }

  const html = document.documentElement;
  const debut = () => { aParle = true; enAttente = null; html.classList.add('parole-en-cours'); };
  const fin = () => html.classList.remove('parole-en-cours');
  lecteur.addEventListener('playing', debut);
  lecteur.addEventListener('ended', fin);
  lecteur.addEventListener('pause', fin);

  function voix() {
    const liste = synthese ? synthese.getVoices() : [];
    const nom = (v) => v.lang.replace('_', '-').toLowerCase();
    return liste.find((v) => nom(v) === LANGUE.toLowerCase()) || liste.find((v) => nom(v).split('-')[0] === LANGUE.slice(0, 2)) || null;
  }
  function synthetiser(t) {
    if (!synthese) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = LANGUE;
    const v = voix();
    if (v) u.voice = v;
    u.rate = 0.92;
    u.onstart = debut;
    u.onend = u.onerror = fin;
    synthese.speak(u);
  }

  let enAttente = null, aParle = false, tour = 0;
  function couper() {
    tour++;
    lecteur.pause();
    if (synthese) synthese.cancel();
    fin();
  }
  function dire(h, { force = false } = {}) {
    if (!actif && !force) return;
    const t = texte(h);
    if (!t) return;
    couper();
    const moi = tour;
    enAttente = t;
    const jouer = (l) => {
      if (moi !== tour) return; // une autre phrase est arrivée entre-temps
      const k = cle(t);
      if (!l.has(k)) { synthetiser(t); return; }
      lecteur.src = DOSSIER + k + '.mp3';
      lecteur.play().catch((e) => {
        // pas encore le droit de jouer un son : on attend le premier toucher (enAttente reste là)
        if (e && e.name === 'NotAllowedError') return;
        if (moi === tour) synthetiser(t);
      });
    };
    // tout de suite si la liste est là : iPhone et iPad ne jouent un son que dans le geste lui-même
    if (liste) jouer(liste); else enregistrees.then(jouer);
  }
  lecteur.addEventListener('error', () => { if (enAttente) synthetiser(enAttente); });
  // pas encore de geste de l'enfant : on redit au premier toucher
  window.addEventListener('pointerdown', () => {
    if (!aParle && enAttente && actif && lecteur.paused && !(synthese && synthese.speaking)) { const t = enAttente; enAttente = null; dire(t); }
  }, true);

  window.Parole = {
    dire, arreter: couper,
    get dispo() { return !!DOSSIER || !!synthese; },
    get actif() { return actif; },
    set actif(v) {
      actif = !!v;
      try { localStorage.setItem('echecs.lecture', actif ? 'oui' : 'non'); } catch (e) { /* rien */ }
      if (!actif) couper();
    },
  };
})();
