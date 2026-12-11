// Suivi des colis Mondial Relay → statut des commandes ANIMED.
//
// Chaîne complète :
//   API Mondial Relay (WSI2_TracingColisDetaille) → serveur ANIMED → app → statut de la commande.
//
// ⚠️ L'app n'appelle JAMAIS Mondial Relay directement : les identifiants (code enseigne + clé privée
// servant à calculer la signature « Security ») doivent rester sur le serveur ANIMED. Le serveur
// interroge Mondial Relay (ou reçoit ses notifications) et renvoie à l'app la réponse de suivi.
//
// Tant que EXPO_PUBLIC_ANIMED_API_URL n'est pas défini, un transporteur SIMULÉ est utilisé (démo).
import { apiFetch } from './security';
import { CarrierStatus, Order, ParcelTracking, TrackingEvent } from '../data/mock';
import { applyCarrierTracking } from './orders';
import { notify as push } from './push';
import { toast } from './toast';

// ─── 1. Réponse brute de suivi Mondial Relay (telle que relayée par le serveur ANIMED) ──────────
// Champs de WSI2_TracingColisDetaille : STAT (code statut), Libelle01 (libellé), Relais_Libelle,
// Relais_Num, et la liste Tracing des événements (Libelle, Date, Heure, Emplacement…).
export type MondialRelayTracingResponse = {
  STAT: string | number;
  Libelle01?: string;
  Relais_Libelle?: string;
  Relais_Num?: string | number;
  Tracing?: { Libelle?: string; Date?: string; Heure?: string; Emplacement?: string }[];
};

// ─── 2. Traduction code STAT → étape ANIMED ─────────────────────────────────────────────────────
// ⚠️ À COMPLÉTER avec la table officielle « Status codes list » de la documentation Web Service
// Mondial Relay (fournie avec le compte transporteur). Codes non listés → reconnaissance par libellé.
// Les codes 0 à 79 sont des codes d'erreur de l'API (paramètre invalide, colis inconnu…).
export const MONDIAL_RELAY_STAT: Record<string, CarrierStatus> = {
  // '80': '…', '81': '…', '82': '…', '83': '…'  ← à renseigner depuis la documentation officielle
};

// Secours : reconnaissance du libellé (FR / EN). L'ordre compte : le premier motif trouvé l'emporte.
const LABEL_RULES: [RegExp, CarrierStatus][] = [
  [/retourn[ée]+ (à|a) l.exp[ée]diteur|returned to sender/i, 'returned'],
  [/retour|return/i, 'returning'],
  [/incident|anomalie|avari|endommag|perdu|lost|damaged/i, 'incident'],
  [/remis au destinataire|livr[ée]+ au destinataire|r[ée]cup[ée]r[ée]|collected by|delivered to (the )?recipient/i, 'delivered'],
  [/disponible|available|livraison (au|en) point relais|delivery at pick ?up point/i, 'at_relay'],
  [/enregistr|cr[ée]{2}|r[ée]ception des donn[ée]es|data reception|pr[ée]par/i, 'label_created'],
  [/achemin|transit|en cours de livraison|distribution|plateforme|\btri\b|hub|transport/i, 'in_transit'],
  [/pris en charge|d[ée]pos[ée]|d[ée]p[ôo]t|taken over|dropped/i, 'dropped_off'],
];

export function carrierStatusFrom(code: string | number | undefined, label: string): CarrierStatus {
  const fromCode = code !== undefined ? MONDIAL_RELAY_STAT[String(code)] : undefined;
  if (fromCode) return fromCode;
  return LABEL_RULES.find(([re]) => re.test(label))?.[1] ?? 'unknown';
}

export function normalizeMondialRelay(raw: MondialRelayTracingResponse, now = Date.now()): ParcelTracking {
  const events: TrackingEvent[] = (raw.Tracing ?? [])
    .filter((e) => e.Libelle?.trim()) // Mondial Relay renvoie des lignes vides en fin de liste
    .map((e) => ({ label: e.Libelle!.trim(), at: [e.Date, e.Heure].filter(Boolean).join(' '), location: e.Emplacement?.trim() || undefined }));
  const label = raw.Libelle01?.trim() || events[events.length - 1]?.label || '';
  return { carrierCode: String(raw.STAT), status: carrierStatusFrom(raw.STAT, label), label, events, checkedAt: now };
}

// ─── 3. Sources de suivi ────────────────────────────────────────────────────────────────────────
const API_URL = process.env.EXPO_PUBLIC_ANIMED_API_URL;

// Production : le serveur ANIMED relaie la réponse Mondial Relay du colis.
async function fetchFromServer(trackingNumber: string): Promise<ParcelTracking> {
  const res = await apiFetch(`/shipments/${encodeURIComponent(trackingNumber)}/tracking`);
  if (!res.ok) throw new Error(`Suivi indisponible (${res.status})`);
  return normalizeMondialRelay((await res.json()) as MondialRelayTracingResponse);
}

// Démo : transporteur simulé, qui avance d'une étape quand on le demande.
const DEMO_STEPS: { label: string; location: string }[] = [
  { label: 'Bordereau créé, en attente de dépôt', location: 'ANIMED' },
  { label: 'Colis pris en charge en Point Relais', location: 'Point Relais de l’expéditeur' },
  { label: 'Colis en cours d’acheminement', location: 'Plateforme de tri Mondial Relay' },
  { label: 'Colis disponible au Point Relais', location: 'Point Relais du destinataire' },
  { label: 'Colis remis au destinataire', location: 'Point Relais du destinataire' },
];
const demoStep = new Map<string, number>();
const STEP_FOR_STATUS: Record<string, number> = { 'À expédier': 0, Expédiée: 1, 'En cours de livraison': 2, 'Disponible en point relais': 3, Livrée: 4, Terminée: 4, 'Litige en cours': 4 };

function demoResponse(trackingNumber: string): MondialRelayTracingResponse {
  const step = demoStep.get(trackingNumber) ?? 0;
  const d = new Date();
  const date = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const tracing = DEMO_STEPS.slice(0, step + 1).map((s) => ({ Libelle: s.label, Date: date, Heure: '', Emplacement: s.location }));
  return { STAT: 'DEMO', Libelle01: DEMO_STEPS[step].label, Tracing: tracing };
}

export async function fetchTracking(trackingNumber: string): Promise<ParcelTracking> {
  if (API_URL) return fetchFromServer(trackingNumber);
  return normalizeMondialRelay(demoResponse(trackingNumber));
}

// ─── 4. Synchronisation des commandes ───────────────────────────────────────────────────────────
// Statuts qui attendent encore une nouvelle du transporteur.
const ACTIVE = ['À expédier', 'Expédiée', 'En cours de livraison', 'Disponible en point relais', 'Incident de livraison', 'Retour en cours'];
export const isTracked = (o: Order) => !!o.trackingNumber && ACTIVE.includes(o.status);

export async function syncOrderTracking(o: Order, { notify = true } = {}) {
  if (!o.trackingNumber) return;
  if (!API_URL && !demoStep.has(o.trackingNumber)) demoStep.set(o.trackingNumber, STEP_FOR_STATUS[o.status] ?? 0);
  try {
    const changed = applyCarrierTracking(o.id, await fetchTracking(o.trackingNumber));
    if (changed && notify) {
      toast(`Commande ${o.id} : ${changed.toLowerCase()}`, 'cube');
      void push('sales', `Commande ${o.id}`, changed, '/orders'); // selon les préférences du membre
    }
  } catch {
    // Réseau ou serveur indisponible : on réessaiera à la prochaine vérification.
  }
}

export const syncAllTracking = (orders: Order[]) => Promise.all(orders.filter(isTracked).map((o) => syncOrderTracking(o, { notify: true })));

// Démo uniquement : fait avancer le colis simulé d'une étape, puis relit le suivi.
export function demoAdvanceParcel(o: Order) {
  if (!o.trackingNumber || API_URL) return;
  const current = demoStep.get(o.trackingNumber) ?? STEP_FOR_STATUS[o.status] ?? 0;
  demoStep.set(o.trackingNumber, Math.min(current + 1, DEMO_STEPS.length - 1));
  void syncOrderTracking(o);
}
