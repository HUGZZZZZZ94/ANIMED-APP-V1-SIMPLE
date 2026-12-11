// Petites confirmations en bas de l'écran (« Ajouté aux favoris », « Adresse enregistrée »…).
// Une seule à la fois ; elle disparaît seule après quelques secondes.
import { useSyncExternalStore } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type Toast = { id: number; text: string; icon: keyof typeof Ionicons.glyphMap };

let current: Toast | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const emit = () => listeners.forEach((l) => l());
export const useToast = () => useSyncExternalStore(subscribe, () => current);

export function toast(text: string, icon: Toast['icon'] = 'checkmark-circle') {
  current = { id: ++seq, text, icon };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => { current = null; emit(); }, 2400);
}
export function hideToast() {
  clearTimeout(timer);
  current = null;
  emit();
}
