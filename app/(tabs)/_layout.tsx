import { Tabs } from 'expo-router';
import { colors, fonts } from '../../src/theme';
import { TabBarView, type TabName } from '../../src/components/TabBarFooter';
import { selectHaptic } from '../../src/lib/haptics';

// 5 onglets. La barre du bas est dessinée par TabBarView (la même que sur les écrans ouverts par-dessus),
// pour que les icônes et libellés soient alignés au pixel près partout.
export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: selectHaptic }}
      tabBar={({ state, emitter, navigateToTab }) => (
        <TabBarView
          current={state.routes[state.index].name as TabName}
          onSelect={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (!route) return;
            const focused = state.routes[state.index].key === route.key;
            // Même comportement que la barre standard : l'évènement tabPress (vibration, retour en haut d'une pile)…
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (focused || event.defaultPrevented) return;
            // …puis l'onglet s'affiche. Découvrir s'ouvre toujours sur la liste des catégories,
            // même si une catégorie y avait été ouverte (depuis l'Accueil par exemple).
            navigateToTab(route.key);
          }}
        />
      )}
      screenOptions={{ headerStyle: { backgroundColor: colors.cream }, headerShadowVisible: false, headerTitleStyle: { fontFamily: fonts.display, fontSize: 19 }, headerTitleAlign: 'center' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', headerShown: false }} />
      {/* popToTopOnBlur : en revenant sur Découvrir, on retrouve toujours la liste des catégories */}
      <Tabs.Screen name="discover" options={{ title: 'Découvrir', headerShown: false, popToTopOnBlur: true }} />
      <Tabs.Screen name="sell" options={{ title: 'Vendre' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
