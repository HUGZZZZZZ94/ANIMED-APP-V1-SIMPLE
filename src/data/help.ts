import { Ionicons } from '@expo/vector-icons';

// Contenu du centre d'aide.
// ⚠️ Brouillon rédigé à partir des règles actuelles de l'app (frais, offres, 48 h, Stripe…) :
// à relire et valider par ANIMED. Pour modifier : changer les { question, answer } ci-dessous.
export type HelpArticle = { question: string; answer: string };
export type HelpTopic = { id: string; title: string; icon: keyof typeof Ionicons.glyphMap; articles: HelpArticle[] };

export const helpTopics: HelpTopic[] = [
  {
    id: 'buy', title: 'Acheter', icon: 'bag-handle-outline',
    articles: [
      { question: 'Comment acheter un article ?', answer: 'Ouvre la fiche de l’article puis touche « Acheter », en bas de l’écran. Tu choisis ton point relais, tu paies, et le vendeur a quelques jours pour expédier ton colis. Tu suis l’avancement dans Profil › Historique de ventes et achats › Mes Achats.' },
      { question: 'Comment faire une offre ?', answer: 'Sur la fiche d’un article, touche « Offre » en bas de l’écran. Tu peux proposer entre 60 % du prix et un centime de moins que le prix affiché. Le vendeur accepte, refuse ou fait une contre-proposition. Si ton offre est acceptée, tu achètes au prix convenu.' },
      { question: 'Que faire à la réception de ma commande ?', answer: 'Tu as 48 h après la livraison pour vérifier l’article. Si tout va bien, touche « Tout est OK » et laisse une évaluation : le vendeur est alors payé. En cas de problème, touche « Déclarer un litige ». Sans action de ta part sous 48 h, la commande est validée automatiquement.' },
      { question: 'Puis-je annuler un achat ?', answer: 'Tant que le vendeur n’a pas expédié le colis, contacte-le depuis la messagerie pour demander l’annulation. Une fois le colis expédié, l’achat ne peut plus être annulé, mais tu peux déclarer un litige si l’article ne correspond pas à l’annonce.' },
    ],
  },
  {
    id: 'sell', title: 'Vendre', icon: 'pricetag-outline',
    articles: [
      { question: 'Que faut-il pour commencer à vendre ?', answer: 'Deux étapes, une seule fois : renseigner ton adresse de livraison (pour les bordereaux et les retours) et créer ton compte de paiement Stripe (pour recevoir l’argent). Tu les trouves dans Profil › Mon compte.' },
      { question: 'Comment mettre un article en vente ?', answer: 'Onglet « Vendre » : choisis la catégorie, ajoute tes photos, un titre, un prix, puis remplis la description (taille, état, couleurs, licence…). Plus ta fiche est complète, plus elle sera trouvée dans les filtres.' },
      { question: 'Combien coûte la vente ?', answer: 'Rien : ANIMED ne prend aucun frais au vendeur. Tu reçois le prix affiché (ou le prix convenu en cas d’offre).' },
      { question: 'Comment modifier ou supprimer une annonce ?', answer: 'Profil › Mes annonces, puis touche l’annonce : tu peux la voir, la modifier ou la supprimer.' },
      { question: 'Quand suis-je payé·e ?', answer: 'Quand l’acheteur confirme que tout est OK, ou automatiquement 48 h après la livraison s’il ne signale aucun problème. L’argent est versé sur ton compte Stripe puis viré sur ton IBAN.' },
    ],
  },
  {
    id: 'payment', title: 'Paiement et frais', icon: 'card-outline',
    articles: [
      { question: 'Quels sont les frais pour l’acheteur ?', answer: 'Des frais de protection de 10 % du prix de l’article, plus 2,00 € de frais fixes (0,50 € pour les patrons numériques), et les frais de livraison. Le total est affiché avant le paiement.' },
      { question: 'À quoi servent les frais de protection ?', answer: 'Ton paiement est bloqué jusqu’à la bonne réception de l’article. Si l’article n’arrive pas ou ne correspond pas à l’annonce, tu peux déclarer un litige et être remboursé·e.' },
      { question: 'Pourquoi Stripe ?', answer: 'Stripe est un prestataire de paiement sécurisé utilisé par de nombreuses plateformes. ANIMED ne voit et ne stocke jamais tes numéros de carte bancaire.' },
    ],
  },
  {
    id: 'shipping', title: 'Livraison', icon: 'cube-outline',
    articles: [
      { question: 'Comment est calculé le prix de la livraison ?', answer: 'Selon le poids du colis indiqué par le vendeur (de « jusqu’à 500 g » à « 20 à 30 kg »), en point relais. Le prix estimé est affiché au vendeur lors de la mise en vente et à l’acheteur avant le paiement.' },
      { question: 'Comment expédier une vente ?', answer: 'Après la vente, tu reçois un bordereau d’envoi. Emballe soigneusement l’article (les accessoires fragiles bien protégés), colle le bordereau et dépose le colis dans un point relais.' },
      { question: 'Mon colis n’arrive pas, que faire ?', answer: 'Vérifie le suivi dans Historique de ventes et achats. Si le colis est bloqué ou perdu, contacte le vendeur via la messagerie, puis l’équipe ANIMED si le problème persiste.' },
    ],
  },
  {
    id: 'commissions', title: 'Commissions', icon: 'color-palette-outline',
    articles: [
      { question: 'Qu’est-ce qu’une commission ?', answer: 'Une création sur mesure réalisée par un créateur ou une créatrice : cosplay, perruque coiffée, prop, retouche… Chaque créateur présente ses services, ses tarifs de départ et ses délais.' },
      { question: 'Comment trouver un créateur ?', answer: 'Onglet « Commissions » : recherche par service, filtre par statut, note ou tarif, puis ouvre le profil du créateur pour voir ses réalisations et son blog.' },
      { question: 'Comment proposer mes services ?', answer: 'Profil › Mes commissions : ouvre tes commissions, ajoute tes services avec jusqu’à 10 photos d’exemple, une présentation et un délai indicatif. Tu peux les fermer à tout moment.' },
    ],
  },
  {
    id: 'account', title: 'Mon compte', icon: 'person-circle-outline',
    articles: [
      { question: 'Comment modifier mon profil ?', answer: 'Profil › Modifier (ou les trois petits points sur ta page publique) : tu peux changer ta photo de profil, ta bannière et ton texte « À propos de moi ».' },
      { question: 'Comment partager mon profil ?', answer: 'Profil › Partager : tu envoies un lien vers ta page avec toutes tes annonces, par message ou sur les réseaux.' },
      { question: 'Comment supprimer mon compte ?', answer: 'Profil › Paramètres › Supprimer mon compte. Tes annonces sont retirées. Les commandes en cours doivent être terminées avant la suppression.' },
    ],
  },
  {
    id: 'safety', title: 'Sécurité et signalements', icon: 'shield-checkmark-outline',
    articles: [
      { question: 'Comment éviter les arnaques ?', answer: 'Paie toujours dans l’application : c’est la seule façon d’être protégé·e. Ne communique jamais tes coordonnées bancaires et refuse tout paiement en dehors d’ANIMED.' },
      { question: 'Comment signaler une annonce ou un membre ?', answer: 'Depuis la fiche de l’article ou depuis la conversation, signale le contenu à l’équipe ANIMED, qui l’examine et peut retirer l’annonce ou suspendre le compte.' },
      { question: 'Les contrefaçons sont-elles autorisées ?', answer: 'Non. Les cosplays faits main inspirés d’œuvres sont acceptés, mais pas les copies de produits officiels vendues comme authentiques. Le vendeur atteste lors de la mise en vente qu’il a le droit de vendre l’article.' },
    ],
  },
];
