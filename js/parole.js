/* Lire les textes à voix haute, pour les enfants qui ne lisent pas encore (leçons et tutoriels de l'aventure).
   Synthèse vocale du navigateur ; dans l'application Android, android/…/assets/appli/appli.js la remplace par la voix du téléphone.
   Réglage « Lire les textes à voix haute » : clé echecs.lecture (oui par défaut).
     Parole.dire(texte ou html)   lit le texte (coupe ce qui était en cours)
     Parole.arreter()
     Parole.actif                  le réglage (lecture et écriture)
     Parole.dispo                  la synthèse vocale existe sur cet appareil
   Certains navigateurs refusent de parler avant que l'enfant ait touché la page : la phrase en attente est alors
   redite au premier toucher. */
(function () {
  const EN = document.documentElement.lang === 'en';
  const LANGUE = EN ? 'en-GB' : 'fr-FR';
  const synthese = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let actif = true;
  try { actif = localStorage.getItem('echecs.lecture') !== 'non'; } catch (e) { /* rien */ }

  function voix() {
    const liste = synthese ? synthese.getVoices() : [];
    const nom = (v) => v.lang.replace('_', '-').toLowerCase();
    return liste.find((v) => nom(v) === LANGUE.toLowerCase()) || liste.find((v) => nom(v).split('-')[0] === LANGUE.slice(0, 2)) || null;
  }
  // du html au texte lu : sans balises ni émojis ; « e4 » se dit lettre et chiffre
  function texte(html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  }
  let enAttente = null, aParle = false;
  function dire(html, { force = false } = {}) {
    if (!synthese || (!actif && !force)) return;
    const t = texte(html);
    if (!t) return;
    synthese.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = LANGUE;
    const v = voix();
    if (v) u.voice = v;
    u.rate = 0.92;
    u.onstart = () => { aParle = true; enAttente = null; document.documentElement.classList.add('parole-en-cours'); };
    u.onend = u.onerror = () => document.documentElement.classList.remove('parole-en-cours');
    enAttente = t;
    synthese.speak(u);
  }
  // pas encore de geste de l'enfant : on redit au premier toucher
  window.addEventListener('pointerdown', () => {
    if (!aParle && enAttente && actif && synthese && !synthese.speaking) { const t = enAttente; enAttente = null; dire(t); }
  }, true);
  const arreter = () => { if (synthese) synthese.cancel(); document.documentElement.classList.remove('parole-en-cours'); };
  if (synthese) synthese.addEventListener?.('voiceschanged', () => {});

  window.Parole = {
    dire, arreter,
    get dispo() { return !!synthese; },
    get actif() { return actif; },
    set actif(v) {
      actif = !!v;
      try { localStorage.setItem('echecs.lecture', actif ? 'oui' : 'non'); } catch (e) { /* rien */ }
      if (!actif) arreter();
    },
  };
})();
