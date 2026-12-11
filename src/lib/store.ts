// Magasin local (mock) : conversations liées à un article, messages et offres.
// Règles (cahier des charges §4.4 et §4.13) :
//  - une seule conversation par article et par acheteur ;
//  - une offre est un message de la conversation, avec un statut ;
//  - une seule offre en attente à la fois dans une conversation ;
//  - montant de l'offre : de 60 % du prix jusqu'à 0,01 € sous le prix.
// Quand le back-end existera (Supabase), ce fichier sera remplacé par des appels réseau
// sans changer les écrans.
import { cleanText } from './security';
import { useSyncExternalStore } from 'react';
import { articleById, memberById } from '../data/mock';
import { isOfferValid, round2 } from './pricing';
import { notify } from './push';

export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'countered' | 'cancelled' | 'expired' | 'lapsed';

// Une offre reste valable 48 h (règle ANIMED), puis expire automatiquement.
export const OFFER_TTL_MS = 48 * 3600 * 1000;
const H = 3600 * 1000;
export type Msg = {
  id: string;
  kind: 'text' | 'offer' | 'system' | 'media';
  from: 'me' | 'them';
  text?: string;
  media?: Media[]; // kind 'media' : photos / vidéos envoyées ensemble
  amount?: number;
  status?: OfferStatus;
  expiresAt?: number; // offre en attente : valable 48 h
  payBy?: number; // offre acceptée : l'acheteur a 48 h pour payer au prix convenu
  time: string;
  // Mes messages uniquement : remis sur le téléphone de l'autre personne, puis lus (heure « HH:MM »).
  deliveredAt?: string;
  readAt?: string;
};
// Photo ou vidéo envoyée dans la messagerie. `uri` est locale (sur le téléphone) tant que
// le stockage en ligne (Supabase Storage) n'est pas branché : l'autre personne ne la reçoit pas encore.
export type Media = { uri: string; type: 'image' | 'video'; width?: number; height?: number; duration?: number };

export type Conversation = {
  id: string;
  articleId: string;
  otherId: string; // l'autre personne
  role: 'buyer' | 'seller'; // mon rôle dans cette conversation
  requestId?: string; // conversation liée à une demande de commission (pas d'article : articleId vide)
  unread: number;
};

const now = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
let uid = 100;
const nid = () => `g${uid++}`;

export type ArticleStatus = 'available' | 'reserved' | 'sold';
export type Report = { memberId: string; reason: string; comment: string; at: number };
type State = {
  conversations: Conversation[];
  messages: Record<string, Msg[]>;
  articleStatus: Record<string, ArticleStatus>; // statut d'une annonce (absent = disponible)
  blocked: string[]; // membres que j'ai bloqués
  reports: Report[]; // signalements envoyés (transmis à la modération quand le serveur existera)
};

let state: State = {
  conversations: [
    { id: 'c1', articleId: 'a1', otherId: 'm1', role: 'buyer', unread: 1 },
    { id: 'c2', articleId: 'a4', otherId: 'm2', role: 'buyer', unread: 0 },
    { id: 'c3', articleId: 'a2', otherId: 'm4', role: 'seller', unread: 1 },
  ],
  messages: {
    c1: [
      { id: 'x1', kind: 'text', from: 'me', text: 'Bonjour, il est encore disponible ?', time: '10:40', deliveredAt: '10:40', readAt: '10:41' },
      { id: 'x2', kind: 'text', from: 'them', text: 'Oui, bien sûr ! Je peux t’envoyer plus de photos.', time: '10:42' },
    ],
    c2: [
      { id: 'y1', kind: 'offer', from: 'me', amount: 60, status: 'pending', expiresAt: Date.now() + 26 * H, time: 'Hier', deliveredAt: 'Hier' },
    ],
    c3: [
      { id: 'z1', kind: 'text', from: 'them', text: 'Bonjour, la perruque est-elle coiffée ?', time: '09:10' },
      { id: 'z2', kind: 'offer', from: 'them', amount: 10, status: 'pending', expiresAt: Date.now() + 40 * H, time: '09:12' },
    ],
  },
  articleStatus: {},
  blocked: [],
  reports: [],
};

const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useStore = () => useSyncExternalStore(subscribe, () => state);

const addMsg = (convId: string, m: Omit<Msg, 'id' | 'time'>, patch?: (list: Msg[]) => Msg[]) => {
  const list = patch ? patch(state.messages[convId] ?? []) : state.messages[convId] ?? [];
  set({ ...state, messages: { ...state.messages, [convId]: [...list, { ...m, id: nid(), time: now() }] } });
  if (m.from === 'them') pushForMessage(convId, m); // message de l'autre membre : notification push
  if (m.from === 'them') markMine(convId, 'readAt'); // l'autre personne répond : elle a forcément lu
  else simulateReceipts(convId);
};

// Push d'un message reçu : catégorie « Offres » pour une offre ou sa réponse, sinon « Messages ».
function pushForMessage(convId: string, m: Omit<Msg, 'id' | 'time'>) {
  const c = state.conversations.find((x) => x.id === convId);
  if (!c) return;
  const who = memberById(c.otherId).name;
  const url = `/chat/${convId}`;
  if (m.kind === 'offer') void notify('offers', `Offre de ${who}`, `${m.amount} € pour « ${articleById(c.articleId).title} »`, url);
  else if (m.kind === 'system') void notify('offers', who, m.text ?? '', url);
  else void notify('messages', who, m.kind === 'media' ? 'Photo ou vidéo' : m.text ?? '', url);
}

// Accusés de réception de MES messages : « Distribué », puis « Lu ».
function markMine(convId: string, field: 'deliveredAt' | 'readAt') {
  const list = state.messages[convId] ?? [];
  if (!list.some((x) => x.from === 'me' && x.kind !== 'system' && !x[field])) return;
  const t = now();
  set({
    ...state,
    messages: {
      ...state.messages,
      [convId]: list.map((x) =>
        x.from !== 'me' || x.kind === 'system' || x[field] ? x : { ...x, deliveredAt: x.deliveredAt ?? t, ...(field === 'readAt' ? { readAt: t } : {}) },
      ),
    },
  });
}

// Mode démo : sans serveur, on simule le téléphone de l'autre personne
// (message distribué après 1 s, lu après 6 s). Supprimé quand le back-end existera.
function simulateReceipts(convId: string) {
  setTimeout(() => markMine(convId, 'deliveredAt'), 1000);
  setTimeout(() => markMine(convId, 'readAt'), 6000);
}

// Statut de mon dernier message : « Envoi… », « Distribué » ou « Lu à HH:MM ».
export function receiptOf(convId: string): { msgId: string; label: string; read: boolean } | null {
  const mine = (state.messages[convId] ?? []).filter((x) => x.from === 'me' && x.kind !== 'system');
  const last = mine[mine.length - 1];
  if (!last) return null;
  return { msgId: last.id, read: !!last.readAt, label: last.readAt ? `Lu à ${last.readAt}` : last.deliveredAt ? 'Distribué' : 'Envoi…' };
}

// Statut réel d'une offre : une offre en attente dont les 48 h sont écoulées est expirée.
export const statusOf = (m: Msg): OfferStatus | undefined => {
  if (m.kind !== 'offer') return m.status;
  if (m.status === 'pending' && (m.expiresAt ?? Infinity) < Date.now()) return 'expired';
  if (m.status === 'accepted' && (m.payBy ?? Infinity) < Date.now()) return 'lapsed'; // 48 h écoulées sans paiement
  return m.status;
};

// Temps restant lisible : « 31 h », « 45 min ».
export const timeLeft = (m: Msg) => {
  const ms = ((m.status === 'accepted' ? m.payBy : m.expiresAt) ?? 0) - Date.now();
  if (ms <= 0) return 'expirée';
  return ms >= H ? `${Math.floor(ms / H)} h` : `${Math.max(1, Math.ceil(ms / 60000))} min`;
};

export const lastMessage = (convId: string) => {
  const l = state.messages[convId] ?? [];
  return l[l.length - 1];
};

export const pendingOffer = (convId: string) =>
  (state.messages[convId] ?? []).find((m) => m.kind === 'offer' && statusOf(m) === 'pending');

export const acceptedOffer = (convId: string) =>
  [...(state.messages[convId] ?? [])].reverse().find((m) => m.kind === 'offer' && statusOf(m) === 'accepted');

// Prix convenu réservé à l'acheteur pour cet article (48 h), sinon undefined.
// Il n'est jamais exposé aux autres membres : eux voient uniquement le prix affiché de l'article.
export const agreedPriceFor = (articleId: string): Msg | undefined => {
  const c = state.conversations.find((x) => x.articleId === articleId && x.role === 'buyer');
  return c ? acceptedOffer(c.id) : undefined;
};

// Retrouve ou crée la conversation d'un article (une seule par article).
export function openConversation(articleId: string): string {
  const found = state.conversations.find((c) => c.articleId === articleId && c.role === 'buyer');
  if (found) return found.id;
  const a = articleById(articleId);
  const id = `c-${nid()}`;
  set({
    ...state,
    conversations: [{ id, articleId, otherId: a.sellerId, role: 'buyer', unread: 0 }, ...state.conversations],
    messages: { ...state.messages, [id]: [] },
  });
  return id;
}

// Conversation avec l'acheteur d'une de mes ventes (je suis le vendeur) : reprise si elle existe, sinon créée.
export function openSellerConversation(articleId: string, buyerId: string): string {
  const found = state.conversations.find((c) => c.articleId === articleId && c.role === 'seller' && c.otherId === buyerId);
  if (found) return found.id;
  const id = `c-${nid()}`;
  set({
    ...state,
    conversations: [{ id, articleId, otherId: buyerId, role: 'seller', unread: 0 }, ...state.conversations],
    messages: { ...state.messages, [id]: [] },
  });
  return id;
}

// Conversation d'une demande de commission (une par demande). role : buyer = je demande, seller = je suis le créateur.
export function openCommissionConversation(requestId: string, otherId: string, role: 'buyer' | 'seller', intro?: string): string {
  const found = state.conversations.find((c) => c.requestId === requestId);
  if (found) return found.id;
  const id = `c-${nid()}`;
  set({
    ...state,
    conversations: [{ id, articleId: '', requestId, otherId, role, unread: 0 }, ...state.conversations],
    messages: { ...state.messages, [id]: [] },
  });
  if (intro) addMsg(id, { kind: 'system', from: 'me', text: intro });
  return id;
}
// Message système dans la conversation d'une demande (si elle existe).
export function noteInCommissionConversation(requestId: string, text: string) {
  const c = state.conversations.find((x) => x.requestId === requestId);
  if (c) addMsg(c.id, { kind: 'system', from: 'me', text });
}

export const sendText = (convId: string, text: string) => { const clean = cleanText(text); if (clean) addMsg(convId, { kind: 'text', from: 'me', text: clean }); };
export const sendMedia = (convId: string, media: Media[]) => { if (media.length) addMsg(convId, { kind: 'media', from: 'me', media }); };

// Aperçu d'un message photo / vidéo (liste des conversations).
export function mediaLabel(media: Media[] = []) {
  const v = media.filter((m) => m.type === 'video').length;
  const p = media.length - v;
  const parts = [p ? `${p} photo${p > 1 ? 's' : ''}` : '', v ? `${v} vidéo${v > 1 ? 's' : ''}` : ''].filter(Boolean);
  return parts.join(' et ');
}

// Retourne un message d'erreur, ou null si l'offre est envoyée.
export function sendOffer(convId: string, amount: number): string | null {
  const c = state.conversations.find((x) => x.id === convId)!;
  const a = articleById(c.articleId);
  if (pendingOffer(convId)) return 'Une offre est déjà en attente dans cette conversation.';
  if (!isOfferValid(amount, a.price)) return 'Le montant doit être compris dans la fourchette indiquée.';
  addMsg(convId, { kind: 'offer', from: 'me', amount: round2(amount), status: 'pending', expiresAt: Date.now() + OFFER_TTL_MS });
  return null;
}

const setStatus = (convId: string, msgId: string, status: OfferStatus) =>
  set({ ...state, messages: { ...state.messages, [convId]: state.messages[convId].map((m) => (m.id === msgId ? { ...m, status } : m)) } });

// Réponse à une offre. `by` indique qui répond : 'me' ou 'them' (pour simuler l'autre côté en démo).
export function respondOffer(convId: string, msgId: string, decision: 'accepted' | 'declined', by: 'me' | 'them') {
  const m = state.messages[convId].find((x) => x.id === msgId);
  if (!m || statusOf(m) !== 'pending') return; // offre expirée ou déjà traitée
  set({ ...state, messages: { ...state.messages, [convId]: state.messages[convId].map((x) => (x.id === msgId ? { ...x, status: decision, payBy: decision === 'accepted' ? Date.now() + OFFER_TTL_MS : undefined } : x)) } });
  addMsg(convId, {
    kind: 'system', from: by,
    text: decision === 'accepted'
      ? (by === 'me' ? 'Tu as accepté l’offre. L’acheteur a 48 h pour payer à ce prix.' : 'Offre acceptée : le prix convenu est réservé pour toi pendant 48 h.')
      : (by === 'me' ? 'Tu as refusé l’offre.' : 'Offre refusée.'),
  });
}

// Contre-offre : l'offre d'origine passe en « countered » et une nouvelle offre part de l'autre côté.
export function counterOffer(convId: string, msgId: string, amount: number, by: 'me' | 'them'): string | null {
  const c = state.conversations.find((x) => x.id === convId)!;
  const a = articleById(c.articleId);
  const orig = state.messages[convId].find((m) => m.id === msgId)!;
  if (statusOf(orig) !== 'pending') return 'Cette offre a expiré ou a déjà reçu une réponse.';
  if (!isOfferValid(amount, a.price)) return 'Le montant doit être compris dans la fourchette indiquée.';
  if (amount <= (orig.amount ?? 0)) return 'Une contre-offre doit être supérieure à l’offre reçue.';
  addMsg(convId, { kind: 'offer', from: by, amount: round2(amount), status: 'pending', expiresAt: Date.now() + OFFER_TTL_MS },
    (list) => list.map((m) => (m.id === msgId ? { ...m, status: 'countered' as OfferStatus } : m)));
  return null;
}

export const cancelOffer = (convId: string, msgId: string) => setStatus(convId, msgId, 'cancelled');

export const markRead = (convId: string) =>
  set({ ...state, conversations: state.conversations.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)) });

export const offerStatusLabel: Record<OfferStatus, string> = {
  pending: 'En attente', expired: 'Expirée', accepted: 'Acceptée', lapsed: 'Prix expiré', declined: 'Refusée', countered: 'Contre-offre faite', cancelled: 'Annulée',
};

// ——— Détails de la conversation (écran « i ») ———

export const articleStatusOf = (articleId: string): ArticleStatus => state.articleStatus[articleId] ?? 'available';
export const articleStatusLabel: Record<ArticleStatus, string> = { available: 'Disponible', reserved: 'Réservé', sold: 'Vendu' };

// Le vendeur marque l'annonce comme réservée / vendue / de nouveau disponible ; un message système l'indique dans la conversation.
export function setArticleStatus(convId: string, status: ArticleStatus) {
  const c = state.conversations.find((x) => x.id === convId);
  if (!c) return;
  const articleStatus = { ...state.articleStatus };
  if (status === 'available') delete articleStatus[c.articleId];
  else articleStatus[c.articleId] = status;
  set({ ...state, articleStatus });
  const name = memberById(c.otherId).name;
  addMsg(convId, {
    kind: 'system', from: 'me',
    text: status === 'sold' ? 'Tu as marqué l’article comme vendu.'
      : status === 'reserved' ? `Tu as réservé l’article pour ${name}.`
      : 'L’article est de nouveau disponible.',
  });
}

export const isBlocked = (memberId: string) => state.blocked.includes(memberId);
export function toggleBlock(memberId: string) {
  const blocked = isBlocked(memberId) ? state.blocked.filter((id) => id !== memberId) : [...state.blocked, memberId];
  set({ ...state, blocked });
}

export const REPORT_REASONS = [
  'Arnaque ou tentative de fraude',
  'Paiement ou échange en dehors d’ANIMED',
  'Article contrefait',
  'Article non conforme à l’annonce',
  'Harcèlement ou propos insultants',
  'Contenu inapproprié ou offensant',
  'Spam ou publicité',
  'Autre',
];
export function reportMember(memberId: string, reason: string, comment: string) {
  set({ ...state, reports: [...state.reports, { memberId, reason, comment: comment.trim(), at: Date.now() }] });
}

export function deleteConversation(convId: string) {
  const messages = { ...state.messages };
  delete messages[convId];
  set({ ...state, conversations: state.conversations.filter((c) => c.id !== convId), messages });
}

// Suppression du compte (voir deleteAccount.ts) : conversations, messages, photos envoyées et blocages effacés.
// Les signalements envoyés sont gardés (sans mes coordonnées) : ils servent à la modération et à la sécurité des membres.
export const purgeMessages = () => set({ ...state, conversations: [], messages: {}, blocked: [] });
