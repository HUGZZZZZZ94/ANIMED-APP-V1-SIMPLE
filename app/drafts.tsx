// Mes brouillons : annonces commencées dans « Vendre » mais pas encore publiées.
// Visibles uniquement par leur auteur ; « Reprendre » rouvre le formulaire pré-rempli.
import { FlatList, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { useAuth } from '../src/lib/auth';
import { deleteDraft, Draft, useDrafts } from '../src/lib/drafts';
import { showAlert } from '../src/lib/dialog';
import { colors, radius } from '../src/theme';

const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const resume = (d: Draft) => router.navigate({ pathname: '/sell', params: { draft: d.id } });

function DraftsList() {
  const user = useAuth()!;
  const drafts = useDrafts(user.memberId);

  const confirmDelete = (d: Draft) =>
    showAlert('Supprimer ce brouillon ?', `« ${d.title.trim() || 'Sans titre'} » sera définitivement supprimé.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteDraft(d.id) },
    ]);

  return (
    <FlatList
      data={drafts}
      keyExtractor={(d) => d.id}
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40, flexGrow: 1 }}
      ListHeaderComponent={
        drafts.length ? (
          <Text style={{ color: colors.grey }}>
            {drafts.length} brouillon{drafts.length > 1 ? 's' : ''} · visible{drafts.length > 1 ? 's' : ''} uniquement par toi
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 }}>
          <Ionicons name="document-text-outline" size={44} color={colors.red} />
          <Text style={{ fontWeight: '800', fontSize: 18, textAlign: 'center' }}>Aucun brouillon</Text>
          <Text style={{ color: colors.grey, textAlign: 'center' }}>
            Une annonce commencée dans « Vendre » est enregistrée ici automatiquement à chaque étape.
          </Text>
          <Button label="Créer une annonce" onPress={() => router.navigate('/sell')} style={{ marginTop: 8, paddingHorizontal: 28 }} />
        </View>
      }
      renderItem={({ item: d }) => (
        <Pressable
          onPress={() => resume(d)}
          accessibilityRole="link" // contient déjà les boutons Reprendre / Supprimer : pas de bouton dans un bouton (web)
          accessibilityLabel={`Reprendre le brouillon ${d.title || 'sans titre'}`}
          style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, gap: 10 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: radius.sm, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="document-text-outline" size={24} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 16 }} numberOfLines={1}>{d.title.trim() || 'Sans titre'}</Text>
              <Text style={{ color: colors.grey, fontSize: 12 }} numberOfLines={1}>
                {d.cat}{d.price.trim() ? ` · ${d.price.trim()} €` : ''}
              </Text>
              <Text style={{ color: colors.grey, fontSize: 12 }}>Modifié le {fmtDate(d.updatedAt)}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Reprendre" kind="dark" style={{ flex: 1, paddingVertical: 10 }} onPress={() => resume(d)} />
            <Button label="Supprimer" kind="outline" style={{ flex: 1, paddingVertical: 10 }} onPress={() => confirmDelete(d)} />
          </View>
        </Pressable>
      )}
    />
  );
}

export default function Drafts() {
  return (
    <AuthGate icon="document-text-outline" title="Mes brouillons" text="Connecte-toi pour retrouver tes annonces en cours.">
      <DraftsList />
    </AuthGate>
  );
}
