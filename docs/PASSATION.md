# ANIMED — Document de passation développeur

Ce document permet de reprendre le projet sans relire tout le code. Il décrit ce qui existe, où le trouver, ce qui est simulé et comment le brancher sur un vrai backend.

> **État du projet : prototype fonctionnel de l'app (front-end complet, back-end simulé).**
> Tous les écrans et parcours existent et sont utilisables. Aucune donnée n'est enregistrée : comptes, annonces, messages, commandes et paiements sont simulés en mémoire et repartent de zéro à chaque lancement.

---

## 1. Démarrer en 5 minutes

```bash
npm install
npx expo start          # QR code à scanner avec Expo Go (iOS / Android)
npx expo start --web    # version navigateur : http://localhost:8081
npm test                # tests unitaires (Jest)
npm run typecheck       # TypeScript
npm run lint            # ESLint
```

- Se connecter : Profil › « Continuer avec Apple » (connexion simulée, compte de démo « Alex », identifiant `m9`).
- Toujours ajouter un paquet avec `npx expo install <paquet>` (versions compatibles avec le SDK). Voir `AGENTS.md`.
- Les dossiers `ios/` et `android/` n'existent pas : ils sont générés (Continuous Native Generation). La configuration native se fait dans `app.json`.

## 2. Stack

| Domaine | Choix |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19 |
| Langage | TypeScript 6, mode `strict` |
| Navigation | Expo Router (routes typées, fichiers dans `app/`) |
| Plates-formes | iOS, Android, web (react-native-web) — une seule base de code |
| État | Stores maison en mémoire + `useSyncExternalStore` (aucune librairie d'état) |
| Tests | Jest + `jest-expo` |
| Police / couleurs | Bricolage Grotesque (titres) ; rouge `#CC392B`, crème `#FBF3E0` — `src/theme.ts` |

## 3. Organisation du code

```
app/                    Écrans (1 fichier = 1 route Expo Router)
  _layout.tsx           Pile racine, barre du bas des écrans empilés, gestion d'erreurs, polices
  (tabs)/               Les 5 onglets : index (Accueil), discover/, sell, messages, profile
  article/[id]          Fiche article          checkout/[id]       Paiement
  member/[id]           Profil public          chat/[id]           Conversation (article ou commission)
  orders, offers, favorites, drafts, my-listings, settings, edit-profile, …
src/components/         Composants réutilisables (ui.tsx = boutons, cartes, badges ; TabBarFooter ; BottomSheet…)
src/lib/                Logique métier et stores (voir §5)
src/data/               Données de démo (mock.ts), textes d'aide et textes légaux (legal/)
src/theme.ts            Couleurs, typographie, contours
docs/                   Ce document, SECURITE.md
```

Règle : seuls les écrans vont dans `app/` (tout fichier y devient une route). Les tests sont dans `src/lib/__tests__/`.

### Fonctionnement en couches

Chaque couche n'utilise que celles du dessous : **écrans** (`app/`) → **composants** (`src/components/`) → **logique et stores** (`src/lib/`) → **données** (`src/data/`).

- **Navigation** : `app/_layout.tsx` (pile racine : polices, barre du bas des écrans empilés, confirmations, gestion d'erreurs) ; `app/(tabs)/_layout.tsx` (5 onglets) ; `app/(tabs)/discover/_layout.tsx` (pile de Découvrir, liste des catégories toujours en dessous grâce à `anchor`).
- **Stores** : un fichier par domaine dans `src/lib/`, même modèle partout — un état en mémoire, des actions qui le modifient, un hook `useXxx()` (via `useSyncExternalStore`) qui met à jour les écrans abonnés. Aucune librairie d'état.
- **Règles métier** écrites une seule fois (`pricing.ts`, `orders.ts`…) : les écrans ne recalculent jamais un prix ou un statut.
- **Transverse** : `theme.ts` (visuel), `security.ts` (règles de sécurité), `TextInput` (longueur maximale), `ScreenStates` + `ErrorBoundary` (erreurs et liens morts).

### Catalogue des composants (`src/components/`)

| Domaine | Fichier | Rôle |
|---|---|---|
| Base | `ui.tsx` | `Button`, `Badge`, `Photo`, `ArticleCard`, `ArticleCarousel`, `SellerRow` (« Vendu par »), `SectionHeader`, `LikeButton`, `MiniAvatar`, `HomeFallback` (bouton Accueil sur lien direct) |
| | `Pressable.tsx` | Zone touchable avec fondu au toucher (remplace celle de React Native) |
| | `TextInput.tsx` | Champ de saisie avec longueur maximale par défaut (remplace celui de React Native) |
| | `Switch.tsx` | Interrupteur aux couleurs ANIMED |
| | `BottomSheet.tsx` | Feuille montant du bas (fenêtre centrée sur grand écran) |
| | `ToastView.tsx` | Confirmation au-dessus de la barre du bas |
| | `SwipeToDelete.tsx` | Ligne à glisser pour supprimer |
| | `ScreenStates.tsx` | `ScreenError` (erreur inattendue) et `NotFound` (contenu introuvable) |
| Navigation | `TabBarFooter.tsx` | Barre d'onglets, dessinée une fois pour les onglets et les écrans empilés |
| Formulaires | `FormValidation.tsx` | Champs obligatoires vides en rouge, défilement vers le premier |
| | `SelectField.tsx` | Liste déroulante simple ou multiple, avec ajout de valeur |
| Photos | `PhotoPicker.tsx` | Choix dans la galerie, rangée de photos en lecture seule |
| | `ListingPhotos.tsx` | Photos d'une annonce, triables par appui long |
| | `PhotoGallery.tsx` | Galerie de la fiche article |
| Catalogue | `CategoryBadge.tsx` | Icônes des 6 catégories |
| | `CreatorSeal.tsx` | Sceau et badge « Créateur ANIMED » |
| Connexion | `AuthGate.tsx` | Écran protégé : boutons Apple / Google / e-mail si non connecté |
| Messagerie | `ChatComposer.tsx` | Bulle de texte, zone de saisie, alerte anti-arnaque |
| | `ChatMedia.tsx` | Envoi et affichage des photos / vidéos |
| | `OfferSheet.tsx` | Saisie d'une offre ou contre-offre |
| | `NotificationsList.tsx` | Notifications (baisse de prix, vendu, nouvel article) |
| Commandes | `OrderSheets.tsx` | « Tout est OK » (évaluation) et litige |
| | `TrackingPanel.tsx` | Suivi Mondial Relay |
| | `PublishSheet.tsx` | Publication d'une annonce puis confirmation |
| Commissions | `CommissionCard.tsx` | Carte d'un service |
| | `CommissionsList.tsx` | Grille avec recherche, filtres, tris (écran `/commissions`) |
| | `CommissionChat.tsx` | Conversation d'une demande de commission |
| Profil | `ProfileHeader.tsx` | Bannière et photo ronde |
| | `BlogPostCard.tsx` | Publication du blog |
| | `SharePreviewSheet.tsx` | Aperçu avant partage d'un profil |
| Divers | `InfoPageView.tsx` | Page d'information à rubriques dépliables |

## 4. Parcours fonctionnels et fichiers concernés

| Parcours | Écrans | Logique |
|---|---|---|
| Catalogue, catégories, filtres | `(tabs)/index`, `(tabs)/discover/*`, `search` | `categories.ts`, `listingOptions.ts`, `searchHistory.ts`, `availability.ts` |
| Fiche article, favoris | `article/[id]`, `favorites` | `social.ts`, `articleDetails.ts` |
| Dépôt d'annonce (étapes, brouillons) | `(tabs)/sell`, `drafts`, `edit-listing/[id]`, `my-listings` | `drafts.ts`, `listingOptions.ts`, `social.ts` |
| Messagerie, offres | `(tabs)/messages`, `chat/[id]`, `chat-info/[id]`, `offers` | `store.ts`, `pricing.ts` |
| Achat, paiement | `checkout/[id]` | `pricing.ts`, `orders.ts`, `relay.ts`, `shipping.ts` |
| Commandes, suivi colis, avis, litiges | `orders`, `shipping-label/[id]` | `orders.ts`, `tracking.ts` |
| Patrons (fichiers numériques) | `checkout`, `orders` | `orders.ts` (3 téléchargements par fichier) |
| Commissions (sur mesure) | `commissions`, `commission/[id]`, `commission-request/[id]`, `commission-requests`, `my-commissions` | `commissions.ts`, `commissionRequests.ts` |
| Profil, blog, abonnements | `(tabs)/profile`, `member/[id]`, `my-blog`, `edit-profile` | `profile.ts`, `blog.ts`, `social.ts` |
| Compte, vente, RGPD | `settings`, `address`, `payment-account`, `preferences`, `cookies`, `change-password` | `account.ts`, `preferences.ts`, `push.ts`, `deleteAccount.ts` |
| Connexion | `auth` (fenêtre modale), `AuthGate` | `auth.ts`, `security.ts` |

## 5. Règles métier (source : cahier des charges `ANIMED_ARCHITECTURE.docx`)

Toutes sont codées dans `src/lib/` et couvertes par des tests quand elles touchent à l'argent.

| Règle | Où |
|---|---|
| Frais acheteur : 10 % du prix + 2,00 € (patrons : + 0,50 €). Aucun frais vendeur. Prix affiché frais inclus. | `pricing.ts` |
| Offre : de 60 % du prix à prix − 0,01 € ; une seule offre en attente par conversation ; une conversation par article et par acheteur. | `pricing.ts`, `store.ts` |
| Après livraison : 48 h pour « Tout est OK » ou litige ; sinon avis automatique 5★. Un litige bloque l'avis automatique. | `orders.ts` |
| Statut de commande piloté par le suivi Mondial Relay, sans jamais reculer ; commandes closes non modifiables. | `orders.ts` (`applyCarrierTracking`), `tracking.ts` |
| Patron acheté : 3 téléchargements par fichier ; le 1er vaut réception. | `orders.ts` |
| Article acheté = retiré de la vente (sauf patrons, vendus en plusieurs exemplaires). | `availability.ts` |
| Vendre exige une adresse et un compte Stripe. | `account.ts` (`canSell`) |
| Suppression de compte : impossible avec une commande en cours ; données effacées, commandes et avis conservés anonymisés. | `deleteAccount.ts` |

## 6. Ce qui est simulé et comment le brancher

Chaque store de `src/lib/` suit le même modèle : un état en mémoire, des fonctions qui le modifient, un hook `useXxx()` lu par les écrans. **Pour brancher le backend, il suffit de remplacer l'intérieur des fonctions d'un store par des appels serveur, en gardant les mêmes signatures : les écrans n'ont pas à changer.** Faire la migration store par store.

| Élément simulé | Fichier | À remplacer par |
|---|---|---|
| Connexion (n'importe quel identifiant, compte unique `m9`) | `auth.ts` ; `'m9'` codé en dur aussi dans `orders.ts` et `commissions.ts` | Supabase Auth (Apple, Google, e-mail) ; jeton stocké avec `expo-secure-store` ; transmis via `setSessionToken` (`security.ts`) ; remplacer les `ME = 'm9'` par l'utilisateur de la session |
| Catalogue et membres | `src/data/mock.ts` | Tables `articles`, `members` (+ pagination) |
| Messages, offres | `store.ts` | Tables `conversations`, `messages` + Supabase Realtime |
| Commandes, avis | `orders.ts` | Tables `orders`, `reviews` ; **avis automatique et suivi colis en tâches planifiées serveur** (aujourd'hui : minuteur dans l'écran `orders`) |
| Paiement | `checkout/[id].tsx` (minuteur de 1,5 s), `account.ts` (Stripe = booléen) | Stripe Connect (comptes Express vendeurs) + PaymentSheet ; montant **recalculé côté serveur** ; webhooks signés et idempotents |
| Suivi colis | `tracking.ts` (déjà prêt : appelle `/shipments/:numero/tracking` si `EXPO_PUBLIC_ANIMED_API_URL` est défini) | Serveur ANIMED relayant l'API Mondial Relay (clé privée côté serveur uniquement) |
| Points relais, tarifs, bordereau | `relay.ts`, `shipping.ts`, `shipping-label/[id]` | API Mondial Relay (recherche de points, étiquette PDF) |
| Photos, vidéos, fichiers de patrons | URI locales | Supabase Storage privé, liens signés, retrait des données EXIF |
| Notifications push | `push.ts` (déjà réel sur téléphone ; envoie le jeton à `/push/devices` si l'API est configurée) | Envoi serveur via Expo Push, selon les préférences |
| Commissions, blog, brouillons, préférences, historique | stores du même nom | Tables correspondantes |

Appels serveur : utiliser `apiFetch()` de `src/lib/security.ts` (HTTPS obligatoire, délai maximal, jeton de session). Variable d'environnement : `EXPO_PUBLIC_ANIMED_API_URL` (visible dans l'app : **aucun secret** dans les variables `EXPO_PUBLIC_*`).

### Modèle de données de départ (déduit des types TypeScript)

Les types de référence sont dans `src/data/mock.ts` (`Article`, `Member`, `Order`, `ParcelTracking`), `src/lib/store.ts` (`Conversation`, `Msg`, offres), `src/lib/commissions.ts` (`Service`, `Pro`), `src/lib/commissionRequests.ts`, `src/lib/blog.ts`, `src/lib/drafts.ts`.

Tables suggérées : `members`, `articles` (+ `article_photos`), `likes`, `follows`, `conversations`, `messages` (offres = messages typés), `orders`, `reviews`, `disputes`, `notifications`, `commission_services`, `commission_requests`, `blog_posts`, `drafts`, `reports`, `blocks`, `addresses`, `push_devices`. Index à prévoir : `articles(category, created_at)`, `articles(seller_id)`, `articles(licence)`, `messages(conversation_id, created_at)`, `orders(buyer_id)`, `orders(seller_id)`.

**Row Level Security obligatoire sur toutes les tables** (chaque membre ne lit et n'écrit que ses données).

## 7. Sécurité et RGPD

Voir `docs/SECURITE.md` : protections déjà en place côté app (mots de passe CNIL, limites de saisie, anti-arnaque dans la messagerie, tailles de fichiers, appels HTTPS, liens de notification vérifiés) et liste des protections **à faire côté serveur avant la mise en ligne**. Audit détaillé du front-end, vulnérabilités, correctifs serveur et configuration Infomaniak : `docs/AUDIT-SECURITE-FRONT.md`.

Suppression de compte : `src/lib/deleteAccount.ts` décrit précisément ce qui est effacé et ce qui est conservé (et pourquoi). La fonction serveur devra reproduire ces étapes dans la base et le stockage.

## 8. Qualité

- `npm test` : 32 tests (frais, offres, commandes, téléchargements, suivi colis, sécurité, suppression de compte).
- `npm run typecheck` et `npm run lint` : sans erreur.
- Gestion d'erreurs : un écran qui plante affiche un message (« Réessayer » / « Retour à l'accueil ») au lieu d'un écran blanc (`ErrorBoundary` et `screenErrorBoundary` dans `app/_layout.tsx`).
- Liens vers un contenu inconnu (article, membre, conversation…) : écran « introuvable » (`src/components/ScreenStates.tsx`). Utiliser `findArticle` / `findMember` (`mock.ts`) pour tout identifiant venu d'un lien ; `articleById` / `memberById` seulement pour un identifiant issu des données.

## 9. Points connus à traiter

| Priorité | Sujet |
|---|---|
| Critique (avant production) | Backend : authentification, base, paiements, logique de prix et de statut côté serveur (voir §6). |
| Important | Mise en page testée sur émulateur Android 16 (taille de texte normale et 130 %) : aucun chevauchement restant. **Pas encore testée sur iPhone** (nécessite Xcode) ni au-delà de l'étape 1 du formulaire Vendre (ajout de photos). |
| Important | Environnements séparés (développement, staging, production) : `eas.json`, identifiants d'app iOS / Android, variables par environnement. |
| Important | Web : `app.json` → `web.output: "single"` (application d'une seule page, pas de référencement des fiches). Passer en rendu statique ou serveur pour le SEO. |
| Important | Tâches serveur (avis automatique à 48 h, synchronisation des colis) aujourd'hui lancées depuis l'écran Commandes. |
| Mineur | Découper les gros écrans : `(tabs)/sell.tsx` (~900 lignes), `checkout/[id].tsx`, `member/[id].tsx`. |
| Mineur | Listes en `ScrollView` + `.map()` sur l'Accueil : passer en `FlatList` paginée avec le backend. |
| Mineur | Textes légaux (`src/data/legal/`) dans le code : les déplacer dans un CMS ou la base. |
| Mineur | `npm audit` : 6 failles modérées dans des outils de compilation (pas dans l'app) ; ne pas lancer `npm audit fix --force`. |

## 10. Feuille de route conseillée

1. **Backend staging** : projet Supabase, schéma et Row Level Security, authentification, migration des stores un par un.
2. **Intégrations** : Stripe Connect (mode test, webhooks), Mondial Relay, stockage des fichiers, tâches planifiées.
3. **Industrialisation** : profils EAS, CI (typecheck, lint, tests), suivi d'erreurs (Sentry), rendu web pour le SEO.
4. **Avant lancement** : tests sur appareils réels, test d'intrusion, revue RGPD.
