// Estimation des frais de port (point relais) selon le poids du colis.
// ⚠️ Tarifs INDICATIFS (maquette) : à remplacer par la grille réelle du transporteur (Mondial Relay) une fois branché.
export const WEIGHT_BRACKETS: { max: number; label: string; price: number }[] = [
  { max: 0.5, label: 'Jusqu’à 500 g', price: 4.49 },
  { max: 1, label: '500 g à 1 kg', price: 4.99 },
  { max: 2, label: '1 à 2 kg', price: 6.49 },
  { max: 5, label: '2 à 5 kg', price: 9.99 },
  { max: 10, label: '5 à 10 kg', price: 14.99 },
  { max: 20, label: '10 à 20 kg', price: 21.99 },
  { max: 30, label: '20 à 30 kg', price: 29.99 },
];


// Frais Mondial Relay selon le poids du colis (kg).
export const shippingFor = (kg: number) => WEIGHT_BRACKETS.find((b) => kg <= b.max)?.price ?? WEIGHT_BRACKETS[WEIGHT_BRACKETS.length - 1].price;
