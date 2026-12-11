// Recherche (mock) : fonctions de recherche + historique des recherches, séparé Articles / Membres.
// Pour chaque recherche d'articles, on retient les articles déjà vus : les articles publiés
// depuis qui correspondent à la recherche sont comptés comme « nouveaux ».
// L'historique est gardé en mémoire (perdu à la fermeture de l'app) ; à brancher plus tard
// sur le stockage du téléphone ou le compte.
import { useSyncExternalStore } from 'react';
import { Article, Member, members } from '../data/mock';
import { notMine, onSale } from './availability';

export type SearchMode = 'Articles' | 'Membres';
export type HistoryEntry = { query: string; seenIds: string[] }; // seenIds : articles déjà vus (Articles uniquement)

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const searchArticles = (q: string): Article[] => {
  const n = norm(q);
  if (!n) return [];
  return notMine(onSale()).filter((a) => norm([a.title, a.licence, a.character ?? '', a.category].join(' ')).includes(n));
};
export const searchMembers = (q: string): Member[] => {
  const n = norm(q);
  if (!n) return [];
  return members.filter((m) => !m.deleted && norm(m.name).includes(n));
};

type State = Record<SearchMode, HistoryEntry[]>;

// Historique de départ (démo). « Genshin » n'a pas encore vu la Dague Lohen : 1 nouvel article.
let state: State = {
  Articles: [
    { query: 'Genshin', seenIds: ['a1', 'a2'] },
    { query: 'Perruque', seenIds: ['a2'] },
    { query: 'Naruto', seenIds: ['a5'] },
  ],
  Membres: [{ query: 'Léa', seenIds: [] }, { query: 'Sana', seenIds: [] }],
};

const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useSearchHistory = () => useSyncExternalStore(subscribe, () => state);

const MAX_HISTORY = 15;

// Enregistre (ou remonte en tête) une recherche. Pour les articles, les résultats actuels deviennent « vus ».
export function saveSearch(mode: SearchMode, query: string) {
  const q = query.trim();
  if (!q) return;
  const rest = state[mode].filter((e) => norm(e.query) !== norm(q));
  const entry: HistoryEntry = { query: q, seenIds: mode === 'Articles' ? searchArticles(q).map((a) => a.id) : [] };
  set({ ...state, [mode]: [entry, ...rest].slice(0, MAX_HISTORY) });
}
export function removeSearch(mode: SearchMode, query: string) {
  set({ ...state, [mode]: state[mode].filter((e) => e.query !== query) });
}
export function clearSearches(mode: SearchMode) {
  set({ ...state, [mode]: [] });
}

// Nombre d'articles publiés depuis la dernière fois qu'on a lancé cette recherche.
export const newCount = (e: HistoryEntry) => searchArticles(e.query).filter((a) => !e.seenIds.includes(a.id)).length;

// Suppression du compte (voir deleteAccount.ts) : historique de recherche effacé.
export const purgeSearchHistory = () => set({ Articles: [], Membres: [] });
