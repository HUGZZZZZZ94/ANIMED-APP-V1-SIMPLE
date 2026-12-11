import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Switch } from '../src/components/Switch';
import { Pressable } from '../src/components/Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { BlogPostCard } from '../src/components/BlogPostCard';
import { PhotoStrip } from '../src/components/PhotoPicker';
import { useAuth } from '../src/lib/auth';
import { addPost, MAX_POST_PHOTOS, postsOf, removePost, useBlog } from '../src/lib/blog';
import { Pic } from '../src/lib/commissions';
import { colors, radius, fonts } from '../src/theme';

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;

// Profil › Mon blog : publier ses réalisations (commandées sur ANIMED ou non).
// Les articles s'affichent sur la page personnelle, onglet Blog.
function MyBlogScreen() {
  const user = useAuth()!;
  const mine = postsOf(useBlog(), user.memberId);
  const [writing, setWriting] = useState(false);
  return (
    <>
      <FlatList
        data={mine}
        keyExtractor={(p) => p.id}
        style={{ backgroundColor: colors.cream }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Text style={{ color: colors.grey }}>Mets en valeur tes réalisations, commandées sur ANIMED ou non : elles servent d’exemples et montrent que tu es actif·ve.</Text>
            <Button label="Nouvel article" onPress={() => setWriting(true)} />
          </View>
        }
        renderItem={({ item }) => <BlogPostCard post={item} onDelete={() => removePost(item.id)} />}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
            <Ionicons name="newspaper-outline" size={32} color={colors.grey} />
            <Text style={{ color: colors.grey, textAlign: 'center' }}>Tu n’as encore rien publié.</Text>
          </View>
        }
      />
      {writing && <PostSheet memberId={user.memberId} onClose={() => setWriting(false)} />}
    </>
  );
}

function PostSheet({ memberId, onClose }: { memberId: string; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<Pic[]>([]);
  const [viaAnimed, setViaAnimed] = useState(false);
  const ok = title.trim().length > 0 && (photos.length > 0 || text.trim().length > 0);
  const publish = () => {
    if (!ok) return;
    addPost({ memberId, title: title.trim(), text: text.trim(), photos, viaAnimed });
    onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Fermer" />
        <ScrollView
          style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '85%' }}
          contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={{ fontSize: 22, fontFamily: fonts.display }}>Nouvel article</Text>
          <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 4 }}>Titre*</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="Ex : Armure de Link terminée" placeholderTextColor={colors.grey} style={input} />
          <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 6 }}>Photos ({photos.length}/{MAX_POST_PHOTOS})</Text>
          <PhotoStrip photos={photos} max={MAX_POST_PHOTOS} onChange={setPhotos} />
          <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 4 }}>Texte</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Raconte ta réalisation : matériaux, temps passé, difficultés…"
            placeholderTextColor={colors.grey}
            multiline
            textAlignVertical="top"
            style={[input, { minHeight: 100 }]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
            <Switch value={viaAnimed} onValueChange={setViaAnimed} trackColor={{ true: colors.red }} accessibilityLabel="Commande réalisée via ANIMED" />
            <Text style={{ flex: 1, fontWeight: '700' }}>Commande réalisée via ANIMED</Text>
          </View>
          <Button label={ok ? 'Publier' : 'Ajoute un titre et une photo ou un texte'} kind={ok ? 'primary' : 'outline'} onPress={publish} style={{ marginTop: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function MyBlog() {
  return (
    <AuthGate icon="newspaper-outline" title="Mon blog" text="Connecte-toi pour publier tes réalisations.">
      <MyBlogScreen />
    </AuthGate>
  );
}
