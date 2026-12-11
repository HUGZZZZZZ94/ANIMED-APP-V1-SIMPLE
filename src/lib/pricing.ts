// Règles de gestion du cahier des charges (ANIMED_ARCHITECTURE.docx, §4.4 et §6).
// Frais acheteur : 10 % du prix + 2,00 € de frais fixes. Patrons : 0,50 € de frais fixes.
// Aucun frais pour le vendeur.
export type Category = 'Cosplay' | 'Perruques' | 'Accessoires' | 'Chaussures' | 'Patrons' | 'Restes & incomplets';

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function buyerFees(price: number, category: Category) {
  const protection = round2(price * 0.1);
  const fixed = category === 'Patrons' ? 0.5 : 2;
  return { protection, fixed, total: round2(price + protection + fixed) };
}

// Offre : de 60 % du prix jusqu'à 0,01 € sous le prix (§4.4).
export function offerRange(price: number) {
  return { min: Math.ceil(price * 0.6 * 100) / 100, max: round2(price - 0.01) };
}

export const isOfferValid = (amount: number, price: number) => {
  const { min, max } = offerRange(price);
  return amount >= min && amount <= max;
};

export const eur = (n: number) =>
  n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
