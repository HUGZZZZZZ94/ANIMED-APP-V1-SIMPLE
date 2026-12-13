// Commandes et évaluations laissées après une commande (mock, en mémoire).
//
// Règle : une fois la commande livrée, l'acheteur a 48 h pour indiquer « Tout est OK » (et évaluer le
// vendeur) ou « Déclarer un litige ». Sans réponse dans ce délai, la commande est finalisée et le vendeur
// reçoit une « Évaluation automatique » positive. Un litige bloque l'évaluation automatique.
// ⚠️ À terme, ce contrôle doit tourner côté serveur (tâche planifiée), pas dans l'app.
import { useSyncExternalStore } from 'react';
import { CarrierStatus, Order, orders as initialOrders, ParcelTracking } from '../data/mock';
import { Review } from '../data/reviews';
import { toast } from './toast';

export const AUTO_REVIEW_DELAY = 48 * 3600 * 1000;
const ME = 'm9'; // membre de la personne connectée (connexion simulée, voir auth.ts)

export const DISPUTE_REASONS = ['Article non reçu', 'Article non conforme à l’annonce', 'Article endommagé', 'Article incomplet', 'Autre'];

export type SellerReview = Review & { sellerId: string; orderId: string };
type State = { orders: Order[]; reviews: SellerReview[] };

let state: State = { orders: initialOrders.map((o) => ({ ...o })), reviews: [] };
const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useOrders = () => useSyncExternalStore(subscribe, () => state);

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const frDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

// Acheteur et vendeur d'une commande, vus depuis la personne connectée.
const buyerOf = (o: Order) => (o.kind === 'placed' ? ME : o.otherId);
const sellerOf = (o: Order) => (o.kind === 'placed' ? o.otherId : ME);

function withReview(s: State, o: Order, rating: number, text: string, auto: boolean, now: number): State {
  const d = new Date(now);
  const review: SellerReview = {
    id: `rev-${o.id}`,
    orderId: o.id,
    sellerId: sellerOf(o),
    authorId: buyerOf(o),
    rating,
    text,
    auto,
    date: frDate(d),
    at: d.toISOString().slice(0, 10),
  };
  return {
    orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: 'Terminée' } : x)),
    reviews: [review, ...s.reviews.filter((r) => r.orderId !== o.id)],
  };
}

// Temps restant (ms) pour confirmer une commande livrée ; null si non concernée.
export function timeLeftToConfirm(o: Order, now = Date.now()) {
  if (o.status !== 'Livrée' || !o.deliveredAt) return null;
  return Math.max(0, o.deliveredAt + AUTO_REVIEW_DELAY - now);
}
export function formatTimeLeft(ms: number) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

// « Tout est OK » : la commande est finalisée et l'acheteur évalue le vendeur.
// Seul l'acheteur d'une commande livrée (délai de 48 h en cours) peut confirmer, évaluer ou déclarer un litige.
// ⚠️ Avec le back-end, ces contrôles sont faits par le SERVEUR.
const awaitingMyAnswer = (o: Order | undefined): o is Order => !!o && o.kind === 'placed' && timeLeftToConfirm(o) !== null;

export function confirmOrder(orderId: string, rating: number, text: string): boolean {
  const o = state.orders.find((x) => x.id === orderId);
  if (!awaitingMyAnswer(o) || !Number.isInteger(rating) || rating < 1 || rating > 5) return false;
  set(withReview(state, o, rating, text.trim().slice(0, 1000) || 'Tout est OK, merci !', false, Date.now()));
  toast('Merci ! Ton évaluation est publiée', 'star');
  return true;
}

// Litige : bloque l'évaluation automatique (traitement par l'équipe ANIMED, à définir).
export function openDispute(orderId: string, reason: string): boolean {
  if (!awaitingMyAnswer(state.orders.find((x) => x.id === orderId)) || !reason.trim()) return false;
  const disputeReason = reason.trim().slice(0, 1000);
  set({ ...state, orders: state.orders.map((o) => (o.id === orderId ? { ...o, status: 'Litige en cours', disputeReason } : o)) });
  toast('Litige déclaré : l’équipe ANIMED revient vers toi', 'alert-circle');
  return true;
}

// Évaluations automatiques : commandes livrées depuis plus de 48 h sans réponse.
export function runAutoReviews(now = Date.now()) {
  const due = state.orders.filter((o) => o.status === 'Livrée' && o.deliveredAt && now - o.deliveredAt >= AUTO_REVIEW_DELAY);
  if (!due.length) return;
  let next = state;
  for (const o of due) {
    next = withReview(next, o, 5, 'Commande reçue, aucun problème signalé dans les 48 h suivant la livraison.', true, o.deliveredAt! + AUTO_REVIEW_DELAY);
  }
  set(next);
}

// Démo : simuler la livraison, puis faire passer le délai de 48 h.
export function demoDeliver(orderId: string) {
  set({ ...state, orders: state.orders.map((o) => (o.id === orderId ? { ...o, status: 'Livrée', deliveredAt: Date.now() } : o)) });
}
export function demoSkip48h(orderId: string) {
  set({ ...state, orders: state.orders.map((o) => (o.id === orderId && o.deliveredAt ? { ...o, deliveredAt: o.deliveredAt - AUTO_REVIEW_DELAY } : o)) });
  runAutoReviews();
}

export const reviewsForSeller = (s: State, memberId: string) => s.reviews.filter((r) => r.sellerId === memberId);
export const reviewOfOrder = (s: State, orderId: string) => s.reviews.find((r) => r.orderId === orderId);

// Au lancement : rattrape les commandes dont le délai est déjà dépassé.
runAutoReviews();

// ─── Patrons : téléchargement des fichiers ─────────────────────────────────────────────────────────
// Chaque fichier d'un patron acheté peut être téléchargé 3 fois au maximum.
// ⚠️ À terme, le compteur et le lien de téléchargement doivent être gérés par le serveur ANIMED.
// Le premier téléchargement vaut réception : la commande passe « Livrée » et la demande d'avis apparaît
// (48 h pour « Tout est OK » ou signaler un problème, comme pour un colis).
export const MAX_DOWNLOADS = 3;
export const DOWNLOAD_STATUS = 'À télécharger';
export const downloadsLeft = (o: Order, file: string) => Math.max(0, MAX_DOWNLOADS - (o.downloads?.[file] ?? 0));
export function downloadFile(orderId: string, file: string): boolean {
  const o = state.orders.find((x) => x.id === orderId);
  // Seul l'acheteur (commande « placed ») télécharge. ⚠️ Serveur : vérifier aussi que le fichier appartient au patron acheté (lien signé, court).
  if (!o || o.kind !== 'placed' || o.delivery !== 'digital' || o.status === 'Annulée') return false;
  const left = downloadsLeft(o, file);
  if (left === 0) {
    toast('Limite de 3 téléchargements atteinte pour ce fichier', 'lock-closed-outline');
    return false;
  }
  const first = o.status === DOWNLOAD_STATUS;
  set({
    ...state,
    orders: state.orders.map((x) => (x.id === orderId
      ? { ...x, downloads: { ...x.downloads, [file]: (x.downloads?.[file] ?? 0) + 1 }, ...(first ? { status: 'Livrée', deliveredAt: Date.now() } : {}) }
      : x)),
  });
  toast(`Téléchargement de « ${file} » (démo) · ${left - 1 === 0 ? 'plus aucun restant' : `encore ${left - 1}`}`, 'cloud-download');
  return true;
}

// Nouvelle commande passée depuis l'écran de paiement (mock) : elle apparaît dans Historique › Mes Achats.
let orderSeq = 0;
// Patrons (delivery 'digital') : pas de colis, le fichier est téléchargeable tout de suite dans Mes Achats.
// La commande reste « À télécharger » jusqu'au premier téléchargement (voir downloadFile).
export function placeOrder(articleId: string, sellerId: string, total: number, delivery: 'relay' | 'digital' = 'relay') {
  const digital = delivery === 'digital';
  const o: Order = {
    id: `o-new-${Date.now()}-${orderSeq++}`,
    kind: 'placed',
    date: frDate(new Date()),
    status: digital ? DOWNLOAD_STATUS : 'À expédier',
    articleId,
    ...(digital
      ? { delivery }
      : { delivery, trackingNumber: `MR${String(Date.now()).slice(-8)}FR` }),
    otherId: sellerId,
    total,
  };
  set({ ...state, orders: [o, ...state.orders] });
  return o.id;
}

// ─── Statut piloté par le transporteur (Mondial Relay) ───────────────────────────────────────────
// Statut de commande affiché pour chaque étape du colis.
export const ORDER_STATUS_FOR: Record<CarrierStatus, string | null> = {
  label_created: 'À expédier',
  dropped_off: 'Expédiée',
  in_transit: 'En cours de livraison',
  at_relay: 'Disponible en point relais',
  delivered: 'Livrée',
  returning: 'Retour en cours',
  returned: 'Retournée au vendeur',
  incident: 'Incident de livraison',
  unknown: null, // statut non reconnu : on garde le statut actuel
};
// Ordre d'avancement : un suivi plus ancien (réponse en retard) ne fait jamais reculer la commande.
const RANK: Record<CarrierStatus, number> = {
  unknown: -1, label_created: 0, dropped_off: 1, in_transit: 2, incident: 2, at_relay: 3, delivered: 4, returning: 5, returned: 6,
};
// Statuts gérés par ANIMED, que le transporteur ne doit plus modifier.
const LOCKED = ['Terminée', 'Annulée', 'Litige en cours'];

// Applique un suivi reçu du transporteur. Renvoie le nouveau statut s'il a changé, sinon null.
export function applyCarrierTracking(orderId: string, tracking: ParcelTracking, now = Date.now()): string | null {
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return null;
  // Commande close (Terminée, Annulée, Litige) : on garde l'historique du colis, sans toucher au statut.
  if (LOCKED.includes(o.status)) {
    set({ ...state, orders: state.orders.map((x) => (x.id === orderId ? { ...x, tracking } : x)) });
    return null;
  }
  const previous = o.tracking?.status ?? 'unknown';
  const regress = RANK[tracking.status] < RANK[previous];
  const status = regress ? null : ORDER_STATUS_FOR[tracking.status];
  const changed = !!status && status !== o.status;
  const next: Order = {
    ...o,
    tracking: regress ? o.tracking : tracking,
    status: changed ? status! : o.status,
    // Livraison : lance le délai de 48 h (confirmation ou litige), une seule fois.
    deliveredAt: changed && status === 'Livrée' && !o.deliveredAt ? now : o.deliveredAt,
  };
  set({ ...state, orders: state.orders.map((x) => (x.id === orderId ? next : x)) });
  return changed ? status! : null;
}

// Commandes actuelles, hors rendu (vérifications périodiques).
export const getOrders = () => state.orders;

// Suppression du compte : commandes en cours = suppression impossible (l'autre membre attend un colis ou un paiement).
export const pendingOrders = () => state.orders.filter((o) => o.status !== 'Terminée' && o.status !== 'Annulée');
// Les commandes terminées ou annulées sont GARDÉES : ce sont des pièces comptables (factures, paiements),
// à conserver 10 ans (art. L123-22 du Code de commerce). Elles ne renvoient plus à un profil : le membre
// est anonymisé (voir anonymizeMember). Mes avis laissés restent, signés « Membre supprimé ».
export const keptOrders = () => state.orders.filter((o) => o.status === 'Terminée' || o.status === 'Annulée');
