// Icônes ANIMED des catégories (dessin dans un rond rouge), copies réduites
// des fichiers d'origine assets/images/animed_icone_*.png.
// require() d'une image locale renvoie un identifiant numérique.
export const CATEGORY_IMAGES: Record<string, number> = {
  Cosplay: require('../../assets/images/categories/cosplay.png'),
  Perruques: require('../../assets/images/categories/perruques.png'),
  Chaussures: require('../../assets/images/categories/chaussures.png'),
  Patrons: require('../../assets/images/categories/patrons.png'),
  Accessoires: require('../../assets/images/categories/accessoires.png'),
  'Restes & incomplets': require('../../assets/images/categories/reste_incomplets.png'),
};
