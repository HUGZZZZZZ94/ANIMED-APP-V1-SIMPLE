// Achat d'un article : contrôles d'autorisation, calcul du montant et création de la commande.
//
// Règle de sécurité : le montant n'est JAMAIS fourni par l'écran. Il est recalculé ici à partir de
// l'article, du prix convenu (offre acceptée), des frais, de la livraison et du code promo.
// ⚠️ Avec le back-end, ce calcul et ces contrôles se font sur le SERVEUR (création du paiement Stripe) :
// l'app n'envoie que l'identifiant de l'article et le code promo saisi.
import { articleById } from '../data/mock';
import { isSold } from './availability';
import { placeOrder } from './orders';
import { buyerFees, round2 } from './pricing';
import { shippingFor } from './shipping';
import { agreedPriceFor } from './store';

// ⚠️ Démo : en production, les codes promo sont stockés et vérifiés côté serveur. Une liste écrite ici
// serait lisible par n'importe qui dans le code de l'app.
const PROMO_CODES: Record<string, { label: string; discount: (price: number) => number }> = {
  BIENVENUE10: { label: '-10 % sur l’article', discount: (p) => round2(p * 0.1) },
  ANIMED5: { label: '-5 € sur l’article', discount: (p) => Math.min(5, p) },
};

export const normalizePromo = (code: string) => code.trim().toUpperCase();
// Libellé du code promo, ou null s'il n'existe pas.
export const promoLabel = (code: string | null | undefined) => (code ? PROMO_CODES[normalizePromo(code)]?.label ?? null : null);

export type Quote = {
  agreed: number; // prix de l'article (ou prix convenu par une offre acceptée)
  protection: number; fixed: number; // frais acheteur
  discount: number; subtotal: number; shipping: number; total: number;
  digital: boolean; // patron : fichier à télécharger, sans frais de port
};

// Détail du montant à payer pour un article.
export function quoteOrder(articleId: string, promo?: string | null): Quote {
  const a = articleById(articleId);
  const agreed = agreedPriceFor(articleId)?.amount ?? a.price;
  const fees = buyerFees(agreed, a.category);
  const code = promo ? PROMO_CODES[normalizePromo(promo)] : undefined;
  const discount = code ? code.discount(agreed) : 0;
  const digital = a.category === 'Patrons';
  const shipping = digital ? 0 : shippingFor(a.weight);
  const subtotal = round2(fees.total - discount);
  return { agreed, protection: fees.protection, fixed: fees.fixed, discount, subtotal, shipping, total: round2(subtotal + shipping), digital };
}

// Raison qui empêche cet achat, ou null s'il est autorisé.
export function purchaseBlocker(articleId: string, buyerId: string): string | null {
  const a = articleById(articleId);
  if (a.sellerId === buyerId) return 'Tu ne peux pas acheter ta propre annonce.';
  if (a.category !== 'Patrons' && isSold(articleId)) return 'Cet article a déjà été vendu.';
  return null;
}

// Crée la commande après le paiement : contrôles refaits ici, montant recalculé.
export function submitOrder(articleId: string, buyerId: string, promo?: string | null): { orderId: string } | { error: string } {
  const blocker = purchaseBlocker(articleId, buyerId);
  if (blocker) return { error: blocker };
  const a = articleById(articleId);
  const q = quoteOrder(articleId, promo);
  return { orderId: placeOrder(a.id, a.sellerId, q.total, q.digital ? 'digital' : 'relay') };
}
