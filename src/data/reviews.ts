import { members } from './mock';

// Évaluations reçues par un membre (mock). Générées de façon stable à partir d'un petit
// jeu de textes, en attendant les vrais avis laissés après chaque commande.
export type Review = {
  id: string; authorId: string; rating: number; date: string; text: string;
  at: string; // date ISO, pour trier
  auto?: boolean; // évaluation automatique (aucune réponse de l'acheteur 48 h après la livraison)
};

const TEXTS: [number, string][] = [
  [5, 'Article conforme à la description, très bien emballé. Merci !'],
  [5, 'Envoi super rapide et vendeuse adorable, je recommande.'],
  [4, 'Très bon état, petit défaut non signalé mais rien de grave.'],
  [5, 'Finitions incroyables, on voit le travail fait main.'],
  [4, 'Bonne communication, colis arrivé en quelques jours.'],
  [5, 'Parfait pour ma convention, merci pour les conseils d’entretien !'],
];
// [date affichée, date ISO] du plus récent au plus ancien.
const DATES: [string, string][] = [
  ['28 nov. 2026', '2026-11-28'], ['14 nov. 2026', '2026-11-14'], ['2 nov. 2026', '2026-11-02'],
  ['19 oct. 2026', '2026-10-19'], ['3 oct. 2026', '2026-10-03'], ['21 sept. 2026', '2026-09-21'],
];

export function reviewsOf(memberId: string): Review[] {
  const m = members.find((x) => x.id === memberId);
  if (!m || !m.reviews) return [];
  const authors = members.filter((x) => x.id !== memberId);
  const seed = Number(memberId.replace(/\D/g, '')) || 0;
  return Array.from({ length: Math.min(m.reviews, TEXTS.length) }, (_, i) => {
    const [rating, text] = TEXTS[(i + seed) % TEXTS.length];
    return { id: `${memberId}-r${i}`, authorId: authors[(i + seed) % authors.length].id, rating, date: DATES[i][0], at: DATES[i][1], text };
  });
}
