import { FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ArticleCard, Button } from '../src/components/ui';
import { useSocial } from '../src/lib/social';
import { colors, fonts } from '../src/theme';
import { AuthGate } from '../src/components/AuthGate';
import { useOnSale } from '../src/lib/availability';

// Mes favoris : l'ensemble des annonces likées.
function FavoritesScreen() {
  const { liked } = useSocial();
  const list = useOnSale().filter((a) => liked.includes(a.id)); // un favori acheté disparaît
  return (
    <FlatList
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: 10, paddingBottom: 40, flexGrow: 1 }}
      data={list}
      numColumns={2}
      keyExtractor={(a) => a.id}
      ListHeaderComponent={list.length ? <Text style={{ color: colors.grey, margin: 6 }}>{list.length} annonce{list.length > 1 ? 's' : ''} likée{list.length > 1 ? 's' : ''}</Text> : undefined}
      renderItem={({ item }) => (
        <View style={{ flex: 1, maxWidth: '50%' }}>
          <ArticleCard a={item} />
        </View>
      )}
      ListEmptyComponent={
        // Aucun favori : invitation à parcourir le catalogue.
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
            <Ionicons name="heart-outline" size={34} color={colors.red} />
          </View>
          <Text style={{ fontSize: 22, fontFamily: fonts.display, textAlign: 'center' }}>Enregistre tes favoris</Text>
          <Text style={{ color: colors.grey, textAlign: 'center', maxWidth: 300 }}>Sauvegarde tes articles favoris et retrouve-les ici</Text>
          <Button label="Parcourir" onPress={() => router.navigate('/')} style={{ marginTop: 12, paddingHorizontal: 40 }} />
        </View>
      }
    />
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Favorites() {
  return (
    <AuthGate icon="heart-outline" title="Tes favoris" text="Connecte-toi pour retrouver les articles que tu as likés.">
      <FavoritesScreen />
    </AuthGate>
  );
}
