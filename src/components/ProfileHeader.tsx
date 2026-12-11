import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Member } from '../data/mock';
import { colors, fonts } from '../theme';

const BANNER_HEIGHT = 150;
const AVATAR = 104;

// En-tête de profil : bannière en fond, photo de profil ronde qui chevauche la bannière.
// Utilisé pour mon profil (onglet Profil) et pour le profil des autres membres.
export function ProfileHeader({ member }: { member: Member }) {
  return (
    <View>
      <View style={{ height: BANNER_HEIGHT, backgroundColor: colors.red, overflow: 'hidden' }}>
        {member.banner ? (
          <Image source={{ uri: member.banner }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
        ) : (
          // Bannière par défaut : rouge ANIMED uni, en attendant que le membre ajoute la sienne.
          null
        )}
      </View>
      <View style={{ alignItems: 'center', marginTop: -AVATAR / 2, marginBottom: 6 }}>
        <View style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 4, borderColor: colors.cream, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {member.photo ? (
            <Image source={{ uri: member.photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} accessibilityLabel={`Photo de profil de ${member.name}`} />
          ) : (
            <Text style={{ color: colors.cream, fontSize: 40, fontFamily: fonts.display }}>{member.name[0]}</Text>
          )}
        </View>
      </View>
    </View>
  );
}
