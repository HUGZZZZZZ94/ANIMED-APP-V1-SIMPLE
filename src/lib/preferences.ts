// Préférences de recherche (mock) : catégories, licences / univers et tailles qui intéressent la personne.
// Elles personnalisent l'accueil : bloc « Sélection pour toi » et licences préférées en premier.
// Gardées en mémoire tant que le compte n'est pas branché sur le serveur.
import { useSyncExternalStore } from 'react';
import { Article } from '../data/mock';
import { Category } from './pricing';

export type Preferences = { categories: Category[]; licences: string[]; sizes: string[] };

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

let state: Preferences = { categories: [], licences: [], sizes: [] };

const listeners = new Set<() => void>();
const set = (next: Preferences) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const usePreferences = () => useSyncExternalStore(subscribe, () => state);

export function togglePreference<K extends keyof Preferences>(key: K, value: Preferences[K][number]) {
  const list = state[key] as string[];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  set({ ...state, [key]: next });
}
export function clearPreferences(key?: keyof Preferences) {
  set(key ? { ...state, [key]: [] } : { categories: [], licences: [], sizes: [] });
}

export const hasPreferences = (p: Preferences) => p.categories.length + p.licences.length + p.sizes.length > 0;

// Pertinence d'un article : un point par critère choisi qui correspond.
// Un article sans taille (accessoire, patron…) n'est pas pénalisé par le critère Taille.
export function relevance(a: Article, p: Preferences) {
  let score = 0;
  if (p.categories.includes(a.category)) score += 1;
  if (p.licences.includes(a.licence)) score += 1;
  if (a.size && p.sizes.includes(a.size)) score += 1;
  return score;
}

// « Sélection pour toi » : articles qui correspondent à au moins un critère, les plus pertinents puis les plus likés.
export const forYou = (list: Article[], p: Preferences) =>
  list
    .map((a) => ({ a, s: relevance(a, p) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || y.a.likes - x.a.likes)
    .map((x) => x.a);

// Suppression du compte (voir deleteAccount.ts) : préférences effacées.
export const purgePreferences = () => set({ categories: [], licences: [], sizes: [] });
