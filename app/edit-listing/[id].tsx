import { useState } from 'react';
import { NotFound } from '../../src/components/ScreenStates';
import { ScrollView, Text } from 'react-native';
import { TextInput } from '../../src/components/TextInput';
import { showAlert } from '../../src/lib/dialog';
import { useConfirmLeave } from '../../src/lib/confirmLeave';
import { toast } from '../../src/lib/toast';
import { router, useLocalSearchParams } from 'expo-router';
import { addLicence, articleById, articlePhotos, licences, findArticle } from '../../src/data/mock';
import { ListingPhotos } from '../../src/components/ListingPhotos';
import type { Pic } from '../../src/lib/commissions';
import { Button } from '../../src/components/ui';
import { SelectField } from '../../src/components/SelectField';
import { AuthGate } from '../../src/components/AuthGate';
import { useAuth } from '../../src/lib/auth';
import { buyerFees, eur, parsePrice } from '../../src/lib/pricing';
import { CONDITIONS } from '../../src/lib/listingOptions';
import { updateArticle } from '../../src/lib/social';
import { colors } from '../../src/theme';

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;

// Mes annonces › Modifier : photos, titre, prix, état, licence, personnage et description.
// Les caractéristiques propres à la catégorie (tailles, matériaux…) ne sont pas encore modifiables ici.
function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = articleById(id);
  const initialPhotos = articlePhotos(a);
  const [photos, setPhotos] = useState<Pic[]>(() => initialPhotos.map((uri) => ({ uri })));
  const [sortingPhotos, setSortingPhotos] = useState(false); // glisser de photo en cours : l'écran ne défile pas
  const [title, setTitle] = useState(a.title);
  const [price, setPrice] = useState(String(a.price).replace('.', ','));
  const [condition, setCondition] = useState(a.condition);
  const [licence, setLicence] = useState(a.licence);
  const [character, setCharacter] = useState(a.character ?? '');
  const [description, setDescription] = useState(a.description);
  // Avertir si on quitte avec des modifications non enregistrées.
  const photosChanged = photos.map((x) => x.uri).join('|') !== initialPhotos.join('|');
  const dirty = photosChanged || title !== a.title || price !== String(a.price).replace('.', ',') || condition !== a.condition || licence !== a.licence
    || character !== (a.character ?? '') || description !== a.description;
  const allowLeave = useConfirmLeave(dirty);
  const p = parsePrice(price); // 0 si la saisie est invalide (négatif, hors 1–10 000 €…)
  const digital = a.category === 'Patrons';

  const save = () => {
    const missing = [!photos.length && 'au moins une photo', !title.trim() && 'titre', !p && 'prix (entre 1 € et 10 000 €)', !description.trim() && 'description', !licence && 'licence / univers'].filter(Boolean);
    if (missing.length) return showAlert('Champs manquants', `À compléter : ${missing.join(', ')}.`);
    const drop = p < a.price;
    const uris = photos.flatMap((x) => (x.uri ? [x.uri] : []));
    if (!updateArticle(a.id, { image: uris[0], images: uris, title: title.trim(), price: p, condition, licence, character: character.trim() || undefined, description: description.trim() })) {
      return showAlert('Modification impossible', 'Tu ne peux modifier que tes propres annonces.');
    }
    allowLeave();
    router.back();
    toast(drop ? 'Annonce modifiée : les membres qui l’ont likée sont prévenus de la baisse' : 'Annonce modifiée', 'create');
  };

  return (
    <ScrollView scrollEnabled={!sortingPhotos} style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <ListingPhotos photos={photos} onChange={setPhotos} onDragChange={setSortingPhotos} />
      <Text style={{ color: colors.grey, marginTop: 12 }}>Catégorie : {a.category}</Text>

      <Text style={{ fontWeight: '700', marginTop: 16, marginBottom: 4 }}>Titre*</Text>
      <TextInput value={title} onChangeText={setTitle} style={input} />
      <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 4 }}>Prix (€)*</Text>
      <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" style={input} />
      {p > 0 && (
        <Text style={{ color: colors.grey, marginTop: 6 }}>
          L’acheteur paiera {eur(buyerFees(p, a.category).total)} frais inclus.{p < a.price ? ' Baisse de prix : les membres qui ont liké seront prévenus.' : ''}
        </Text>
      )}
      {!digital && <SelectField label="État*" value={condition} options={CONDITIONS} onChange={setCondition} />}
      <SelectField
        label="Licence / Univers*"
        value={licence}
        options={[...licences].sort((x, y) => x.localeCompare(y, 'fr'))}
        onChange={setLicence}
        onAdd={addLicence}
        addLabel="Ajouter la licence"
      />
      <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 4 }}>Personnage</Text>
      <TextInput value={character} onChangeText={setCharacter} placeholder="Ex : Nami, Link, Gojo…" placeholderTextColor={colors.grey} style={input} />
      <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 4 }}>Description*</Text>
      <TextInput value={description} onChangeText={setDescription} multiline textAlignVertical="top" style={[input, { minHeight: 110 }]} />

      <Button label="Enregistrer les modifications" onPress={save} style={{ marginTop: 24 }} />
      <Button label="Annuler" kind="outline" onPress={() => router.back()} style={{ marginTop: 10 }} />
    </ScrollView>
  );
}

// Adresse saisie à la main vers l'annonce d'un autre membre : refusé (contrôle refait dans updateArticle).
function OwnerOnly({ id }: { id: string }) {
  const user = useAuth()!;
  if (articleById(id).sellerId !== user.memberId) {
    return <NotFound denied title="Cette annonce n’est pas la tienne" message="Tu ne peux modifier que tes propres annonces." />;
  }
  return <EditListingScreen />;
}

export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!findArticle(id)) return <NotFound title="Annonce introuvable" message="Cette annonce n’existe pas ou a été supprimée par son vendeur." />;
  return (
    <AuthGate icon="create-outline" title="Modifier une annonce" text="Connecte-toi pour modifier tes annonces.">
      <OwnerOnly id={id} />
    </AuthGate>
  );
}
