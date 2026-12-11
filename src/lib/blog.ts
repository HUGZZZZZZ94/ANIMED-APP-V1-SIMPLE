// Blog des membres (mock, en mémoire) : réalisations mises en avant sur la page personnelle,
// qu'elles aient été commandées sur ANIMED ou non. Montre des exemples de travaux et que le membre est actif.
import { useSyncExternalStore } from 'react';
import { Pic } from './commissions';
import { toast } from './toast';

export const MAX_POST_PHOTOS = 15;
export type BlogPost = {
  id: string; memberId: string; title: string; text: string; photos: Pic[];
  viaAnimed: boolean; // réalisée suite à une commande sur ANIMED
  at: string; // date ISO
};

const DAY = 24 * 3600 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

let posts: BlogPost[] = [
  { id: 'b1', memberId: 'm1', title: 'Robe de Furina terminée', text: 'Trois semaines de couture pour cette commande, avec broderies dorées faites main. Merci à Inès pour la confiance !', photos: [{ tone: '#B8D5F0' }, { tone: '#8FB6E8' }, { tone: '#E8C27B' }], viaAnimed: true, at: ago(3) },
  { id: 'b2', memberId: 'm1', title: 'Essai de tissus pour Ganyu', text: 'Petit aperçu des essais de matières pour mon prochain projet perso.', photos: [{ tone: '#C9E4C5' }], viaAnimed: false, at: ago(18) },
  { id: 'b3', memberId: 'm5', title: 'Armure de Link en EVA', text: 'Plastron et épaulières réalisés pour un client, peints et vieillis à la main.', photos: [{ tone: '#5B7DB1' }, { tone: '#3A7BD5' }], viaAnimed: true, at: ago(6) },
  { id: 'b4', memberId: 'm6', title: 'Perruque Nami coiffée', text: 'Orange vif, ondulations fixées à la vapeur.', photos: [{ tone: '#F28C28' }, { tone: '#F5D547' }], viaAnimed: false, at: ago(10) },
];
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const getPosts = () => posts;
export const useBlog = () => useSyncExternalStore(subscribe, getPosts);

let seq = 0;
export function addPost(p: Omit<BlogPost, 'id' | 'at'>) {
  posts = [{ ...p, id: `post-${Date.now()}-${seq++}`, at: new Date().toISOString() }, ...posts];
  listeners.forEach((l) => l());
  toast('Publié sur ton blog', 'newspaper');
}
export function removePost(id: string) {
  posts = posts.filter((p) => p.id !== id);
  listeners.forEach((l) => l());
  toast('Publication supprimée', 'trash-outline');
}

export const postsOf = (all: BlogPost[], memberId: string) => all.filter((p) => p.memberId === memberId).sort((a, b) => b.at.localeCompare(a.at));

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function postDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
// « Actif » : ancienneté de la dernière publication.
export function lastActivity(iso: string, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / DAY);
  return days <= 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} jours`;
}

// Suppression du compte (voir deleteAccount.ts) : toutes mes publications effacées.
export function purgePosts(memberId: string) {
  posts = posts.filter((p) => p.memberId !== memberId);
  listeners.forEach((l) => l());
}
