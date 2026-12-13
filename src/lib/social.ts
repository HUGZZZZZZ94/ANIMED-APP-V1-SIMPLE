// Magasin local (mock) : articles likés, membres suivis et notifications.
// Règles :
//  - liker un article abonne à ses notifications : baisse de prix, article vendu ;
//  - suivre un membre abonne à ses nouveaux articles ;
//  - une notification n'est envoyée qu'aux personnes qui likent / suivent AU MOMENT de l'événement
//    (liker un article ne fait pas remonter les anciennes notifications).
// Quand le back-end existera (Supabase), les événements viendront du serveur (notifications push)
// et ce fichier sera remplacé par des appels réseau sans changer les écrans.
import { useSyncExternalStore } from 'react';
import { Article, Member, articleById, articles, deletedArticles, memberById } from '../data/mock';
import { round2 } from './pricing';
import { toast } from './toast';
import { notify } from './push';
import { currentUser } from './auth';

export type NotifKind = 'priceDrop' | 'newArticle' | 'sold' | 'commissionRequest' | 'commissionReply';
export type Notif = {
  id: string;
  kind: NotifKind;
  articleId?: string; // notifications d'article
  memberId?: string; // newArticle : le membre suivi qui a publié ; commission : l'autre membre
  requestId?: string; // commission : la demande concernée
  service?: string; // commission : service demandé
  accepted?: boolean; // commissionReply : réponse du créateur
  oldPrice?: number; // priceDrop
  newPrice?: number; // priceDrop
  date: string;
  read: boolean;
};

type State = { liked: string[]; followed: string[]; notifs: Notif[] };

// Données de départ : ce que « je » like / suis déjà, et les notifications déjà reçues.
const INITIAL_LIKED = ['a1', 'a2', 'a3', 'a4'];
const INITIAL_FOLLOWED = ['m1'];
const today = () => new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
let state: State = {
  liked: INITIAL_LIKED,
  followed: INITIAL_FOLLOWED,
  notifs: [
    // Demandes de commission reçues (voir commissionRequests.ts)
    { id: 'n4', kind: 'commissionRequest', memberId: 'm2', requestId: 'cr-demo-1', service: 'Perruques', date: today(), read: false },
    { id: 'n1', kind: 'newArticle', articleId: 'a1', memberId: 'm1', date: '08 déc.', read: false },
    { id: 'n2', kind: 'priceDrop', articleId: 'a2', oldPrice: 18, newPrice: 15, date: '05 déc.', read: false },
    { id: 'n3', kind: 'sold', articleId: 'a3', date: '30 nov.', read: true },
    { id: 'n5', kind: 'commissionRequest', memberId: 'm4', requestId: 'cr-demo-2', service: 'Parties ou accessoires de cosplay', date: '06 déc.', read: true },
  ],
};

const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useSocial = () => useSyncExternalStore(subscribe, () => state);

let uid = 100;
export const pushNotif = (n: Omit<Notif, 'id' | 'date' | 'read'>) => {
  set({ ...state, notifs: [{ ...n, id: `n${uid++}`, date: today(), read: false }, ...state.notifs] });
  sendPush(n);
};

// Notification push correspondante, filtrée par les préférences du membre (Paramètres › Notifications push).
function sendPush(n: Omit<Notif, 'id' | 'date' | 'read'>) {
  const a = n.articleId ? articles.find((x) => x.id === n.articleId) : undefined;
  const who = n.memberId ? memberById(n.memberId).name : '';
  switch (n.kind) {
    case 'priceDrop': return notify('favorites', 'Baisse de prix', `${a?.title} : ${n.newPrice} € au lieu de ${n.oldPrice} €`, a && `/article/${a.id}`);
    case 'sold': return notify('favorites', 'Article vendu', `Un article que tu as liké a été vendu : ${a?.title}`);
    case 'newArticle': return notify('follows', `Nouveau chez ${who}`, `${a?.title}`, a && `/article/${a.id}`);
    case 'commissionRequest': return notify('commissions', 'Nouvelle demande de commission', `${who} : ${n.service}`, '/commission-requests');
    case 'commissionReply': return notify('commissions', n.accepted ? 'Demande acceptée' : 'Demande refusée', `${who} a ${n.accepted ? 'accepté' : 'refusé'} ta demande : ${n.service}`, '/commission-requests?tab=sent');
  }
}

// ——— Actions de l'utilisateur ———
export const isLiked = (articleId: string) => state.liked.includes(articleId);
export const isFollowed = (memberId: string) => state.followed.includes(memberId);

export function toggleLike(articleId: string) {
  const liked = isLiked(articleId) ? state.liked.filter((id) => id !== articleId) : [...state.liked, articleId];
  set({ ...state, liked });
  toast(liked.includes(articleId) ? 'Ajouté à tes favoris' : 'Retiré de tes favoris', liked.includes(articleId) ? 'heart' : 'heart-dislike-outline');
}
export function toggleFollow(memberId: string) {
  const followed = isFollowed(memberId) ? state.followed.filter((id) => id !== memberId) : [...state.followed, memberId];
  set({ ...state, followed });
  const name = memberById(memberId).name;
  toast(followed.includes(memberId) ? `Tu suis maintenant ${name}` : `Tu ne suis plus ${name}`, followed.includes(memberId) ? 'person-add' : 'person-remove-outline');
}
export function markAllRead() {
  if (state.notifs.some((n) => !n.read)) set({ ...state, notifs: state.notifs.map((n) => (n.read ? n : { ...n, read: true })) });
}

// Nombre de « j'aime » affiché : celui des données (qui compte déjà mes likes de départ), corrigé de mes changements.
export const likeCount = (a: Article, liked: string[]) =>
  a.likes - (INITIAL_LIKED.includes(a.id) ? 1 : 0) + (liked.includes(a.id) ? 1 : 0);
export const unreadCount = (s: State) => s.notifs.filter((n) => !n.read).length;

// ——— Événements (viendront du serveur) ———
// Baisse de prix : notifie si l'article est liké.
export function reportPriceDrop(articleId: string, newPrice: number) {
  const a = articleById(articleId);
  if (newPrice >= a.price) return;
  const oldPrice = a.price;
  a.price = newPrice; // mock : on modifie directement l'article
  if (isLiked(articleId)) pushNotif({ kind: 'priceDrop', articleId, oldPrice, newPrice });
  else set({ ...state }); // rafraîchit les écrans abonnés
}
// Nouvel article : notifie si le vendeur est suivi.
export function reportNewArticle(a: Article) {
  articles.unshift(a); // mock : l'article rejoint le catalogue
  if (isFollowed(a.sellerId)) pushNotif({ kind: 'newArticle', articleId: a.id, memberId: a.sellerId });
  else set({ ...state });
}

// ——— Mode démo : simule l'activité des autres membres ———
const pickRandom = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export function demoPriceDrop(): string | null {
  const ids = state.liked.filter((id) => !state.notifs.some((n) => n.kind === 'sold' && n.articleId === id));
  if (!ids.length) return 'Like d’abord un article pour recevoir ses baisses de prix.';
  const a = articleById(pickRandom(ids));
  reportPriceDrop(a.id, Math.max(1, round2(Math.floor(a.price * 0.9))));
  return null;
}

export function demoNewArticle(): string | null {
  if (!state.followed.length) return 'Suis d’abord un membre pour recevoir ses nouveaux articles.';
  const m = memberById(pickRandom(state.followed));
  const model = pickRandom(articles.filter((x) => x.category === 'Cosplay'));
  reportNewArticle({
    ...model,
    id: `d${uid++}`,
    title: `Nouvelle création de ${m.name}`,
    sellerId: m.id,
    likes: 0,
    description: 'Article publié en mode démo.',
  });
  return null;
}

// Nombre d'abonnés affiché : celui des données (qui me compte si je suivais déjà), corrigé de mes changements.
export const followerCount = (m: Member, followed: string[]) =>
  m.followers - (INITIAL_FOLLOWED.includes(m.id) ? 1 : 0) + (followed.includes(m.id) ? 1 : 0);

// Seul le vendeur connecté peut modifier ou supprimer son annonce.
// ⚠️ Avec le back-end, ce contrôle est fait par le SERVEUR (règle d'accès sur la table des annonces).
const isMyArticle = (id: string) => {
  const me = currentUser()?.memberId;
  return !!me && articles.some((a) => a.id === id && a.sellerId === me);
};

// Modifier une de mes annonces (mock : l'article est modifié directement). Renvoie false si refusé.
// Une baisse de prix passe par reportPriceDrop pour prévenir les membres qui l'ont likée.
export function updateArticle(id: string, patch: Partial<Omit<Article, 'id' | 'sellerId'>>): boolean {
  if (!isMyArticle(id)) return false;
  const a = articleById(id);
  if (patch.price !== undefined && patch.price < a.price) reportPriceDrop(id, patch.price);
  Object.assign(a, patch);
  set({ ...state });
  return true;
}

// Supprimer une de mes annonces : elle quitte le catalogue et les favoris.
export function deleteArticle(id: string) {
  if (!isMyArticle(id)) return;
  const i = articles.findIndex((a) => a.id === id);
  deletedArticles.push(...articles.splice(i, 1));
  set({ ...state, liked: state.liked.filter((x) => x !== id) });
  toast('Annonce supprimée', 'trash-outline');
}

// Suppression du compte (voir deleteAccount.ts) : j'aime, abonnements et notifications effacés ; mes annonces quittent le catalogue.
export function purgeSocial(memberId: string) {
  for (let i = articles.length - 1; i >= 0; i--) if (articles[i].sellerId === memberId) deletedArticles.push(...articles.splice(i, 1));
  set({ liked: [], followed: [], notifs: [] });
}
