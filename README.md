# ANIMED

Marketplace française de seconde main dédiée au cosplay (costumes, perruques, chaussures, accessoires, patrons) et aux commissions sur mesure.

**Prototype fonctionnel de l'app** : tous les écrans et parcours existent (iOS, Android, web), le back-end est simulé en mémoire (aucune donnée enregistrée).

👉 **Pour reprendre le projet, lire [`docs/PASSATION.md`](docs/PASSATION.md)** : architecture, règles métier, ce qui est simulé et comment le brancher, points connus, feuille de route.
Sécurité et RGPD : [`docs/SECURITE.md`](docs/SECURITE.md).

## Lancer

```bash
npm install
npx expo start          # scanner le QR code avec Expo Go
npx expo start --web    # http://localhost:8081
```

Connexion de démo : Profil › « Continuer avec Apple ».

## Vérifier

```bash
npm test                # tests unitaires (Jest + jest-expo)
npm run typecheck       # TypeScript strict
npm run lint            # ESLint (config Expo)
```

## Stack

Expo SDK 58 · React Native 0.88 · React 19 · TypeScript · Expo Router · react-native-web · Jest.
Ajouter un paquet : `npx expo install <paquet>` (voir `AGENTS.md`).
