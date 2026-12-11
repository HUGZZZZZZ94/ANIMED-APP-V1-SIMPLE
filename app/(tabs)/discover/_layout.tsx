import { Stack } from 'expo-router';
import { colors, fonts } from '../../../src/theme';

// Pile de navigation propre à l'onglet « Découvrir » : la liste des catégories,
// puis l'écran d'une catégorie, sans masquer la barre d'onglets du bas.
// anchor : la liste des catégories est toujours en dessous d'une catégorie ouverte depuis ailleurs
// (Accueil, fiche article), pour que le retour et l'onglet ramènent à la liste.
export const unstable_settings = { anchor: 'index' };

export default function DiscoverLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.dark,
        headerStyle: { backgroundColor: colors.cream },
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 19 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.cream },
        headerBackTitle: 'Retour',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Découvrir', headerTitleAlign: 'center' }} />
      <Stack.Screen name="[slug]" options={{ title: '' }} />
    </Stack>
  );
}
