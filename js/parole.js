/* Lire les textes à voix haute, pour les enfants qui ne lisent pas encore (leçons et tutoriels de l'aventure).
   C'est la voix de Pom' : chaque phrase est enregistrée une fois pour toutes (voix « Benjamin » d'ElevenLabs,
   outils/voix/LISEZMOI.md) dans aventure/voix/<langue>/<clé>.mp3, la clé venant du texte lui-même (fnv1a 32 bits
   du texte sans balises). Une phrase sans enregistrement (un texte modifié depuis, par exemple) est lue par la
   synthèse vocale du navigateur ; dans l'application Android, android/…/assets/appli/appli.js remplace celle-ci
   par la voix du téléphone.
   Réglage « Lire les textes à voix haute » : clé echecs.lecture (oui par défaut).
     Parole.dire(texte ou html)   lit le texte (coupe ce qui était en cours)
     Parole.enchainer([morceaux], { langue, pause, surDebut, surFin, sinon })
                                  joue des morceaux enregistrés à la suite (« Comment ça s'appelle ? », « À
                                  l'aveugle ») ; rend false si l'un manque (sans tenir compte du réglage) ;
                                  pause : un silence entre les morceaux, en secondes (des phrases, dans Qui gagne ?)
     Parole.precharger([morceaux], langue)
     Parole.pret                   promesse : la liste des enregistrements de la page est chargée
     Parole.sonPermis              le navigateur laisse jouer les morceaux (Web Audio débloqué)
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

  // ---- les enregistrements : pour chaque langue, la liste des clés (voix.json), chargée une fois ----
  const script = document.currentScript;
  const RACINE_VOIX = script && script.src ? new URL('../aventure/voix/', script.src).href : null;
  const listes = {}; // langue -> { set (une fois chargée), promesse }
  function listePour(l) {
    if (!listes[l]) {
      const x = listes[l] = { set: null };
      x.promesse = (RACINE_VOIX
        ? fetch(`${RACINE_VOIX}${l}/voix.json`).then((r) => (r.ok ? r.json() : [])).then((k) => new Set(k)).catch(() => new Set())
        : Promise.resolve(new Set())).then((k) => (x.set = k));
    }
    return listes[l];
  }
  const ICI = EN ? 'en' : 'fr';
  const DOSSIER = RACINE_VOIX ? `${RACINE_VOIX}${ICI}/` : null;
  const enregistrees = listePour(ICI).promesse;
  let liste = null; // les clés de la langue de la page, une fois voix.json chargé
  enregistrees.then((l) => (liste = l));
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

  // ---- enchaîner des morceaux enregistrés (« Cavalier prend » + « F 3 » + « échec »), avec Web Audio ----
  // Les morceaux gardent un peu de silence au début et à la fin : on les fait se chevaucher un peu.
  const CHEVAUCHEMENT = 0.08;
  let ctxA = null, sources = [];
  const tampons = new Map(); // adresse -> promesse du son décodé
  function contexteAudio() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ctxA && C) ctxA = new C();
    if (ctxA && ctxA.state === 'suspended') ctxA.resume().catch(() => {});
    return ctxA;
  }
  function tampon(adresse) {
    if (!tampons.has(adresse)) {
      const p = fetch(adresse).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((ok, ko) => contexteAudio().decodeAudioData(b, ok, ko)));
      p.catch(() => tampons.delete(adresse));
      tampons.set(adresse, p);
    }
    return tampons.get(adresse);
  }
  const adresses = (morceaux, langue) => {
    const l = listePour(langue).set;
    if (!l || !RACINE_VOIX) return null;
    const cles = morceaux.map((m) => cle(texte(m)));
    return cles.every((k) => l.has(k)) ? cles.map((k) => `${RACINE_VOIX}${langue}/${k}.mp3`) : null;
  };
  // rend false (sans rien jouer) si un morceau n'est pas enregistré, ou si la liste n'est pas encore chargée :
  // l'appelant le dit alors autrement. sinon() est appelé si les fichiers ne se chargent pas.
  function enchainer(morceaux, { langue = ICI, pause = 0, surDebut, surFin, sinon } = {}) {
    const a = adresses(morceaux, langue);
    if (!a || !contexteAudio()) return false;
    couper();
    eveiller();
    const moi = tour;
    Promise.all(a.map(tampon)).then((sons) => {
      if (moi !== tour) return;
      let t = ctxA.currentTime + 0.03;
      sons.forEach((son, i) => {
        const s = ctxA.createBufferSource();
        s.buffer = son;
        s.connect(ctxA.destination);
        s.start(t);
        sources.push(s);
        t += son.duration + (i < sons.length - 1 ? (pause || -CHEVAUCHEMENT) : 0);
        if (i === sons.length - 1) s.onended = () => { if (moi === tour) { fin(); if (surFin) surFin(); } };
      });
      debut();
      if (surDebut) surDebut();
    }).catch(() => { if (moi === tour && sinon) sinon(); });
    return true;
  }
  // charger d'avance des morceaux (le premier coup est ainsi dit sans attendre)
  function precharger(morceaux, langue = ICI) {
    listePour(langue).promesse.then(() => { const a = adresses(morceaux, langue); if (a && contexteAudio()) a.forEach(tampon); });
  }
  // Garder la sortie audio éveillée : beaucoup d'appareils (téléphones, ordinateurs portables) mettent le son en veille
  // après quelques secondes de silence, et le réveillent en douceur au son suivant : le début de la phrase monte alors
  // progressivement. Pendant qu'on parle, et 30 s après (le temps de lire une étape d'un tutoriel), un souffle inaudible
  // (−90 dB, plutôt que des zéros parfaits, que certains systèmes coupent quand même) tourne en boucle.
  let eveil = null, finEveil = 0;
  function eveiller() {
    const c = contexteAudio();
    if (!c || c.state !== 'running') return;
    if (!eveil) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 3e-5;
      eveil = c.createBufferSource();
      eveil.buffer = b;
      eveil.loop = true;
      eveil.connect(c.destination);
      eveil.start();
    }
    clearTimeout(finEveil);
    finEveil = setTimeout(() => { try { eveil.stop(); } catch (e) { /* déjà arrêté */ } eveil = null; }, 30000);
  }
  // iPhone, iPad : le son de Web Audio n'est permis qu'après un geste ; on le débloque au premier toucher
  window.addEventListener('pointerdown', () => { if (ctxA || eveilDemande) { contexteAudio(); if (eveilDemande) eveiller(); } }, true);
  let eveilDemande = false; // (une visite guidée en cours : la sortie reste éveillée dès le premier toucher)

  let enAttente = null, aParle = false, tour = 0;
  function couper() {
    tour++;
    sources.forEach((s) => { try { s.stop(); } catch (e) { /* déjà fini */ } });
    sources = [];
    lecteur.pause();
    if (synthese) synthese.cancel();
    fin();
  }
  function dire(h, { force = false } = {}) {
    if (!actif && !force) return;
    const t = texte(h);
    if (!t) return;
    couper();
    eveiller();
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
    dire, arreter: couper, enchainer, precharger, pret: enregistrees,
    // la sortie audio reste éveillée (une visite guidée commence : js/aventure.js, visiter)
    eveiller: () => { eveilDemande = true; eveiller(); },
    get sonPermis() { const c = contexteAudio(); return !!c && c.state === 'running'; },
    get dispo() { return !!DOSSIER || !!synthese; },
    get actif() { return actif; },
    set actif(v) {
      actif = !!v;
      try { localStorage.setItem('echecs.lecture', actif ? 'oui' : 'non'); } catch (e) { /* rien */ }
      if (!actif) couper();
    },
  };
})();
