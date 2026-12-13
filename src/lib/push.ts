// Notifications push, propres à chaque utilisateur, selon les cases cochées dans Paramètres › Notifications.
//
// Sur téléphone : notification système via expo-notifications (bannière, même app ouverte).
// Sur le web : notification du navigateur (API Notification), si la personne l'autorise.
//
// En production, c'est le serveur ANIMED qui enverra les push (service Expo Push) quand un événement
// arrive pour un membre (message, offre, commande…). Il lui faut le jeton de l'appareil et les préférences
// du membre : registerDevice() les lui transmet. En démo, les événements simulés déclenchent une
// notification locale, filtrée de la même façon par les préférences.
import { useSyncExternalStore } from 'react';
import { apiFetch, apiUrl, isInternalPath } from './security';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';
import { currentUser } from './auth';

export const PUSH_CATEGORIES = [
  { key: 'sales', label: 'Ventes et achats', hint: 'Commande, expédition, livraison, paiement.' },
  { key: 'offers', label: 'Offres', hint: 'Offres reçues, acceptées ou refusées.' },
  { key: 'messages', label: 'Messages', hint: 'Nouveaux messages dans tes conversations.' },
  { key: 'favorites', label: 'Articles favoris', hint: 'Baisse de prix ou vente d’un article que tu as liké.' },
  { key: 'follows', label: 'Membres suivis', hint: 'Nouveaux articles des membres que tu suis.' },
  { key: 'commissions', label: 'Commissions', hint: 'Demandes reçues et réponses des créateurs.' },
  { key: 'news', label: 'Actualités ANIMED', hint: 'Nouveautés et conseils, environ une fois par mois.' },
] as const;
export type PushCategory = (typeof PUSH_CATEGORIES)[number]['key'];
export type PushPrefs = Record<PushCategory, boolean>;
const DEFAULT_PREFS: PushPrefs = { sales: true, offers: true, messages: true, favorites: true, follows: true, commissions: true, news: false };

export type PushPermission = 'unknown' | 'granted' | 'denied' | 'unsupported';
type State = { prefs: Record<string, PushPrefs>; permission: PushPermission; token: string | null };
let state: State = { prefs: {}, permission: 'unknown', token: null };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
export const usePush = () => useSyncExternalStore(subscribe, () => state);

// Préférences d'un membre (par défaut : tout sauf les actualités).
export const prefsOf = (memberId: string, s: State = state): PushPrefs => s.prefs[memberId] ?? DEFAULT_PREFS;

const web = Platform.OS === 'web';
const webSupported = () => web && typeof window !== 'undefined' && 'Notification' in window;

// Téléphone : afficher la bannière même quand l'app est ouverte.
if (!web) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

// État actuel de l'autorisation (sans rien demander).
export async function refreshPermission() {
  if (web) {
    set({ permission: !webSupported() ? 'unsupported' : Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'unknown' });
    return;
  }
  const p = await Notifications.getPermissionsAsync();
  set({ permission: p.granted ? 'granted' : p.canAskAgain ? 'unknown' : 'denied' });
}

// Demande l'autorisation (une fois) et enregistre l'appareil. Renvoie true si les push sont possibles.
export async function enablePush(): Promise<boolean> {
  if (web) {
    if (!webSupported()) { set({ permission: 'unsupported' }); return false; }
    const r = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    set({ permission: r === 'granted' ? 'granted' : r === 'denied' ? 'denied' : 'unknown' });
    return r === 'granted';
  }
  if (Platform.OS === 'android') {
    // Android 13+ : la demande n'apparaît qu'une fois un canal créé.
    await Notifications.setNotificationChannelAsync('default', { name: 'ANIMED', importance: AndroidImportance.HIGH });
  }
  const current = await Notifications.getPermissionsAsync();
  const p = current.granted ? current : await Notifications.requestPermissionsAsync();
  set({ permission: p.granted ? 'granted' : p.canAskAgain ? 'unknown' : 'denied' });
  if (p.granted) void registerDevice();
  return p.granted;
}

// Jeton Expo Push de l'appareil + préférences du membre, envoyés au serveur ANIMED (quand il existera).
// Le jeton demande un vrai téléphone et un projet EAS (projectId) : sinon, on reste en notifications locales.
async function registerDevice() {
  const user = currentUser();
  if (!user || web || !Device.isDevice) return;
  try {
    const token = state.token ?? (await Notifications.getExpoPushTokenAsync()).data;
    set({ token });
    // Le serveur rattache l'appareil au membre grâce au jeton de session (jamais à un identifiant envoyé par l'app).
    if (apiUrl('/push/devices')) {
      await apiFetch('/push/devices', { method: 'POST', body: JSON.stringify({ token, platform: Platform.OS, prefs: prefsOf(user.memberId) }) });
    }
  } catch {
    // Pas de projet EAS ou hors ligne : les notifications locales restent disponibles.
  }
}

// Cocher / décocher une catégorie pour le membre connecté (activer une case demande l'autorisation si besoin).
export async function setPushPref(memberId: string, key: PushCategory, on: boolean) {
  set({ prefs: { ...state.prefs, [memberId]: { ...prefsOf(memberId), [key]: on } } });
  if (on && state.permission !== 'granted') await enablePush();
  else void registerDevice(); // le serveur doit connaître les nouvelles préférences
}

// Envoie une notification au membre connecté, seulement si la catégorie est cochée dans SES paramètres.
// `url` : écran ouvert quand on touche la notification.
export async function notify(category: PushCategory, title: string, body: string, url?: string) {
  const user = currentUser();
  if (!user || !prefsOf(user.memberId)[category]) return;
  if (web) {
    if (!webSupported() || Notification.permission !== 'granted') return;
    const n = new Notification(title, { body, tag: `${category}-${Date.now()}` });
    n.onclick = () => { window.focus(); if (isInternalPath(url)) void import('expo-router').then(({ router }) => router.push(url as never)); n.close(); };
    return;
  }
  if (state.permission !== 'granted') return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body, data: { url } }, trigger: null });
  } catch {
    // Notification impossible (ex. simulateur sans autorisation) : l'information reste visible dans l'app.
  }
}

// Toucher une notification (téléphone) ouvre l'écran concerné. À appeler une fois, dans le layout racine.
export function listenPushTaps(open: (url: string) => void): () => void {
  if (web) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const url = r.notification.request.content.data?.url;
    if (typeof url === 'string') open(url);
  });
  return () => sub.remove();
}

// Suppression du compte (voir deleteAccount.ts) : préférences et jeton de l'appareil effacés (plus aucune notification envoyée).
export function purgePush(memberId: string) {
  const prefs = { ...state.prefs };
  delete prefs[memberId];
  set({ prefs, token: null });
}
