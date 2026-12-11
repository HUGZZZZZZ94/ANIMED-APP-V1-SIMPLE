import { Stack } from 'expo-router';
import { colors } from '../../../src/theme';

// Pile de navigation propre à l'onglet « Découvrir » : la liste des catégories,
// puis l'écran d'une catégorie, sans masquer la barre d'onglets du bas.
export default function DiscoverLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.dark,
        headerStyle: { backgroundColor: colors.cream },
        headerTitleStyle: { fontWeight: '800' },
        contentStyle: { backgroundColor: colors.cream },
        headerBackTitle: 'Retour',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Découvrir', headerTitleAlign: 'center' }} />
      <Stack.Screen name="commissions" options={{ title: 'Commissions', headerTitleAlign: 'center' }} />
      <Stack.Screen name="[slug]" options={{ title: '' }} />
    </Stack>
  );
}
