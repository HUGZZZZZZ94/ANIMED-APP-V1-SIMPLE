import { AUTO_REVIEW_DELAY, applyCarrierTracking, downloadFile, formatTimeLeft, getOrders, MAX_DOWNLOADS, placeOrder, runAutoReviews, timeLeftToConfirm } from '../orders';
import type { Order, ParcelTracking } from '../../data/mock';

const HOUR = 3600 * 1000;
const T = Date.UTC(2026, 11, 1); // date de livraison réaliste
const order = (patch: Partial<Order>): Order => ({ id: 'o', kind: 'placed', date: '', status: 'Livrée', articleId: 'a1', otherId: 'm1', total: 10, ...patch });
const tracking = (status: ParcelTracking['status']): ParcelTracking => ({ status, label: status, events: [], checkedAt: 0 });

describe('délai de 48 h après livraison', () => {
  it('donne le temps restant pour une commande livrée', () => {
    expect(timeLeftToConfirm(order({ deliveredAt: T }), T + 40 * HOUR)).toBe(8 * HOUR);
    expect(timeLeftToConfirm(order({ deliveredAt: T }), T + 60 * HOUR)).toBe(0);
  });
  it('ne concerne que les commandes livrées', () => {
    expect(timeLeftToConfirm(order({ status: 'En cours de livraison', deliveredAt: T }))).toBeNull();
  });
  it('formate le temps restant', () => {
    expect(formatTimeLeft(8 * HOUR + 5 * 60000)).toBe('8 h 05');
    expect(formatTimeLeft(42 * 60000)).toBe('42 min');
  });
  it('finalise les commandes livrées depuis plus de 48 h, avec un avis automatique', () => {
    // Au lancement, la vente livrée il y a 50 h (données de démo) a déjà été évaluée.
    expect(getOrders().find((o) => o.id === 'N-1049')?.status).toBe('Terminée');
    // Celle livrée il y a 40 h attend encore… puis est finalisée une fois le délai passé.
    const pending = getOrders().find((o) => o.id === 'N-1075')!;
    expect(pending.status).toBe('Livrée');
    runAutoReviews(pending.deliveredAt! + AUTO_REVIEW_DELAY);
    expect(getOrders().find((o) => o.id === 'N-1075')?.status).toBe('Terminée');
  });
});

describe('patrons : 3 téléchargements par fichier', () => {
  it('passe la commande en « Livrée » au premier téléchargement, puis bloque après 3', () => {
    const id = placeOrder('a5', 'm2', 15.9, 'digital');
    expect(getOrders().find((o) => o.id === id)?.status).toBe('À télécharger');
    for (let i = 0; i < MAX_DOWNLOADS; i++) expect(downloadFile(id, 'patron.pdf')).toBe(true);
    expect(getOrders().find((o) => o.id === id)?.status).toBe('Livrée');
    expect(downloadFile(id, 'patron.pdf')).toBe(false);
    expect(downloadFile(id, 'notice.pdf')).toBe(true); // compteur par fichier
  });
  it('refuse le téléchargement d’une commande expédiée par colis', () => {
    const id = placeOrder('a1', 'm1', 20);
    expect(downloadFile(id, 'patron.pdf')).toBe(false);
  });
});

describe('suivi Mondial Relay', () => {
  it('fait avancer le statut, sans jamais le faire reculer', () => {
    const id = placeOrder('a2', 'm3', 25);
    expect(applyCarrierTracking(id, tracking('in_transit'))).toBe('En cours de livraison');
    expect(applyCarrierTracking(id, tracking('dropped_off'))).toBeNull(); // réponse en retard : ignorée
    expect(applyCarrierTracking(id, tracking('delivered'), T)).toBe('Livrée');
    expect(getOrders().find((o) => o.id === id)?.deliveredAt).toBe(T);
  });
  it('ne modifie plus une commande close', () => {
    expect(applyCarrierTracking('N-0987', tracking('returning'))).toBeNull();
    expect(getOrders().find((o) => o.id === 'N-0987')?.status).toBe('Terminée');
  });
});
