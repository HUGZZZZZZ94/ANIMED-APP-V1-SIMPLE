import { ReactNode, useMemo, useState } from 'react';
import { FlatList, Modal, ScrollView, Text, View } from 'react-native';
import { TextInput } from '../../../src/components/TextInput';
import { CategoryArt } from '../../../src/components/CategoryBadge';
import { Pressable } from '../../../src/components/Pressable';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Article } from '../../../src/data/mock';
import { ArticleCard, Badge, Button } from '../../../src/components/ui';
import { CategoryInfo, FilterDef, categoryBySlug } from '../../../src/lib/categories';
import { colors, radius } from '../../../src/theme';
import { useMarketplace } from '../../../src/lib/availability';

type Sort = 'likes' | 'priceAsc' | 'priceDesc';
// Filtres choisis : une valeur par filtre de la catégorie (id → valeur), plus le prix maximum.
type Filters = { values: Record<string, string>; maxPrice: number | null };

const SORTS: { key: Sort; label: string }[] = [
  { key: 'likes', label: 'Les plus likés' },
  { key: 'priceAsc', label: 'Prix croissant' },
  { key: 'priceDesc', label: 'Prix décroissant' },
];
const NO_FILTERS: Filters = { values: {}, maxPrice: null };

const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'fr'));
const countActive = (f: Filters) => Object.keys(f.values).length + (f.maxPrice != null ? 1 : 0);
const optionsOf = (d: FilterDef, pool: Article[]) => d.values ?? uniq(pool.map(d.get));

// L'article passe-t-il les filtres, en ignorant éventuellement l'un d'eux (`except`) ?
// Sert à compter, pour chaque choix d'un menu, combien de pièces on obtiendrait en le sélectionnant.
const matches = (a: Article, defs: FilterDef[], f: Filters, except?: string) =>
  defs.every((d) => d.id === except || !f.values[d.id] || d.get(a) === f.values[d.id]) &&
  (except === 'maxPrice' || f.maxPrice == null || a.price <= f.maxPrice);

export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const category = categoryBySlug(slug);
  const [sort, setSort] = useState<Sort>('likes');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const defs = useMemo(() => category?.filters ?? [], [category]);

  const forSale = useMarketplace(); // sans les articles achetés ni les miens
  const inCategory = useMemo(() => forSale.filter((a) => a.category === category?.key), [forSale, category]);
  // Articles de la catégorie qui correspondent à la recherche (avant filtres) : base des compteurs.
  const searched = useMemo(
    () => inCategory.filter((a) => !query || [a.title, a.licence, a.character ?? '', a.description].join(' ').toLowerCase().includes(query)),
    [inCategory, query],
  );

  const results = useMemo(() => {
    const by: Record<Sort, (x: Article, y: Article) => number> = {
      likes: (x, y) => y.likes - x.likes,
      priceAsc: (x, y) => x.price - y.price,
      priceDesc: (x, y) => y.price - x.price,
    };
    return searched.filter((a) => matches(a, defs, filters)).sort(by[sort]);
  }, [searched, defs, filters, sort]);

  const activeCount = countActive(filters);

  if (!category) {
    return <Text style={{ padding: 20, color: colors.grey }}>Catégorie introuvable.</Text>;
  }

  const header = (
    <View style={{ paddingHorizontal: 6, paddingTop: 2 }}>
      {/* Rechercher directement dans la catégorie */}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 }}>
        <Ionicons name="search-outline" size={18} color={colors.grey} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={`Rechercher dans ${category.label.toLowerCase()}`}
          placeholderTextColor={colors.grey}
          returnKeyType="search"
          style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, color: colors.dark }}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Effacer la recherche">
            <Ionicons name="close-circle" size={18} color={colors.grey} />
          </Pressable>
        ) : null}
      </View>

      {/* Tri + bouton Filtres */}
      <ScrollView style={{ marginTop: 12 }} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
        <Pressable
          onPress={() => setSheetOpen(true)}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: activeCount ? colors.dark : colors.white }}
        >
          <Ionicons name="options-outline" size={16} color={activeCount ? colors.cream : colors.dark} />
          <Text style={{ fontWeight: '700', fontSize: 12, color: activeCount ? colors.cream : colors.dark }}>
            Filtres{activeCount ? ` (${activeCount})` : ''}
          </Text>
        </Pressable>
        {SORTS.map((s) => (
          <Pressable key={s.key} onPress={() => setSort(s.key)} accessibilityRole="button" accessibilityState={{ selected: sort === s.key }}>
            <Badge label={s.label} tone={sort === s.key ? 'dark' : 'cream'} />
          </Pressable>
        ))}
      </ScrollView>

      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 16, marginBottom: 4 }}>
        {sort === 'likes' ? `Top ${category.label.toLowerCase()} les plus likés` : category.label}
        <Text style={{ color: colors.grey, fontWeight: '400', fontSize: 14 }}>  {results.length} pièce{results.length > 1 ? 's' : ''}</Text>
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {/* Titre centré, avec le logo de la catégorie */}
      <Stack.Screen
        options={{
          title: category.label,
          headerTitleAlign: 'center',
          headerTitle: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="header">
              <CategoryArt category={category.key} size={28} />
              <Text style={{ fontWeight: '800', fontSize: 18, color: colors.dark }}>{category.label}</Text>
            </View>
          ),
        }}
      />

      <FlatList
        data={results}
        numColumns={2}
        keyExtractor={(a) => a.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 10, paddingBottom: 40 }}
        ListHeaderComponent={header}
        renderItem={({ item, index }) => (
          <View style={{ flex: 1, maxWidth: '50%' }}>
            <ArticleCard a={item} showSeller={false} />
            {sort === 'likes' && (
              <View style={{ position: 'absolute', top: 14, left: 14, backgroundColor: colors.red, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ color: colors.cream, fontWeight: '800', fontSize: 12 }}>#{index + 1}</Text>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: 'center', gap: 12 }}>
            <Text style={{ color: colors.grey, textAlign: 'center' }}>
              {inCategory.length ? 'Aucun article ne correspond à ta recherche.' : 'Aucun article dans cette catégorie pour le moment.'}
            </Text>
            {activeCount || query ? (
              <Button label="Effacer la recherche et les filtres" kind="outline" style={{ paddingHorizontal: 20 }} onPress={() => { setFilters(NO_FILTERS); setQ(''); }} />
            ) : null}
          </View>
        }
      />

      <FilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        category={category}
        pool={inCategory}
        value={filters}
        onApply={(f) => {
          setFilters(f);
          setSheetOpen(false);
        }}
      />
    </View>
  );
}

// Feuille de filtres adaptée à la catégorie (voir `filters` dans src/lib/categories.ts).
// Les choix viennent de la liste fixe du filtre, ou à défaut des articles de la catégorie.
function FilterSheet({
  visible, onClose, category, pool, value, onApply,
}: {
  visible: boolean; onClose: () => void; category: CategoryInfo; pool: Article[]; value: Filters; onApply: (f: Filters) => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Filters>(value);
  const groups = useMemo(
    () => category.filters.map((d) => ({ def: d, options: optionsOf(d, pool) })).filter((g) => g.options.length > 0),
    [category, pool],
  );

  const toggleValue = (id: string, v: string) =>
    setDraft((d) => {
      const values = { ...d.values };
      if (values[id] === v) delete values[id];
      else values[id] = v;
      return { ...d, values };
    });
  const toggleMax = (p: number) => setDraft((d) => ({ ...d, maxPrice: d.maxPrice === p ? null : p }));
  const draftCount = countActive(draft);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={() => setDraft(value)}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Fermer les filtres" />
      <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '85%' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>Filtres · {category.label}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
            <Ionicons name="close" size={24} color={colors.dark} />
          </Pressable>
        </View>
        <ScrollView>
          {groups.map(({ def, options }) => (
            <Group key={def.id} title={def.title}>
              {options.map((o) => <Chip key={o} label={o} on={draft.values[def.id] === o} onPress={() => toggleValue(def.id, o)} />)}
            </Group>
          ))}
          {category.maxPrices.length > 0 && (
            <Group title="Prix maximum">
              {category.maxPrices.map((p) => <Chip key={p} label={`Jusqu'à ${p} €`} on={draft.maxPrice === p} onPress={() => toggleMax(p)} />)}
            </Group>
          )}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Button label="Réinitialiser" kind="outline" style={{ flex: 1 }} onPress={() => setDraft(NO_FILTERS)} />
          <Button label={draftCount ? `Appliquer (${draftCount})` : 'Voir les résultats'} style={{ flex: 1 }} onPress={() => onApply(draft)} />
        </View>
      </View>
    </Modal>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ fontWeight: '800', marginBottom: 8 }}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Badge label={label} tone={on ? 'red' : 'cream'} />
    </Pressable>
  );
}
