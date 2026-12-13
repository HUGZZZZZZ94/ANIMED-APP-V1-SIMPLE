import { ReactNode, useMemo, useState } from 'react';
import { FlatList, Modal, ScrollView, Text, View } from 'react-native';
import { TextInput } from './TextInput';
import { Pressable } from './Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { COMMISSION_DELAYS, commissionDetailsOf, openCommissionCreators, useMyCommissions } from '../lib/commissions';
import { CommissionCard, CommissionOffer, commissionOffers } from './CommissionCard';
import { postsOf, useBlog } from '../lib/blog';
import { Badge, Button } from './ui';
import { colors, radius } from '../theme';

// « Commissions » : les commissions proposées (une carte par service, en grille comme les articles),
// avec recherche, filtres et tris. Toucher une carte ouvre la fiche commission.
// Affiché sur l'écran /commissions (app/commissions.tsx), ouvert depuis Découvrir et l'Accueil.

type Sort = 'rating' | 'price' | 'delay' | 'active';
const SORTS: { key: Sort; label: string }[] = [
  { key: 'rating', label: 'Mieux notés' },
  { key: 'price', label: 'Prix croissant' },
  { key: 'delay', label: 'Plus rapides' },
  { key: 'active', label: 'Plus actifs' },
];

type Filters = { service: string | null; status: string | null; minRating: number | null; maxPrice: number | null };
const NO_FILTERS: Filters = { service: null, status: null, minRating: null, maxPrice: null };
const MIN_RATINGS = [4, 4.5];
const MAX_PRICES = [30, 50, 100, 150];
const countActive = (f: Filters) => Object.values(f).filter((v) => v != null).length;

// Une commission : un service d'un créateur (ou une carte générale si le créateur n'a pas détaillé ses services).
type Item = CommissionOffer & { price: number | null; delayRank: number; lastPost: string | null };
const euros = (v?: string) => { const n = parseFloat((v ?? '').replace(',', '.')); return n > 0 ? n : null; };

export function CommissionsList() {
  const mine = useMyCommissions(); // suit l'ouverture / fermeture et les services de mes commissions
  const me = useAuth()?.memberId; // sans mes propres commissions
  const blog = useBlog();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('rating');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  const items = useMemo<Item[]>(
    () => commissionOffers(openCommissionCreators(), (id) => commissionDetailsOf(id, mine)).map((o) => ({
      ...o,
      price: euros(o.service?.startingPrice),
      delayRank: o.service?.delay ? COMMISSION_DELAYS.indexOf(o.service.delay) : Infinity,
      lastPost: postsOf(blog, o.m.id)[0]?.at ?? null,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `me` : la liste exclut la personne connectée
    [mine, blog, me],
  );
  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    const list = items.filter(
      (c) =>
        (!query || [c.m.name, c.service?.name ?? '', c.service?.description ?? '', c.m.bio].join(' ').toLowerCase().includes(query)) &&
        (!filters.service || c.service?.name === filters.service) &&
        (!filters.status || c.m.status === filters.status) &&
        (filters.minRating == null || c.m.rating >= filters.minRating) &&
        (filters.maxPrice == null || (c.price != null && c.price <= filters.maxPrice)),
    );
    const byRating = (a: Item, b: Item) => b.m.rating - a.m.rating || b.m.reviews - a.m.reviews;
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      rating: byRating,
      price: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || byRating(a, b),
      delay: (a, b) => a.delayRank - b.delayRank || byRating(a, b),
      active: (a, b) => (b.lastPost ?? '').localeCompare(a.lastPost ?? '') || byRating(a, b),
    };
    return list.sort(by[sort]);
  }, [items, query, filters, sort]);
  const activeCount = countActive(filters);

  return (
    <>
      <FlatList
        data={results}
        numColumns={2}
        keyExtractor={(c) => `${c.m.id}-${c.service?.id ?? 'all'}`}
        style={{ backgroundColor: colors.cream }}
        contentContainerStyle={{ padding: 10, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12, padding: 6, paddingBottom: 4 }}>
            {/* Recherche */}
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 }}>
              <Ionicons name="search-outline" size={18} color={colors.grey} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Rechercher une commission ou un créateur"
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

            {/* Bouton Filtres + tris */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
              <Pressable
                onPress={() => setSheetOpen(true)}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: activeCount ? colors.dark : colors.white }}
              >
                <Ionicons name="options-outline" size={16} color={activeCount ? colors.cream : colors.dark} />
                <Text style={{ fontWeight: '700', fontSize: 12, color: activeCount ? colors.cream : colors.dark }}>Filtres{activeCount ? ` (${activeCount})` : ''}</Text>
              </Pressable>
              {SORTS.map((s) => (
                <Pressable key={s.key} onPress={() => setSort(s.key)} accessibilityRole="button" accessibilityState={{ selected: sort === s.key }}>
                  <Badge label={s.label} tone={sort === s.key ? 'dark' : 'cream'} />
                </Pressable>
              ))}
            </ScrollView>

            <Text style={{ fontWeight: '800', fontSize: 18 }}>
              Commissions ouvertes
              <Text style={{ color: colors.grey, fontWeight: '400', fontSize: 14 }}>  {results.length}</Text>
            </Text>
          </View>
        }
        // Demi-largeur max : une carte seule sur sa ligne garde la taille des autres.
        renderItem={({ item }) => <View style={{ width: '50%' }}><CommissionCard offer={item} /></View>}
        ListEmptyComponent={
          <Text style={{ color: colors.grey, padding: 20, textAlign: 'center' }}>
            {items.length ? 'Aucune commission ne correspond à ta recherche.' : 'Aucune commission ouverte pour le moment.'}
          </Text>
        }
      />
      <FilterSheet
        visible={sheetOpen}
        items={items}
        value={filters}
        onClose={() => setSheetOpen(false)}
        onApply={(f) => { setFilters(f); setSheetOpen(false); }}
      />
    </>
  );
}

function FilterSheet({ visible, items, value, onClose, onApply }: {
  visible: boolean; items: Item[]; value: Filters; onClose: () => void; onApply: (f: Filters) => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Filters>(value);
  const services = [...new Set(items.flatMap((c) => (c.service ? [c.service.name] : [])))].sort((a, b) => a.localeCompare(b, 'fr'));
  const statuses = [...new Set(items.map((c) => c.m.status))];
  const toggle = <K extends keyof Filters>(k: K, v: Filters[K]) => setDraft((d) => ({ ...d, [k]: d[k] === v ? null : v }));
  const n = countActive(draft);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={() => setDraft(value)}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Fermer les filtres" />
      <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '85%' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>Filtres · Commissions</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
            <Ionicons name="close" size={24} color={colors.dark} />
          </Pressable>
        </View>
        <ScrollView>
          {services.length > 0 && (
            <Group title="Service">
              {services.map((s) => <Chip key={s} label={s} on={draft.service === s} onPress={() => toggle('service', s)} />)}
            </Group>
          )}
          <Group title="Statut">
            {statuses.map((s) => <Chip key={s} label={s} on={draft.status === s} onPress={() => toggle('status', s)} />)}
          </Group>
          <Group title="Note minimale">
            {MIN_RATINGS.map((r) => <Chip key={r} label={`${String(r).replace('.', ',')} ★ et plus`} on={draft.minRating === r} onPress={() => toggle('minRating', r)} />)}
          </Group>
          <Group title="Budget de départ maximum">
            {MAX_PRICES.map((p) => <Chip key={p} label={`Jusqu’à ${p} €`} on={draft.maxPrice === p} onPress={() => toggle('maxPrice', p)} />)}
          </Group>
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Button label="Réinitialiser" kind="outline" style={{ flex: 1 }} onPress={() => setDraft(NO_FILTERS)} />
          <Button label={n ? `Appliquer (${n})` : 'Voir les résultats'} style={{ flex: 1 }} onPress={() => onApply(draft)} />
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
