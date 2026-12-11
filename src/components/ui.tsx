import React from 'react';
import { ActivityIndicator, Pressable as RNPressable, ScrollView, Text, View, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, type } from '../theme';
import { Article, Member, memberById } from '../data/mock';
import { buyerFees, eur } from '../lib/pricing';
import { likeCount, toggleLike, useSocial } from '../lib/social';
import { requireAuth, useAuth } from '../lib/auth';
import { router } from 'expo-router';
import { tapHaptic } from '../lib/haptics';
import { useAvailability } from '../lib/availability';
import { CategoryIcon } from './CategoryBadge';
import { CreatorBadge, CreatorSeal, isCreator } from './CreatorSeal';

// Bouton principal de l'app.
// disabled : grisé, ne réagit plus (et l'annonce aux lecteurs d'écran) · loading : roue à la place du libellé
// size="sm" : version compacte (barres d'action, listes).
export function Button({ label, onPress, kind = 'primary', size = 'md', disabled, loading, icon, style }: {
  label: string; onPress?: () => void; kind?: 'primary' | 'dark' | 'outline'; size?: 'md' | 'sm';
  disabled?: boolean; loading?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? colors.red : kind === 'dark' ? colors.dark : 'transparent';
  const fg = kind === 'outline' ? colors.dark : colors.cream;
  const inactive = disabled || loading;
  return (
    <RNPressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [
        s.btn,
        size === 'sm' && s.btnSm,
        { backgroundColor: bg, borderColor: kind === 'outline' ? colors.dark : bg },
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={fg} />}
          <Text style={[s.btnText, size === 'sm' && { fontSize: 14 }, { color: fg, textAlign: 'center' }]}>{label}</Text>
        </View>
      )}
    </RNPressable>
  );
}

export function Badge({ label, tone = 'cream' }: { label: string; tone?: 'cream' | 'red' | 'dark' }) {
  const bg = tone === 'red' ? colors.red : tone === 'dark' ? colors.dark : colors.cream;
  const fg = tone === 'cream' ? colors.red : colors.cream;
  return <View style={[s.badge, { backgroundColor: bg }]}><Text style={[s.badgeText, { color: fg }]}>{label}</Text></View>;
}

export function Photo({ tone, image, size, label }: { tone: string; image?: string; size?: number; label?: string }) {
  // Photo de l'article ; à défaut, couleur + icône.
  return (
    <View style={[s.photo, { backgroundColor: tone, height: size, aspectRatio: size ? undefined : 1 }]}>
      {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      {!image && <Ionicons name="shirt-outline" size={36} color="rgba(255,255,255,0.8)" />}
      {!image && label ? <Text style={s.photoLabel}>{label}</Text> : null}
    </View>
  );
}

// Cœur « j'aime » : un toucher like / unlike l'article (et abonne à ses notifications).
export function LikeButton({ a, size = 14, style }: { a: Article; size?: number; style?: ViewStyle }) {
  const social = useSocial();
  const liked = useAuth() ? social.liked : []; // sans compte : aucun j'aime
  const on = liked.includes(a.id);
  const n = likeCount(a, liked);
  return (
    <Pressable
      onPress={(e) => { e.stopPropagation(); requireAuth(() => { tapHaptic(); toggleLike(a.id); }); }}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${on ? 'Retirer le j’aime' : 'J’aime'}, ${n} j’aime`}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 3 }, style]}
    >
      <Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? colors.red : colors.dark} />
      <Text style={[s.likesText, { fontSize: size - 2 }]}>{n}</Text>
    </Pressable>
  );
}

// Carte d'annonce. En haut, le vendeur (photo + nom) : le toucher ouvre son profil.
// showSeller={false} quand toutes les annonces sont du même membre (son profil, Mes annonces).
export function ArticleCard({ a, showSeller = true, onPress }: { a: Article; showSeller?: boolean; onPress?: () => void }) {
  const sold = useAvailability(a.id).status === 'sold'; // bandeau « Vendu » sur la photo
  const total = buyerFees(a.price, a.category).total;
  const seller = memberById(a.sellerId);
  return (
    <Pressable style={s.card} onPress={onPress ?? (() => router.push(`/article/${a.id}`))} accessibilityLabel={`${a.title}, ${eur(a.price)}`}>
      {showSeller && (
        <Pressable
          onPress={(e) => { e.stopPropagation(); router.push(`/member/${seller.id}`); }}
          hitSlop={6}
          accessibilityRole="link"
          accessibilityLabel={`Voir le profil de ${seller.name}`}
          style={s.cardSeller}
        >
          <MiniAvatar m={seller} size={22} />
          <Text style={s.cardSellerName} numberOfLines={1}>{seller.name}</Text>
          {isCreator(seller) && <CreatorSeal size={16} />}
        </Pressable>
      )}
      <View>
        <Photo tone={a.tone} image={a.image} />
        <LikeButton a={a} style={s.likes} />
        <CategoryIcon category={a.category} style={{ position: 'absolute', right: 8, top: 8 }} />
        {sold && (
          <View style={{ position: 'absolute', left: 8, top: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.dark }}>
            <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>VENDU</Text>
          </View>
        )}
      </View>
      <Text style={s.cardTitle} numberOfLines={1}>{a.title}</Text>
      <Text style={s.cardSub}>{a.condition || a.category}</Text>
      <View style={s.priceRow}>
        <Text style={s.cardPrice}>{eur(a.price)}</Text>
        <Text style={s.cardSub}>{eur(total)} frais inclus</Text>
      </View>
    </Pressable>
  );
}

// Rangée d'annonces qui défile vers la droite (accueil, fiche article…).
export function ArticleCarousel({ items, showSeller = true }: { items: Article[]; showSeller?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4, marginHorizontal: -6 }}>
      {items.map((a) => (
        <View key={a.id} style={{ width: 170 }}>
          <ArticleCard a={a} showSeller={showSeller} />
        </View>
      ))}
    </ScrollView>
  );
}

// Photo ronde d'un membre (initiale sur fond rouge à défaut de photo).
export function MiniAvatar({ m, size = 40 }: { m: Member; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {m.photo ? (
        <Image source={{ uri: m.photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
      ) : (
        <Text style={{ color: colors.cream, fontWeight: '800', fontSize: size * 0.42 }}>{m.name[0]}</Text>
      )}
    </View>
  );
}

// Vendeur / membre cliquable : ouvre son profil. `card` : encadré « Vendu par » (fiche article).
export function SellerRow({ id, card }: { id: string; card?: boolean }) {
  const m = memberById(id);
  return (
    <Pressable
      style={({ pressed }) => [s.seller, card && s.sellerCard, pressed && { opacity: 0.7 }]}
      onPress={() => router.push(`/member/${id}`)}
      accessibilityRole="link"
      accessibilityLabel={`Voir le profil de ${m.name}`}
    >
      <MiniAvatar m={m} />
      <View style={{ flex: 1 }}>
        {card && <Text style={s.cardSub}>Vendu par</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontWeight: '800' }}>{m.name}</Text>
          {isCreator(m) && <CreatorBadge size="sm" />}
        </View>
        <Text style={s.cardSub}>{m.reviews ? `★ ${m.rating} (${m.reviews} avis)` : 'Pas encore d’évaluations'}{isCreator(m) ? '' : ` · ${m.status}`}</Text>
      </View>
      {card ? <Text style={{ color: colors.red, fontWeight: '700' }}>Voir le profil</Text> : null}
      <Ionicons name="chevron-forward" size={20} color={card ? colors.red : colors.grey} />
    </Pressable>
  );
}

// Titre de section, avec un lien à droite (« Voir tout », « Modifier »…) facile à toucher.
export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, gap: 12 }, style]}>
      <Text style={[type.heading, { flex: 1 }]} accessibilityRole="header">{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="link" accessibilityLabel={`${action} : ${title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 4 }}>
          <Text style={[type.label, { color: colors.red }]}>{action}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.red} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const Row = ({ icon, label, onPress, right }: { icon: any; label: string; onPress?: () => void; right?: string }) => (
  <Pressable onPress={onPress} style={s.row} accessibilityRole="button" accessibilityLabel={right ? `${label}, ${right}` : label}>
    <Ionicons name={icon} size={22} color={colors.red} />
    <Text style={{ flex: 1, fontSize: 16 }}>{label}</Text>
    {right ? <Text style={s.cardSub}>{right}</Text> : null}
    <Ionicons name="chevron-forward" size={18} color={colors.grey} />
  </Pressable>
);

const s = StyleSheet.create({
  btn: { paddingVertical: 14, minHeight: 52, justifyContent: 'center', borderRadius: radius.pill, alignItems: 'center', borderWidth: 2 },
  btnSm: { paddingVertical: 8, minHeight: 40, paddingHorizontal: 16 },
  btnText: { fontWeight: '800', fontSize: 16 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  photo: { width: '100%', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoLabel: { color: colors.white, fontWeight: '700', marginTop: 4 },
  card: { flex: 1, margin: 6, minWidth: 150 },
  cardTitle: { fontWeight: '700', marginTop: 8 },
  cardSub: { color: colors.grey, fontSize: 12 },
  cardPrice: { fontWeight: '800', fontSize: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 },
  likes: { position: 'absolute', right: 8, bottom: 8, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  likesText: { fontSize: 12, fontWeight: '700', color: colors.dark },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  sellerCard: { backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 12, marginTop: 12 },
  cardSeller: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6, alignSelf: 'flex-start', maxWidth: '100%' },
  cardSellerName: { fontSize: 12, fontWeight: '700', color: colors.dark, flexShrink: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.line },
});
