# Sécurité ANIMED

Aucune application n'est inattaquable. La sécurité se joue surtout **sur le serveur** : une personne malveillante peut ignorer l'app et appeler l'API directement. Tout ce que l'app vérifie (formats, tailles, droits) doit donc être revérifié côté serveur.

## Déjà en place dans l'app

| Protection | Où |
|---|---|
| Mots de passe robustes à l'inscription et au changement (12 caractères, majuscule, minuscule, chiffre, caractère spécial, recommandation CNIL) | `src/lib/security.ts`, `app/auth.tsx`, `app/change-password.tsx` |
| Connexion : aucun indice sur l'existence d'un compte | `app/auth.tsx` |
| Longueur maximale sur tous les champs (2 000 caractères par défaut) | `src/components/TextInput.tsx` |
| Messages nettoyés (caractères invisibles et d'inversion de texte, utilisés pour maquiller des liens) | `cleanText`, `src/lib/store.ts` |
| Alerte anti-arnaque quand un message contient un IBAN, un téléphone, un e-mail, un moyen de paiement externe ou un lien hors ANIMED | `src/components/ChatComposer.tsx` |
| Taille des fichiers limitée (photos 15 Mo, vidéos 100 Mo, patrons 30 Mo) | `PhotoPicker`, `ChatMedia`, `sell.tsx` |
| Appels serveur en HTTPS obligatoire, délai maximal, jeton de session dans l'en-tête, aucun identifiant de membre envoyé dans la requête | `apiFetch` dans `src/lib/security.ts` |
| Jeton de session oublié à la déconnexion | `src/lib/auth.ts` |
| Pas de sauvegarde automatique des données de l'app sur Google Drive (Android) | `app.json` → `android.allowBackup: false` |
| Suppression de compte conforme RGPD | `src/lib/deleteAccount.ts` |
| Membres bloqués et signalements | `src/lib/store.ts` |

## À faire quand le serveur sera branché (obligatoire avant la mise en ligne)

### Comptes et sessions
- Utiliser un service d'authentification éprouvé (Supabase Auth), ne jamais stocker de mot de passe soi-même.
- Limiter les tentatives de connexion (ex. 5 essais, puis attente croissante) et prévenir par e-mail en cas de connexion depuis un nouvel appareil.
- Stocker le jeton de session avec `expo-secure-store` (trousseau iOS / Keystore Android), jamais en clair.
- Sessions courtes avec renouvellement, invalidées à la déconnexion, au changement de mot de passe et à la suppression du compte.
- Double authentification pour les comptes administrateurs (et proposée aux membres).

### Base de données (Supabase)
- **Row Level Security activée sur toutes les tables** : chaque membre ne lit et ne modifie que ses propres données (brouillons, messages, commandes, adresse…).
- La clé `service_role` reste uniquement sur le serveur. Les variables `EXPO_PUBLIC_*` sont visibles par tout le monde dans l'app : n'y mettre **aucun secret**.
- Recalculer côté serveur les prix, frais et totaux, ne jamais faire confiance au montant envoyé par l'app.
- Requêtes paramétrées uniquement (aucune concaténation de texte dans du SQL).
- Sauvegardes chiffrées, testées régulièrement.

### Paiements (Stripe)
- Aucune donnée bancaire ne transite par ANIMED : Stripe Checkout et Stripe Connect s'en chargent.
- Vérifier la signature de chaque webhook Stripe (`Stripe-Signature`).
- Clés Stripe secrètes uniquement sur le serveur.

### Fichiers (photos, vidéos, patrons)
- Stockage privé, accès par liens signés et temporaires (les patrons achetés en particulier).
- Revérifier sur le serveur le type réel du fichier (pas seulement son extension) et sa taille.
- **Retirer les métadonnées EXIF des photos** (elles peuvent contenir la position GPS du domicile).
- Analyse antivirus des fichiers déposés.

### API et hébergement
- HTTPS partout avec HSTS ; limite de requêtes par adresse IP et par compte (anti-robots, anti-spam).
- Pour la version web : en-têtes `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`.
- Messages d'erreur génériques (pas de détails techniques renvoyés à l'app).
- Journaux de sécurité (connexions, changements de mot de passe, suppressions) sans mot de passe ni donnée bancaire, conservés 1 an.

### Modération et arnaques
- Détection serveur des messages qui renvoient hors ANIMED (même règles que l'app, plus des listes de liens malveillants).
- Traitement des signalements, suspension des comptes frauduleux.

### Organisation
- Mettre à jour les dépendances régulièrement (`npx expo install --fix`, `npm audit`).
- Faire réaliser un test d'intrusion par un prestataire avant le lancement.
- Prévoir la procédure en cas de fuite de données : notification à la CNIL sous 72 h (RGPD, art. 33) et aux membres concernés.
- Tenir le registre des traitements et nommer un responsable des données personnelles.

## Dépendances

`npm audit` signale 6 failles « modérées ». Elles viennent d'outils utilisés pendant le développement (`minimatch` via `@expo/fingerprint`) et de la lecture des fichiers SVG (`css-what` via `react-native-svg`). Elles ne concernent pas les données des membres. La correction proposée par npm reviendrait à d'anciennes versions incompatibles : il faut attendre les mises à jour d'Expo, et ne pas lancer `npm audit fix --force`.
