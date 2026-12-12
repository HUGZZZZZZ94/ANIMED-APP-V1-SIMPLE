import { articles, members } from '../../data/mock';
import { currentUser, signIn } from '../auth';
import { deleteAccount, deletionBlocker } from '../deleteAccount';
import { draftById, saveDraft, type DraftContent } from '../drafts';
import { getOrders, pendingOrders } from '../orders';

// Module natif des notifications : simulé (aucun téléphone en test).
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn(), addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })) }));
// Commandes en cours : vraie règle par défaut, remplaçable par test.
jest.mock('../orders', () => {
  const actual = jest.requireActual('../orders');
  return { ...actual, pendingOrders: jest.fn(actual.pendingOrders) };
});

const ME = 'm9';

describe('suppression du compte', () => {
  beforeEach(() => signIn('apple'));

  it('est refusée tant qu’une commande est en cours', () => {
    expect(pendingOrders().length).toBeGreaterThan(0); // données de démo
    expect(deletionBlocker()).toMatch(/commandes? en cours/);
    expect(deleteAccount(ME)).toBe(false);
    expect(currentUser()).not.toBeNull();
    expect(members.find((m) => m.id === ME)?.deleted).toBeFalsy();
  });

  it('efface les données personnelles et garde les commandes passées, anonymisées', () => {
    jest.mocked(pendingOrders).mockReturnValue([]);
    const draftId = saveDraft(ME, {} as DraftContent, undefined, { silent: true });
    const ordersBefore = getOrders().length;
    expect(articles.some((a) => a.sellerId === ME)).toBe(true);

    expect(deleteAccount(ME)).toBe(true);

    expect(currentUser()).toBeNull(); // déconnecté
    expect(articles.some((a) => a.sellerId === ME)).toBe(false); // annonces retirées du catalogue
    expect(draftById(draftId)).toBeUndefined(); // brouillons effacés
    const me = members.find((m) => m.id === ME)!;
    expect(me).toMatchObject({ name: 'Membre supprimé', bio: '', deleted: true });
    expect([me.photo, me.username, me.city, me.banner]).toEqual([undefined, undefined, undefined, undefined]);
    expect(getOrders()).toHaveLength(ordersBefore); // pièces comptables conservées
  });
});
