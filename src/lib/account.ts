// Informations du compte nécessaires pour vendre (mock, en mémoire) :
// - l'adresse de livraison / d'expédition (pour les bordereaux et les retours) ;
// - un compte de paiement Stripe (pour recevoir l'argent des ventes).
// ⚠️ Stripe est simulé : la vraie création passe par Stripe Connect (onboarding « Express » ouvert
// depuis un lien généré par le serveur ANIMED), puis le serveur confirme que le compte est actif.
import { useSyncExternalStore } from 'react';
import { toast } from './toast';

export type Address = { fullName: string; street: string; complement: string; zip: string; city: string; country: string; phone: string };
export type Account = { address: Address | null; stripe: { connected: boolean; accountLabel?: string } };

let state: Account = { address: null, stripe: { connected: false } };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useAccount = () => useSyncExternalStore(subscribe, () => state);
const set = (next: Account) => { state = next; listeners.forEach((l) => l()); };

export const saveAddress = (address: Address) => { set({ ...state, address }); toast('Adresse enregistrée', 'home'); };
export const connectStripe = () => { set({ ...state, stripe: { connected: true, accountLabel: 'Compte Stripe •••• 4242' } }); toast('Compte Stripe créé', 'card'); };
export const disconnectStripe = () => set({ ...state, stripe: { connected: false } });

// Peut-on vendre ? Adresse renseignée ET compte de paiement créé.
export const canSell = (a: Account) => !!a.address && a.stripe.connected;

export const formatAddress = (a: Address) => [a.street, a.complement, `${a.zip} ${a.city}`, a.country].filter((x) => x.trim()).join(', ');

// Suppression du compte (voir deleteAccount.ts) : adresse et lien vers le compte Stripe effacés.
// (Stripe conserve lui-même ses données de vérification d'identité, selon ses obligations légales.)
export const purgeAccount = () => set({ address: null, stripe: { connected: false } });
