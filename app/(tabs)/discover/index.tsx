import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../../src/components/Pressable';
import { commissionDetailsOf, openCommissionCreators, useMyCommissions } from '../../../src/lib/commissions';
import { commissionOffers } from '../../../src/components/CommissionCard';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../../../src/lib/categories';
import { colors, radius, fonts, outline, type } from '../../../src/theme';
import { CategoryArt } from '../../../src/components/CategoryBadge';
import { useMarketplace } from '../../../src/lib/availability';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

// Onglet « Découvrir » : l'ensemble des grandes catégories, plus les Commissions (ce n'est plus un onglet du bas).
// Chaque catégorie ouvre son top des articles les plus likés, avec filtres.
export default function Discover() {
  const myCommissions = useMyCommissions(); // suit l'ouverture / fermeture de mes commissions
  const openCount = commissionOffers(openCommissionCreators(), (id) => commissionDetailsOf(id, myCommissions)).length;
  const forSale = useMarketplace(); // compteurs sans les articles achetés ni les miens
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={type.title} accessibilityRole="header">Toutes les catégories</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12, rowGap: 14 }}>
        {CATEGORIES.map((c) => (
          <Tile
            key={c.slug}
            icon={c.icon}
            category={c.key}
            label={c.label}
            sub={plural(forSale.filter((a) => a.category === c.key).length, 'article')}
            onPress={() => router.push(`/discover/${c.slug}`)}
          />
        ))}
      </View>

      {/* Commissions : un autre univers (services sur mesure, réglés en dehors de l'app), donc une carte à part */}
      <Text style={[type.title, { marginTop: 28 }]} accessibilityRole="header">Sur mesure</Text>
      <Pressable
        onPress={() => router.push('/commissions')}
        accessibilityRole="button"
        accessibilityLabel={`Commissions, ${plural(openCount, 'commission ouverte', 'commissions ouvertes')}. Fais réaliser une pièce sur mesure par un créateur.`}
        // Carte encre (et non rouge) : on ne la confond pas avec une catégorie d'articles.
        style={{ marginTop: 12, padding: 18, borderRadius: 20, backgroundColor: colors.dark, overflow: 'hidden' }}
      >
        <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.red }}>
          <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: colors.cream }}>COMMISSIONS</Text>
        </View>
        <Text style={{ marginTop: 10, fontSize: 22, lineHeight: 25, fontFamily: fonts.display, color: colors.cream }}>Fais réaliser ton cosplay par un créateur</Text>
        <Text style={{ marginTop: 8, color: '#E8DCC2', fontSize: 13, lineHeight: 19 }}>Costume, perruque ou accessoire sur mesure. Le prix et le paiement se règlent directement avec le créateur, en dehors d’ANIMED.</Text>
        <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.cream }}>{plural(openCount, 'commission ouverte', 'commissions ouvertes')}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.cream} />
        </View>
      </Pressable>
    </ScrollView>
  );
}

// `category` : affiche l'icône ANIMED de la catégorie (sinon l'icône `icon`).
function Tile({ icon, category, label, sub, onPress }: { icon: keyof typeof Ionicons.glyphMap; category?: string; label: string; sub: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${sub}`}
      style={[{ width: '48%', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 8, borderRadius: radius.md, backgroundColor: colors.white }, outline]}
    >
      {category ? (
        <CategoryArt category={category} size={64} />
      ) : (
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red }}>
          <Ionicons name={icon} size={30} color={colors.cream} />
        </View>
      )}
      <Text numberOfLines={2} style={{ marginTop: 8, fontSize: 16, fontFamily: fonts.display, textAlign: 'center', color: colors.dark }}>{label}</Text>
      <Text style={{ marginTop: 2, fontSize: 12, color: colors.grey }}>{sub}</Text>
    </Pressable>
  );
}
