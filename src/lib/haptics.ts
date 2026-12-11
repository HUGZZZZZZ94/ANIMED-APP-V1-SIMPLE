// Vibrations légères (iOS / Android). Rien sur le web : une vibration de navigateur surprend plus qu'elle n'aide.
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const run = (f: () => Promise<void>) => { if (Platform.OS !== 'web') f().catch(() => {}); };

export const tapHaptic = () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)); // j'aime, choix
export const selectHaptic = () => run(() => Haptics.selectionAsync()); // changement d'onglet
export const successHaptic = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); // paiement, envoi réussi
