#!/bin/bash
# Prépare les enregistrements bruts (un .mp3 par phrase, nommé <clé>.mp3) pour le site :
# silences coupés au début et à la fin, volume égalisé, mono 56 kb/s, puis la liste des clés (voix.json).
#   outils/voix/preparer.sh <dossier des prises brutes> <langue>
set -e
BRUT=$1; LANGUE=${2:-fr}
cd "$(dirname "$0")/../.."
SORTIE=aventure/voix/$LANGUE
mkdir -p "$SORTIE"
FILTRE='silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse,loudnorm=I=-17:TP=-1.5:LRA=11'
for f in "$BRUT"/*.mp3; do
  ffmpeg -loglevel error -y -i "$f" -af "$FILTRE" -ar 44100 -ac 1 -b:a 56k "$SORTIE/$(basename "$f")"
done
python3 - "$SORTIE" "$LANGUE" <<'PY'
import json, sys, pathlib
sortie, langue = pathlib.Path(sys.argv[1]), sys.argv[2]
phrases = set()
for f in [f'outils/voix/phrases-{langue}.json'] + (['outils/voix/phrases-quigagne.json'] if langue == 'fr' else []):
    phrases |= {p['cle'] for p in json.load(open(f))}
cles = sorted(f.stem for f in sortie.glob('*.mp3'))
(sortie / 'voix.json').write_text(json.dumps(cles) + '\n')
print(f'{len(cles)} enregistrements ; sans enregistrement : {sorted(phrases - set(cles)) or "aucune"} ; en trop : {sorted(set(cles) - phrases) or "aucun"}')
PY
du -sh "$SORTIE"
