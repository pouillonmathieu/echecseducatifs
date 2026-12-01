#!/usr/bin/env python3
"""La liste de tout ce que Pom' dit à voix haute dans l'aventure (leçons et tutoriels), pour fabriquer les fichiers
audio (outils/voix/LISEZMOI.md). Lit aventure/lecon.js et le tutoriel de js/aventure.js, remplace les quelques
variables par leurs valeurs possibles, et écrit outils/voix/phrases-<langue>.json : [{"cle": …, "texte": …}].
La clé est celle que calcule js/parole.js : le texte sans balises ni émojis, espaces réduits (fnv1a 32 bits)."""
import json, re, sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
LANGUE = sys.argv[1] if len(sys.argv) > 1 else 'fr'
EN = LANGUE == 'en'

# une chaîne JS : '…' ou `…`
CHAINE = r"""('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)"""
APPEL_T = re.compile(r"\bt\(\s*" + CHAINE + r"\s*,\s*" + CHAINE + r"\s*\)")

def js(s):
    return s[1:-1].replace("\\'", "'").replace('\\`', '`').replace('\\\\', '\\')

def normaliser(html):
    t = re.sub(r'<[^>]+>', '', html)
    t = t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&nbsp;', ' ')
    t = re.sub('[\U0001F300-\U0001FAFF☀-➿️]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

def fnv(t):
    h = 0x811c9dc5
    for o in t.encode('utf-16-le'):
        pass
    # comme en JS : sur les unités UTF-16
    h = 0x811c9dc5
    for i in range(0, len(b := t.encode('utf-16-le')), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')

def chaines(source, avant):
    """les t(fr, en) précédés (sur la même ligne) par l'un des motifs de `avant`"""
    res = []
    for ligne in source.splitlines():
        if not any(re.search(a, ligne) for a in avant):
            continue
        for m in APPEL_T.finditer(ligne):
            res.append(js(m.group(2) if EN else m.group(1)))
    return res

def deplier(t, valeurs):
    """remplace ${X} par chacune de ses valeurs possibles"""
    m = re.search(r'\$\{(\w+)\}', t)
    if not m:
        return [t]
    if m.group(1) not in valeurs:
        raise SystemExit(f'variable inconnue ${{{m.group(1)}}} dans : {t}')
    return [x for v in valeurs[m.group(1)] for x in deplier(t[:m.start()] + str(v) + t[m.end():], valeurs)]

lecon = (RACINE / 'aventure/lecon.js').read_text()
aventure = (RACINE / 'js/aventure.js').read_text()
tuto = aventure[aventure.index('function tutoriel('):]
tuto = tuto[:tuto.index('default: return null')]
DEFIS = re.search(r'const DEFIS = (\d+)', aventure).group(1)
REUSSITE = re.search(r'const REUSSITE = (\d+)', aventure).group(1)

textes = []
textes += chaines(lecon, [r'texte: t\(', r"questionPortee\('", r'question: t\(', r'explication', r"\$\('retour'\)\.(innerHTML|textContent) =", r'parler\('])
textes += chaines(tuto, [r'\bt\('])  # dans le tutoriel, tout est dit
valeurs = {'DEFIS': [DEFIS], 'REUSSITE': [REUSSITE], 'moi': ['les tours', 'les fous'] if not EN else ['']}
vus, phrases = set(), []
for t in textes:
    for x in deplier(t, valeurs):
        n = normaliser(x)
        if n and n not in vus:
            vus.add(n)
            phrases.append({'cle': fnv(n), 'texte': n})
sortie = RACINE / f'outils/voix/phrases-{LANGUE}.json'
sortie.write_text(json.dumps(phrases, indent=1, ensure_ascii=False) + '\n')
print(f'{len(phrases)} phrases, {sum(len(p["texte"]) for p in phrases)} caractères → {sortie.relative_to(RACINE)}')
