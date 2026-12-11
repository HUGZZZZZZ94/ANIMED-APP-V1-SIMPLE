import { Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Href, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { unreadCount, useSocial } from '../lib/social';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { selectHaptic } from '../lib/haptics';

// Copie de la barre d'onglets du bas, affichée par app/_layout.tsx sur tous les écrans
// qui s'ouvrent par-dessus les onglets (article, profil d'un membre, recherche, conversation…). Toucher un onglet referme ces écrans et revient sur l'onglet choisi.
// ⚠️ Garder en phase avec app/(tabs)/_layout.tsx (ordre, libellés, icônes).
const TABS: { href: Href; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { href: '/', label: 'Accueil', icon: 'home-outline' },
  { href: '/discover', label: 'Découvrir', icon: 'compass-outline' },
  { href: '/sell', label: 'Vendre', icon: 'add-circle-outline' },
  { href: '/commissions', label: 'Commissions', icon: 'color-palette-outline' },
  { href: '/messages', label: 'Messages', icon: 'chatbubble-outline' },
  { href: '/profile', label: 'Profil', icon: 'person-outline' },
];

// Referme les écrans ouverts par-dessus les onglets, puis affiche l'onglet choisi.
function goToTab(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}

export function TabBarFooter() {
  const insets = useSafeAreaInsets();
  const social = useSocial();
  const { conversations } = useStore();
  const unread = useAuth() ? unreadCount(social) + conversations.reduce((n, c) => n + c.unread, 0) : 0;
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.cream, borderTopWidth: 1, borderColor: colors.line, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6) }}>
      {TABS.map((t) => (
        <Pressable
          key={t.label}
          onPress={() => { selectHaptic(); goToTab(t.href); }}
          accessibilityRole="tab"
          accessibilityLabel={t.label}
          style={{ flex: 1, alignItems: 'center', gap: 2 }}
        >
          <View>
            <Ionicons name={t.icon} size={24} color={colors.grey} />
            {t.label === 'Messages' && unread > 0 && (
              <View style={{ position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Text style={{ color: colors.cream, fontSize: 11, fontWeight: '700' }}>{unread}</Text>
              </View>
            )}
          </View>
          <Text style={{ fontSize: 10, fontWeight: '600', color: colors.grey, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
