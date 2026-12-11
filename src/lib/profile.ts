// Modifier mon profil (mock, en mémoire) : photo, bannière, « À propos de moi » (bio).
// Les changements s'appliquent directement à mon membre, donc partout où il est affiché.
import { useSyncExternalStore } from 'react';
import { members } from '../data/mock';
import { toast } from './toast';

export const BIO_MAX = 300;

let version = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
// À appeler dans les écrans qui affichent un profil, pour se mettre à jour après une modification.
export const useProfileVersion = () => useSyncExternalStore(subscribe, () => version);

export function updateMyProfile(memberId: string, patch: { photo?: string | null; banner?: string | null; bio?: string }) {
  const me = members.find((m) => m.id === memberId);
  if (!me) return;
  if (patch.photo !== undefined) me.photo = patch.photo ?? undefined;
  if (patch.banner !== undefined) me.banner = patch.banner ?? undefined;
  if (patch.bio !== undefined) me.bio = patch.bio.trim();
  version++;
  listeners.forEach((l) => l());
  toast('Profil mis à jour', 'person-circle');
}

// Suppression du compte : le profil est anonymisé (nom, @, photo, bannière, bio, ville effacés).
// Le membre reste seulement comme « Membre supprimé » pour les commandes et avis qu'on doit garder.
export function anonymizeMember(memberId: string) {
  const me = members.find((m) => m.id === memberId);
  if (!me) return;
  Object.assign(me, { name: 'Membre supprimé', status: 'Membre', bio: '', followers: 0, commissions: false, deleted: true });
  for (const k of ['photo', 'username', 'banner', 'since', 'city'] as const) delete me[k];
  version++;
  listeners.forEach((l) => l());
}
