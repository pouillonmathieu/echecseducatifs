# Les e-mails de connexion

Les e-mails des comptes partent de **connexion@pomchess.app**, envoyés par **Brevo** (SMTP `smtp-relay.brevo.com`,
port 587), branché dans Supabase (*Authentication → Emails → SMTP Settings*). Domaine pomchess.app authentifié chez
Brevo (TXT `brevo-code`, DKIM, DMARC, SPF `include:spf.brevo.com` dans la zone DNS chez OVH). Le suivi des ouvertures et des
clics de Brevo ne peut pas être coupé sur l'offre gratuite (seulement pour les clients « Enterprise », sur demande) :
il est anonymisé (*Paramètres → Automations → E-mails transactionnels → Suivi*). Brevo fait passer le lien par son
serveur ; s'il posait problème, le code, lui, n'est jamais modifié.

Modèles à coller dans Supabase (*Authentication → Emails → Templates*, onglet « Source ») :

| Modèle Supabase | Fichier | Objet |
|---|---|---|
| Magic Link | `connexion.html` | `Ton code de connexion à Pom'chess` |
| Confirm signup | `inscription.html` | `Bienvenue sur Pom'chess : ton code de connexion` |

`{{ .Token }}` est le code à taper sur la page du compte (`verifyOtp`, type `email`), `{{ .ConfirmationURL }}` le lien.
Le code évite le problème du lien ouvert dans un autre navigateur ou sur un autre appareil (connexion PKCE : le lien
ne marche que dans le navigateur qui l'a demandé). `pom.png` (la tête de Pom', 192 px) est servi par le site.
