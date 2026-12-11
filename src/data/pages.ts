import { CGU } from './legal/cgu';
// Contenu des pages d'information (Profil › « À propos de nous », « Informations légales », « Notre plateforme »).
// ⚠️ BROUILLON à faire valider par ANIMED. Les éléments entre [crochets] sont à compléter.
// Les textes légaux en particulier doivent être relus par un ou une juriste avant la mise en ligne.
export type InfoSection = { title: string; body: string };
export type InfoPage = { title: string; intro: string; sections: InfoSection[] };

export const infoPages = {
  about: {
    title: 'À propos de nous',
    intro: 'La marketplace 100% cosplay',
    sections: [
      {
        title: 'La marketplace 100% cosplay',
        body: 'ANIMED est la première plateforme française dédiée à l’achat et la vente d’articles cosplay d’occasion : cosplays, wigs, accessoires.\n\nUn cosplay demande souvent des dizaines d’heures de travail, pour un personnage porté le temps d’une convention. Ensuite, ces créations finissent oubliées dans un placard. ANIMED leur donne une seconde vie, entre les mains de cosplayeurs qui sauront les apprécier.',
      },
      {
        title: 'Comment tout a commencé',
        body: 'Un jour, la grande sœur d’Hugo, créateur de la plateforme, a voulu vendre un accessoire cosplay sur un site généraliste. Son annonce a été refusée : la plateforme n’était pas adaptée à ce type de produit.\n\nCe refus a révélé un vrai manque : il n’existait pas de plateforme dédiée à la communauté cosplay.\n\nANIMED est née de ce constat !',
      },
      {
        title: 'Notre mission',
        body: 'Donner une seconde vie aux créations cosplay, et donner aux vendeurs, makers, compétiteurs, cosplayeurs occasionnels un espace pensé pour eux. Chaque cosplay qui trouve un nouveau propriétaire, c’est moins de gaspillage, plus d’accessibilité pour découvrir le cosplay, et une communauté qui continue de grandir.',
      },
      {
        title: 'L’équipe',
        body: 'ANIMED est fondée par Hugo et Basil, qui ont voulu résoudre ce manque en créant la plateforme qu’il manquait à leur communauté.',
      },
      { title: 'Nous contacter', body: 'E-mail : contact@animedfrance.fr\nRéseaux sociaux : [Instagram, TikTok, X…]\nPour une question sur une commande, passe d’abord par le Centre d’aide.' },
    ],
  },
  legal: {
    title: 'Informations légales',
    intro: 'Les documents qui encadrent l’utilisation d’ANIMED.',
    sections: [
      {
        title: 'Mentions légales',
        // Texte officiel fourni par ANIMED FRANCE.
        body: [
          '1. Éditeur',
          'Le site ANIMED est édité par la société :',
          'Dénomination sociale : ANIMED FRANCE\nForme juridique : Société par actions simplifiée (SAS)\nCapital social : 500,00 €\nSIREN : 992 234 104\nSIRET (siège social) : 992 234 104 00014\nN° TVA intracommunautaire : FR80 992 234 104\nCode NAF / APE : 62.01Z — Programmation informatique\nSiège social : 46 avenue du Maréchal Joffre, 94120 Fontenay-sous-Bois\nDate de création : 02 octobre 2025\nAdresse e-mail : contact@animedfrance.fr',
          '2. Directeur de la publication',
          'Le directeur de la publication est Monsieur Hugo GENDRE, en sa qualité de Président d’ANIMED FRANCE.\nContact : contact@animedfrance.fr',
          '3. Hébergement du site',
          'Le site ANIMED est hébergé par la société Infomaniak Network SA, dont le siège social est situé Rue Eugène-Marziano 25, 1227 Les Acacias (Genève), Suisse — www.infomaniak.com — support@infomaniak.com',
          '4. Propriété intellectuelle',
          'L’ensemble des éléments composant le site ANIMED (textes, graphismes, logiciels, photographies, images, sons, plans, noms, logos, marques, créations et œuvres protégées) sont la propriété exclusive d’ANIMED FRANCE ou font l’objet d’une autorisation d’utilisation.',
          'Toute reproduction, représentation, modification, publication ou adaptation de tout ou partie des éléments du site, quel que soit le moyen ou le procédé utilisé, est interdite sans autorisation écrite préalable d’ANIMED FRANCE, sous peine de contrefaçon au sens des articles L.335-2 et suivants du Code de la propriété intellectuelle.',
          '5. Protection des données personnelles',
          'ANIMED FRANCE traite les données personnelles de ses utilisateurs en qualité de responsable de traitement, conformément au Règlement Général sur la Protection des Données (RGPD — Règlement UE 2016/679) et à la loi Informatique et Libertés modifiée.',
          'Pour toute information sur la collecte et le traitement de vos données personnelles, ou pour exercer vos droits (accès, rectification, suppression, portabilité, opposition), consulter la Politique de Confidentialité du site ou contacter : contact@animedfrance.fr',
          'Vous disposez également du droit d’introduire une réclamation auprès de la Commission Nationale de l’Informatique et des Libertés (CNIL) — www.cnil.fr.',
          'Si vous résidez dans un autre État membre de l’Union européenne, vous pouvez également introduire une réclamation auprès de l’autorité de contrôle de votre pays de résidence — pour la Belgique, l’Autorité de protection des données (APD) — www.autoriteprotectiondonnees.be.',
          '6. Cookies et traceurs',
          'Le site ANIMED est susceptible d’utiliser des cookies et traceurs afin d’améliorer l’expérience utilisateur et d’analyser le trafic. Conformément aux recommandations de la CNIL, votre consentement est recueilli avant le dépôt de tout cookie non strictement nécessaire au fonctionnement du site.',
          'Pour en savoir plus sur les cookies utilisés et paramétrer vos préférences, consulter notre Politique de Cookies disponible sur le site.',
          '7. Limitation de responsabilité',
          'ANIMED FRANCE s’efforce d’assurer l’exactitude et la mise à jour des informations diffusées sur le site. Toutefois, ANIMED FRANCE ne peut garantir l’exhaustivité, l’exactitude ou l’actualité des informations publiées et décline toute responsabilité pour toute imprécision, inexactitude ou omission.',
          'ANIMED FRANCE ne saurait être tenue responsable des dommages directs ou indirects résultant de l’utilisation du site ou de l’impossibilité d’y accéder, ni des dommages résultant de l’utilisation d’autres sites auxquels le site ANIMED renverrait via des liens hypertextes.',
          '8. Liens hypertextes',
          'Le site ANIMED peut contenir des liens vers des sites tiers. ANIMED FRANCE n’exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu ou leur politique de confidentialité.',
          'Tout lien hypertexte pointant vers le site ANIMED doit faire l’objet d’une autorisation préalable écrite d’ANIMED FRANCE.',
          '9. Droit applicable et juridiction compétente',
          'Les présentes mentions légales sont régies par le droit français. En cas de litige, et à défaut de résolution amiable, les tribunaux compétents du lieu de résidence de l’utilisateur seront saisis.',
          'Conformément au règlement (UE) n° 1215/2012 (Bruxelles I bis), cette disposition ne prive pas l’utilisateur consommateur du droit de saisir les juridictions de son propre pays de résidence, et ne peut être invoquée pour l’attraire devant une autre juridiction que celle de son pays de résidence.',
          '10. Contact',
          'Pour toute question relative aux présentes mentions légales ou au fonctionnement du site, vous pouvez contacter ANIMED FRANCE à l’adresse suivante :',
          'ANIMED FRANCE\n46 avenue du Maréchal Joffre\n94120 Fontenay-sous-Bois\ncontact@animedfrance.fr',
        ].join('\n\n'),
      },
      {
        title: 'Conditions générales d’utilisation',
        body: CGU, // texte officiel : src/data/legal/cgu.ts
      },
      {
        title: 'Conditions générales de vente',
        body: 'Les CGV précisent les frais acheteur (10 % de protection + frais fixes), l’absence de frais pour le vendeur, le blocage du paiement jusqu’à la réception, le délai de 48 h pour confirmer ou déclarer un litige, et les modalités de remboursement.\n\n[Texte complet à fournir.]',
      },
      {
        title: 'Politique de confidentialité',
        body: 'Données collectées : compte (nom, e-mail, pseudo), adresse de livraison, annonces, messages et historique de commandes. Elles servent à faire fonctionner le service, à traiter les commandes et à assurer la sécurité. Les paiements sont traités par Stripe : ANIMED ne stocke pas tes données bancaires.\n\nConformément au RGPD, tu peux demander l’accès, la rectification ou la suppression de tes données à contact@animedfrance.fr.\n\n[Durées de conservation et sous-traitants à compléter.]',
      },
      {
        title: 'Politique cookies',
        body: 'Les traceurs nécessaires (connexion, sécurité, paiement) sont toujours actifs. Les traceurs de mesure d’audience, de personnalisation et de publicité ne sont déposés qu’avec ton accord. Tu peux modifier ton choix à tout moment dans Profil › Paramètres des cookies.',
      },
    ],
  },
  platform: {
    title: 'Notre plateforme',
    intro: 'Comment fonctionne ANIMED, en quelques minutes.',
    sections: [
      {
        title: 'Comment ça marche',
        body: '1. Le vendeur publie son article avec photos et description détaillée.\n2. L’acheteur l’achète directement ou fait une offre.\n3. Le paiement est bloqué par ANIMED.\n4. Le vendeur expédie en point relais.\n5. L’acheteur confirme la bonne réception sous 48 h : le vendeur est payé.',
      },
      {
        title: 'Acheter en toute sécurité',
        body: 'Ton argent n’est versé au vendeur qu’après ta confirmation (ou 48 h après la livraison sans litige). Si l’article n’arrive pas ou ne correspond pas à l’annonce, déclare un litige : l’équipe ANIMED l’examine et peut te rembourser. Les frais de protection (10 % + frais fixes) financent cette garantie.',
      },
      {
        title: 'Vendre sur ANIMED',
        body: 'Aucun frais vendeur. Il te faut simplement une adresse de livraison et un compte Stripe pour recevoir tes paiements. Les filtres propres au cosplay (licence, personnage, taille, type de perruque…) aident les acheteurs à trouver tes articles.',
      },
      {
        title: 'Les Créateurs ANIMED',
        body: 'Les créateurs et créatrices proposent des commissions : cosplays sur mesure, perruques coiffées, props, retouches. Ils présentent leurs services avec photos, tarifs de départ et délais, et partagent leurs réalisations sur leur blog. Le badge « Créateur Animed » distingue les profils reconnus par la communauté.',
      },
      {
        title: 'Nos engagements',
        body: '• Une plateforme 100 % dédiée au cosplay.\n• Un paiement protégé pour chaque achat.\n• Aucune contrefaçon tolérée.\n• Des évaluations honnêtes après chaque commande.\n• Une communauté bienveillante, modérée par l’équipe.',
      },
    ],
  },
} satisfies Record<string, InfoPage>;

export type InfoPageId = keyof typeof infoPages;
