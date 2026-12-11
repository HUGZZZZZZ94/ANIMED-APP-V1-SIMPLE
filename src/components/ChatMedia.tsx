import { useState } from 'react';
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, withinSize } from '../lib/security';
import { Linking, Modal, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { showAlert } from '../lib/dialog';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Media } from '../lib/store';
import { colors, radius } from '../theme';

// Limites d'envoi dans la messagerie.
export const MAX_MEDIA_PER_MESSAGE = 10;
export const MAX_VIDEO_SECONDS = 60;

const fmtDuration = (ms?: number) => {
  if (!ms) return '';
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const askSettings = (what: string) =>
  showAlert('Autorisation nécessaire', `Autorise l’accès ${what} dans les réglages du téléphone pour envoyer des photos ou des vidéos.`, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() },
  ]);

// Ouvre l'appareil photo ou la galerie et renvoie les photos / vidéos choisies ([] si annulé).
export async function pickMedia(source: 'camera' | 'library'): Promise<Media[]> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images', 'videos'],
    quality: 0.8,
    videoMaxDuration: MAX_VIDEO_SECONDS,
  };
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { askSettings('à l’appareil photo'); return []; }
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { askSettings('à tes photos'); return []; }
    result = await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true, selectionLimit: MAX_MEDIA_PER_MESSAGE });
  }
  if (result.canceled || !result.assets) return [];

  const tooLong = result.assets.filter((x) => x.type === 'video' && (x.duration ?? 0) > MAX_VIDEO_SECONDS * 1000);
  if (tooLong.length) showAlert('Vidéo trop longue', `Les vidéos sont limitées à ${MAX_VIDEO_SECONDS} secondes. ${tooLong.length > 1 ? 'Elles n’ont' : 'Elle n’a'} pas été envoyée${tooLong.length > 1 ? 's' : ''}.`);

  const tooBig = result.assets.filter((x) => !withinSize(x.fileSize, x.type === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES));
  if (tooBig.length) showAlert('Fichier trop lourd', 'Les photos sont limitées à 15 Mo et les vidéos à 100 Mo.');

  return result.assets
    .filter((x) => !tooLong.includes(x) && !tooBig.includes(x))
    .slice(0, MAX_MEDIA_PER_MESSAGE)
    .map((x) => ({
      uri: x.uri,
      type: x.type === 'video' ? 'video' : 'image',
      width: x.width,
      height: x.height,
      duration: x.duration ?? undefined,
    }));
}

// Bulle de message contenant une ou plusieurs photos / vidéos (grille de 2 colonnes au-delà d'une).
export function MediaBubble({ media, mine, time }: { media: Media[]; mine: boolean; time: string }) {
  const [open, setOpen] = useState<Media | null>(null);
  const single = media.length === 1;
  const size = single ? 220 : 108;
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, width: single ? size : size * 2 + 4, justifyContent: mine ? 'flex-end' : 'flex-start' }}>
        {media.map((m, i) => (
          <Pressable
            key={`${m.uri}-${i}`}
            onPress={() => setOpen(m)}
            accessibilityRole="button"
            accessibilityLabel={m.type === 'video' ? `Lire la vidéo ${fmtDuration(m.duration)}` : 'Agrandir la photo'}
            style={{ width: size, height: single && m.width && m.height ? Math.min(300, (size * m.height) / m.width) : size, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.dark }}
          >
            {m.type === 'image' ? (
              <Image source={{ uri: m.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
            ) : (
              // Pas de vignette générée pour les vidéos : fond sombre + bouton lecture.
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="play" size={22} color={colors.dark} style={{ marginLeft: 3 }} />
                </View>
                {m.duration ? (
                  <Text style={{ position: 'absolute', right: 6, bottom: 6, color: colors.white, fontSize: 12, fontWeight: '700' }}>{fmtDuration(m.duration)}</Text>
                ) : null}
              </View>
            )}
          </Pressable>
        ))}
      </View>
      <Text style={{ alignSelf: mine ? 'flex-end' : 'flex-start', color: colors.grey, fontSize: 11, marginTop: 2 }}>{time}</Text>
      {open && <MediaViewer item={open} onClose={() => setOpen(null)} />}
    </View>
  );
}

// Plein écran : photo agrandie ou lecteur vidéo.
function MediaViewer({ item, onClose }: { item: Media; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {item.type === 'image' ? (
          <Image source={{ uri: item.uri }} style={{ flex: 1 }} contentFit="contain" />
        ) : (
          <VideoPlayer uri={item.uri} />
        )}
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Fermer"
          style={{ position: 'absolute', top: insets.top + 12, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="close" size={26} color={colors.white} />
        </Pressable>
      </View>
    </Modal>
  );
}

function VideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => p.play());
  return <VideoView player={player} style={{ flex: 1 }} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} />;
}

// Bouton appareil photo de la messagerie : ouvre un choix « Prendre une photo ou une vidéo » / « Choisir dans la galerie ».
export function AttachButton({ disabled, onPick }: { disabled?: boolean; onPick: (source: 'camera' | 'library') => void }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  // On ferme la feuille avant d'ouvrir l'appareil photo / la galerie (iOS refuse d'empiler deux fenêtres).
  const choose = (source: 'camera' | 'library') => {
    setOpen(false);
    setTimeout(() => onPick(source), 350);
  };
  return (
    <>
      <Pressable onPress={() => setOpen(true)} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel="Envoyer une photo ou une vidéo">
        <Ionicons name="camera-outline" size={26} color={disabled ? colors.line : colors.red} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={() => setOpen(false)} accessibilityLabel="Fermer" />
        <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 16, paddingBottom: insets.bottom + 16 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, textAlign: 'center', marginBottom: 8 }}>Envoyer une photo ou une vidéo</Text>
          <Option icon="camera-outline" label="Prendre une photo ou une vidéo" onPress={() => choose('camera')} />
          <Option icon="images-outline" label="Choisir dans la galerie" onPress={() => choose('library')} />
          <Pressable onPress={() => setOpen(false)} accessibilityRole="button" style={{ marginTop: 8, paddingVertical: 14, alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ fontWeight: '800' }}>Annuler</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

function Option({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, paddingHorizontal: 8, borderRadius: radius.sm, backgroundColor: pressed ? colors.cream : 'transparent' })}
    >
      <Ionicons name={icon} size={24} color={colors.red} />
      <Text style={{ fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
