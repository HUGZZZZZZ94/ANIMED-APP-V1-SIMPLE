// États d'écran communs : erreur inattendue (ErrorBoundary d'Expo Router) et contenu introuvable
// (lien vers un article, un membre ou une conversation qui n'existe pas ou plus).
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import { Button } from './ui';
import { colors, fonts } from '../theme';

function StateView({ icon, title, message, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; message: string; children?: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <Ionicons name={icon} size={44} color={colors.grey} />
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 20, textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: colors.grey, textAlign: 'center', lineHeight: 20, maxWidth: 320 }}>{message}</Text>
      <View style={{ gap: 10, alignSelf: 'stretch', maxWidth: 320, width: '100%', marginTop: 8 }}>{children}</View>
    </View>
  );
}

// Erreur inattendue dans un écran : message clair au lieu d'un écran blanc.
// Le détail technique n'est affiché qu'en développement (jamais aux membres).
export function ScreenError({ error, retry }: ErrorBoundaryProps) {
  return (
    <StateView icon="warning-outline" title="Oups, un problème est survenu" message={__DEV__ ? error.message : 'Cet écran n’a pas pu s’afficher. Réessaie, ou reviens à l’accueil.'}>
      <Button label="Réessayer" onPress={retry} />
      <Button label="Retour à l’accueil" kind="outline" onPress={() => router.navigate('/')} />
    </StateView>
  );
}

// Contenu introuvable (identifiant inconnu dans le lien), ou accès refusé (`denied`).
export function NotFound({ title, message, denied }: { title: string; message: string; denied?: boolean }) {
  return (
    <>
      <Stack.Screen options={{ title: denied ? 'Accès refusé' : 'Introuvable' }} />
      <StateView icon={denied ? 'lock-closed-outline' : 'search-outline'} title={title} message={message}>
        <Button label="Retour à l’accueil" onPress={() => router.navigate('/')} />
      </StateView>
    </>
  );
}
