// Suppression du compte, conforme RGPD (droit à l'effacement, art. 17).
//
// EFFACÉ tout de suite :
//  - profil : nom, @, photo, bannière, bio, ville (le membre devient « Membre supprimé ») ;
//  - annonces en vente et brouillons, publications du blog, services de commission et infos d'entreprise ;
//  - conversations, messages et photos envoyées, demandes de commission ;
//  - j'aime, abonnements, notifications, préférences, historique de recherche ;
//  - adresse, lien vers le compte Stripe, préférences push et jeton de l'appareil ;
//  - la session (déconnexion).
// GARDÉ, sans profil rattaché, pour les obligations légales :
//  - commandes terminées ou annulées et leurs paiements : pièces comptables, 10 ans (Code de commerce, art. L123-22) ;
//  - avis laissés aux vendeurs, signés « Membre supprimé » (ils appartiennent aussi au vendeur évalué) ;
//  - signalements envoyés (modération, sécurité des membres).
//  Côté serveur s'y ajouteront : e-mail de connexion et données de connexion pendant 1 an
//  (LCEN, décret 2021-1362), puis effacement automatique ; Stripe garde ses propres données de vérification.
//
// ⚠️ Mock : tout est en mémoire. Avec le back-end (Supabase), cette fonction appellera une fonction serveur
// qui fera les mêmes étapes dans la base (et le stockage des photos), puis supprimera l'utilisateur d'Auth.
import { purgeAccount } from './account';
import { signOut } from './auth';
import { purgePosts } from './blog';
import { purgeRequests } from './commissionRequests';
import { purgeMyCommissions } from './commissions';
import { purgeDrafts } from './drafts';
import { pendingOrders } from './orders';
import { purgePreferences } from './preferences';
import { anonymizeMember } from './profile';
import { purgePush } from './push';
import { purgeSearchHistory } from './searchHistory';
import { purgeSocial } from './social';
import { purgeMessages } from './store';

// Raison qui empêche la suppression, ou null si elle est possible.
export function deletionBlocker(): string | null {
  const n = pendingOrders().length;
  return n ? `Tu as ${n} commande${n > 1 ? 's' : ''} en cours. Termine-${n > 1 ? 'les' : 'la'} (ou attends l'annulation) avant de supprimer ton compte.` : null;
}

export function deleteAccount(memberId: string): boolean {
  if (deletionBlocker()) return false;
  purgeSocial(memberId);
  purgeDrafts(memberId);
  purgePosts(memberId);
  purgeRequests(memberId);
  purgeMyCommissions();
  purgeMessages();
  purgePreferences();
  purgeSearchHistory();
  purgePush(memberId);
  purgeAccount();
  anonymizeMember(memberId);
  signOut();
  return true;
}
