import { type ErrorBoundaryProps, type Href, router, Stack, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { listenPushTaps } from '../src/lib/push';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarFooter } from '../src/components/TabBarFooter';
import { ToastView } from '../src/components/ToastView';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../src/web/globalStyles'; // web : empêche la page de glisser de gauche à droite
import { colors, fonts } from '../src/theme';
import { ScreenError } from '../src/components/ScreenStates';
import { isInternalPath } from '../src/lib/security';
import { useFonts, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';

// Écrans où la barre du bas n'est pas ajoutée : les onglets (ils ont déjà la leur), la connexion (fenêtre modale),
// et les écrans qui ont leur propre barre en bas (zone de saisie d'une conversation, paiement).
const NO_FOOTER = ['(tabs)', 'auth', 'chat', 'checkout'];

// Erreur inattendue : message clair au lieu d'un écran blanc.
// - ErrorBoundary : erreurs de la racine elle-même ;
// - screenErrorBoundary : erreur dans un écran, la barre d'onglets et les en-têtes restent affichés.
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ScreenError {...props} />;
}
export const unstable_settings = { screenErrorBoundary: ScreenError };

export default function RootLayout() {
  // Notification push touchée : ouvre l'écran concerné (message, commande, demande…).
  // Seuls les chemins internes à l'app sont ouverts (une notification ne peut pas renvoyer vers un site externe).
  useEffect(() => listenPushTaps((url) => { if (isInternalPath(url)) router.push(url as Href); }), []);
  const segments = useSegments();
  // Barre du bas sur tous les écrans ouverts par-dessus les onglets (article, profil d'un membre, recherche…).
  const showFooter = segments.length > 0 && !NO_FOOTER.includes(segments[0]);
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({ BricolageGrotesque_800ExtraBold }); // titres (theme.fonts.display)
  // Confirmations au-dessus de la barre du bas (et de la barre d'achat sur une fiche article).
  const toastBottom = insets.bottom + 64 + (segments[0] === 'article' || segments[0] === 'commission' ? 72 : 0);
  if (!fontsLoaded) return null; // une fraction de seconde au démarrage, évite que les titres changent de police
  return (
    // Racine des gestes natifs (tri des photos par glisser…).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: colors.dark, headerStyle: { backgroundColor: colors.cream }, headerTitleStyle: { fontFamily: fonts.display, fontSize: 19 }, contentStyle: { backgroundColor: colors.cream }, headerBackTitle: 'Retour', headerTitleAlign: 'center', headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="article/[id]" options={{ title: '' }} />
        <Stack.Screen name="member/[id]" options={{ title: '' }} />
        <Stack.Screen name="commissions" options={{ title: 'Commissions' }} />
        <Stack.Screen name="commission/[id]" options={{ title: '' }} />
        <Stack.Screen name="checkout/[id]" options={{ title: 'Validation de la commande' }} />
        <Stack.Screen name="shipping-label/[id]" options={{ title: 'Bordereau d’envoi' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Conversation' }} />
        <Stack.Screen name="chat-info/[id]" options={{ title: 'Détails' }} />
        <Stack.Screen name="my-listings" options={{ title: 'Mes annonces' }} />
        <Stack.Screen name="drafts" options={{ title: 'Mes brouillons' }} />
        <Stack.Screen name="edit-listing/[id]" options={{ title: 'Modifier l’annonce' }} />
        <Stack.Screen name="my-commissions" options={{ title: 'Mes commissions' }} />
        <Stack.Screen name="commission-requests" options={{ title: 'Demandes de commission' }} />
        <Stack.Screen name="commission-request/[id]" options={{ title: 'Demande de commission' }} />
        <Stack.Screen name="my-blog" options={{ title: 'Mon blog' }} />
        <Stack.Screen name="orders" options={{ title: 'Historique de ventes et achats' }} />
        <Stack.Screen name="offers" options={{ title: 'Mes offres' }} />
        <Stack.Screen name="favorites" options={{ title: 'Mes favoris' }} />
        <Stack.Screen name="preferences" options={{ title: 'Personnaliser mes recherches' }} />
        <Stack.Screen name="settings" options={{ title: 'Paramètres' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Modifier mon profil' }} />
        <Stack.Screen name="change-password" options={{ title: 'Mot de passe' }} />
        <Stack.Screen name="address" options={{ title: 'Adresse de livraison' }} />
        <Stack.Screen name="payment-account" options={{ title: 'Compte Stripe' }} />
        <Stack.Screen name="help" options={{ title: 'Centre d’aide' }} />
        <Stack.Screen name="cookies" options={{ title: 'Paramètres des cookies' }} />
        <Stack.Screen name="about" options={{ title: 'À propos de nous' }} />
        <Stack.Screen name="legal" options={{ title: 'Informations légales' }} />
        <Stack.Screen name="platform" options={{ title: 'Notre plateforme' }} />
        <Stack.Screen name="auth" options={{ title: 'Connexion', presentation: 'modal' }} />
      </Stack>
      {showFooter && <TabBarFooter />}
      <ToastView bottom={toastBottom} />
    </GestureHandlerRootView>
  );
}
