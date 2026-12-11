import { CommissionsList } from '../src/components/CommissionsList';

// Commissions : les commissions proposées (une carte par service), comme une liste d'articles.
// Ouvert depuis l'Accueil (« Les Commissions ouvertes » › Voir tout) ; ce n'est plus un onglet.
export default function Commissions() {
  return <CommissionsList />;
}
