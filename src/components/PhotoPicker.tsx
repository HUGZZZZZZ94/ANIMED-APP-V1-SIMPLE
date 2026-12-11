import { Linking, ScrollView, View } from 'react-native';
import { MAX_IMAGE_BYTES, withinSize } from '../lib/security';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { showAlert } from '../lib/dialog';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Pic } from '../lib/commissions';
import { colors, radius } from '../theme';

// Choisir jusqu'à `limit` photos dans la galerie.
export async function pickPhotos(limit: number): Promise<Pic[]> {
  if (limit <= 0) return [];
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    showAlert('Accès aux photos refusé', 'Autorise ANIMED à accéder à tes photos dans les réglages du téléphone.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() },
    ]);
    return [];
  }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: limit });
  if (res.canceled || !res.assets) return [];
  const ok = res.assets.filter((a) => withinSize(a.fileSize, MAX_IMAGE_BYTES));
  if (ok.length < res.assets.length) showAlert('Photo trop lourde', 'Les photos sont limitées à 15 Mo.');
  return ok.slice(0, limit).map((a) => ({ uri: a.uri }));
}

// Une photo : image réelle, ou couleur de remplacement (données de démo).
export function PicView({ pic, size }: { pic: Pic; size: number }) {
  const box = { width: size, height: size, borderRadius: radius.sm, overflow: 'hidden' as const };
  if (pic.uri) return <Image source={{ uri: pic.uri }} style={box} contentFit="cover" />;
  return (
    <View style={[box, { backgroundColor: pic.tone ?? colors.line, alignItems: 'center', justifyContent: 'center' }]}>
      <Ionicons name="image-outline" size={size / 3} color="rgba(255,255,255,0.85)" />
    </View>
  );
}

// Rangée de photos. Lecture seule : elle défile horizontalement.
// En mode édition (onChange) : les photos passent à la ligne pour ne jamais sortir du cadre,
// avec une croix pour retirer chaque photo et une case « ajouter ».
export function PhotoStrip({ photos, size = 96, max, onChange }: { photos: Pic[]; size?: number; max?: number; onChange?: (p: Pic[]) => void }) {
  const canAdd = !!onChange && !!max && photos.length < max;
  const items = (
    <>
      {photos.map((p, i) => (
        <View key={`${p.uri ?? p.tone}-${i}`}>
          <PicView pic={p} size={size} />
          {onChange && (
            <Pressable
              onPress={() => onChange(photos.filter((_, j) => j !== i))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Retirer la photo ${i + 1}`}
              style={{ position: 'absolute', top: 4, right: 4, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12 }}
            >
              <Ionicons name="close-circle" size={22} color={colors.dark} />
            </Pressable>
          )}
        </View>
      ))}
      {canAdd && (
        <Pressable
          onPress={async () => onChange!([...photos, ...(await pickPhotos(max! - photos.length))])}
          accessibilityRole="button"
          accessibilityLabel="Ajouter des photos"
          style={{ width: size, height: size, borderRadius: radius.sm, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.red, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="add" size={28} color={colors.red} />
        </Pressable>
      )}
    </>
  );
  return onChange ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{items}</ScrollView>
  );
}

// Une seule photo, recadrée au format voulu (ex. [1, 1] pour la photo de profil, [3, 1] pour la bannière).
export async function pickOnePhoto(aspect: [number, number]): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    showAlert('Accès aux photos refusé', 'Autorise ANIMED à accéder à tes photos dans les réglages du téléphone.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() },
    ]);
    return null;
  }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.8 });
  if (res.canceled || !res.assets?.length) return null;
  if (!withinSize(res.assets[0].fileSize, MAX_IMAGE_BYTES)) { showAlert('Photo trop lourde', 'Les photos sont limitées à 15 Mo.'); return null; }
  return res.assets[0].uri;
}
