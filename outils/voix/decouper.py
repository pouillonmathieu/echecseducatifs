#!/usr/bin/env python3
"""Découpe une prise qui contient plusieurs phrases (séparées par des pauses) en un fichier par phrase.
   outils/voix/decouper.py [--mots transcription.json] <prise.mp3> <dossier des prises brutes> <texte 1> <texte 2> …
Avec --mots (les mots horodatés de la transcription ElevenLabs, words.json), on coupe au plus silencieux entre le
dernier mot d'un texte et le premier du suivant : utile quand la voix enchaîne vite (« A, B, C… »). Sans, on coupe
au milieu des pauses de plus de 0,25 s.
Chaque morceau est rangé sous <clé du texte>.mp3 (la clé de js/parole.js). Les textes sont ceux que le site dira
(par exemple « l'échiquier ») ; la prise, elle, peut les écrire autrement (« L'échiquier. »). S'il n'y a pas
exactement une pause de moins que de textes, rien n'est écrit."""
import re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from phrases import fnv, normaliser  # noqa: E402

args = sys.argv[1:]
mots = None
if args[0] == '--mots':
    import json
    mots = [w for w in json.load(open(args[1]))['words'] if w.get('type') == 'word']
    args = args[2:]
prise, dossier, textes = args[0], Path(args[1]), args[2:]
dossier.mkdir(parents=True, exist_ok=True)
sortie = subprocess.run(['ffmpeg', '-hide_banner', '-i', prise, '-af', 'silencedetect=noise=-40dB:d=0.25', '-f', 'null', '-'],
                        capture_output=True, text=True).stderr
debuts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', sortie)]
fins = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', sortie)]
duree = float(re.search(r'Duration: (\d+):(\d+):([0-9.]+)', sortie).expand(r'\1')) * 3600 + \
    float(re.search(r'Duration: (\d+):(\d+):([0-9.]+)', sortie).group(2)) * 60 + float(re.search(r'Duration: (\d+):(\d+):([0-9.]+)', sortie).group(3))
if mots is not None:
    import numpy as np
    nb = [len(t.split()) for t in textes]
    if sum(nb) != len(mots):
        sys.exit(f'{prise} : {len(mots)} mots transcrits pour {sum(nb)} attendus, rien n\'est écrit')
    sr = 16000
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', prise, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(float)
    def plus_calme(a, b):  # le moment le plus silencieux entre a et b (fenêtres de 10 ms)
        f = int(0.01 * sr)
        i0, i1 = int(a * sr), max(int(b * sr), int(a * sr) + f)
        e = [np.sqrt((pcm[i:i + f] ** 2).mean()) for i in range(i0, i1 - f + 1, f // 2)]
        return (i0 + int(np.argmin(e)) * (f // 2) + f // 2) / sr
    coupes, k = [0.0], 0
    for n in nb[:-1]:
        k += n
        coupes.append(plus_calme(mots[k - 1]['end'] - 0.04, mots[k]['start'] + 0.04))
    coupes.append(duree)
else:
    # les pauses entre deux phrases (pas celle du tout début ni de la toute fin)
    pauses = [(d, f) for d, f in zip(debuts, fins) if d > 0.05 and f < duree - 0.05]
    if len(pauses) == len(textes) - 1:
        coupes = [0.0] + [(d + f) / 2 for d, f in pauses] + [duree]
    else:
        # la voix enchaîne vite : parmi toutes les petites pauses (dès 60 ms), on choisit celles qui donnent les
        # pauses les plus longues au total, chaque morceau durant entre 0,3 s et 3 s (programmation dynamique)
        fine = subprocess.run(['ffmpeg', '-hide_banner', '-i', prise, '-af', 'silencedetect=noise=-40dB:d=0.06', '-f', 'null', '-'],
                              capture_output=True, text=True).stderr
        cand = [((d + f) / 2, f - d) for d, f in zip(map(float, re.findall(r'silence_start: ([0-9.]+)', fine)),
                                                     map(float, re.findall(r'silence_end: ([0-9.]+)', fine)))
                if d > 0.05 and f < duree - 0.05]
        n = len(textes) - 1
        ok = lambda a, b: 0.3 <= b - a <= 3.0
        meilleur = [{} for _ in range(n + 1)]  # meilleur[k][j] = (score, précédent) : k coupes, la dernière en j
        for j, (t, d) in enumerate(cand):
            if ok(0, t):
                meilleur[1][j] = (d, None)
        for k in range(2, n + 1):
            for j, (t, d) in enumerate(cand):
                choix = [(meilleur[k - 1][i][0] + d, i) for i in meilleur[k - 1] if i < j and ok(cand[i][0], t)]
                if choix:
                    meilleur[k][j] = max(choix)
        fins_ok = [(v[0], j) for j, v in meilleur[n].items() if ok(cand[j][0], duree)]
        if not fins_ok:
            sys.exit(f'{prise} : impossible de trouver {n} coupes, rien n\'est écrit')
        j, liste = max(fins_ok)[1], []
        for k in range(n, 0, -1):
            liste.append(cand[j][0])
            j = meilleur[k][j][1]
        coupes = [0.0] + liste[::-1] + [duree]
for i, t in enumerate(textes):
    cle = fnv(normaliser(t))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', prise, '-ss', f'{coupes[i]:.3f}', '-to', f'{coupes[i + 1]:.3f}',
                    '-c:a', 'libmp3lame', '-b:a', '128k', str(dossier / f'{cle}.mp3')], check=True)
print(f'{prise} : {len(textes)} morceaux')
