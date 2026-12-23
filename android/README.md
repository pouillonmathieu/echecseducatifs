# L'application Android

L'application « Pom'chess » : tout le site, embarqué dans
l'application. Les jeux marchent sans connexion ; Internet ne sert qu'aux comptes facultatifs (serveur Supabase, voir le
README du dépôt), la connexion avec Google passe par la fenêtre de Google d'Android (`ConnexionGoogle.java`, voir le README du dépôt pour le client OAuth « Android » à déclarer), et celle avec Meta ou LinkedIn revient à l'application par `pomchess://connexion` ; les réglages et les
records restent sur le téléphone. Android 7.0 ou plus récent.

## L'installer sur un téléphone

À chaque modification du site sur `main`, GitHub reconstruit l'application (`.github/workflows/android.yml`) et la
publie ici : <https://github.com/pouillonmathieu/echecseducatifs/releases/tag/android>.
Sur le téléphone, télécharger `pomchess.apk`, l'ouvrir et accepter l'installation (Android demande
d'autoriser le navigateur à installer des applications). Une nouvelle version s'installe par-dessus l'ancienne :
les réglages sont gardés.

## Comment elle est faite

- `app/build.gradle` copie le site (`index.html`, `css/`, `js/`, `jeux/`, `aventure/`, `compte/`, `enseignant/`,
  `confidentialite.html`, `en/`…) dans l'application à chaque
  construction : rien à recopier à la main, l'application suit le site. Les fichiers `.gz` (tables de « Capture le
  roi ») y sont rangés en `.gzip`, car Android décompresserait les `.gz` et changerait leur nom.
- `MainActivity.java` affiche le site dans une WebView, à l'adresse `https://appassets.androidplatform.net/assets/site/`
  (WebViewAssetLoader) : une vraie adresse, pour que tout marche comme sur le site. Elle ouvre la page d'accueil dans
  la dernière langue utilisée (sinon celle du téléphone), gère le bouton retour, ouvre les liens vers d'autres sites
  (Lichess, Wikimedia…) dans le navigateur, sert les polices Grandstander et Mali depuis l'application (`assets/appli/polices`,
  licence SIL OFL) à la place de Google Fonts, et laisse les barres du système prendre la couleur du fond de la page.
- `assets/appli/appli.js` est ajouté dans le `<head>` de chaque page : il donne aux pages un `speechSynthesis` qui
  utilise la voix du téléphone (`Voix.java`, TextToSpeech), pour « Comment ça s'appelle ? » et « À l'aveugle », un
  `SpeechRecognition` qui utilise la reconnaissance vocale du téléphone (`Dictee.java`, SpeechRecognizer) pour la
  dictée des coups de « À l'aveugle », et transmet la couleur du fond (thème clair ou sombre). La permission du micro
  (RECORD_AUDIO) n'est demandée que la première fois qu'on touche le micro ; la reconnaissance est faite par le
  service du téléphone (souvent l'appli Google), pas par l'application elle-même.
- Le moteur d'échecs de « À l'aveugle » (Stockfish, fichier `.wasm`) est servi avec le type `application/wasm`.
- Si le moteur web du téléphone (« Android System WebView ») est plus ancien que Chrome 90, un message propose de le
  mettre à jour depuis le Play Store (avec un moteur trop ancien, l'échiquier ne s'afficherait pas). Dans
  l'application, le pied de page de l'accueil dit « Les réglages restent sur ce téléphone ».
- L'icône : la tête et le chapeau de Pom', sur le fond clair des pages (`app/src/main/res/mipmap-*`). Pour le Play Store,
  `icone-512.png` est zoomée : la tête et le chapeau remplissent le carré (9 % de marge, Google arrondit les coins).
  Refaite depuis le dessin vectoriel : `node outils/logos/vitrine/tete-pom.js /tmp/pom.png` puis
  `python3 outils/logos/vitrine/icone.py /tmp/pom.png`.
- L'image de présentation du Play Store (1024 × 500) : `vitrine-1024x500.png`, l'illustration de l'aventure
  (`aventure/vignette.webp`) avec le nom et « Apprends les échecs en t'amusant ! ». Refaite avec
  `outils/logos/vitrine/` (`vitrine.html`, capturée par `node rendre.js` lancé dans ce dossier).
- Les captures du Play Store (`captures-play/`) : 8 pour le téléphone (`tel-*.jpg`, 1080 × 1920) et 6 pour les
  tablettes 7 et 10 pouces (`tab-*.jpg`, 2880 × 1620, en paysage), chaque écran dans un cadre vert avec une légende.
  Version anglaise : `en-tel-*.jpg`, `en-tab-*.jpg` et `vitrine-1024x500-en.png` (`LANGUE=en` pour les scripts,
  `node rendre.js en` pour l'image de présentation). Refaites avec `outils/logos/vitrine/captures.js` puis `cadres.js`
  (mode d'emploi en tête des fichiers).
- Les textes de la fiche (descriptions courte et complète, français et anglais) : `fiche-play.md`.

## Vérifications faites

Dans un téléphone Android 11 simulé (sans accélération : la seule possible ici) : l'application s'installe, s'ouvre
sur l'accueil (police du site, contenu sous la barre d'état), ouvre un jeu, revient avec le bouton retour, rouvre dans
la dernière langue choisie, et prévient que le moteur web est trop ancien (version 83 sur cette image, sans mise à
jour). Le jeu lui-même n'a pas pu y être vu, à cause de ce vieux moteur. La voix, la police et la couleur du fond ont
été vérifiées dans Chromium, avec un pont Android simulé.

## La construire soi-même

Avec le SDK Android (variable `ANDROID_HOME`) et Java 17 ou plus :

```bash
cd android
./gradlew assembleRelease
```

L'APK est dans `app/build/outputs/apk/release/`.

## Identifiant

L'application s'appelle `app.pomchess` pour Android et le Play Store (`applicationId` dans `app/build.gradle`) :
il ne pourra plus changer une fois l'application publiée. Le paquet Java (`namespace`, dossier
`io/github/pouillonmathieu/echecs`) garde l'ancien nom, sans effet pour les utilisateurs. Jusqu'en décembre 2026,
l'APK s'appelait `io.github.pouillonmathieu.echecs` : un téléphone qui l'a installé garde l'ancienne application à
côté de la nouvelle (la désinstaller à la main).

## Signature

Les APK sont signés avec la **clé de test** du projet (`cle-de-test.jks`, mot de passe `echecs-test`, écrit dans
`app/build.gradle`). Elle n'est pas secrète : elle sert seulement à ce qu'une nouvelle version s'installe par-dessus
l'ancienne, quelle que soit la machine qui l'a construite. Pour le Play Store, la construction utilise la vraie clé
(la clé d'importation, gardée secrète) si les variables `CLE_FICHIER`, `CLE_MOT_DE_PASSE` et `CLE_ALIAS` sont
données.

## Le bundle pour le Play Store

Le Play Store demande un `.aab` (`./gradlew bundleRelease`) signé avec la clé d'importation. Le workflow
`.github/workflows/play-store.yml` le fabrique, à la main seulement : *Actions → Bundle Play Store → Run workflow*,
puis télécharger `pomchess-aab` en bas de la page du résultat et le déposer dans la Play Console. Il n'est jamais
publié dans les releases du dépôt.

- La clé vient de trois secrets du dépôt (*Settings → Secrets and variables → Actions*) : `CLE_BASE64` (le fichier
  `.jks` en base64 : `base64 -w0 pomchess-upload.jks`), `CLE_MOT_DE_PASSE` (le même pour le fichier et la clé),
  `CLE_ALIAS`. S'il en manque un, le workflow s'arrête : un bundle signé avec la clé de test (publique) ne doit jamais
  partir sur le Play Store.
- Le numéro de version est celui de la construction (1, 2, 3…), ou celui qu'on tape dans « numero » ; le Play Store
  refuse un numéro déjà envoyé.
- Vérifié ici : `bundleRelease` avec une clé d'essai donne un `.aab` signé par cette clé, identifiant `app.pomchess`,
  version `1.<numéro>`.

La procédure complète (compte développeur, fiche, test fermé de 14 jours, mises à jour) est dans le document
« Publier Pom'chess sur le Play Store ». Le Play Store demande aussi une politique de confidentialité et, pour une
application destinée aux enfants, de remplir le questionnaire « Familles ».
