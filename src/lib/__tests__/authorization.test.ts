// Tests de sécurité : contrôles d'autorisation et de validation de la couche logique.
// Ils simulent un utilisateur qui contourne l'écran (lien saisi à la main, appel direct à une fonction).
// ⚠️ Avec le back-end, les mêmes contrôles doivent exister côté serveur : ces tests en sont la spécification.
import { articleById } from '../../data/mock';
import { signIn, signOut } from '../auth';
import { purchaseBlocker, quoteOrder, submitOrder } from '../checkout';
import { confirmOrder, downloadFile, getOrders, openDispute, placeOrder } from '../orders';
import { buyerFees, parsePrice } from '../pricing';
import { deleteArticle, updateArticle } from '../social';

jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn(), addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })) }));

const ME = 'm9';

describe('prix saisi', () => {
  it.each([['12', 12], ['12,5', 12.5], ['12.50', 12.5], [' 1 ', 1], ['10000', 10000]])('accepte « %s »', (v, n) => expect(parsePrice(v)).toBe(n));
  it.each(['', '0', '-5', '0,50', '10000,01', '1e9', 'Infinity', 'NaN', '12,345', '12abc', '<script>'])('refuse « %s »', (v) => expect(parsePrice(v)).toBe(0));
});

describe('annonces : seul le vendeur modifie ou supprime', () => {
  beforeEach(() => signIn('apple'));

  it('refuse la modification de l’annonce d’un autre membre', () => {
    const before = articleById('a1').price; // vendeur m1
    expect(updateArticle('a1', { price: 1 })).toBe(false);
    expect(articleById('a1').price).toBe(before);
  });

  it('accepte la modification de ma propre annonce', () => {
    expect(updateArticle('a8', { title: 'Bouclier Hylien (modifié)' })).toBe(true); // vendeur m9
    expect(articleById('a8').title).toBe('Bouclier Hylien (modifié)');
  });

  it('refuse toute modification sans connexion', () => {
    signOut();
    expect(updateArticle('a8', { price: 1 })).toBe(false);
  });

  it('refuse la suppression de l’annonce d’un autre membre', () => {
    deleteArticle('a2');
    expect(() => articleById('a2')).not.toThrow();
  });
});

describe('paiement : montant recalculé, jamais fourni par l’écran', () => {
  beforeEach(() => signIn('apple'));

  it('calcule article + frais + livraison', () => {
    const q = quoteOrder('a6'); // 95 €, colis 3 kg
    expect(q.total).toBe(Math.round((buyerFees(95, 'Cosplay').total + q.shipping) * 100) / 100);
  });

  it('ignore un code promo inconnu', () => {
    expect(quoteOrder('a6', 'GRATUIT100').discount).toBe(0);
  });

  it('refuse l’achat de ma propre annonce', () => {
    expect(purchaseBlocker('a8', ME)).toMatch(/propre annonce/);
    expect(submitOrder('a8', ME)).toEqual({ error: expect.stringMatching(/propre annonce/) });
  });

  it('enregistre le montant recalculé', () => {
    const r = submitOrder('a6', ME, 'animed5');
    if ('error' in r) throw new Error(r.error);
    expect(getOrders().find((o) => o.id === r.orderId)?.total).toBe(quoteOrder('a6', 'ANIMED5').total);
  });

  it('refuse un second achat d’un article déjà vendu', () => {
    expect(submitOrder('a6', ME)).toEqual({ error: expect.stringMatching(/déjà été vendu/) });
  });
});

describe('commandes : seul l’acheteur d’une commande livrée répond', () => {
  it('refuse une note hors de 1 à 5', () => {
    expect(confirmOrder('N-1075', 99, '')).toBe(false);
    expect(confirmOrder('N-1075', 0, '')).toBe(false);
    expect(confirmOrder('N-1075', 4.5, '')).toBe(false);
  });

  it('refuse de confirmer une de mes ventes à la place de l’acheteur', () => {
    expect(confirmOrder('N-1061', 5, '')).toBe(false); // vente (received)
    expect(openDispute('N-1061', 'faux litige')).toBe(false);
  });

  it('refuse une commande qui n’est pas livrée, ou un litige sans motif', () => {
    expect(confirmOrder('N-1042', 5, '')).toBe(false); // en cours de livraison
    expect(openDispute('N-1075', '   ')).toBe(false);
  });

  it('accepte la confirmation de l’acheteur', () => {
    expect(confirmOrder('N-1075', 5, 'Parfait')).toBe(true);
    expect(confirmOrder('N-1075', 5, 'Encore')).toBe(false); // déjà confirmée
  });

  it('refuse le téléchargement d’un patron que je n’ai pas acheté', () => {
    const sale = placeOrder('a5', 'm2', 15.9, 'digital');
    const o = getOrders().find((x) => x.id === sale)!;
    expect(o.kind).toBe('placed');
    expect(downloadFile('N-1061', 'patron.pdf')).toBe(false); // une vente, pas un achat
  });
});
