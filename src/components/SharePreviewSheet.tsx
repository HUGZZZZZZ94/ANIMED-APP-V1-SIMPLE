// Aperçu avant partage d'un profil : la carte telle qu'elle sera vue, le texte et le lien,
// puis « Partager » ouvre la feuille de partage du téléphone (ou du navigateur).
import { Modal, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Member } from '../data/mock';
import { profileShareContent, shareProfile } from '../lib/share';
import { Button, MiniAvatar, Photo } from './ui';
import { colors, radius, fonts } from '../theme';

export function SharePreviewSheet({ m, mine = false, visible, onClose }: { m: Member; mine?: boolean; visible: boolean; onClose: () => void }) {
  if (!visible) return null;
  const { url, text, who, listings } = profileShareContent(m, mine);
  const share = async () => { await shareProfile(m, mine); onClose(); };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} accessibilityLabel="Fermer l’aperçu" />
      <ScrollView
        style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '88%' }}
        contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 14 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: 22, fontFamily: fonts.display }}>Aperçu du partage</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer">
            <Ionicons name="close" size={26} color={colors.dark} />
          </Pressable>
        </View>
        <Text style={{ color: colors.grey, marginTop: -8 }}>Voici ce que verront les personnes à qui tu envoies {mine ? 'ton' : 'ce'} profil.</Text>

        {/* Carte de profil partagée */}
        <View style={{ backgroundColor: colors.white, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
          <View style={{ height: 90, backgroundColor: colors.red, overflow: 'hidden' }}>
            {m.banner ? <Image source={{ uri: m.banner }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} /> : (
              <>
                <View style={{ position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: '#E0712F' }} />
                <View style={{ position: 'absolute', left: -20, bottom: -50, width: 110, height: 110, borderRadius: 55, backgroundColor: '#B03123' }} />
              </>
            )}
            <View style={{ position: 'absolute', left: 12, top: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.cream }}>
              <Text style={{ fontWeight: '800', fontSize: 11, color: colors.red }}>ANIMED</Text>
            </View>
          </View>
          <View style={{ alignItems: 'center', marginTop: -34, paddingHorizontal: 14, paddingBottom: 14, gap: 4 }}>
            <View style={{ borderWidth: 3, borderColor: colors.white, borderRadius: 40 }}>
              <MiniAvatar m={m} size={68} />
            </View>
            <Text style={{ fontWeight: '800', fontSize: 18 }}>{m.name}</Text>
            <Text style={{ color: colors.grey, fontSize: 14 }}>{who !== m.name ? `${who} · ` : ''}{m.status}</Text>
            <Text style={{ fontSize: 14 }}>
              {m.reviews ? `★ ${m.rating} (${m.reviews} avis) · ` : ''}{listings.length} article{listings.length > 1 ? 's' : ''} en vente
            </Text>
            {listings.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, alignSelf: 'stretch' }}>
                {listings.slice(0, 3).map((a) => (
                  <View key={a.id} style={{ flex: 1, maxWidth: '33%' }}><Photo tone={a.tone} image={a.image} /></View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Message et lien envoyés */}
        <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, gap: 6 }}>
          <Text style={{ color: colors.grey, fontSize: 12, fontWeight: '700' }}>MESSAGE</Text>
          <Text style={{ lineHeight: 20 }}>{text}</Text>
          <Text style={{ color: colors.red, fontSize: 12 }} numberOfLines={1}>{url}</Text>
        </View>

        <Button label="Partager" onPress={share} />
        <Button label="Annuler" kind="outline" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}
