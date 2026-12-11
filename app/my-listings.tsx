import { useState } from 'react';
import { FlatList, Modal, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Article } from '../src/data/mock';
import { ArticleCard, Badge, Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { useAuth } from '../src/lib/auth';
import { articleStatusLabel, articleStatusOf, useStore } from '../src/lib/store';
import { deleteArticle, useSocial } from '../src/lib/social';
import { colors, radius } from '../src/theme';
import { useOnSale } from '../src/lib/availability';

// Mes annonces : les articles que la personne connectée a mis en vente, avec leur statut.
// Toucher une annonce ouvre un menu : voir, modifier ou supprimer.
function MyListingsScreen() {
  const user = useAuth()!;
  useStore(); // statut Réservé / Vendu
  useSocial(); // prix, modifications et suppressions
  const mine = useOnSale().filter((a) => a.sellerId === user.memberId); // vendus : dans Historique › Mes Ventes
  const [selected, setSelected] = useState<Article | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const close = () => { setSelected(null); setConfirmDelete(false); };
  return (
    <>
      <FlatList
        data={mine}
        numColumns={2}
        keyExtractor={(a) => a.id}
        style={{ backgroundColor: colors.cream }}
        contentContainerStyle={{ padding: 10, paddingBottom: 40 }}
        ListHeaderComponent={<Text style={{ color: colors.grey, margin: 6 }}>{mine.length} annonce{mine.length > 1 ? 's' : ''} en ligne · touche une annonce pour la gérer</Text>}
        renderItem={({ item }) => {
          const status = articleStatusOf(item.id);
          return (
            <View style={{ flex: 1, maxWidth: '50%' }}>
              <ArticleCard a={item} showSeller={false} onPress={() => setSelected(item)} />
              {status === 'reserved' && ( // « Vendu » est déjà affiché par la carte
                <View style={{ position: 'absolute', top: 14, left: 14, borderRadius: radius.pill, overflow: 'hidden' }}>
                  <Badge label={articleStatusLabel[status].toUpperCase()} tone="red" />
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
            <Text style={{ color: colors.grey, textAlign: 'center' }}>Tu n’as encore aucune annonce.</Text>
            <Button label="Vendre un article" style={{ paddingHorizontal: 24 }} onPress={() => router.navigate('/sell')} />
          </View>
        }
      />

      {/* Menu d'une annonce, puis confirmation de suppression */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={close}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={close} accessibilityLabel="Fermer" />
        {selected && (
          <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: 36, gap: 4 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 8 }} numberOfLines={1}>{selected.title}</Text>
            {confirmDelete ? (
              <>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>Supprimer cette annonce ?</Text>
                <Text style={{ color: colors.grey, marginBottom: 12 }}>Elle disparaîtra du catalogue et des favoris des membres. Cette action est définitive.</Text>
                <Button label="Supprimer définitivement" onPress={() => { deleteArticle(selected.id); close(); }} />
                <Button label="Annuler" kind="outline" onPress={() => setConfirmDelete(false)} style={{ marginTop: 10 }} />
              </>
            ) : (
              <>
                <MenuItem icon="eye-outline" label="Voir l’annonce" onPress={() => { const id = selected.id; close(); router.push(`/article/${id}`); }} />
                <MenuItem icon="create-outline" label="Modifier l’annonce" onPress={() => { const id = selected.id; close(); router.push(`/edit-listing/${id}`); }} />
                <MenuItem icon="trash-outline" label="Supprimer l’annonce" danger onPress={() => setConfirmDelete(true)} />
              </>
            )}
          </View>
        )}
      </Modal>
    </>
  );
}

function MenuItem({ icon, label, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={22} color={danger ? colors.red : colors.dark} />
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: danger ? colors.red : colors.dark }}>{label}</Text>
    </Pressable>
  );
}

export default function MyListings() {
  return (
    <AuthGate icon="pricetags-outline" title="Tes annonces" text="Connecte-toi pour voir et gérer tes annonces.">
      <MyListingsScreen />
    </AuthGate>
  );
}
