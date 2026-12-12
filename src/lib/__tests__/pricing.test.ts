import { buyerFees, isOfferValid, offerRange, round2 } from '../pricing';

describe('frais acheteur (10 % + frais fixes)', () => {
  it('ajoute 10 % et 2,00 € pour un article classique', () => {
    expect(buyerFees(95, 'Cosplay')).toEqual({ protection: 9.5, fixed: 2, total: 106.5 });
  });
  it('ajoute 10 % et 0,50 € pour un patron', () => {
    expect(buyerFees(14, 'Patrons')).toEqual({ protection: 1.4, fixed: 0.5, total: 15.9 });
  });
  it('arrondit au centime', () => {
    expect(buyerFees(9.99, 'Perruques')).toEqual({ protection: 1, fixed: 2, total: 12.99 });
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
});

describe('fourchette des offres (60 % du prix → prix − 0,01 €)', () => {
  it('calcule les bornes', () => {
    expect(offerRange(100)).toEqual({ min: 60, max: 99.99 });
  });
  it('arrondit le minimum au centime supérieur', () => {
    expect(offerRange(9.99).min).toBe(6);
  });
  it('accepte les bornes et refuse en dehors', () => {
    expect(isOfferValid(60, 100)).toBe(true);
    expect(isOfferValid(99.99, 100)).toBe(true);
    expect(isOfferValid(59.99, 100)).toBe(false);
    expect(isOfferValid(100, 100)).toBe(false);
  });
});
