// Demandes de commission (mock, en mémoire).
// Un membre remplit le formulaire depuis le profil d'un créateur (onglet Commissions) ;
// le créateur la retrouve dans Profil › Demandes de commission (juste sous « Mes commissions »).
import { useSyncExternalStore } from 'react';
import { unsplash } from '../data/mock';
import { commissionsOpen, Pic } from './commissions';
import { toast } from './toast';
import { pushNotif } from './social';
import { noteInCommissionConversation, openCommissionConversation } from './store';

export const REQUEST_DEADLINES = ['Pas de date précise', 'Moins d’un mois', '1 à 2 mois', '2 à 3 mois', 'Plus de 3 mois', 'Pour une convention'];
export const MAX_REFERENCE_PHOTOS = 10;

export type RequestStatus = 'new' | 'accepted' | 'declined';
export type CommissionRequest = {
  id: string;
  creatorId: string; // à qui la demande est envoyée
  fromId: string; // qui la demande
  service: string;
  description: string;
  budget: string; // € (facultatif)
  deadline: string;
  convention?: string; // nom de la convention, si « Pour une convention »
  photos: Pic[]; // photos de référence
  createdAt: number;
  status: RequestStatus;
};

const DAY = 24 * 3600 * 1000;
// Démo : deux demandes déjà reçues par Alex (m9), pour voir la liste sans attendre.
let requests: CommissionRequest[] = [
  {
    id: 'cr-demo-1', creatorId: 'm9', fromId: 'm2', service: 'Perruques', budget: '60', deadline: 'Pour une convention', convention: 'Japan Expo',
    description: 'Bonjour ! Je cherche une perruque de Furina (Genshin) avec les mèches bleues et blanches, coiffée et stylisée. Tour de tête 56 cm.',
    photos: [{ uri: unsplash('1727409059001-e7a3e40de86e'), tone: '#8FB6E8' }, { uri: unsplash('1595888433198-fc3fba4d48e6'), tone: '#E8EEF8' }], createdAt: Date.now() - 2 * 3600 * 1000, status: 'new',
  },
  {
    id: 'cr-demo-2', creatorId: 'm9', fromId: 'm4', service: 'Parties ou accessoires de cosplay', budget: '120', deadline: '1 à 2 mois',
    description: 'Je voudrais l’épée de Ganyu en mousse EVA, peinte, démontable pour le transport. Longueur environ 1 m.',
    photos: [{ uri: unsplash('1542403764-c26462c4697e'), tone: '#5B7DB1' }], createdAt: Date.now() - 3 * DAY, status: 'new',
  },
];
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const emit = (next: CommissionRequest[]) => { requests = next; listeners.forEach((l) => l()); };
export const useCommissionRequests = () => useSyncExternalStore(subscribe, () => requests);

export const receivedBy = (list: CommissionRequest[], memberId: string) => list.filter((r) => r.creatorId === memberId);
export const sentBy = (list: CommissionRequest[], memberId: string) => list.filter((r) => r.fromId === memberId);

// Renvoie false si la demande est refusée : commissions fermées (ou demande à soi-même).
export function sendCommissionRequest(r: Omit<CommissionRequest, 'id' | 'createdAt' | 'status'>, creatorName: string): boolean {
  if (r.creatorId === r.fromId) return false;
  if (!commissionsOpen(r.creatorId)) {
    toast(`${creatorName} a fermé ses commissions : demande non envoyée`, 'lock-closed-outline');
    return false;
  }
  const request: CommissionRequest = { ...r, id: `cr-${Date.now()}`, createdAt: Date.now(), status: 'new' };
  emit([request, ...requests]);
  // Conversation ouverte avec le créateur, qui est notifié de la demande (côté serveur en production).
  openCommissionConversation(request.id, request.creatorId, 'buyer', summary(request));
  toast(`Demande envoyée à ${creatorName}`, 'paper-plane-outline');
  return true;
}

// Réponse du créateur. by : 'me' (je suis le créateur) ou 'them' (démo : le créateur répond à ma demande).
export function respondCommissionRequest(id: string, status: Exclude<RequestStatus, 'new'>, by: 'me' | 'them' = 'me') {
  const r = requests.find((x) => x.id === id);
  if (!r || r.status !== 'new') return;
  emit(requests.map((x) => (x.id === id ? { ...x, status } : x)));
  noteInCommissionConversation(id, status === 'accepted' ? 'Demande de commission acceptée. Continuez ici pour fixer les détails : la réalisation et le paiement se règlent ensuite directement entre vous, en dehors d’ANIMED.' : 'Demande de commission refusée.');
  // La personne qui a fait la demande est notifiée de la réponse.
  if (by === 'them') pushNotif({ kind: 'commissionReply', memberId: r.creatorId, requestId: r.id, service: r.service, accepted: status === 'accepted' });
  if (by === 'them') { toast('Nouvelle notification : réponse à ta demande', 'notifications'); return; }
  toast(status === 'accepted' ? 'Demande acceptée' : 'Demande refusée', status === 'accepted' ? 'checkmark-circle' : 'close-circle-outline');
}

// Discuter de la demande : conversation dédiée entre le demandeur et le créateur.
export function openRequestConversation(r: CommissionRequest, myId: string): string {
  const incoming = r.creatorId === myId;
  return openCommissionConversation(r.id, incoming ? r.fromId : r.creatorId, incoming ? 'seller' : 'buyer', summary(r));
}

// Résumé affiché en tête de la conversation.
const summary = (r: CommissionRequest) =>
  `Demande de commission : ${r.service}${r.budget ? ` · budget ${r.budget} €` : ''} · ${r.convention ? `${r.deadline} (${r.convention})` : r.deadline}`;

export const requestStatusLabel: Record<RequestStatus, string> = { new: 'Nouvelle', accepted: 'Acceptée', declined: 'Refusée' };

// Suppression du compte (voir deleteAccount.ts) : demandes envoyées et reçues effacées (description, photos, budget).
export const purgeRequests = (memberId: string) => emit(requests.filter((r) => r.creatorId !== memberId && r.fromId !== memberId));
