// Logo de catégorie (Cosplay, Perruques, Chaussures, Patrons, Accessoires, Restes & incomplets) :
// l'icône ANIMED de chaque catégorie, sur la fiche article, les cartes et Découvrir.
import { Text, View, ViewStyle } from 'react-native';
import { Pressable } from './Pressable';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { CATEGORY_IMAGES } from '../lib/categoryImages';
import { CATEGORIES } from '../lib/categories';
import { colors, radius } from '../theme';

// Icône ANIMED d'une catégorie, ronde. Les fichiers ont une petite marge transparente
// autour du rond : on l'agrandit légèrement dans un cadre rond pour qu'il le remplisse.
// ring : contour encre (grilles de catégories).
export function CategoryArt({ category, size, ring }: { category: string; size: number; ring?: boolean }) {
  const source = CATEGORY_IMAGES[category];
  if (!source) return null;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red, borderWidth: ring ? 2 : 0, borderColor: colors.dark }}>
      <Image source={source} style={{ width: size * 1.12, height: size * 1.12 }} contentFit="contain" accessibilityIgnoresInvertColors />
    </View>
  );
}

const infoOf = (category: string) => CATEGORIES.find((c) => c.key === category);

// Pastille complète (icône + nom). Touchée : ouvre la catégorie dans Découvrir.
export function CategoryBadge({ category, style, link = true }: { category: string; style?: ViewStyle; link?: boolean }) {
  const info = infoOf(category);
  if (!info) return null;
  return (
    <Pressable
      disabled={!link}
      onPress={() => router.push({ pathname: '/discover/[slug]', params: { slug: info.slug } }, { withAnchor: true })}
      accessibilityRole={link ? 'link' : undefined}
      accessibilityLabel={`Catégorie ${info.label}`}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingLeft: 4, paddingRight: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.dark }, style]}
    >
      <CategoryArt category={category} size={24} />
      <Text style={{ color: colors.white, fontWeight: '800', fontSize: 12 }}>{info.label.toUpperCase()}</Text>
    </Pressable>
  );
}

// Logo seul, rond (cartes d'articles).
export function CategoryIcon({ category, size = 32, style }: { category: string; size?: number; style?: ViewStyle }) {
  const info = infoOf(category);
  if (!info) return null;
  return (
    <View
      accessibilityLabel={`Catégorie ${info.label}`}
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', padding: 2 }, style]}
    >
      <CategoryArt category={category} size={size - 4} />
    </View>
  );
}
