import { Ionicons } from '@expo/vector-icons';
import { FlatList, Text, View } from 'react-native';
import { Pressable } from '../../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { articleById, memberById } from '../../src/data/mock';
import { Photo } from '../../src/components/ui';
import { NotificationsList } from '../../src/components/NotificationsList';
import { lastMessage, mediaLabel, useStore } from '../../src/lib/store';
import { unreadCount, useSocial } from '../../src/lib/social';
import { eur } from '../../src/lib/pricing';
import { colors, radius } from '../../src/theme';
import { AuthGate } from '../../src/components/AuthGate';

type Section = 'messages' | 'notifications';

// Onglet « Messages » : deux rubriques en haut, Messages et Notifications.
// ?tab=notifications ouvre directement la rubrique Notifications (ex. depuis le Profil).
function InboxScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const section: Section = tab === 'notifications' ? 'notifications' : 'messages';
  const { conversations } = useStore();
  const unreadMessages = conversations.reduce((n, c) => n + c.unread, 0);
  const unreadNotifs = unreadCount(useSocial());

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ flexDirection: 'row', marginHorizontal: 16, borderBottomWidth: 1, borderColor: colors.line }}>
        {([
          { key: 'messages', label: 'Messages', count: unreadMessages },
          { key: 'notifications', label: 'Notifications', count: unreadNotifs },
        ] as const).map((s) => {
          const on = section === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => router.setParams({ tab: s.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${s.label}${s.count ? `, ${s.count} non lu${s.count > 1 ? 's' : ''}` : ''}`}
              style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 12, borderBottomWidth: 3, borderColor: on ? colors.red : 'transparent', marginBottom: -1 }}
            >
              <Text style={{ fontWeight: '800', color: on ? colors.red : colors.grey }}>{s.label}</Text>
              {s.count > 0 && (
                <View style={{ backgroundColor: colors.red, borderRadius: radius.pill, minWidth: 18, height: 18, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.cream, fontSize: 11, fontWeight: '700' }}>{s.count}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {section === 'notifications' ? <NotificationsList /> : <ConversationList />}
    </View>
  );
}

// Une conversation par article (cahier des charges §4.13). Les offres y apparaissent comme des messages.
function ConversationList() {
  const { conversations } = useStore();
  return (
    <FlatList
      style={{ backgroundColor: colors.cream }}
      data={conversations}
      keyExtractor={(c) => c.id}
      ListEmptyComponent={<Text style={{ color: colors.grey, padding: 24, textAlign: 'center' }}>Aucune conversation pour le moment.</Text>}
      renderItem={({ item }) => {
        const a = item.requestId ? undefined : articleById(item.articleId); // conversation de commission : pas d'article
        const m = memberById(item.otherId);
        const last = lastMessage(item.id);
        const preview = !last ? 'Nouvelle conversation'
          : last.kind === 'offer' ? `${last.from === 'me' ? 'Ton offre' : 'Offre reçue'} : ${eur(last.amount!)}`
          : last.kind === 'media' ? `${last.from === 'me' ? 'Tu as envoyé' : 'A envoyé'} ${mediaLabel(last.media)}`
          : last.text ?? '';
        return (
          <Pressable onPress={() => router.push(`/chat/${item.id}`)} style={{ flexDirection: 'row', gap: 12, padding: 14, borderBottomWidth: 1, borderColor: colors.line }}>
            {a ? (
              <View style={{ width: 56 }}><Photo tone={a.tone} image={a.image} /></View>
            ) : (
              <View style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="color-palette" size={26} color={colors.red} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800' }} numberOfLines={1}>{m.name} · {a ? a.title : 'Demande de commission'}</Text>
              <Text style={{ color: item.unread ? colors.dark : colors.grey, fontWeight: item.unread ? '700' : '400' }} numberOfLines={1}>{preview}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={{ color: colors.grey, fontSize: 12 }}>{last?.time ?? ''}</Text>
              {item.unread > 0 && <View style={{ backgroundColor: colors.red, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.white, fontSize: 12, fontWeight: '700' }}>{item.unread}</Text></View>}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Messages() {
  return (
    <AuthGate icon="chatbubble-outline" title="Tes messages" text="Connecte-toi pour discuter avec les vendeurs et les acheteurs et recevoir tes notifications.">
      <InboxScreen />
    </AuthGate>
  );
}
