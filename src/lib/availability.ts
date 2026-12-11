// Disponibilité d'une annonce : un article acheté (commande non annulée) n'est plus en vente.
// Exception : un patron est un fichier, il reste en vente et peut être acheté par plusieurs membres.
// Combine les commandes et le statut posé à la main par le vendeur (Vendu / Réservé, depuis la conversation).
import { Article, articleById, articles, Order } from '../data/mock';
import { getOrders, useOrders } from './orders';
import { ArticleStatus, articleStatusOf, useStore } from './store';
import { currentUser, useAuth } from './auth';

export type Availability = { status: ArticleStatus; order?: Order };

export function availabilityOf(articleId: string, orders: Order[]): Availability {
  const order = articleById(articleId)?.category === 'Patrons' ? undefined : orders.find((o) => o.articleId === articleId && o.status !== 'Annulée');
  if (order) return { status: 'sold', order };
  return { status: articleStatusOf(articleId) };
}

// À utiliser dans un écran : se met à jour quand une commande est passée ou qu'un statut change.
export function useAvailability(articleId: string): Availability {
  const { orders } = useOrders();
  useStore();
  return availabilityOf(articleId, orders);
}

// Articles encore en vente : un article acheté (ou marqué « Vendu ») disparaît de l'accueil, de
// Découvrir, de la recherche, des profils et des favoris. Il ne reste visible que dans
// Historique › Mes Achats (acheteur) ou Mes Ventes (vendeur), et via sa fiche depuis la commande.
export const isSold = (articleId: string, orders: Order[] = getOrders()) => availabilityOf(articleId, orders).status === 'sold';
export const onSale = (list: Article[] = articles, orders: Order[] = getOrders()) => list.filter((a) => !isSold(a.id, orders));

// Vitrine (accueil, Découvrir, recherche, suggestions) : articles en vente des AUTRES membres.
// On ne se voit pas soi-même dans les annonces ; ses articles restent dans Mes annonces et sur son profil.
export const notMine = (list: Article[], me = currentUser()?.memberId) => (me ? list.filter((a) => a.sellerId !== me) : list);
export function useMarketplace(): Article[] {
  const me = useAuth()?.memberId;
  return notMine(useOnSale(), me);
}

// Version écran : se met à jour dès qu'une commande est passée ou qu'un statut change.
export function useOnSale(list: Article[] = articles): Article[] {
  const { orders } = useOrders();
  useStore();
  return onSale(list, orders);
}
