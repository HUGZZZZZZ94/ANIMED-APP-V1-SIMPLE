import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, type ColorValue } from 'react-native';
import { colors } from '../../src/theme';
import { unreadCount, useSocial } from '../../src/lib/social';
import { useAuth } from '../../src/lib/auth';
import { useStore } from '../../src/lib/store';
import { selectHaptic } from '../../src/lib/haptics';

// Icône pleine pour l'onglet actif, en contour pour les autres.
type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: string) => {
  const TabIcon = ({ color, size, focused }: { color: any; size: number; focused: boolean }) => (
    <Ionicons name={(focused ? name : `${name}-outline`) as IconName} size={size} color={color} />
  );
  return TabIcon;
};

// Libellé d'onglet : 6 onglets se partagent la largeur, donc le texte rétrécit un peu
// plutôt que d'être coupé (« Commissions » sur un petit écran).
function TabLabel({ color, children }: { color: ColorValue; children: string }) {
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 10, fontWeight: '600', color, textAlign: 'center' }}>
      {children}
    </Text>
  );
}

export default function TabsLayout() {
  const social = useSocial();
  const { conversations } = useStore();
  // Pastille de l'onglet Messages : messages + notifications non lus (pas de pastille sans compte).
  const unread = useAuth() ? unreadCount(social) + conversations.reduce((n, c) => n + c.unread, 0) : 0;
  return (
    <Tabs screenListeners={{ tabPress: selectHaptic }} screenOptions={{ tabBarLabel: TabLabel, tabBarActiveTintColor: colors.red, tabBarInactiveTintColor: colors.grey, tabBarStyle: { backgroundColor: colors.cream }, headerStyle: { backgroundColor: colors.cream }, headerTitleStyle: { fontWeight: '800' }, headerTitleAlign: 'center' }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil', headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="discover" options={{ title: 'Découvrir', headerShown: false, tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="sell" options={{ title: 'Vendre', tabBarIcon: icon('add-circle') }} />
      <Tabs.Screen name="commissions" options={{ title: 'Commissions', tabBarIcon: icon('color-palette') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon('chatbubble'), tabBarBadge: unread || undefined, tabBarBadgeStyle: { backgroundColor: colors.red } }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
