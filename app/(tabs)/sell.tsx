import { ReactNode, useEffect, useState } from 'react';
import { MAX_FILE_BYTES, withinSize } from '../../src/lib/security';
import { Platform, ScrollView, Text, View } from 'react-native';
import { TextInput } from '../../src/components/TextInput';
import { Switch } from '../../src/components/Switch';
import { Pressable } from '../../src/components/Pressable';
import { addLicence, categories, licences } from '../../src/data/mock';
import { Button, Photo } from '../../src/components/ui';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { MultiSelectField, SelectField } from '../../src/components/SelectField';
import { buyerFees, Category, eur, parsePrice } from '../../src/lib/pricing';
import { ACCESSORY, CONDITIONS, FABRICATION, LEFTOVER_TYPES, GENDERS, MATERIALS, PATTERN, PATTERN_MIME, SHOE_SIZES, SHOES, WIG, wigLengthBracket } from '../../src/lib/listingOptions';
import { WEIGHT_BRACKETS } from '../../src/lib/shipping';
import { colors, fonts } from '../../src/theme';
import { AuthGate } from '../../src/components/AuthGate';
import { canSell, formatAddress, useAccount } from '../../src/lib/account';
import { PublishSheet } from '../../src/components/PublishSheet';
import { FormValidation, RequiredHint, useFormValidation, useRequiredField } from '../../src/components/FormValidation';
import { useAuth } from '../../src/lib/auth';
import { toast } from '../../src/lib/toast';
import { showAlert } from '../../src/lib/dialog';
import { reportNewArticle } from '../../src/lib/social';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { BottomSheet } from '../../src/components/BottomSheet';
import { deleteDraft, Draft, DraftContent, draftById, saveDraft } from '../../src/lib/drafts';
import { ListingPhotos } from '../../src/components/ListingPhotos';
import type { Pic } from '../../src/lib/commissions';

// Formulaire de vente (cahier des charges §4.9). Les champs changent selon la catégorie.
// Cosplay, Perruques, Accessoires et Chaussures : description détaillée avec listes déroulantes (COSPLAY ci-dessous, WIG dans listingOptions).

// Couleur de fond de la photo provisoire (en attendant l'envoi de vraies photos).
const TONES = ['#E8B4B8', '#B8D5F0', '#C9E4C5', '#F2D7A6', '#D7C4EC'];
const newArticleId = () => `new-${Date.now()}`;
const randomTone = () => TONES[Math.floor(Math.random() * TONES.length)];

// Informations générales (toutes catégories).
const COLORS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Rouge', 'Bordeaux', 'Rose', 'Orange', 'Jaune', 'Vert', 'Bleu', 'Bleu marine', 'Violet', 'Doré', 'Argenté', 'Multicolore'];
// Pastille affichée à côté de chaque couleur dans les listes déroulantes.
const COLOR_SWATCHES: Record<string, string> = {
  Noir: '#1A1A1A', Blanc: '#FFFFFF', Gris: '#9A9A9A', Beige: '#E3D3B5', Marron: '#7B4A2A', Rouge: '#D62828',
  Bordeaux: '#7A1F2B', Rose: '#F4A7C0', Orange: '#F28C28', Jaune: '#F5D547', Vert: '#3BA55C', Bleu: '#3A7BD5',
  'Bleu marine': '#1F2A55', Violet: '#7D4CC2', Doré: '#D4AF37', Argenté: '#C0C0C8', Multicolore: 'multicolor',
};

// Champs de la description Chaussures, enregistrés tels quels dans les caractéristiques de l'annonce.
const SHOE_FIELDS = ['shoeSize', 'heelHeight', 'heelType', 'shoeMaterial', 'finish', 'closure', 'gender'];

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL', '7XL'];
const COSPLAY = {
  type: ['Cosplay complet', 'Cosplay partiel', 'Pièce seule', 'Armure', 'Set multi-pièces'],
  labelSize: LETTER_SIZES,
  euSize: LETTER_SIZES,
  numericSize: Array.from({ length: 12 }, (_, i) => String(38 + i * 2)), // 38 à 60
  gender: GENDERS,
  fabrication: FABRICATION,
  materials: MATERIALS,
  shoeSize: SHOE_SIZES, // 34 à 48
};

function Field({ label, value, onChange, multiline, placeholder, keyboardType }: {
  label: string; value: string; onChange: (t: string) => void; multiline?: boolean; placeholder?: string; keyboardType?: 'default' | 'decimal-pad' | 'number-pad';
}) {
  const { ref: reqRef, error: reqError } = useRequiredField(label, !value.trim()); // obligatoire (« * ») et vide : en rouge après « Publier »
  return (
  <View ref={reqRef} style={{ marginTop: 12 }}>
    <Text style={{ fontWeight: '700', marginBottom: 4, color: reqError ? colors.red : colors.dark }}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      multiline={multiline}
      placeholder={placeholder}
      placeholderTextColor={colors.grey}
      keyboardType={keyboardType}
      textAlignVertical={multiline ? 'top' : undefined}
      style={{ backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: reqError ? 2 : 1, borderColor: reqError ? colors.red : colors.line, minHeight: multiline ? 110 : undefined, color: colors.dark }}
    />
    <RequiredHint show={reqError} />
  </View>
  );
}

// Certifications du dépôt d'annonce, toutes tirées des CGU d'ANIMED. Chacune n'est obligatoire
// que si elle concerne l'article (catégorie, type, option cochée) : on ne fait pas certifier l'inutile.
const CERTS = {
  photos: {
    text: 'Je certifie que les photos sont les miennes et montrent l’article réel (ni photo de catalogue, ni banque d’images, ni image générée par IA).',
    missing: 'certification des photos',
  },
  possession: {
    text: 'Je possède l’article et je peux l’expédier dès la vente (ni précommande, ni dropshipping).',
    missing: 'possession de l’article',
  },
  parcel: {
    text: 'Je certifie que mon colis respecte les limites Mondial Relay : 25 kg max, longueur ≤ 120 cm, développé ≤ 150 cm.',
    missing: 'limites Mondial Relay',
    learnMore: {
      title: 'Limites Mondial Relay',
      text: 'Pour un envoi en point relais, ton colis emballé doit respecter :\n\n• Poids : 25 kg maximum\n• Longueur (le plus grand côté) : 120 cm maximum\n• Développé (longueur + largeur + hauteur) : 150 cm maximum\n\nMesure le colis une fois fermé. S’il dépasse, il peut être refusé au dépôt.',
    },
  },
  patternRights: {
    text: 'Je certifie être l’auteur de ce patron ou détenir les droits nécessaires à sa vente, et qu’il ne reproduit pas l’œuvre d’un tiers sans autorisation.',
    missing: 'droits sur le patron',
  },
  replica: {
    text: 'Je certifie qu’il s’agit d’une arme factice non fonctionnelle (mousse, EVA, PVC léger, impression 3D), ni réaliste ni modifiable.',
    missing: 'arme factice',
    learnMore: {
      title: 'Armes de cosplay',
      text: 'Seules les armes factices non fonctionnelles sont autorisées : mousse, EVA, PVC léger ou impression 3D non modifiable.\n\nSont interdites les armes réelles, les armes blanches fonctionnelles et les répliques réalistes ou modifiables.',
    },
  },
  battery: {
    text: 'Je certifie que l’éclairage fonctionne et que ses piles ou batteries ne sont pas endommagées.',
    missing: 'état des piles / batteries',
  },
} as const;
type CertKey = keyof typeof CERTS;

// Case à cocher de certification (obligatoire quand elle est affichée) : toute la ligne se touche,
// « En savoir plus » ouvre le détail de la règle.
function CertifyCheckbox({ id, checked, onChange, style }: { id: CertKey; checked: boolean; onChange: (v: boolean) => void; style?: object }) {
  const cert = CERTS[id];
  const { ref, error } = useRequiredField(`${cert.missing}*`, !checked);
  const more = 'learnMore' in cert ? cert.learnMore : undefined;
  return (
    <View ref={ref} style={[{ marginTop: 14 }, style]}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={cert.text}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 }}
      >
        <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={checked || error ? colors.red : colors.grey} />
        <Text style={{ flex: 1, lineHeight: 20, color: error ? colors.red : colors.dark, fontWeight: error ? '700' : '400' }}>
          {cert.text}
          {more ? (
            <>
              {' '}
              <Text onPress={() => showAlert(more.title, more.text)} accessibilityRole="link" style={{ color: colors.red, fontWeight: '700', textDecorationLine: 'underline' }}>En savoir plus</Text>
            </>
          ) : null}
          {' '}*
        </Text>
      </Pressable>
      <RequiredHint show={error} />
    </View>
  );
}

// Poids du colis : choix d'une tranche, avec estimation du port juste en dessous.
function WeightField({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const bracket = WEIGHT_BRACKETS.find((b) => b.label === value);
  return (
    <View>
      <SelectField label="Poids du colis*" value={value} options={WEIGHT_BRACKETS.map((b) => b.label)} onChange={onChange} placeholder="Choisir une tranche de poids" />
      <Text style={{ marginTop: 6, color: colors.grey, fontSize: 14 }}>
        {bracket
          ? `Livraison estimée pour l’acheteur : ${eur(bracket.price)} (point relais, ${bracket.label.toLowerCase()}). Tarif indicatif.`
          : 'Choisis le poids pour voir les frais de port estimés.'}
      </Text>
    </View>
  );
}

// Description Patrons : listes, « Détails du format PDF » seulement si PDF, notice et fichiers.
function PatternFields(p: {
  v: (k: string) => string;
  setV: (k: string) => (t: string) => void;
  pdfDetails: string[];
  setPdfDetails: (v: string[]) => void;
  patternSizes: string[];
  setPatternSizes: (v: string[]) => void;
  language: string;
  setLanguage: (t: string) => void;
  hasInstructions: boolean;
  setHasInstructions: (on: boolean) => void;
  files: DocumentPicker.DocumentPickerAsset[];
  onPick: () => void;
  onRemove: (uri: string) => void;
}) {
  const format = p.v('format');
  return (
    <>
      <SelectField label="Type de patron*" value={p.v('patternType')} options={PATTERN.type} onChange={p.setV('patternType')} />
      <SelectField label="Format de fichier*" value={format} options={PATTERN.format} onChange={(f) => { p.setV('format')(f); if (f !== 'PDF') p.setPdfDetails([]); }} />
      <SelectField label="Niveau*" value={p.v('level')} options={PATTERN.level} onChange={p.setV('level')} />
      <MultiSelectField label="Tailles incluses*" values={p.patternSizes} options={PATTERN.sizes} onChange={p.setPatternSizes} />
      <Field label="Langue*" value={p.language} onChange={p.setLanguage} placeholder="Ex : Français" />

      <Text style={{ fontWeight: '700', marginTop: 16, marginBottom: 4 }}>Fichier du patron*</Text>
      <Pressable
        onPress={p.onPick}
        accessibilityRole="button"
        accessibilityLabel="Ajouter le fichier du patron"
        style={({ pressed }) => ({ borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingVertical: 22, gap: 4, backgroundColor: pressed ? colors.white : 'transparent' })}
      >
        <Ionicons name="cloud-upload-outline" size={28} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: '800' }}>+ Ajouter le fichier</Text>
        <Text style={{ color: colors.grey, fontSize: 12 }}>{format ? `Format ${format}` : 'PDF, JPEG ou SVG'}</Text>
      </Pressable>
      {p.files.map((x) => (
        <View key={x.uri} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, marginTop: 8 }}>
          <Ionicons name={x.mimeType === 'application/pdf' ? 'document-text-outline' : 'image-outline'} size={22} color={colors.red} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700' }} numberOfLines={1}>{x.name}</Text>
            {x.size ? <Text style={{ color: colors.grey, fontSize: 12 }}>{formatSize(x.size)}</Text> : null}
          </View>
          <Pressable onPress={() => p.onRemove(x.uri)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Retirer ${x.name}`}>
            <Ionicons name="close-circle" size={22} color={colors.grey} />
          </Pressable>
        </View>
      ))}
    </>
  );
}

const formatSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} Ko` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`);

function SellScreen({ draft }: { draft?: Draft }) {
  const user = useAuth()!;
  // Brouillon repris depuis Profil › Brouillons : le formulaire démarre avec son contenu.
  const [draftId, setDraftId] = useState(draft?.id);
  // Formulaire en 4 étapes (voir STEPS) : chaque étape vérifie ses propres champs avant de passer à la suivante.
  const [step, setStep] = useState(0);
  const [cat, setCat] = useState<Category>(draft?.cat ?? 'Cosplay');
  const [photos, setPhotos] = useState<Pic[]>(draft?.photos ?? []);
  const [sortingPhotos, setSortingPhotos] = useState(false); // glisser de photo en cours : l'écran ne défile pas
  const [title, setTitle] = useState(draft?.title ?? '');
  const [price, setPrice] = useState(draft?.price ?? '');
  const [desc, setDesc] = useState(draft?.desc ?? '');
  const [certs, setCerts] = useState<Record<string, boolean>>({ ...draft?.certs, photos: draft?.certs?.photos ?? draft?.rights ?? false }); // cases cochées
  const cert = (k: CertKey) => !!certs[k];
  const setCert = (k: CertKey) => (on: boolean) => setCerts((c) => ({ ...c, [k]: on }));
  const [weight, setWeight] = useState(draft?.weight ?? '');
  const [vals, setVals] = useState<Record<string, string>>(draft?.vals ?? {});
  const [hasShoes, setHasShoes] = useState(draft?.hasShoes ?? false);
  const [hasLed, setHasLed] = useState(draft?.hasLed ?? false);
  const [pdfDetails, setPdfDetails] = useState<string[]>(draft?.pdfDetails ?? []);
  const [patternSizes, setPatternSizes] = useState<string[]>(draft?.patternSizes ?? []);
  const [language, setLanguage] = useState(draft?.language ?? 'Français');
  const [hasInstructions, setHasInstructions] = useState(draft?.hasInstructions ?? false);
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>(draft?.files ?? []);

  // Fichiers du patron : PDF, JPEG ou SVG (limité au format choisi s'il y en a un).
  const pickFiles = async () => {
    const format = v('format');
    const res = await DocumentPicker.getDocumentAsync({ type: format ? PATTERN_MIME[format] : Object.values(PATTERN_MIME), multiple: true, copyToCacheDirectory: true });
    if (res.canceled) return;
    const ok = res.assets.filter((a) => withinSize(a.size, MAX_FILE_BYTES));
    if (ok.length < res.assets.length) showAlert('Fichier trop lourd', 'Chaque fichier du patron est limité à 30 Mo.');
    setFiles((cur) => [...cur, ...ok.filter((a) => !cur.some((c) => c.uri === a.uri))]);
  };
  const v = (k: string) => vals[k] ?? '';
  const setV = (k: string) => (t: string) => setVals((s) => ({ ...s, [k]: t }));
  const p = parsePrice(price); // 0 si la saisie est invalide (négatif, hors 1–10 000 €…)
  const digital = cat === 'Patrons'; // patrons : fichiers, pas de colis
  // Champs facultatifs de la catégorie (section « Ajouter plus de détails ») : combien sont déjà remplis.
  const OPTIONAL_KEYS: Record<Category, string[]> = {
    Cosplay: ['euSize', 'numericSize', 'materials', 'included'],
    Perruques: ['wigLength'],
    Accessoires: ['dimensions', 'compatibility'],
    Chaussures: ['heelType', 'shoeMaterial', 'finish'],
    Patrons: ['pages'],
    'Restes & incomplets': ['pieces', 'work'],
  };
  const optionalFilled = [...OPTIONAL_KEYS[cat], 'character', ...(digital ? [] : ['secondaryColor'])].filter((k) => v(k).trim()).length
    + (digital ? pdfDetails.length + (hasInstructions ? 1 : 0) : 0);
  const [publishing, setPublishing] = useState(false); // publication en cours (barre de progression)
  // Champs obligatoires en rouge + défilement jusqu'au premier manquant.
  const { show: showErrors, reveal: revealErrors, reset: resetErrors, scrollRef, contentRef, context: formContext } = useFormValidation();

  // Fin de la barre : l'article rejoint le catalogue et « Mes annonces » (mock, pas de serveur).
  const onPublished = () => {
    if (draftId) deleteDraft(draftId, { silent: true }); // publié : le brouillon n'a plus lieu d'être
    const kg = WEIGHT_BRACKETS.find((b) => b.label === weight)?.max ?? 0;
    const specs: Record<string, string> = {};
    if (!digital) specs.mainColor = v('mainColor');
    if (!digital && v('secondaryColor') && v('secondaryColor') !== 'Aucune') specs.secondaryColor = v('secondaryColor');
    if (cat === 'Restes & incomplets') {
      for (const k of ['leftoverType', 'pieces', 'work']) if (v(k).trim()) specs[k] = v(k).trim();
    }
    if (cat === 'Patrons') {
      for (const k of ['patternType', 'format', 'level', 'pages']) if (v(k).trim()) specs[k] = v(k).trim();
      if (v('format') === 'PDF' && pdfDetails.length) specs.pdfDetails = pdfDetails.join(', ');
      specs.sizes = patternSizes.join(', ');
      specs.language = language.trim();
      specs.instructions = hasInstructions ? 'Oui' : 'Non';
      specs.files = files.map((x) => x.name).join(', '); // mock : les fichiers ne sont pas envoyés
    }
    if (cat === 'Chaussures') {
      for (const k of SHOE_FIELDS) if (v(k)) specs[k] = v(k);
    }
    if (cat === 'Accessoires') {
      const map: Record<string, string> = { accType: 'accType', usage: 'usage', material: 'material', dimensions: 'dimensions', compatibility: 'compatibility' };
      for (const [k, spec] of Object.entries(map)) if (v(k).trim()) specs[spec] = v(k).trim();
      specs.led = hasLed ? 'Oui' : 'Non';
    }
    if (cat === 'Perruques') {
      const map: Record<string, string> = { wigType: 'wigType', wigStyle: 'wigStyle', fiber: 'fiber', cap: 'cap', universe: 'universe' };
      for (const [k, spec] of Object.entries(map)) if (v(k)) specs[spec] = v(k);
      const length = wigLengthBracket(v('wigLength'));
      if (length) specs.length = length;
    }
    if (cat === 'Cosplay') {
      const map: Record<string, string> = { type: 'cosplayType', euSize: 'euSize', numericSize: 'numericSize', gender: 'gender', materials: 'materials', included: 'included', shoeSize: 'shoeSize' };
      for (const [k, spec] of Object.entries(map)) if (v(k)) specs[spec] = v(k);
    }
    reportNewArticle({
      id: newArticleId(),
      title: title.trim(),
      price: p,
      category: cat,
      // Patrons : pas d'état demandé (fichiers numériques).
      condition: digital ? 'Fichier numérique' : v('condition'),
      licence: v('licence'),
      character: v('character').trim() || undefined,
      size: cat === 'Cosplay' ? v('labelSize') : undefined,
      weight: kg,
      sellerId: user.memberId,
      likes: 0,
      tone: randomTone(),
      // Photos : la première est la photo principale (cartes, aperçus), toutes défilent sur la fiche.
      image: photos.find((x) => x.uri)?.uri,
      images: photos.flatMap((x) => (x.uri ? [x.uri] : [])),
      description: desc.trim(),
      fabrication: cat === 'Cosplay' || cat === 'Perruques' ? v('fabrication') : undefined,
      specs,
    });
  };
  const reset = () => {
    setPublishing(false);
    resetErrors();
    setPhotos([]); setTitle(''); setPrice(''); setDesc(''); setCerts({}); setWeight(''); setVals({}); setHasShoes(false); setHasLed(false);
    setPdfDetails([]); setPatternSizes([]); setLanguage('Français'); setHasInstructions(false); setFiles([]);
    setDraftId(undefined);
    setStep(0);
    if (draft) router.setParams({ draft: undefined }); // « Vendre un autre article » : formulaire vierge
  };
  // « Voir mes annonces » : retour sur le Profil, puis ouverture de Mes annonces (le retour ramène au Profil).
  const seeListings = () => {
    reset();
    router.navigate('/profile');
    router.push('/my-listings');
  };

  // Enregistrer en brouillon : aucun champ obligatoire, il suffit d'avoir commencé à remplir.
  const empty = photos.length === 0 && !title.trim() && !price.trim() && !desc.trim() && !weight && Object.values(vals).every((x) => !x) && files.length === 0;
  // Champs obligatoires encore vides (libellés lisibles), rangés par étape et recalculés à chaque saisie.
  // 0 : Photos · 1 : Détails · 2 : Prix et envoi (la 3 = Vérification n'a pas de champ).
  const missingByStep = (): string[][] => {
    const photosStep: string[] = [];
    const details: string[] = [];
    const priceStep: string[] = [];
    if (photos.length === 0) photosStep.push('photos');
    if (!cert('photos')) photosStep.push(CERTS.photos.missing);
    const missing = details; // champs de l'étape Détails
    if (!title) missing.push('titre');
    if (!digital) {
      if (!v('condition')) missing.push('état');
      if (!v('mainColor')) missing.push('couleur principale');
    }
    if (!v('licence')) missing.push('licence / univers');
    if (cat === 'Patrons' && !cert('patternRights')) missing.push(CERTS.patternRights.missing);
    if (cat === 'Accessoires' && v('accType') === 'Armes' && !cert('replica')) missing.push(CERTS.replica.missing);
    if (cat === 'Accessoires' && hasLed && !cert('battery')) missing.push(CERTS.battery.missing);
    if (cat === 'Restes & incomplets' && !v('leftoverType')) missing.push('type de reste');
    if (cat === 'Patrons') {
      if (!v('patternType')) missing.push('type de patron');
      if (!v('format')) missing.push('format de fichier');
      if (!v('level')) missing.push('niveau');
      if (!patternSizes.length) missing.push('tailles incluses');
      if (!language.trim()) missing.push('langue');
      if (!files.length) missing.push('fichier du patron');
    }
    if (cat === 'Chaussures') {
      if (!v('shoeSize')) missing.push('pointure');
      if (!v('heelHeight')) missing.push('hauteur de talon');
      if (!v('closure')) missing.push('fermeture');
      if (!v('gender')) missing.push('genre / coupe');
    }
    if (cat === 'Accessoires') {
      if (!v('accType')) missing.push('type d’accessoire');
      if (!v('usage')) missing.push('usage');
      if (!v('material')) missing.push('matériau principal');
    }
    if (cat === 'Perruques') {
      if (!v('wigType')) missing.push('type de perruque');
      if (!v('wigStyle')) missing.push('style');
      if (!v('fiber')) missing.push('type de fibre');
      if (!v('cap')) missing.push('taille bonnet');
      if (!v('universe')) missing.push('univers');
      if (!v('fabrication')) missing.push('fabrication');
    }
    if (cat === 'Cosplay') {
      if (!v('type')) missing.push('type de cosplay');
      if (!v('labelSize')) missing.push('taille étiquette');
      if (!v('gender')) missing.push('genre / coupe');
      if (!v('fabrication')) missing.push('fabrication');
      if (hasShoes && !v('shoeSize')) missing.push('pointure');
    }
    if (!desc.trim()) missing.push('description');
    if (!p) priceStep.push('prix (entre 1 € et 10 000 €)');
    if (!digital && !weight) priceStep.push('poids du colis');
    if (!digital && !cert('possession')) priceStep.push(CERTS.possession.missing);
    if (!digital && !cert('parcel')) priceStep.push(CERTS.parcel.missing);
    return [photosStep, details, priceStep, []];
  };
  const content = (): DraftContent => ({ cat, photos, title, price, desc, rights: cert('photos'), certs, weight, vals, hasShoes, hasLed, pdfDetails, patternSizes, language, hasInstructions, files });
  const goToStep = (n: number) => {
    resetErrors();
    setStep(n);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  // « Suivant » : champs de l'étape en rouge s'il en manque ; sinon brouillon enregistré sans bruit, puis étape suivante.
  const next = () => {
    if (missingByStep()[step].length) { revealErrors(); return; }
    if (!empty) setDraftId(saveDraft(user.memberId, content(), draftId, { silent: true }));
    goToStep(step + 1);
  };
  const publish = () => {
    const first = missingByStep().findIndex((m) => m.length > 0);
    if (first >= 0) { goToStep(first); setTimeout(revealErrors, 50); return; } // ramène à l'étape incomplète
    setPublishing(true);
  };
  const stillMissing = showErrors ? missingByStep()[step] : [];

  const saveAsDraft = () => {
    saveDraft(user.memberId, content(), draftId);
    reset();
    router.navigate('/profile');
    router.push('/drafts');
  };

  // Quitter le dépôt à tout moment (croix en haut à gauche, ou « Abandonner l'annonce » en bas).
  const [quitOpen, setQuitOpen] = useState(false);
  const started = !empty || step > 0;
  const quit = (keep: boolean) => {
    if (keep) saveDraft(user.memberId, content(), draftId); // « Brouillon enregistré »
    else if (draftId) deleteDraft(draftId); // « Brouillon supprimé »
    reset();
    router.navigate('/');
  };
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({
      headerLeft: started
        ? () => (
            <Pressable
              onPress={() => setQuitOpen(true)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Quitter l’annonce"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: Platform.OS === 'web' ? 16 : 0 }}
            >
              <Ionicons name="close" size={24} color={colors.dark} />
              <Text style={{ fontWeight: '700' }}>Quitter</Text>
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, started]);

  return (
    <ScrollView ref={scrollRef} scrollEnabled={!sortingPhotos} style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <FormValidation form={formContext}>
      <View ref={contentRef}>
      <StepHeader step={step} onGo={(n) => n < step && goToStep(n)} />

      {step === 0 && (
        <>
      <ListingPhotos photos={photos} onChange={setPhotos} onDragChange={setSortingPhotos} />
      <CertifyCheckbox id="photos" checked={cert('photos')} onChange={setCert('photos')} style={{ marginTop: 10 }} />
      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 20 }}>Catégorie</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
        {/* Puces de catégorie assez grandes pour être touchées facilement */}
        {categories.map((c) => {
          const on = cat === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCat(c)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={{ marginRight: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
            >
              <Text style={{ fontWeight: '700', color: on ? colors.cream : colors.dark }}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
        </>
      )}

      {step === 1 && (
        <>
      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 8 }}>Informations générales</Text>
      <Field label="Titre*" value={title} onChange={setTitle} />
      {!digital && (
        // État et couleurs : toutes catégories sauf Patrons (fichiers numériques).
        <>
      <SelectField label="État*" value={v('condition')} options={CONDITIONS} onChange={setV('condition')} />
      <SelectField label="Couleur principale*" value={v('mainColor')} options={COLORS} swatches={COLOR_SWATCHES} onChange={setV('mainColor')} />
        </>
      )}
      <SelectField
        label="Licence / Univers*"
        value={v('licence')}
        options={[...licences].sort((a, b) => a.localeCompare(b, 'fr'))}
        onChange={setV('licence')}
        onAdd={addLicence}
        addLabel="Ajouter la licence"
        placeholder="Choisir ou ajouter une licence"
      />
      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 24 }}>Description de l’article</Text>
      {cat === 'Cosplay' ? (
        <>
          <SelectField label="Type de cosplay*" value={v('type')} options={COSPLAY.type} onChange={setV('type')} />
          <SelectField label="Taille étiquette*" value={v('labelSize')} options={COSPLAY.labelSize} onChange={setV('labelSize')} />
          <SelectField label="Genre / Coupe*" value={v('gender')} options={COSPLAY.gender} onChange={setV('gender')} />
          <SelectField label="Fabrication*" value={v('fabrication')} options={COSPLAY.fabrication} onChange={setV('fabrication')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
            <Switch
              value={hasShoes}
              onValueChange={(on) => { setHasShoes(on); if (!on) setV('shoeSize')(''); }}
              trackColor={{ true: colors.red }}
              accessibilityLabel="L’article comprend des chaussures"
            />
            <Text style={{ flex: 1, fontWeight: '700' }}>L’article comprend des chaussures</Text>
          </View>
          {hasShoes && <SelectField label="Pointure*" value={v('shoeSize')} options={COSPLAY.shoeSize} onChange={setV('shoeSize')} />}
        </>
      ) : cat === 'Patrons' ? (
        <>
        <PatternFields
          v={v}
          setV={setV}
          pdfDetails={pdfDetails}
          setPdfDetails={setPdfDetails}
          patternSizes={patternSizes}
          setPatternSizes={setPatternSizes}
          language={language}
          setLanguage={setLanguage}
          hasInstructions={hasInstructions}
          setHasInstructions={setHasInstructions}
          files={files}
          onPick={pickFiles}
          onRemove={(uri) => setFiles((cur) => cur.filter((x) => x.uri !== uri))}
        />
        {/* Contenu numérique : le vendeur garantit ses droits sur le patron (CGU) */}
        <CertifyCheckbox id="patternRights" checked={cert('patternRights')} onChange={setCert('patternRights')} />
        </>
      ) : cat === 'Chaussures' ? (
        <>
          <SelectField label="Pointure EU*" value={v('shoeSize')} options={SHOE_SIZES} onChange={setV('shoeSize')} />
          <SelectField label="Hauteur de talon*" value={v('heelHeight')} options={SHOES.heelHeight} onChange={setV('heelHeight')} />
          <SelectField label="Fermeture*" value={v('closure')} options={SHOES.closure} onChange={setV('closure')} />
          <SelectField label="Genre / Coupe*" value={v('gender')} options={GENDERS} onChange={setV('gender')} />
        </>
      ) : cat === 'Accessoires' ? (
        <>
          <SelectField label="Types d’accessoires*" value={v('accType')} options={ACCESSORY.type} onChange={setV('accType')} />
          {/* Armes : seules les armes factices non fonctionnelles sont autorisées (CGU) */}
          {v('accType') === 'Armes' && <CertifyCheckbox id="replica" checked={cert('replica')} onChange={setCert('replica')} />}
          <SelectField label="Usage*" value={v('usage')} options={ACCESSORY.usage} onChange={setV('usage')} />
          <SelectField label="Matériau principal*" value={v('material')} options={MATERIALS} onChange={setV('material')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
            <Switch value={hasLed} onValueChange={setHasLed} trackColor={{ true: colors.red }} accessibilityLabel="Éclairage LED" />
            <Text style={{ flex: 1, fontWeight: '700' }}>Éclairage LED</Text>
          </View>
          {/* LED : batteries endommagées interdites (CGU) */}
          {hasLed && <CertifyCheckbox id="battery" checked={cert('battery')} onChange={setCert('battery')} />}
        </>
      ) : cat === 'Perruques' ? (
        <>
          <SelectField label="Type de perruque*" value={v('wigType')} options={WIG.type} onChange={setV('wigType')} />
          <SelectField label="Style*" value={v('wigStyle')} options={WIG.style} onChange={setV('wigStyle')} />
          <SelectField label="Type de fibre*" value={v('fiber')} options={WIG.fiber} onChange={setV('fiber')} />
          <SelectField label="Taille bonnet*" value={v('cap')} options={WIG.cap} onChange={setV('cap')} />
          <SelectField label="Univers*" value={v('universe')} options={WIG.universe} onChange={setV('universe')} />
          <SelectField label="Fabrication*" value={v('fabrication')} options={FABRICATION} onChange={setV('fabrication')} />
        </>
      ) : (
        <>
          {/* Restes & incomplets */}
          <SelectField label="Type de reste*" value={v('leftoverType')} options={LEFTOVER_TYPES} onChange={setV('leftoverType')} />
        </>
      )}
      <Field label="Décris ton article*" value={desc} onChange={setDesc} multiline placeholder="État, défauts éventuels, retouches, conseils d’entretien…" />
      {/* Champs facultatifs : repliés pour alléger le formulaire, ouverts d'office s'ils sont déjà remplis (brouillon) */}
      <MoreDetails filled={optionalFilled}>
        {!digital && <SelectField label="Couleur secondaire" value={v('secondaryColor')} options={['Aucune', ...COLORS]} swatches={COLOR_SWATCHES} onChange={setV('secondaryColor')} />}
        <Field label="Personnage" value={v('character')} onChange={setV('character')} placeholder="Ex : Nami, Link, Gojo…" />
        {cat === 'Cosplay' && (
          <>
            <SelectField label="Taille équivalente Europe" value={v('euSize')} options={COSPLAY.euSize} onChange={setV('euSize')} />
            <SelectField label="Taille numérique" value={v('numericSize')} options={COSPLAY.numericSize} onChange={setV('numericSize')} />
            <SelectField label="Matériaux principaux" value={v('materials')} options={COSPLAY.materials} onChange={setV('materials')} />
            <Field label="Éléments inclus" value={v('included')} onChange={setV('included')} placeholder="Ex : Veste + Pantalon + Ceinture" />
          </>
        )}
        {cat === 'Patrons' && (
          <>
            {v('format') === 'PDF' && (
              <MultiSelectField label="Détails du format PDF" values={pdfDetails} options={PATTERN.pdfDetails} onChange={setPdfDetails} />
            )}
            <Field label="Nombre de pages" value={v('pages')} onChange={setV('pages')} placeholder="Ex : 24" keyboardType="decimal-pad" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
              <Switch value={hasInstructions} onValueChange={setHasInstructions} trackColor={{ true: colors.red }} accessibilityLabel="Notice de montage incluse" />
              <Text style={{ flex: 1, fontWeight: '700' }}>Notice de montage incluse</Text>
            </View>
          </>
        )}
        {cat === 'Chaussures' && (
          <>
            <SelectField label="Type de talon" value={v('heelType')} options={SHOES.heelType} onChange={setV('heelType')} />
            <SelectField label="Matière principale" value={v('shoeMaterial')} options={SHOES.material} onChange={setV('shoeMaterial')} />
            <SelectField label="Finition" value={v('finish')} options={SHOES.finish} onChange={setV('finish')} />
          </>
        )}
        {cat === 'Accessoires' && (
          <>
            <Field label="Dimensions (cm)" value={v('dimensions')} onChange={setV('dimensions')} placeholder="Ex : 120 x 15 x 5 cm (longueur x largeur x épaisseur)" />
            <Field label="Compatibilité" value={v('compatibility')} onChange={setV('compatibility')} placeholder="Ex : s’adapte au cosplay Link (Tears of the Kingdom), tour de tête 54–58 cm" multiline />
          </>
        )}
        {cat === 'Perruques' && (
          <Field label="Longueur (cm)" value={v('wigLength')} onChange={setV('wigLength')} placeholder="Ex : 45" keyboardType="decimal-pad" />
        )}
        {cat === 'Restes & incomplets' && (
          <>
            <Field
              label="Nombre de pièces"
              value={v('pieces')}
              onChange={(t) => setV('pieces')(t.replace(/\D/g, ''))} // nombres entiers uniquement
              placeholder="Ex : 3"
              keyboardType="number-pad"
            />
            <Field
              label="Travaux nécessaires"
              value={v('work')}
              onChange={setV('work')}
              placeholder="Ex : manche gauche à recoudre, il manque la ceinture, peinture à retoucher sur le plastron."
              multiline
            />
          </>
        )}
      </MoreDetails>
        </>
      )}

      {step === 2 && (
        <>
      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 8 }}>Prix</Text>
      <Field label="Prix (€)*" value={price} onChange={setPrice} keyboardType="decimal-pad" />
      {p > 0 && <Text style={{ color: colors.grey, marginTop: 6 }}>L’acheteur paiera {eur(buyerFees(p, cat).total)} frais inclus. Aucun frais pour toi.</Text>}
      {digital ? (
        <View style={{ marginTop: 24, flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <Ionicons name="cloud-download-outline" size={22} color={colors.red} />
          <Text style={{ flex: 1, lineHeight: 20 }}>Patron numérique : pas de colis à envoyer. L’acheteur télécharge le fichier depuis son historique d’achats.</Text>
        </View>
      ) : (
        <>
          <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 24 }}>Envoi</Text>
          <WeightField value={weight} onChange={setWeight} />
        </>
      )}
      {/* Articles expédiés uniquement (pas les patrons, qui sont des fichiers) */}
      {!digital && (
        <>
          <CertifyCheckbox id="possession" checked={cert('possession')} onChange={setCert('possession')} />
          <CertifyCheckbox id="parcel" checked={cert('parcel')} onChange={setCert('parcel')} />
        </>
      )}

        </>
      )}

      {step === 3 && <Review photos={photos} title={title} cat={cat} price={p} weight={digital ? '' : weight} desc={desc} onEdit={goToStep} />}

      {stillMissing.length > 0 && (
        <View style={{ marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.red, flexDirection: 'row', gap: 8 }}>
          <Ionicons name="alert-circle" size={20} color={colors.red} />
          <Text style={{ flex: 1, color: colors.red }}>
            {stillMissing.length === 1 ? 'Il manque 1 information' : `Il manque ${stillMissing.length} informations`} : {stillMissing.join(', ')}.
          </Text>
        </View>
      )}
      {step < 3 ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: stillMissing.length ? 12 : 24 }}>
            {step > 0 && <Button label="Retour" kind="outline" onPress={() => goToStep(step - 1)} style={{ flex: 1 }} />}
            <Button label="Suivant" onPress={next} style={{ flex: 2 }} />
          </View>
          {!empty && (
            <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 10 }}>
              {draftId ? 'Brouillon enregistré automatiquement à chaque étape.' : 'Ton brouillon sera enregistré automatiquement à l’étape suivante.'}
            </Text>
          )}
          {started && (
            <Pressable onPress={() => setQuitOpen(true)} accessibilityRole="button" style={{ alignSelf: 'center', padding: 10, marginTop: 4 }}>
              <Text style={{ color: colors.red, fontWeight: '700' }}>Abandonner l’annonce</Text>
            </Pressable>
          )}
        </>
      ) : (
        <>
      <Button label="Publier" onPress={publish} style={{ marginTop: stillMissing.length ? 12 : 24 }} />
      <Button
        label={draftId ? 'Mettre à jour le brouillon' : 'Enregistrer en brouillon'}
        kind="outline"
        onPress={empty ? () => toast('Commence à remplir ton annonce pour l’enregistrer', 'information-circle-outline') : saveAsDraft}
        style={{ marginTop: 10, opacity: empty ? 0.5 : 1 }}
      />
      <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 6 }}>
        Un brouillon n’est visible que par toi : retrouve-le dans Profil › Brouillons.
      </Text>
        </>
      )}
      </View>
      </FormValidation>
      <BottomSheet
        visible={quitOpen}
        onClose={() => setQuitOpen(false)}
        title="Quitter l’annonce ?"
        subtitle={empty ? 'Rien n’a encore été rempli.' : 'Tu peux la garder en brouillon et la reprendre plus tard depuis Profil › Brouillons.'}
      >
        {(dismiss) => (
          <View style={{ gap: 10 }}>
            {!empty && <Button label="Garder en brouillon et quitter" kind="dark" onPress={() => dismiss(() => quit(true))} />}
            <Button label={empty ? 'Quitter' : 'Supprimer et quitter'} kind="outline" onPress={() => dismiss(() => quit(false))} />
            <Button label="Continuer l’annonce" onPress={() => dismiss()} />
          </View>
        )}
      </BottomSheet>
      <PublishSheet visible={publishing} onPublished={onPublished} onSeeListings={seeListings} onSellAnother={reset} />
    </ScrollView>
  );
}

// Section repliable des champs facultatifs : le formulaire reste court, les détails restent à portée.
function MoreDetails({ filled, children }: { filled: number; children: ReactNode }) {
  const [open, setOpen] = useState(filled > 0);
  return (
    <View style={{ marginTop: 20, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingBottom: open ? 14 : 0 }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 }}
      >
        <Ionicons name="options-outline" size={20} color={colors.red} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800' }}>Ajouter plus de détails</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>
            {filled ? `Facultatif · ${filled} renseigné${filled > 1 ? 's' : ''}` : 'Facultatif · aide les acheteurs à trouver ton article'}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.dark} />
      </Pressable>
      {open && children}
    </View>
  );
}

const STEPS = ['Photos', 'Détails', 'Prix et envoi', 'Vérification'];

// Progression du formulaire : on peut revenir à une étape déjà passée en la touchant.
function StepHeader({ step, onGo }: { step: number; onGo: (n: number) => void }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((label, i) => (
          <Pressable
            key={label}
            onPress={() => onGo(i)}
            disabled={i >= step}
            accessibilityRole="button"
            accessibilityLabel={`Étape ${i + 1} : ${label}`}
            accessibilityState={{ selected: i === step, disabled: i >= step }}
            style={{ flex: 1, gap: 6 }}
          >
            <View style={{ height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.line, backgroundColor: i <= step ? colors.red : colors.white }} />
            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: i === step ? '800' : '600', color: i <= step ? colors.dark : colors.grey }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: colors.grey, fontSize: 12, marginTop: 8 }}>Étape {step + 1} sur {STEPS.length}</Text>
    </View>
  );
}

// Dernière étape : récapitulatif de l'annonce avant publication, chaque partie reste modifiable.
function Review({ photos, title, cat, price, weight, desc, onEdit }: {
  photos: Pic[]; title: string; cat: Category; price: number; weight: string; desc: string; onEdit: (step: number) => void;
}) {
  const main = photos[0];
  const rows: { label: string; value: string; step: number }[] = [
    { label: 'Catégorie', value: cat, step: 0 },
    { label: 'Photos', value: `${photos.length} photo${photos.length > 1 ? 's' : ''}`, step: 0 },
    { label: 'Prix', value: `${eur(price)} · l’acheteur paiera ${eur(buyerFees(price, cat).total)}`, step: 2 },
    { label: 'Envoi', value: weight ? `Mondial Relay · ${weight.toLowerCase()}` : 'Fichier à télécharger', step: 2 },
  ];
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontWeight: '800', fontSize: 18 }}>Vérifie ton annonce</Text>
      <View style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
        <View style={{ width: 88 }}><Photo tone={main?.tone ?? colors.line} image={main?.uri} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }} numberOfLines={2}>{title}</Text>
          <Text style={{ fontWeight: '800', fontSize: 18 }}>{eur(price)}</Text>
          <Text style={{ color: colors.grey }} numberOfLines={3}>{desc}</Text>
          <Pressable onPress={() => onEdit(1)} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
            <Text style={{ color: colors.red, fontWeight: '700' }}>Modifier les détails</Text>
          </Pressable>
        </View>
      </View>
      <View style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
        {rows.map((r, i) => (
          <Pressable
            key={r.label}
            onPress={() => onEdit(r.step)}
            accessibilityRole="button"
            accessibilityLabel={`${r.label} : ${r.value}. Modifier`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: colors.line }}
          >
            <Text style={{ width: 84, color: colors.grey }}>{r.label}</Text>
            <Text style={{ flex: 1, fontWeight: '700' }}>{r.value}</Text>
            <Ionicons name="create-outline" size={18} color={colors.red} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Espace personnel : réservé aux personnes connectées.
// Pour vendre : adresse de livraison + compte de paiement Stripe. Sinon, on affiche ce qu'il reste à faire.
function SellGate({ draft }: { draft?: Draft }) {
  const account = useAccount();
  if (canSell(account)) return <SellScreen key={draft?.id ?? 'new'} draft={draft} />;
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
        <Ionicons name="storefront-outline" size={40} color={colors.red} />
        <Text style={{ fontSize: 22, fontFamily: fonts.display, textAlign: 'center' }}>Avant de vendre</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', maxWidth: 320 }}>Complète ces deux étapes pour pouvoir mettre tes articles en vente.</Text>
      </View>
      <SetupStep
        done={!!account.address}
        icon="home-outline"
        title="Adresse de livraison"
        text={account.address ? formatAddress(account.address) : 'Pour expédier tes ventes et gérer les retours.'}
        action={account.address ? 'Modifier' : 'Renseigner mon adresse'}
        onPress={() => router.push('/address')}
      />
      <SetupStep
        done={account.stripe.connected}
        icon="card-outline"
        title="Compte de paiement Stripe"
        text={account.stripe.connected ? account.stripe.accountLabel! : 'Pour recevoir l’argent de tes ventes.'}
        action={account.stripe.connected ? 'Voir' : 'Créer mon compte'}
        onPress={() => router.push({ pathname: '/payment-account', params: { from: 'sell' } })}
      />
    </ScrollView>
  );
}

function SetupStep({ done, icon, title, text, action, onPress }: {
  done: boolean; icon: keyof typeof Ionicons.glyphMap; title: string; text: string; action: string; onPress: () => void;
}) {
  return (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: colors.white, borderWidth: 2, borderColor: done ? colors.green : colors.line, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={done ? 'checkmark-circle' : icon} size={28} color={done ? colors.green : colors.red} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>{title}</Text>
          <Text style={{ color: done ? colors.green : colors.grey, marginTop: 2 }} numberOfLines={2}>{done ? `✓ ${text}` : text}</Text>
        </View>
      </View>
      <Button label={action} kind={done ? 'outline' : 'primary'} onPress={onPress} />
    </View>
  );
}

export default function Sell() {
  const { draft: draftParam } = useLocalSearchParams<{ draft?: string }>();
  const draft = draftById(draftParam);
  return (
    <AuthGate icon="add-circle-outline" title="Vends tes cosplays" text="Connecte-toi pour mettre un article en vente.">
      <SellGate draft={draft} />
    </AuthGate>
  );
}
