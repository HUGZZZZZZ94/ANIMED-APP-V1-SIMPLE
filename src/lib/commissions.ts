// Commissions (mock, en mémoire).
// - Mes commissions : ouvertes ou fermées, services proposés (jusqu'à 10 photos d'exemple chacun), tarif, délai.
// - Ouvrir / fermer met à jour mon profil public et les listes de créateurs (accueil, Commissions, Découvrir).
import { useSyncExternalStore } from 'react';
import { members, unsplash } from '../data/mock';
import { toast } from './toast';
import { currentUser } from './auth';

const ME = 'm9'; // membre de la personne connectée (connexion simulée, voir auth.ts)

// Photo : image choisie dans la galerie (uri), ou couleur de remplacement pour les données de démo (tone).
export type Pic = { uri?: string; tone?: string };

export const MAX_SERVICE_PHOTOS = 10;
// Services suggérés (on peut aussi en saisir un autre).
export const SERVICE_SUGGESTIONS = [
  'Perruques',
  'Parties ou accessoires de cosplay',
  'Décor ou accessoires pour shooting photo',
  'Broderie machine ou main',
  'Accessoires en cuir',
  'Cosplay complet',
  'Armures et props',
];
export const COMMISSION_DELAYS = ['Moins d’une semaine', '1 à 2 semaines', '2 à 4 semaines', '1 à 2 mois', 'Plus de 2 mois'];

// Statut du créateur, affiché sur son profil (onglet Commissions).
// Professionnel : nom commercial, SIRET et forme juridique (obligation d'identification du vendeur professionnel).
export const LEGAL_FORMS = ['Micro-entreprise / auto-entrepreneur', 'Entreprise individuelle (EI)', 'EURL', 'SASU', 'SARL', 'SAS', 'Association', 'Autre'];
export type Pro = { businessName: string; siret: string; legalForm: string };

// SIRET : 14 chiffres, clé de contrôle de Luhn.
export function isValidSiret(siret: string) {
  const d = siret.replace(/\s/g, '');
  if (!/^\d{14}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(d[13 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
export const formatSiret = (s: string) => s.replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{3})(\d{0,5}).*$/, '$1 $2 $3 $4').trim();

// Tarif : fourchette « startingPrice » (minimum) → « maxPrice » (maximum, facultatif), en euros.
// delay : délai de réalisation de ce service (une valeur de COMMISSION_DELAYS).
// closed : service fermé par le créateur, invisible pour les visiteurs (ouvert par défaut).
// slots : nombre de places disponibles (vide : pas de limite annoncée).
export type Service = { id: string; name: string; description: string; startingPrice: string; maxPrice?: string; delay?: string; slots?: string; closed?: boolean; photos: Pic[] };

// « 3 places disponibles » / « 1 place disponible » ; vide si non renseigné.
export const slotsLabel = (s: Pick<Service, 'slots'>) => {
  const n = parseInt(s.slots ?? '', 10);
  return n > 0 ? `${n} place${n > 1 ? 's' : ''} disponible${n > 1 ? 's' : ''}` : '';
};

const euros = (v: string) => parseFloat(v.replace(',', '.'));
// Fourchette invalide : maximum inférieur au minimum.
export const isPriceRangeInvalid = (min: string, max: string) => !!min && !!max && euros(max) < euros(min);
// Libellé du budget d’un service. short : version courte des cartes (« Dès 60 € », « 60 – 150 € »).
export function servicePriceLabel(s: Pick<Service, 'startingPrice' | 'maxPrice'>, short = false) {
  const min = s.startingPrice; const max = s.maxPrice ?? '';
  if (min && max) return min === max ? `${min} €` : short ? `${min} – ${max} €` : `De ${min} à ${max} €`;
  if (min) return short ? `Dès ${min} €` : `À partir de ${min} €`;
  if (max) return `Jusqu’à ${max} €`;
  return '';
}

export type MyCommissions = {
  open: boolean;
  services: Service[];
  startingPrice: string; // « à partir de », en euros (saisie libre)
  professional: boolean; // case « Je suis professionnel·le »
  pro: Pro; // infos de l'entreprise (si professionnel)
};

let state: MyCommissions = { open: !!members.find((m) => m.id === ME)?.commissions, services: [], startingPrice: '', professional: false, pro: { businessName: '', siret: '', legalForm: '' } };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useMyCommissions = () => useSyncExternalStore(subscribe, () => state);

export function updateMyCommissions(patch: Partial<MyCommissions>) {
  state = { ...state, ...patch };
  const me = members.find((m) => m.id === ME);
  if (me) me.commissions = state.open; // mock : mon statut public suit le réglage
  listeners.forEach((l) => l());
}

let seq = 0;
export function saveService(s: Omit<Service, 'id'> & { id?: string }) {
  const service: Service = { ...s, id: s.id ?? `srv-${Date.now()}-${seq++}` };
  const exists = state.services.some((x) => x.id === service.id);
  updateMyCommissions({ services: exists ? state.services.map((x) => (x.id === service.id ? service : x)) : [...state.services, service] });
  toast(exists ? 'Service modifié' : 'Service ajouté', 'color-palette');
}
// Ouvrir / fermer un service sans toucher au reste.
export function setServiceOpen(id: string, open: boolean) {
  updateMyCommissions({ services: state.services.map((x) => (x.id === id ? { ...x, closed: !open } : x)) });
  toast(open ? 'Service ouvert : visible sur ton profil' : 'Service fermé : masqué sur ton profil', open ? 'eye-outline' : 'eye-off-outline');
}
export const removeService = (id: string) => { updateMyCommissions({ services: state.services.filter((x) => x.id !== id) }); toast('Service supprimé', 'trash-outline'); };

// Services d'exemple des créateurs de démo (photos remplacées par des couleurs).
const DEMO_SERVICES: Record<string, Service[]> = {
  m1: [
    { id: 'd1', name: 'Cosplay complet', description: 'Cosplays cousus main d’après tes références, retouches incluses.', startingPrice: '150', maxPrice: '400', photos: [{ uri: unsplash('1596939082030-301c0d17b5b3'), tone: '#8FB6E8' }, { uri: unsplash('1703663790384-6c7928898eb6'), tone: '#B8D5F0' }, { uri: unsplash('1578353022142-09264fd64295'), tone: '#6C8EBF' }] },
    { id: 'd2', name: 'Broderie machine ou main', description: 'Emblèmes, motifs et finitions brodées.', startingPrice: '30', maxPrice: '120', photos: [{ uri: unsplash('1771479452306-6dad4a9fbec0'), tone: '#E8C27B' }, { uri: unsplash('1766418393788-dc829192ab5f'), tone: '#D9A55B' }] },
  ],
  m5: [
    { id: 'd3', name: 'Parties ou accessoires de cosplay', description: 'Armures en mousse EVA, props peints à la main.', startingPrice: '60', maxPrice: '350', photos: [{ uri: unsplash('1680657437578-b514959cdb6e'), tone: '#5B7DB1' }, { uri: unsplash('1542403764-19e1bb75cc75'), tone: '#7D4CC2' }, { uri: unsplash('1771440047967-710d191cae97'), tone: '#3A7BD5' }] },
    { id: 'd4', name: 'Décor ou accessoires pour shooting photo', description: 'Fonds, éléments de décor et objets de scène.', startingPrice: '80', photos: [{ uri: unsplash('1667414083060-75a8614b1dc6'), tone: '#3BA55C' }, { uri: unsplash('1768466588276-7dcf1c3472fb'), tone: '#C9E4C5' }] },
  ],
  m6: [{ id: 'd5', name: 'Perruques', description: 'Perruques coiffées et stylisées à la main.', startingPrice: '45', maxPrice: '110', photos: [{ uri: unsplash('1778865575987-6233adfc5e75'), tone: '#F4A7C0' }, { uri: unsplash('1595888433198-fc3fba4d48e6'), tone: '#F2D7A6' }, { uri: unsplash('1756982562219-62fc63d55c39'), tone: '#D7C4EC' }] }],
  m8: [
    { id: 'd6', name: 'Cosplay complet', description: 'Robes de princesse sur mesure : jupons, corsets, broderies.', startingPrice: '180', maxPrice: '600', photos: [{ uri: unsplash('1773394343278-21f63954867e'), tone: '#F4E4EC' }, { uri: unsplash('1644487120030-12621cf3c254'), tone: '#F2B8C6' }] },
    { id: 'd7', name: 'Parties ou accessoires de cosplay', description: 'Couronnes, tiares et bijoux de scène.', startingPrice: '25', photos: [{ uri: unsplash('1671541830281-1f2e4d10dfb1'), tone: '#D9B45B' }, { uri: unsplash('1710549085652-777ea1687f91'), tone: '#CFE3F5' }] },
  ],
  m10: [
    { id: 'd8', name: 'Armures et props', description: 'Armures complètes en EVA, casques et boucliers, finition métal vieilli.', startingPrice: '90', maxPrice: '500', photos: [{ uri: unsplash('1680708278735-76b8ce88e670'), tone: '#6C6C6C' }, { uri: unsplash('1680794086411-d7bd4a4e4742'), tone: '#9BA4AE' }] },
    { id: 'd9', name: 'Décor ou accessoires pour shooting photo', description: 'Petits décors et objets de scène pour tes séances photo.', startingPrice: '40', photos: [{ uri: unsplash('1768466588276-7dcf1c3472fb'), tone: '#C9E4C5' }] },
  ],
  m11: [
    { id: 'd10', name: 'Cosplay complet', description: 'Tenues sur mesure d’après patron ou références, essayage par visio.', startingPrice: '200', maxPrice: '800', photos: [{ uri: unsplash('1644288054812-aa3ec742c419'), tone: '#8FB6E8' }, { uri: unsplash('1568288796918-03e7d93306bd'), tone: '#E8EEF8' }] },
    { id: 'd11', name: 'Broderie machine ou main', description: 'Blasons, motifs japonais et finitions dorées.', startingPrice: '35', maxPrice: '150', photos: [{ uri: unsplash('1771409046893-d5c43a196743'), tone: '#F2D7A6' }, { uri: unsplash('1771409046945-917ec1c2e25a'), tone: '#F4A7C0' }] },
    { id: 'd12', name: 'Accessoires en cuir', description: 'Ceintures, sacoches et brassards en cuir véritable.', startingPrice: '45', photos: [{ uri: unsplash('1628483211662-9bcc692c46dc'), tone: '#7B4A2A' }, { uri: unsplash('1778883007756-dab8d4692c5e'), tone: '#A0522D' }] },
  ],
  m12: [
    { id: 'd13', name: 'Perruques', description: 'Recoiffage et coloration de perruques existantes.', startingPrice: '20', maxPrice: '60', photos: [{ uri: unsplash('1727469801251-bfefc646551b'), tone: '#F4A7C0' }] },
    { id: 'd14', name: 'Parties ou accessoires de cosplay', description: 'Bijoux, broches et petits accessoires de tête.', startingPrice: '12', maxPrice: '40', photos: [{ uri: unsplash('1625488605599-9a2185377ad1'), tone: '#D9B45B' }] },
  ],
};

// Créateurs de démo professionnels (les autres sont des particuliers).
const DEMO_PRO: Record<string, Pro> = {
  m1: { businessName: 'Léa Couture Cosplay', siret: '73282932000074', legalForm: 'Micro-entreprise / auto-entrepreneur' },
  m5: { businessName: 'Forge EVA', siret: '44306184100047', legalForm: 'SASU' },
  m8: { businessName: 'Atelier Clara Couture', siret: '88123456700017', legalForm: 'Entreprise individuelle (EI)' },
  m11: { businessName: 'Kenji Costumes', siret: '52340987610000', legalForm: 'SARL' },
};

// Délai de réalisation des services de démo (par service ; à défaut, celui du créateur).
// Places disponibles de certains services de démo (les autres : pas de limite annoncée).
const DEMO_SLOTS: Record<string, string> = { d1: '2', d3: '3', d5: '5', d6: '1', d8: '2', d10: '1', d13: '4' };
const DEMO_DELAYS: Record<string, string> = {
  d1: '1 à 2 mois', d2: '1 à 2 semaines', d3: '2 à 4 semaines', d4: '2 à 4 semaines', d5: '1 à 2 semaines',
  d6: 'Plus de 2 mois', d7: '1 à 2 semaines', d8: '1 à 2 mois', d9: '2 à 4 semaines', d10: '1 à 2 mois',
  d11: '2 à 4 semaines', d12: '1 à 2 semaines', d13: 'Moins d’une semaine', d14: 'Moins d’une semaine',
};

// Détails de commission d'un membre, tels que les voient les visiteurs : les miens (réglages,
// sans mes services fermés), sinon ceux de démo.
export function commissionDetailsOf(memberId: string, s: MyCommissions) {
  if (memberId === ME) return { ...s, services: s.services.filter((x) => !x.closed) };
  const services = DEMO_SERVICES[memberId];
  return services
    ? { open: !!members.find((m) => m.id === memberId)?.commissions, services: services.map((s) => ({ ...s, delay: s.delay ?? DEMO_DELAYS[s.id], slots: s.slots ?? DEMO_SLOTS[s.id] })), startingPrice: '', ...(DEMO_PRO[memberId] ? { professional: true, pro: DEMO_PRO[memberId] } : { professional: false, pro: { businessName: '', siret: '', legalForm: '' } }) }
    : null;
}

// Fiche commission : retrouve un service (et son créateur) à partir de son identifiant.
// Seuls les services visibles des visiteurs sont trouvés, sauf les miens (fermés compris), pour les modifier.
export function findService(serviceId: string, s: MyCommissions): { creatorId: string; service: Service } | null {
  const own = s.services.find((x) => x.id === serviceId);
  if (own) return { creatorId: ME, service: own };
  for (const memberId of Object.keys(DEMO_SERVICES)) {
    const service = commissionDetailsOf(memberId, s)?.services.find((x) => x.id === serviceId);
    if (service) return { creatorId: memberId, service };
  }
  return null;
}

// Créateurs ouverts aux commissions, les mieux notés d'abord. Appeler avec useMyCommissions() pour suivre les changements.
// La personne connectée n'y figure pas : on ne voit pas ses propres commissions dans la vitrine.
export const openCommissionCreators = () =>
  members.filter((m) => m.commissions && m.id !== currentUser()?.memberId).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);

// Badge « Professionnel » : seulement si la case est cochée ET les 3 champs sont valides.
export const isVerifiedPro = (d: { professional: boolean; pro: Pro }) =>
  d.professional && !!d.pro.businessName.trim() && isValidSiret(d.pro.siret) && !!d.pro.legalForm;

// Le créateur accepte-t-il des demandes en ce moment ? (moi : mon réglage ; les autres : leur statut public)
export const commissionsOpen = (memberId: string) =>
  memberId === ME ? state.open : !!members.find((m) => m.id === memberId)?.commissions;

// Suppression du compte (voir deleteAccount.ts) : services, prix et infos d'entreprise (SIRET) effacés, commissions fermées.
export const purgeMyCommissions = () =>
  updateMyCommissions({ open: false, services: [], startingPrice: '', professional: false, pro: { businessName: '', siret: '', legalForm: '' } });
