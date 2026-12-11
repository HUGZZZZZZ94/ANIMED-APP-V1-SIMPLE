import { useCallback } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { showAlert } from '../lib/dialog';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { articles, memberById } from '../data/mock';
import { eur } from '../lib/pricing';
import { MiniAvatar } from './ui';
import { demoNewArticle, demoPriceDrop, markAllRead, Notif, useSocial } from '../lib/social';
import { colors, radius } from '../theme';

// Notifications reçues parce que j'ai liké un article (baisse de prix, vendu)
// ou parce que je suis un membre (nouvel article). Voir src/lib/social.ts.
const ICONS: Record<Notif['kind'], keyof typeof Ionicons.glyphMap> = {
  priceDrop: 'trending-down',
  newArticle: 'sparkles',
  sold: 'bag-check-outline',
  commissionRequest: 'color-palette',
  commissionReply: 'color-palette',
};

function textOf(n: Notif, title: string) {
  switch (n.kind) {
    case 'priceDrop':
      return `Baisse de prix sur « ${title} » : ${eur(n.oldPrice!)} → ${eur(n.newPrice!)}`;
    case 'newArticle':
      return `${memberById(n.memberId!).name}, que tu suis, a mis en ligne : ${title}`;
    case 'sold':
      return `Un article que tu as liké a été vendu : ${title}`;
    case 'commissionRequest':
      return `${memberById(n.memberId!).name} t’a envoyé une demande de commission : ${n.service}`;
    case 'commissionReply':
      return n.accepted
        ? `${memberById(n.memberId!).name} a accepté ta demande de commission : ${n.service}`
        : `${memberById(n.memberId!).name} a refusé ta demande de commission : ${n.service}`;
  }
}

// Liste des notifications (affichée dans l'onglet Messages, rubrique « Notifications »).
export function NotificationsList() {
  const { notifs } = useSocial();
  // Les notifications passent en « lues » quand on quitte la rubrique ou l'onglet (la pastille « nouveau » reste visible pendant la lecture).
  useFocusEffect(useCallback(() => () => markAllRead(), []));

  const demo = (run: () => string | null) => {
    const err = run();
    if (err) showAlert('Mode démo', err);
  };

  return (
    <FlatList
      data={notifs}
      keyExtractor={(n) => n.id}
      style={{ backgroundColor: colors.cream }}
      ListHeaderComponent={
        // Bandeau démo : simule l'activité des autres membres tant que le serveur n'est pas branché.
        <View style={{ backgroundColor: colors.yellow, padding: 12, gap: 8 }}>
          <Text style={{ fontWeight: '800', fontSize: 12 }}>MODE DÉMO</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => demo(demoPriceDrop)} style={{ flex: 1, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingVertical: 8, alignItems: 'center' }} accessibilityRole="button">
              <Text style={{ fontWeight: '700', fontSize: 12 }}>Simuler une baisse de prix</Text>
            </Pressable>
            <Pressable onPress={() => demo(demoNewArticle)} style={{ flex: 1, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingVertical: 8, alignItems: 'center' }} accessibilityRole="button">
              <Text style={{ fontWeight: '700', fontSize: 12 }}>Simuler un nouvel article</Text>
            </Pressable>
          </View>
        </View>
      }
      ListEmptyComponent={
        <Text style={{ color: colors.grey, padding: 24, textAlign: 'center' }}>
          Like des articles ou suis des membres : tu seras prévenu·e des baisses de prix et des nouveaux articles.
        </Text>
      }
      renderItem={({ item }) => {
        const a = item.articleId ? articles.find((x) => x.id === item.articleId) : undefined;
        // Commission : ouvre « Demandes de commission » sur le bon onglet (reçues / envoyées).
        const commission = item.kind === 'commissionRequest' || item.kind === 'commissionReply';
        const from = item.memberId ? memberById(item.memberId) : undefined;
        const open = commission
          ? () => router.push({ pathname: '/commission-requests', params: { tab: item.kind === 'commissionReply' ? 'sent' : 'received' } })
          : a ? () => router.push(`/article/${a.id}`) : undefined;
        const text = textOf(item, a?.title ?? 'article supprimé');
        return (
          <Pressable
            onPress={open}
            disabled={!open}
            accessibilityRole={open ? 'button' : undefined}
            accessibilityLabel={`${item.read ? '' : 'Nouveau. '}${text}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.line : item.read ? 'transparent' : colors.white })}
          >
            {a ? (
              // Vignette : photo de l'article (à défaut, couleur + icône).
              <View style={{ width: 56, height: 56, borderRadius: radius.sm, backgroundColor: a.tone, alignItems: 'center', justifyContent: 'center' }}>
                {a.image ? (
                  <Image source={{ uri: a.image }} style={{ width: 56, height: 56, borderRadius: radius.sm }} contentFit="cover" transition={200} />
                ) : (
                  <Ionicons name="shirt-outline" size={24} color="rgba(255,255,255,0.85)" />
                )}
                <View style={{ position: 'absolute', right: -6, bottom: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.cream }}>
                  <Ionicons name={ICONS[item.kind]} size={12} color={colors.cream} />
                </View>
              </View>
            ) : commission && from ? (
              <View>
                <MiniAvatar m={from} size={56} />
                <View style={{ position: 'absolute', right: -6, bottom: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.cream }}>
                  <Ionicons name={ICONS[item.kind]} size={12} color={colors.cream} />
                </View>
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: item.read ? '400' : '700' }}>{text}</Text>
              <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }}>{item.date}</Text>
            </View>
            {!item.read ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red }} /> : null}
            {open ? <Ionicons name="chevron-forward" size={18} color={colors.grey} /> : null}
          </Pressable>
        );
      }}
    />
  );
}

