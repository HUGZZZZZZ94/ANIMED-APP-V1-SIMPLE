# Audit de sécurité du front-end ANIMED (premier passage)

Date : 13 décembre 2026 · Branche : `securite/audit-front` · Périmètre : application Expo / React Native (iOS, Android, web).

> **Contexte décisif :** l'application est un **prototype sans serveur**. Les données sont simulées en mémoire (`src/lib/*.ts`, `src/data/mock.ts`). Il n'existe ni API réelle, ni base de données, ni paiement réel, ni environnement de production dans ce dépôt. Les contrôles ajoutés ici protègent le prototype et **servent de spécification** au serveur, qui devra les refaire : un contrôle côté application peut toujours être contourné.

## 1. Cartographie

| Élément | Constat |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19, Expo Router (navigation par fichiers), TypeScript strict, react-native-web pour le web |
| Routes | 37 écrans dans `app/`. Compte, vente, achat, messagerie, commandes et paramètres sont réservés aux membres connectés (`AuthGate`). Accueil, Découvrir, recherche, fiches article / membre / commission et pages d'information sont publics, leurs actions demandant la connexion |
| Routes sensibles | `checkout/[id]` (paiement), `edit-listing/[id]` (annonce), `orders`, `shipping-label/[id]`, `payment-account`, `address`, `settings` (suppression de compte), `chat/[id]` |
| Administration / espace pro | **Aucune route d'administration ni espace professionnel** dans le code : rien à exposer pour l'instant |
| Appels API | Un seul point d'entrée : `apiFetch` (`src/lib/security.ts`), utilisé par `push.ts` et `tracking.ts`. Inactif tant que `EXPO_PUBLIC_ANIMED_API_URL` n'est pas défini |
| Authentification | Simulée (`src/lib/auth.ts`) : connexion Apple / Google / e-mail sans vérification réelle, jeton de session en mémoire, envoyé dans l'en-tête `Authorization` |
| Stockage local | Aucun : ni `localStorage`, ni `sessionStorage`, ni cookie, ni AsyncStorage |
| Services externes | Stripe, Mondial Relay et notifications push : simulés. Aucun appel réseau réel |
| Dépendances | 27 dépendances de production, toutes de l'écosystème Expo / React Native |

## 2. Vulnérabilités détectées : 10

Répartition : **CRITIQUE 1** (hors code : avant mise en ligne) · **ÉLEVÉ 1** · **MOYEN 5** · **FAIBLE 3**. **6 corrigées**, 4 relèvent du serveur ou de l'hébergement.

### Corrigées dans cette branche

| # | Criticité | Fichier (avant correction) | Vulnérabilité | Scénario d'exploitation | Correction |
|---|---|---|---|---|---|
| 1 | ÉLEVÉ | `app/checkout/[id].tsx:84` et `:136` | Montant de la commande calculé par l'écran et transmis tel quel à `placeOrder` | Avec un serveur qui reprendrait ce schéma, un client modifié paierait le montant de son choix | Nouveau module `src/lib/checkout.ts` : `quoteOrder` recalcule le montant à partir de l'article, de l'offre acceptée, des frais, de la livraison et du code promo ; `submitOrder` refait les contrôles. L'écran n'envoie plus de montant |
| 2 | MOYEN | `app/checkout/[id].tsx` | Achat de sa propre annonce possible en saisissant `/checkout/<id>` | Faux volume de ventes, fausses évaluations | `purchaseBlocker` : l'achat de sa propre annonce et d'un article déjà vendu est refusé, à l'affichage et au moment du paiement |
| 3 | MOYEN | `src/lib/social.ts:146` et `:154` | `updateArticle` et `deleteArticle` sans contrôle du propriétaire (seul l'écran bloquait) | Modifier le prix ou supprimer l'annonce d'un autre membre en appelant la fonction directement | `isMyArticle` : seul le vendeur connecté modifie ou supprime son annonce |
| 4 | MOYEN | `src/lib/orders.ts:64` et `:72` | `confirmOrder` et `openDispute` sans contrôle de l'acheteur ni du statut ; note non bornée | Un vendeur confirme sa propre vente ou fausse sa note moyenne (note de 99) ; litige ouvert sur une commande d'un autre | Seul l'acheteur d'une commande livrée (pendant les 48 h) répond ; note entière de 1 à 5 ; textes limités à 1 000 caractères |
| 5 | MOYEN | `src/lib/orders.ts:111` | `downloadFile` sans contrôle de l'acheteur | Télécharger un patron depuis une vente au lieu d'un achat | Téléchargement réservé aux commandes d'achat |
| 6 | FAIBLE | `app/(tabs)/sell.tsx:259`, `app/edit-listing/[id].tsx:43` | Prix lu avec `parseFloat` : « -5 », « 1e9 » ou « 12abc » acceptés | Annonce à prix négatif ou absurde, frais faussés | `parsePrice` (`src/lib/pricing.ts`) : format strict, de 1 € à 10 000 €, 2 décimales au plus |
| 7 | FAIBLE | `src/lib/push.ts:113` | Sur le web, un clic sur une notification ouvrait son lien sans le valider (les notifications mobiles l'étaient déjà) | Redirection vers un chemin inattendu si un lien malveillant entrait dans une notification | Validation par `isInternalPath`, comme sur mobile |

### Non corrigées : intervention serveur ou hébergement nécessaire

| # | Criticité | Où | Vulnérabilité | Correctif proposé |
|---|---|---|---|---|
| 8 | **CRITIQUE avant mise en ligne** | `src/lib/auth.ts` | Authentification simulée : n'importe qui « se connecte » sans preuve d'identité | Brancher Supabase Auth (ou équivalent) : connexion Apple / Google réelle, jeton court et renouvelé, stocké avec `expo-secure-store` sur mobile. **Ne pas publier l'application avant** |
| 9 | MOYEN | `src/lib/checkout.ts` | Codes promo écrits dans l'application, donc lisibles dans le code livré | Table `promo_codes` côté serveur ; l'application envoie seulement le code saisi |
| 10 | MOYEN | hébergement web | Aucun en-tête de sécurité HTTP (CSP, HSTS…) pour la version web | Configuration Infomaniak : section 5 |

Dépendances (`npm audit`) : 6 alertes **modérées** en production :
- `css-what` via `react-native-svg` : l'application n'affiche que ses propres images SVG, pas de SVG fourni par un utilisateur ;
- `minimatch` via `@expo/fingerprint` : outil de build, non exécuté dans l'application.

La correction automatique proposée (`npm audit fix --force`) **rétrograde** Expo en version 52 et react-native-svg en version 10 : elle casserait l'application. Je ne l'ai pas appliquée. À surveiller lors des mises à jour d'Expo (`npx expo install --fix`).

## 3. Points vérifiés sans anomalie

- **XSS** : aucun `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` ni WebView. Tous les contenus utilisateur (annonces, profils, messages, blog, avis) sont affichés dans des composants `<Text>`, qui échappent le texte. Le HTML n'est jamais interprété.
- **Injections** : aucune expression régulière construite à partir d'une saisie. Les champs sont limités en longueur (`TextInput`), et les messages sont nettoyés (`cleanText`).
- **Paramètres d'URL** : chaque identifiant inconnu mène à l'écran « Introuvable » (`findArticle`, `findMember`). Le paramètre `from` n'accepte que des valeurs fixes (`action`, `sell`), il n'y a donc pas de redirection ouverte.
- **Conversations** : un identifiant de conversation n'est cherché que parmi celles du membre connecté ; un identifiant étranger mène à « Introuvable ».
- **Pièces jointes** : nombre, poids et durée des vidéos limités (`ChatMedia.tsx`, `PhotoPicker.tsx`, patrons dans `sell.tsx`).
- **Secrets** : aucune clé, aucun secret ni fichier `.env` dans le dépôt. Le code web généré (`npx expo export`) ne contient aucun motif de clé (Stripe `sk_`, AWS, clé privée, jeton JWT) et aucune source map.
- **Appels API** : HTTPS obligatoire, délai maximal, `credentials: 'omit'` (pas de cookie), jeton dans l'en-tête `Authorization`. Les erreurs serveur affichent seulement un code HTTP, jamais le contenu de la réponse.
- **CSRF** : l'authentification se fait par jeton dans l'en-tête, sans cookie, donc pas de CSRF possible. Si le serveur choisit des cookies : `HttpOnly; Secure; SameSite=Lax` plus un jeton anti-CSRF.
- **Données sensibles** : aucun journal `console.*` ; détail des erreurs affiché seulement en développement (`ScreenStates.tsx`) ; sauvegarde Android désactivée (`allowBackup: false`).
- **Liens externes** : aucune ouverture de lien externe (`Linking.openURL` absent).

## 4. Corrections à faire côté serveur (reprendre les règles testées)

Le fichier `src/lib/__tests__/authorization.test.ts` décrit chaque règle. Côté serveur, il faut :

1. Créer le paiement Stripe (PaymentIntent) **sur le serveur**, avec le montant recalculé selon `quoteOrder`. Le webhook Stripe signé est la seule source du statut « payé » ; ne jamais croire un statut envoyé par l'application ni une redirection de retour de paiement.
2. Utiliser Stripe Connect pour les vendeurs : la clé secrète (`sk_…`) reste sur le serveur ; l'application ne reçoit que la clé publique et le `client_secret` du paiement en cours.
3. Mettre des règles d'accès (RLS) sur chaque table : annonces modifiables par leur vendeur, commandes visibles par l'acheteur et le vendeur, messages par les deux participants.
4. Contrôler chaque action de commande (confirmation, litige, téléchargement) : acheteur, statut et délai, comme dans `orders.ts`.
5. Livrer les patrons par lien signé de courte durée, et vérifier que le fichier appartient au patron acheté.
6. Valider les prix (de 1 € à 10 000 €), les longueurs et les fichiers (type réel, pas seulement l'extension).
7. Limiter le nombre de requêtes (connexion, messages, offres) et journaliser les actions sensibles sans données personnelles.

## 5. Configuration Infomaniak (version web) : à appliquer par l'hébergeur, non déployée

Ce fichier `.htaccess`, placé à la racine du site exporté (`npx expo export --platform web`), est **à tester d'abord sur un environnement de préproduction** :

```apache
<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "DENY"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(self)"
  # react-native-web injecte des styles en ligne : 'unsafe-inline' est nécessaire pour style-src seulement.
  # Ajouter à connect-src le domaine de l'API ANIMED, et https://js.stripe.com aux script-src et frame-src une fois Stripe branché.
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
</IfModule>
# Toutes les adresses renvoient vers l'application (sortie web « single »)
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ /index.html [L]
```

Activer aussi « Forcer HTTPS » et le certificat Let's Encrypt dans le Manager Infomaniak.

## 6. Tests effectués

| Vérification | Résultat |
|---|---|
| `npx tsc --noEmit` | aucune erreur |
| `npx expo lint` | aucune erreur ni alerte |
| `npx jest` | 5 suites, **62 tests réussis** (30 tests de sécurité ajoutés dans `authorization.test.ts`) |
| Les tests détectent bien les failles | contrôles retirés temporairement de `social.ts` et `orders.ts` : 5 tests échouent ; contrôles remis : tout repasse |
| Build web (`npx expo export --platform web`) | réussi ; aucun secret ni source map dans le code généré |
| Parcours sur émulateur Android | paiement d'un article (récapitulatif et total inchangés : 116,49 €), achat de sa propre annonce (refusé), modification de l'annonce d'un autre membre (refusée) |
| `npm audit` | 6 alertes modérées en production (section 2), non corrigées |

## 7. Niveau de sécurité global du front-end

**Bon pour un prototype, insuffisant pour une mise en ligne.**

- Le code de l'application ne présente pas de faille classique (XSS, injection, secret exposé, redirection ouverte, stockage non protégé), et ses règles métier sont maintenant contrôlées et testées.
- **Limites de cette évaluation** :
  - aucun serveur n'existe, donc l'essentiel de la sécurité réelle (authentification, autorisations, paiements, stockage des fichiers) n'a pas pu être testé ;
  - pas de test d'intrusion ;
  - l'application iOS n'a pas été testée ;
  - les dépendances ont été évaluées avec `npm audit` uniquement.
- La note réelle de la plateforme dépendra du serveur et de la section 4.
