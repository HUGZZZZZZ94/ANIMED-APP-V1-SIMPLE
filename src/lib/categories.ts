import { ACCESSORY, GENDERS, LEFTOVER_TYPES, MATERIALS, PATTERN, SHOE_SIZES, SHOES, WIG, WIG_LENGTHS } from './listingOptions';
import { Ionicons } from '@expo/vector-icons';
import { Article, licences } from '../data/mock';
import { Category } from './pricing';

// Un filtre de catégorie : son titre, comment lire la valeur sur un article,
// et ses choix (liste fixe, ou à défaut les valeurs trouvées dans les articles).
export type FilterDef = {
  id: string;
  title: string;
  get: (a: Article) => string | undefined;
  values?: string[];
};

// Les 6 grandes catégories, dans l'ordre d'affichage.
// `slug` sert dans l'adresse de l'écran : /discover/<slug>.
// `filters` : filtres adaptés à la catégorie, alignés sur les champs du formulaire de vente (§4.9).
// `maxPrices` : paliers du filtre « Prix maximum ».
// `browseBy` : grandes entrées de la catégorie, en menu déroulant (ex. Licence).
// Icônes provisoires (Ionicons) en attendant les logos ANIMED.
export type CategoryInfo = {
  slug: string;
  key: Category;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  filters: FilterDef[];
  maxPrices: number[];
  browseBy: string[]; // filtres proposés en menu déroulant en haut de l'écran de la catégorie (ids de `filters`)
};

const spec = (id: string) => (a: Article) => a.specs?.[id];

// Filtre « Prix » par tranches : chaque tranche va du plafond précédent (exclu) à `max` (inclus).
const priceRange = (bands: { label: string; max: number }[]): FilterDef => ({
  id: 'price',
  title: 'Prix',
  get: (a) => bands.find((b) => a.price <= b.max)?.label,
  values: bands.map((b) => b.label),
});

const CONDITIONS =['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];

const licence: FilterDef = { id: 'licence', title: 'Licence / Univers', get: (a) => a.licence, values: licences };
const character: FilterDef = { id: 'character', title: 'Personnage', get: (a) => a.character };
const condition: FilterDef = { id: 'condition', title: 'État', get: (a) => a.condition || undefined, values: CONDITIONS };
const fabrication: FilterDef = { id: 'fabrication', title: 'Fabrication', get: (a) => a.fabrication, values: ['Fait main', 'Industrielle'] };

export const CATEGORIES: CategoryInfo[] = [
  {
    // Prix : en tranches dans le menu « Prix » (pas de paliers « Prix maximum » en plus).
    slug: 'cosplays', key: 'Cosplay', label: 'Cosplays', icon: 'shirt-outline', maxPrices: [],
    browseBy: ['cosplayType', 'fabrication', 'tagSize', 'euSize', 'gender', 'condition', 'licence', 'price'],
    filters: [
      { id: 'cosplayType', title: 'Type de cosplay', get: spec('cosplayType'), values: ['Tenue complète', 'Haut', 'Bas', 'Robe', 'Uniforme', 'Combinaison', 'Cape / manteau'] },
      fabrication,
      { id: 'tagSize', title: 'Taille étiquette', get: (a) => a.size, values: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'] },
      { id: 'euSize', title: 'Taille équivalent Europe', get: spec('euSize'), values: ['32', '34', '36', '38', '40', '42', '44', '46', '48', '50'] },
      { id: 'gender', title: 'Genre / Coupe', get: spec('gender'), values: ['Femme', 'Homme', 'Unisexe'] },
      condition,
      licence,
      priceRange([
        { label: 'Moins de 30 €', max: 30 },
        { label: '30 à 60 €', max: 60 },
        { label: '60 à 100 €', max: 100 },
        { label: 'Plus de 100 €', max: Infinity },
      ]),
      character,
    ],
  },
  {
    slug: 'perruques', key: 'Perruques', label: 'Perruques', icon: 'cut-outline', maxPrices: [15, 30, 50], browseBy: ['licence'],
    filters: [
      licence,
      character,
      { id: 'wigType', title: 'Type de perruque', get: spec('wigType'), values: WIG.type },
      { id: 'wigStyle', title: 'Style', get: spec('wigStyle'), values: WIG.style },
      { id: 'fiber', title: 'Type de fibre', get: spec('fiber'), values: WIG.fiber },
      { id: 'length', title: 'Longueur', get: spec('length'), values: WIG_LENGTHS },
      condition,
    ],
  },
  {
    slug: 'chaussures', key: 'Chaussures', label: 'Chaussures', icon: 'footsteps-outline', maxPrices: [20, 40, 70], browseBy: ['licence'],
    filters: [
      { id: 'shoeSize', title: 'Pointure EU', get: spec('shoeSize'), values: SHOE_SIZES },
      { id: 'heelHeight', title: 'Hauteur de talon', get: spec('heelHeight'), values: SHOES.heelHeight },
      { id: 'heelType', title: 'Type de talon', get: spec('heelType'), values: SHOES.heelType },
      { id: 'closure', title: 'Fermeture', get: spec('closure'), values: SHOES.closure },
      { id: 'gender', title: 'Genre / Coupe', get: spec('gender'), values: GENDERS },
      licence,
      condition,
    ],
  },
  {
    slug: 'patrons', key: 'Patrons', label: 'Patrons', icon: 'document-text-outline', maxPrices: [5, 10, 20], browseBy: ['licence'],
    filters: [
      { id: 'patternType', title: 'Type de patron', get: spec('patternType'), values: PATTERN.type },
      { id: 'format', title: 'Format', get: spec('format'), values: PATTERN.format },
      { id: 'level', title: 'Niveau', get: spec('level'), values: PATTERN.level },
      licence,
    ],
  },
  {
    slug: 'accessoires', key: 'Accessoires', label: 'Accessoires', icon: 'diamond-outline', maxPrices: [20, 50, 100], browseBy: ['licence'],
    filters: [
      licence,
      { id: 'accType', title: 'Type d’accessoire', get: spec('accType'), values: ACCESSORY.type },
      { id: 'usage', title: 'Usage', get: spec('usage'), values: ACCESSORY.usage },
      { id: 'material', title: 'Matériau principal', get: spec('material'), values: MATERIALS },
      { id: 'led', title: 'Éclairage LED', get: spec('led'), values: ['Oui', 'Non'] },
      fabrication,
      condition,
    ],
  },
  {
    slug: 'restes', key: 'Restes & incomplets', label: 'Restes et incomplets', icon: 'extension-puzzle-outline', maxPrices: [10, 25, 50], browseBy: ['licence'],
    filters: [
      { id: 'leftoverType', title: 'Type de reste', get: spec('leftoverType'), values: LEFTOVER_TYPES },
      licence,
    ],
  },
];

export const categoryBySlug = (slug?: string) => CATEGORIES.find((c) => c.slug === slug);
