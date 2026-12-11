// Choix proposés dans les listes déroulantes du formulaire de vente.
// Partagés avec les filtres de Découvrir pour que les annonces publiées y soient bien classées.

export const FABRICATION = ['Fait-main', 'Industriel', 'Semi-custom'];

export const WIG = {
  type: ['Lace Front', 'Full Lace', 'Classique', 'U-part', '360 Lace'],
  style: ['Lisse', 'Ondulée', 'Bouclée', 'Crépue', 'Tressée', 'Spike', 'Autre'],
  fiber: ['Synthétique', 'Naturel', 'Mixte'],
  cap: ['Ajustable', 'Non-ajustable'],
  universe: ['Manga', 'Animé', 'Comics', 'Jeux-Vidéo', 'Original', 'Autres'],
};

// Longueur saisie en cm → tranche utilisée par le filtre « Longueur » de Découvrir.
export const WIG_LENGTHS = ['Courte (< 30 cm)', 'Mi-longue (30–60 cm)', 'Longue (> 60 cm)'];
export function wigLengthBracket(cmText: string) {
  const cm = parseFloat(cmText.replace(',', '.'));
  if (!cm) return undefined;
  return cm < 30 ? WIG_LENGTHS[0] : cm <= 60 ? WIG_LENGTHS[1] : WIG_LENGTHS[2];
}

// Matériau principal : même liste pour Cosplay et Accessoires.
export const MATERIALS = ['Mousse EVA', 'Tissu', 'Résine', 'Thermoplastique', 'Latex', 'Métal', 'Cuir', 'Mixte', 'Autre'];

export const ACCESSORY = {
  type: ['Armes', 'Accessoire de corps', 'Accessoire de tête', 'Prop', 'Bijou', 'Objet de scène', 'Set complet', 'Autres'],
  usage: ['Porté', 'Décoration / Scène', 'Porté et Décoration / Scène'],
};

export const GENDERS = ['Femme', 'Homme', 'Mixte'];
export const SHOE_SIZES = Array.from({ length: 15 }, (_, i) => String(34 + i)); // 34 à 48

// Chaussures : propositions à valider par ANIMED (non fournies dans la demande, sauf Genre / Coupe).
export const SHOES = {
  heelHeight: ['Plat (0 à 1 cm)', 'Petit talon (1 à 3 cm)', 'Talon moyen (3 à 6 cm)', 'Haut talon (6 à 9 cm)', 'Très haut talon (9 cm et +)'],
  heelType: ['Sans talon', 'Bloc', 'Aiguille', 'Compensé', 'Plateforme', 'Bobine', 'Cubain', 'Autre'],
  material: ['Cuir', 'Simili-cuir', 'Daim', 'Tissu', 'Vinyle / Verni', 'Caoutchouc', 'Plastique', 'Mixte', 'Autre'],
  finish: ['Mate', 'Brillante', 'Satinée', 'Vernie', 'Métallisée', 'Pailletée', 'Peinte à la main', 'Customisée'],
  closure: ['Lacets', 'Zip', 'Boucle', 'Scratch', 'Élastique', 'Sans fermeture (à enfiler)', 'Autre'],
};

// Patrons (fichiers numériques).
export const PATTERN = {
  type: ['Couture (tissu)', 'Armures et accessoires', 'Mixte'],
  format: ['PDF', 'JPEG', 'SVG'],
  pdfDetails: ['PDF A4', 'PDF A3', 'PDF A0', 'PDF Letter', 'Avec calques', 'Projection', 'Avec marges de couture', 'Sans marges de couture'],
  level: ['Débutant', 'Intermédiaire', 'Avancé'],
  sizes: ['Taille unique', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL', '7XL'],
};
// Types de fichiers acceptés à l'envoi, selon le format choisi (tous si aucun format choisi).
export const PATTERN_MIME: Record<string, string> = { PDF: 'application/pdf', JPEG: 'image/jpeg', SVG: 'image/svg+xml' };

// État de l'article (toutes catégories sauf Patrons).
export const CONDITIONS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Moyen', 'Usé'];

// Restes & incomplets (proposition à valider par ANIMED).
export const LEFTOVER_TYPES = ['Tissu', 'Mousse / EVA', 'Pièces de cosplay', 'Cosplay incomplet', 'Perruque à retravailler', 'Mercerie (boutons, fermetures…)', 'Autre'];
