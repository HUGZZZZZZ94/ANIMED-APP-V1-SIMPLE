# ANIMED — squelette de l'application

Squelette mobile (iOS / Android / web) en **React Native + Expo Router + TypeScript**.
Aucune base de données : tout fonctionne avec des **données fictives** (`src/data/mock.ts`).
Source des règles : `ANIMED_ARCHITECTURE.docx`.

## Lancer
```bash
npm install
npx expo start        # scanner le QR code avec Expo Go sur le téléphone
npx expo start --web  # ou voir dans le navigateur
npm run typecheck
```

## Structure
- `app/(tabs)/` : Accueil, Recherche, Vendre, Messages, Profil (navigation façon Vinted)
- `app/article/[id]`, `checkout/[id]`, `member/[id]`, `chat/[id]`
- `app/orders`, `offers`, `favorites`, `notifications`, `settings`, `auth`
- `src/data/mock.ts` : données fictives (membres, articles, commandes)
- `src/lib/store.ts` : magasin local des conversations, messages et offres
- `src/components/` : composants d'interface communs (`ui.tsx`) et feuille d'offre (`OfferSheet.tsx`)
- `src/lib/pricing.ts` : frais acheteur (10 % + 2 €, patrons 0,50 €), fourchette d'offre (60 % → prix − 0,01 €)
- `src/theme.ts` : couleurs ANIMED (rouge #CC392B, crème, noir)

## À brancher plus tard
Comptes, base de données, photos, Stripe Connect (test), Mondial Relay, notifications push,
migration du catalogue. Commissions : version 2.


## Offres dans la messagerie (nouveau)
- Chaque conversation est liée à un article (une seule par article) : `src/lib/store.ts`.
- Une offre est un message de la conversation, avec un statut : en attente, acceptée, refusée, contre-offre, annulée.
- Acheteur : bouton « Faire une offre » dans la conversation (ou depuis la fiche article) → feuille de saisie (60 % du prix jusqu'à 0,01 € sous le prix).
- Vendeur : Accepter / Refuser / Contre-offre directement dans la bulle.
- Offre acceptée → bouton « Acheter à X € » → paiement au prix convenu (frais recalculés sur ce prix).
- Le bandeau jaune « MODE DÉMO » simule la réponse de l'autre personne ; il disparaîtra avec le vrai back-end.
- Conversations de test : c1 (acheteur, question simple), c2 (acheteur, offre en attente), c3 (vendeur, offre reçue).
