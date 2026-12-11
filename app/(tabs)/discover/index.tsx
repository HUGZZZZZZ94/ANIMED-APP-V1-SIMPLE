import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../../src/components/Pressable';
import { commissionDetailsOf, openCommissionCreators, useMyCommissions } from '../../../src/lib/commissions';
import { commissionOffers } from '../../../src/components/CommissionCard';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../../../src/lib/categories';
import { colors, radius } from '../../../src/theme';
import { CategoryArt } from '../../../src/components/CategoryBadge';
import { useMarketplace } from '../../../src/lib/availability';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

// Onglet « Découvrir » : l'ensemble des grandes catégories, plus les Commissions.
// Chaque catégorie ouvre son top des articles les plus likés, avec filtres.
// « Commissions » ouvre la liste des commissions proposées (une carte par service).
export default function Discover() {
  const myCommissions = useMyCommissions(); // suit l'ouverture / fermeture de mes commissions
  const forSale = useMarketplace(); // compteurs sans les articles achetés ni les miens
  const openCount = commissionOffers(openCommissionCreators(), (id) => commissionDetailsOf(id, myCommissions)).length;
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ fontWeight: '800', fontSize: 18 }}>Toutes les catégories</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12, rowGap: 12 }}>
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
        <Tile icon="color-palette-outline" label="Commissions" sub={plural(openCount, 'commission')} onPress={() => router.push('/discover/commissions')} />
      </View>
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
      style={{ width: '48%', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 8, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white }}
    >
      {category ? (
        <CategoryArt category={category} size={64} />
      ) : (
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red }}>
          <Ionicons name={icon} size={30} color={colors.cream} />
        </View>
      )}
      <Text numberOfLines={2} style={{ marginTop: 8, fontSize: 14, fontWeight: '800', textAlign: 'center', color: colors.dark }}>{label}</Text>
      <Text style={{ marginTop: 2, fontSize: 12, color: colors.grey }}>{sub}</Text>
    </Pressable>
  );
}
