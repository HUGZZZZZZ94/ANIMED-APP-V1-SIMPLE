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

// Barre d'onglets du bas, dessinée une seule fois :
// - par app/(tabs)/_layout.tsx (prop `tabBar`) sur les 5 onglets ;
// - par app/_layout.tsx (TabBarFooter) sur les écrans ouverts par-dessus (article, profil d'un membre…).
// Ainsi les icônes, libellés et la pastille de Messages sont exactement au même endroit partout.
export type TabName = 'index' | 'discover' | 'sell' | 'messages' | 'profile';
const TABS: { name: TabName; href: Href; label: string; icon: string }[] = [
  { name: 'index', href: '/', label: 'Accueil', icon: 'home' },
  { name: 'discover', href: '/discover', label: 'Découvrir', icon: 'compass' },
  { name: 'sell', href: '/sell', label: 'Vendre', icon: 'add' },
  { name: 'messages', href: '/messages', label: 'Messages', icon: 'chatbubble' },
  { name: 'profile', href: '/profile', label: 'Profil', icon: 'person' },
];

const ICON_BOX = 30; // hauteur de la zone d'icône : identique pour tous les onglets, les libellés sont donc alignés

// Icône d'onglet : pleine et sur une pastille rose quand l'onglet est actif.
function TabIcon({ name, focused, badge }: { name: string; focused: boolean; badge?: number }) {
  return (
    <View style={{ width: 48, height: ICON_BOX, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.redPale : 'transparent' }}>
      <Ionicons name={(focused ? name : `${name}-outline`) as keyof typeof Ionicons.glyphMap} size={22} color={focused ? colors.red : colors.dark} />
      {!!badge && (
        <View style={{ position: 'absolute', top: -6, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: colors.cream }}>
          <Text style={{ color: colors.cream, fontSize: 10, fontWeight: '800' }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </View>
  );
}

// Onglet Vendre : pastille rouge de la même taille que les autres icônes (rien ne dépasse de la barre).
function SellIcon() {
  return (
    <View style={{ width: 48, height: ICON_BOX, borderRadius: 10, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="add" size={24} color={colors.cream} />
    </View>
  );
}

export function TabBarView({ current, onSelect }: { current?: TabName; onSelect: (name: TabName, href: Href) => void }) {
  const insets = useSafeAreaInsets();
  const social = useSocial();
  const { conversations } = useStore();
  // Pastille de Messages : messages + notifications non lus (pas de pastille sans compte).
  const unread = useAuth() ? unreadCount(social) + conversations.reduce((n, c) => n + c.unread, 0) : 0;
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.cream, borderTopWidth: 1, borderColor: colors.line, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 8) }}>
      {TABS.map((t) => {
        const on = t.name === current;
        return (
          <Pressable
            key={t.name}
            onPress={() => onSelect(t.name, t.href)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.name === 'messages' && unread ? `${t.label}, ${unread} non lus` : t.label}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            {t.name === 'sell' ? <SellIcon /> : <TabIcon name={t.icon} focused={on} badge={t.name === 'messages' ? unread : 0} />}
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', textAlign: 'center', color: on ? colors.red : colors.dark }}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Écrans ouverts par-dessus les onglets : toucher un onglet referme ces écrans et revient sur l'onglet choisi.
export function TabBarFooter() {
  return (
    <TabBarView
      onSelect={(_, href) => {
        selectHaptic();
        if (router.canDismiss()) router.dismissAll();
        router.navigate(href);
      }}
    />
  );
}
