// Session (mock) : la personne est-elle connectée ?
// Sans compte, on peut seulement parcourir le catalogue (accueil, découvrir, fiches, profils)
// et se créer un compte / se connecter (Apple, Google, e-mail).
// Tout le reste (commandes, offres, favoris, notifications, messages, vente, paramètres,
// j'aime, suivre, acheter) demande un compte.
// Quand le back-end existera (Supabase Auth + expo-apple-authentication / expo-auth-session),
// signIn appellera le vrai fournisseur ; les écrans ne changeront pas.
import { useSyncExternalStore } from 'react';
import { router } from 'expo-router';
import { toast } from './toast';
import { setSessionToken } from './security';

export type Provider = 'apple' | 'google' | 'email';
export type User = { memberId: string; name: string; username: string; email: string; provider: Provider };

let user: User | null = null; // au lancement : visiteur sans compte

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const set = (next: User | null) => { user = next; listeners.forEach((l) => l()); };

export const useAuth = () => useSyncExternalStore(subscribe, () => user);
export const isSignedIn = () => user != null;
export const currentUser = () => user; // hors écran (ex. notifications push)

// Connexion simulée : aucun appel réseau.
export function signIn(provider: Provider, email = 'membre@animed.fr') {
  set({ memberId: 'm9', name: 'Alex', username: 'alex.cosplay', email, provider });
  toast('Bienvenue Alex !', 'happy-outline');
}
export function signOut() {
  setSessionToken(null); // le jeton de session est oublié (le serveur doit aussi l'invalider)
  set(null);
  toast('Tu es déconnecté·e', 'log-out-outline');
}

// Lance l'action si la personne est connectée, sinon ouvre l'écran de connexion.
export function requireAuth(action: () => void) {
  if (user) action();
  else router.push({ pathname: '/auth', params: { from: 'action' } }); // après connexion : retour à l'action en cours
}

// Après une connexion : direction l'Accueil (et non l'écran où l'on s'est connecté, ex. le Profil).
// Ferme d'abord la fenêtre de connexion et les écrans empilés.
// L'Accueil garde sa position de défilement : on lui demande de remonter tout en haut.
const homeTopListeners = new Set<() => void>();
export function onScrollHomeToTop(l: () => void) {
  homeTopListeners.add(l);
  return () => { homeTopListeners.delete(l); };
}
export function goHomeAfterSignIn() {
  if (router.canDismiss()) router.dismissAll();
  router.navigate('/');
  homeTopListeners.forEach((l) => l());
}
