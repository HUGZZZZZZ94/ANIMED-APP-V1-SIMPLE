// Fiche article : toutes les informations saisies dans « Vendre », regroupées et libellées comme dans le formulaire.
import { Article } from '../data/mock';
import { Category } from './pricing';
import { WEIGHT_BRACKETS } from './shipping';

export type DetailRow = { label: string; value: string };
export type DetailGroup = { title: string; rows: DetailRow[] };

// Caractéristiques propres à chaque catégorie, dans l'ordre du formulaire de vente.
// `size` et `fabrication` sont des champs de l'article ; le reste vient de `specs`.
const CATEGORY_FIELDS: Record<Category, [key: string, label: string][]> = {
  Cosplay: [
    ['cosplayType', 'Type de cosplay'], ['size', 'Taille étiquette'], ['euSize', 'Taille équivalente Europe'], ['numericSize', 'Taille numérique'],
    ['gender', 'Genre / Coupe'], ['fabrication', 'Fabrication'], ['materials', 'Matériaux principaux'], ['included', 'Éléments inclus'],
    ['shoeSize', 'Pointure des chaussures incluses'],
  ],
  Perruques: [
    ['wigType', 'Type de perruque'], ['wigStyle', 'Style'], ['fiber', 'Type de fibre'], ['cap', 'Taille bonnet'],
    ['universe', 'Univers'], ['fabrication', 'Fabrication'], ['length', 'Longueur'],
  ],
  Accessoires: [
    ['accType', 'Type d’accessoire'], ['usage', 'Usage'], ['material', 'Matériau principal'], ['fabrication', 'Fabrication'],
    ['dimensions', 'Dimensions'], ['compatibility', 'Compatibilité'], ['led', 'Éclairage LED'],
  ],
  Chaussures: [
    ['shoeSize', 'Pointure EU'], ['heelHeight', 'Hauteur de talon'], ['heelType', 'Type de talon'], ['shoeMaterial', 'Matière principale'],
    ['finish', 'Finition'], ['closure', 'Fermeture'], ['gender', 'Genre / Coupe'],
  ],
  Patrons: [
    ['patternType', 'Type de patron'], ['format', 'Format de fichier'], ['pdfDetails', 'Détails du format PDF'], ['level', 'Niveau'],
    ['sizes', 'Tailles incluses'], ['pages', 'Nombre de pages'], ['language', 'Langue'], ['instructions', 'Notice de montage incluse'],
  ],
  'Restes & incomplets': [['leftoverType', 'Type de reste'], ['pieces', 'Nombre de pièces'], ['work', 'Travaux nécessaires']],
};

const weightLabel = (kg: number) => (kg > 0 ? WEIGHT_BRACKETS.find((b) => kg <= b.max)?.label ?? `${kg} kg` : '');

export function articleDetails(a: Article): DetailGroup[] {
  const spec = (k: string) => (k === 'size' ? a.size : k === 'fabrication' ? a.fabrication : a.specs?.[k]) ?? '';
  const keep = (rows: DetailRow[]) => rows.filter((r) => r.value.trim());
  const digital = a.category === 'Patrons';
  return [
    {
      title: 'Informations générales',
      rows: keep([
        { label: 'Catégorie', value: a.category },
        { label: 'État', value: digital ? '' : a.condition },
        { label: 'Couleur principale', value: a.specs?.mainColor ?? '' },
        { label: 'Couleur secondaire', value: a.specs?.secondaryColor ?? '' },
        { label: 'Licence / Univers', value: a.licence },
        { label: 'Personnage', value: a.character ?? '' },
      ]),
    },
    {
      title: 'Caractéristiques',
      rows: keep([
        ...CATEGORY_FIELDS[a.category].map(([k, label]) => ({ label, value: spec(k) })),
        { label: 'Poids du colis', value: digital ? '' : weightLabel(a.weight) },
      ]),
    },
  ].filter((g) => g.rows.length > 0);
}
