// Brouillons d'annonces (mock, en mémoire) : le formulaire « Vendre » peut être enregistré à tout
// moment, sans les champs obligatoires, puis repris plus tard depuis Profil › Brouillons.
import { useSyncExternalStore } from 'react';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Category } from './pricing';
import type { Pic } from './commissions';
import { toast } from './toast';

export type Draft = {
  id: string;
  ownerId: string; // membre qui rédige l'annonce
  updatedAt: number;
  cat: Category;
  photos: Pic[]; // photos choisies (la première sera la photo principale)
  title: string;
  price: string;
  desc: string;
  rights: boolean;
  certs?: Record<string, boolean>; // autres certifications cochées (voir CERTS dans Vendre)
  weight: string;
  vals: Record<string, string>;
  hasShoes: boolean;
  hasLed: boolean;
  pdfDetails: string[];
  patternSizes: string[];
  language: string;
  hasInstructions: boolean;
  files: DocumentPickerAsset[];
};
export type DraftContent = Omit<Draft, 'id' | 'ownerId' | 'updatedAt'>;

let drafts: Draft[] = [];
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const emit = (next: Draft[]) => { drafts = next; listeners.forEach((l) => l()); };

// Mes brouillons, du plus récent au plus ancien.
export function useDrafts(ownerId?: string): Draft[] {
  const all = useSyncExternalStore(subscribe, () => drafts);
  return ownerId ? all.filter((d) => d.ownerId === ownerId) : [];
}
export const draftById = (id?: string) => (id ? drafts.find((d) => d.id === id) : undefined);

// Crée ou met à jour un brouillon ; renvoie son identifiant.
export function saveDraft(ownerId: string, content: DraftContent, id?: string, { silent = false } = {}): string {
  const draftId = id && drafts.some((d) => d.id === id) ? id : `draft-${Date.now()}`;
  const draft: Draft = { ...content, id: draftId, ownerId, updatedAt: Date.now() };
  emit([draft, ...drafts.filter((d) => d.id !== draftId)]);
  if (!silent) toast('Brouillon enregistré', 'document-text-outline'); // silent : enregistrement automatique (étapes de Vendre)
  return draftId;
}

export function deleteDraft(id: string, { silent = false } = {}) {
  if (!drafts.some((d) => d.id === id)) return;
  emit(drafts.filter((d) => d.id !== id));
  if (!silent) toast('Brouillon supprimé', 'trash-outline');
}

// Suppression du compte (voir deleteAccount.ts) : tous mes brouillons (et leurs fichiers) effacés.
export const purgeDrafts = (ownerId: string) => emit(drafts.filter((d) => d.ownerId !== ownerId));
