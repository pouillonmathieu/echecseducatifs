# La voix de Pom'

Dans l'aventure, Pom' lit à voix haute ce qu'il dit, pour les enfants qui ne lisent pas encore : les leçons
(`aventure/lecon.js`) et les tutoriels des jeux (`tutoriel()` dans `js/aventure.js`). Sa voix lit aussi les mots
français de « Comment ça s'appelle ? » (`jeux/mots/termes.js`) et les coups d'« À l'aveugle », faits de morceaux
mis bout à bout (« Cavalier prend » + « F 3 » + « échec » : `morceaux()` dans `jeux/aveugle/voix.js`, joués à la
suite par `Parole.enchainer`, avec Web Audio).

Chaque phrase est enregistrée une fois pour toutes avec la voix « Benjamin » d'ElevenLabs (en anglais : « Daniel -
Warm, Clear & Dynamic Guide », `ynTHHllfDmGsZ3G8QJt9`, voix britannique ; modèle `eleven_v4`,
crédit « Voix de Pom' : ElevenLabs » en bas de la carte et des leçons). Licence : toutes les phrases ont été
réenregistrées le 14 décembre 2026 avec l'offre payante Starter (et les 98 phrases anglaises enregistrées le même jour), qui permet un usage commercial (les prises faites
avant, avec l'offre gratuite, ne le permettaient pas, même après passage à une offre payante). Ce droit vaut pour
les prises faites pendant l'abonnement : toute nouvelle phrase doit donc être enregistrée avec une offre payante
active (ne pas mélanger avec d'anciennes prises gratuites). Les
fichiers sont dans `aventure/voix/<langue>/<clé>.mp3`. La clé vient du texte lui-même : le texte sans balises ni
émojis, espaces réduits, passé dans fnv1a 32 bits. `aventure/voix/<langue>/voix.json` liste les clés enregistrées.

`js/parole.js` calcule la clé de chaque phrase à dire. Si elle est dans `voix.json`, il joue le fichier ; sinon, il
se rabat sur la synthèse vocale du navigateur (ou la voix du téléphone dans l'application Android). Une phrase
modifiée sans être réenregistrée est donc toujours lue, mais avec l'ancienne voix.

## Ce qu'on fait dire

`phrases-fr.json` donne, pour chaque phrase, le texte du site (`texte`, d'où vient la clé) et ce qu'on fait dire à
la voix (`dit`). Seuls, les chiffres et les lettres sont lus en anglais : on les écrit comme ils se prononcent
(« A 1 » se dit « Ah un », « E 4 » « Eux quatre », « H 8 » « Hache huit », « 5 parties » « cinq parties »). Essais
ratés : « euh » rend la voix hésitante, « effe » et « ache » sont lus « effé » et « haché » ; « eux », « ef » et
« hache » marchent. « Eux un » est écrit « Eux, un » pour éviter la liaison (« eux-z-un »). Le début d'un coup se
dit en suspens (« Cavalier, »), la fin en descendant (« Ef trois. »).

En anglais, les coups d'« À l'aveugle » se disent « Knight takes » + « F 3 » + « check », « Pawn E takes » + « D 5 »,
« Castles kingside », « promotes to a queen » (mêmes morceaux qu'en français, `morceaux()` dans
`jeux/aveugle/voix.js`). Les lettres restent telles quelles, les chiffres en toutes lettres (« F three. ») : essai
fait, « A one. » est bien lu « ay one », alors que l'orthographe « Ay » est lue « I ». La voix est britannique :
« pawn » se dit comme « porn » et « castles » « kahssels », c'est normal (la vérification par reconnaissance
vocale, réglée sur l'américain, les écrit ainsi).

Pour économiser les crédits, on peut enregistrer plusieurs phrases d'un coup, séparées par une ligne vide, puis
couper la prise avec `outils/voix/decouper.py` : au milieu des pauses, ou, si la voix enchaîne trop vite, avec les
mots horodatés de la transcription ElevenLabs (`--mots` ; elle coûte des crédits, à peu près autant que
la prise), ou en choisissant les pauses les plus longues
qui donnent des morceaux de durée plausible.

## Après avoir changé un texte de Pom'

1. `python3 outils/voix/phrases.py` (ou `… en` pour l'anglais) réécrit `phrases-fr.json` : toutes les phrases à
   enregistrer, avec leur clé. Les variables (`${DEFIS}`, `${moi}`…) sont remplacées par leurs valeurs possibles.
2. Enregistre les phrases nouvelles (celles dont la clé n'a pas de fichier) avec la voix Benjamin
   (`F9KUTOne5xOKqAbIU7yg`, ou Daniel `ynTHHllfDmGsZ3G8QJt9` en anglais), et range chaque prise brute sous le nom `<clé>.mp3` dans un dossier.
3. `outils/voix/preparer.sh <ce dossier> fr` coupe les silences, égalise le volume, compresse (mono 56 kb/s) vers
   `aventure/voix/fr/` et réécrit `voix.json`. Il dit s'il manque des phrases ou s'il y a des fichiers en trop
   (ceux d'une phrase qui n'existe plus : on peut les supprimer).

## La mer rouge : la voix des pions

Dans « La mer rouge » (`jeux/mer/mer.js`), Pom' répond avec la voix Benjamin, mais la question des pions (« Petit
poisson, peut-on traverser la mer rouge ? ») est dite par une petite fille (`"voix": "pions"` dans
`phrases-fr.json`). ElevenLabs refuse de créer une voix d'enfant, et sa bibliothèque n'en a pas en français : on
prend la voix « Emilie - Pro » (`i6ke7jvmGEVUyV4zjSaT`, `eleven_v4`), avec la consigne
`[playful, childlike, cheerful]` devant le texte, puis on la monte d'un ton, timbre compris :

    ffmpeg -i prise.mp3 -af "asetrate=44100*1.122,aresample=44100,atempo=0.891" 98d26d24.mp3

En anglais, la bibliothèque a des voix de petite fille : la question (« Little fish, may we cross the Red Sea? »)
est dite par « Lulu Lollipop » (`ocZQ262SsZb9RIxcQBOj`, même consigne), sans changer le ton ; Pom' répond avec
Daniel.

Le jeu ne joue les enregistrements que si le navigateur permet déjà le son (`Parole.sonPermis`) : la première
question vient avant tout toucher, elle est alors dite par la synthèse vocale.

Une réponse dont le texte affiché change (« Il y avait 7 cases possibles ») se dit avec une phrase fixe
(« Bravo ! Voici toutes les cases possibles. ») : une seule prise suffit.

## Un début de phrase qui monte doucement

Les fichiers n'ont pas de fondu : la normalisation (`loudnorm`) applique un gain constant (vérifié sur les prises). Mais
beaucoup d'appareils mettent leur sortie audio en veille après quelques secondes de silence et la réveillent en douceur
au son suivant : dans un tutoriel, entre deux étapes, le début de la phrase montait. `js/parole.js` garde donc la sortie
éveillée pendant qu'on parle et 30 s après (un souffle inaudible à −90 dB en boucle, Web Audio : `eveiller`), et dès le
début d'une visite guidée (`Parole.eveiller`, appelé par `Aventure.visiter`).

## Texte affiché mais pas lu

Dans un texte de tutoriel, `<span class="sans-voix">…</span>` est affiché (en petit, sur une ligne à part) mais pas lu :
`phrases.py` l'enlève de la phrase à enregistrer, et `js/aventure.js` (visiter) de la phrase lue.


## Qui gagne ? : les explications des positions

Les explications sont longues (plus de 100 000 caractères pour les 400 positions) : seules celles de quelques positions
vérifiées par le coach sont enregistrées, **phrase par phrase** (une phrase qui revient, comme « Le matériel est égal. »,
n'est enregistrée qu'une fois). `jeux/quigagne/quigagne.js` (`lireExplication`) découpe l'explication de la même façon et
enchaîne les phrases enregistrées (`Parole.enchainer`, avec une pause de 0,3 s) ; s'il en manque une (texte corrigé
depuis, position pas enregistrée, explication anglaise), la synthèse vocale lit tout le texte.

    python3 outils/voix/quigagne.py 14            # 14 positions vérifiées par niveau (ou 4 nombres : facile moyen difficile expert)

choisit les positions (les textes les plus courts parmi les vérifiées), écrit `phrases-quigagne.json` (`cle`, `texte`
affiché, `dit` : ce qu'on fait lire à la voix) et `positions-quigagne.json`. Dans `dit`, les coups et les cases sont
écrits en toutes lettres, comme dans « À l'aveugle » : `Dxh5` → « Dame prend hache cinq », `Cbc6` → « Cavalier bé, cé
six », `fxe6` → « ef prend eux six », `Dd5+` → « Dame dé cinq, échec », `e1` → « eux, un » (sans liaison), deux coups
à la suite séparés par une virgule, « la colonne a » → « la colonne ah ». Le découpage en phrases : après `.`, `!`, `?`
ou `…` (le guillemet fermant reste avec sa phrase), quand la suite commence par une majuscule ou « ; il doit rester le
même dans les deux fichiers.

Enregistrement (janvier 2027, 160 phrases, 56 positions, environ 13 300 crédits) : des prises d'environ 1 000
caractères (les `dit` séparés par une ligne vide), voix Benjamin, `eleven_v4`, une seule génération par prise. Chaque
prise est coupée en phrases grâce à une transcription locale (faster-whisper, modèle `small`, mots horodatés) alignée
sur le texte attendu : la coupe tombe au plus calme entre le dernier mot d'une phrase et le premier de la suivante (les
silences seuls ne suffisent pas, Benjamin fait parfois des pauses plus longues au milieu d'une phrase qu'entre deux
phrases). La même transcription sert à vérifier chaque morceau, surtout les coups et les cases. Puis
`preparer.sh <dossier des morceaux> fr`, comme pour les autres phrases.

Si le coach corrige le texte d'une position enregistrée, ses phrases changées ne sont plus trouvées : la position est lue
par la synthèse vocale jusqu'à ce qu'on les réenregistre.
