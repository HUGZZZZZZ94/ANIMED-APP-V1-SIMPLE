import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { memberById } from '../src/data/mock';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { ProfileHeader } from '../src/components/ProfileHeader';
import { pickOnePhoto } from '../src/components/PhotoPicker';
import { useAuth } from '../src/lib/auth';
import { BIO_MAX, updateMyProfile } from '../src/lib/profile';
import { useConfirmLeave } from '../src/lib/confirmLeave';
import { colors, radius } from '../src/theme';

// Modifier mon profil : photo de profil, bannière et « À propos de moi ».
// Aperçu en direct ; rien n'est appliqué tant qu'on n'a pas touché « Enregistrer ».
function EditProfileScreen() {
  const user = useAuth()!;
  const me = memberById(user.memberId);
  const [photo, setPhoto] = useState<string | undefined>(me.photo);
  const [banner, setBanner] = useState<string | undefined>(me.banner);
  const [bio, setBio] = useState(me.bio);
  const allowLeave = useConfirmLeave(photo !== me.photo || banner !== me.banner || bio !== me.bio); // modifications non enregistrées

  const save = () => {
    updateMyProfile(me.id, { photo: photo ?? null, banner: banner ?? null, bio });
    allowLeave();
    router.back();
  };

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {/* Aperçu */}
      <ProfileHeader member={{ ...me, photo, banner }} />
      <Text style={{ textAlign: 'center', fontWeight: '800', fontSize: 18, marginTop: 8 }}>@{user.username}</Text>

      <View style={{ padding: 16, gap: 12 }}>
        <Section
          icon="person-circle-outline"
          title="Modifier la photo de profil"
          hint="Photo carrée, affichée en rond."
          onPick={async () => { const uri = await pickOnePhoto([1, 1]); if (uri) setPhoto(uri); }}
          onRemove={photo ? () => setPhoto(undefined) : undefined}
        />
        <Section
          icon="image-outline"
          title="Modifier la bannière"
          hint="Image large, affichée en haut de ton profil."
          onPick={async () => { const uri = await pickOnePhoto([3, 1]); if (uri) setBanner(uri); }}
          onRemove={banner ? () => setBanner(undefined) : undefined}
        />

        <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Ionicons name="chatbox-ellipses-outline" size={22} color={colors.red} />
            <Text style={{ flex: 1, fontWeight: '800', fontSize: 16 }}>À propos de moi</Text>
            <Text style={{ color: bio.length > BIO_MAX - 20 ? colors.red : colors.grey, fontSize: 12 }}>{bio.length}/{BIO_MAX}</Text>
          </View>
          <TextInput
            value={bio}
            onChangeText={(t) => setBio(t.slice(0, BIO_MAX))}
            placeholder="Ex : cosplayeuse depuis 2018, je couds mes cosplays et je vends ceux de mes anciennes conventions."
            placeholderTextColor={colors.grey}
            multiline
            textAlignVertical="top"
            style={{ backgroundColor: colors.cream, borderRadius: 12, padding: 12, minHeight: 120, color: colors.dark }}
          />
        </View>

        <Section
          icon="key-outline"
          title="Modifier mon mot de passe"
          hint="Ancien mot de passe, puis le nouveau deux fois."
          onPick={() => router.push('/change-password')}
        />

        <Button label="Enregistrer" onPress={save} style={{ marginTop: 8 }} />
        <Button label="Annuler" kind="outline" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

function Section({ icon, title, hint, onPick, onRemove }: {
  icon: keyof typeof Ionicons.glyphMap; title: string; hint: string; onPick: () => void; onRemove?: () => void;
}) {
  return (
    <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 10 }}>
      <Pressable onPress={onPick} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={icon} size={22} color={colors.red} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>{title}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{hint}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.grey} />
      </Pressable>
      {onRemove && (
        <Pressable onPress={onRemove} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.red, fontWeight: '700' }}>Retirer</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function EditProfile() {
  return (
    <AuthGate icon="create-outline" title="Modifier mon profil" text="Connecte-toi pour modifier ton profil.">
      <EditProfileScreen />
    </AuthGate>
  );
}
