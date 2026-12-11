import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Pressable } from '../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArticleCard, SellerRow } from '../src/components/ui';
import { SwipeToDelete } from '../src/components/SwipeToDelete';
import {
  clearSearches, HistoryEntry, newCount, removeSearch, saveSearch, searchArticles, searchMembers, SearchMode, useSearchHistory,
} from '../src/lib/searchHistory';
import { useSocial } from '../src/lib/social';
import { colors, radius } from '../src/theme';

// Recherche plein écran, ouverte depuis la barre « Rechercher un article ou un membre » de l'accueil.
// Onglets Articles / Membres, chacun avec son historique (glisser vers la gauche pour supprimer).
// Paramètres facultatifs : ?q=…&mode=Articles|Membres (ex. depuis une licence de l'accueil).
export default function Search() {
  const params = useLocalSearchParams<{ q?: string; mode?: string }>();
  const insets = useSafeAreaInsets();
  useSocial(); // nouveaux articles publiés (démo) → compteurs à jour
  const history = useSearchHistory();
  const [mode, setMode] = useState<SearchMode>(params.mode === 'Membres' ? 'Membres' : 'Articles');
  const [q, setQ] = useState(params.q ?? '');
  const [submitted, setSubmitted] = useState(!!params.q);

  const run = (query: string) => {
    setQ(query);
    setSubmitted(true);
    saveSearch(mode, query);
  };

  const showResults = q.trim().length > 0;
  const articleResults = mode === 'Articles' && showResults ? searchArticles(q) : [];
  const memberResults = mode === 'Membres' && showResults ? searchMembers(q) : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, paddingTop: insets.top }}>
      {/* Barre de recherche */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retour">
          <Ionicons name="chevron-back" size={26} color={colors.dark} />
        </Pressable>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 }}>
          <Ionicons name="search-outline" size={18} color={colors.grey} />
          <TextInput
            value={q}
            onChangeText={(v) => { setQ(v); setSubmitted(false); }}
            onSubmitEditing={() => run(q)}
            autoFocus={!params.q}
            placeholder={mode === 'Articles' ? 'Rechercher un article' : 'Rechercher un membre'}
            placeholderTextColor={colors.grey}
            returnKeyType="search"
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, color: colors.dark }}
          />
          {q ? (
            <Pressable onPress={() => { setQ(''); setSubmitted(false); }} hitSlop={8} accessibilityLabel="Effacer la recherche">
              <Ionicons name="close-circle" size={18} color={colors.grey} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Articles / Membres */}
      <View style={{ flexDirection: 'row', marginHorizontal: 16, borderBottomWidth: 1, borderColor: colors.line }}>
        {(['Articles', 'Membres'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderColor: mode === m ? colors.red : 'transparent', marginBottom: -1 }}
          >
            <Text style={{ fontWeight: '800', color: mode === m ? colors.red : colors.grey }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      {showResults ? (
        mode === 'Articles' ? (
          <FlatList
            key="articles"
            data={articleResults}
            numColumns={2}
            keyExtractor={(a) => a.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 10, paddingBottom: 40 }}
            ListHeaderComponent={<Text style={{ color: colors.grey, margin: 6 }}>{articleResults.length} article{articleResults.length > 1 ? 's' : ''}</Text>}
            renderItem={({ item }) => (
              <View style={{ flex: 1, maxWidth: '50%' }} onTouchStart={() => !submitted && saveSearch(mode, q)}>
                <ArticleCard a={item} />
              </View>
            )}
            ListEmptyComponent={<Text style={{ color: colors.grey, padding: 20, textAlign: 'center' }}>Aucun article ne correspond à « {q.trim()} ».</Text>}
          />
        ) : (
          <FlatList
            key="members"
            data={memberResults}
            keyExtractor={(m) => m.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            renderItem={({ item }) => (
              <View onTouchStart={() => !submitted && saveSearch(mode, q)}>
                <SellerRow id={item.id} />
              </View>
            )}
            ListEmptyComponent={<Text style={{ color: colors.grey, padding: 20, textAlign: 'center' }}>Aucun membre ne correspond à « {q.trim()} ».</Text>}
          />
        )
      ) : (
        <FlatList
          key={`history-${mode}`}
          data={history[mode]}
          keyExtractor={(e) => e.query}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            history[mode].length ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>Recherches récentes</Text>
                <Pressable onPress={() => clearSearches(mode)} hitSlop={8} accessibilityRole="button">
                  <Text style={{ color: colors.red, fontWeight: '700' }}>Tout effacer</Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListFooterComponent={history[mode].length ? <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 12 }}>Glisse une recherche vers la gauche pour la supprimer.</Text> : undefined}
          ListEmptyComponent={
            <Text style={{ color: colors.grey, padding: 24, textAlign: 'center' }}>
              {mode === 'Articles' ? 'Aucune recherche d’articles effectuée pour le moment' : 'Aucune recherche de membres pour le moment'}
            </Text>
          }
          renderItem={({ item }) => <HistoryRow entry={item} mode={mode} onPress={() => run(item.query)} />}
        />
      )}
    </View>
  );
}

function HistoryRow({ entry, mode, onPress }: { entry: HistoryEntry; mode: SearchMode; onPress: () => void }) {
  const fresh = mode === 'Articles' ? newCount(entry) : 0;
  const remove = () => removeSearch(mode, entry.query);
  return (
    <SwipeToDelete onDelete={remove}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${entry.query}${fresh ? `, ${fresh} nouveau${fresh > 1 ? 'x' : ''} article${fresh > 1 ? 's' : ''}` : ''}`}
        accessibilityActions={[{ name: 'delete', label: 'Supprimer' }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && remove()}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.line : colors.cream })}
      >
        <Ionicons name="time-outline" size={20} color={colors.grey} />
        <Text style={{ flex: 1, fontSize: 16 }} numberOfLines={1}>{entry.query}</Text>
        {fresh > 0 && (
          <View style={{ backgroundColor: colors.red, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
            <Text style={{ color: colors.cream, fontSize: 12, fontWeight: '700' }}>
              {fresh} nouveau{fresh > 1 ? 'x' : ''}
            </Text>
          </View>
        )}
        <Ionicons name="arrow-up-outline" size={18} color={colors.grey} style={{ transform: [{ rotate: '-45deg' }] }} />
      </Pressable>
    </SwipeToDelete>
  );
}
