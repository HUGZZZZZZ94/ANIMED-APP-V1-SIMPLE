// Éléments communs aux conversations (article et commission) :
// la bulle de texte (avec l'heure) et la zone de saisie en bas de l'écran.
import { Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from './Pressable';
import { AttachButton } from './ChatMedia';
import { colors } from '../theme';

export function TextBubble({ text, time, mine }: { text: string; time?: string; mine: boolean }) {
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', backgroundColor: mine ? colors.red : colors.white, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderBottomRightRadius: mine ? 4 : 16, borderBottomLeftRadius: mine ? 16 : 4, maxWidth: '80%' }}>
      <Text style={{ color: mine ? colors.cream : colors.dark, lineHeight: 20 }}>{text}</Text>
      {time ? <Text style={{ color: mine ? colors.cream : colors.grey, opacity: 0.8, fontSize: 11, alignSelf: 'flex-end', marginTop: 2 }}>{time}</Text> : null}
    </View>
  );
}

// Zone de saisie : photo / vidéo, texte sur plusieurs lignes, bouton Envoyer (grisé tant que le message est vide).
export function ChatComposer({ value, onChange, onSend, picking, onPick }: {
  value: string; onChange: (t: string) => void; onSend: () => void; picking: boolean; onPick: (source: 'camera' | 'library') => void;
}) {
  const insets = useSafeAreaInsets();
  const canSend = value.trim().length > 0;
  return (
    <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 8), alignItems: 'flex-end', borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.cream }}>
      <View style={{ paddingBottom: 6 }}>
        <AttachButton disabled={picking} onPick={onPick} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Écris un message"
        placeholderTextColor={colors.grey}
        accessibilityLabel="Message"
        multiline
        style={{ flex: 1, maxHeight: 120, backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, borderWidth: 1, borderColor: colors.line, color: colors.dark }}
      />
      <Pressable
        onPress={onSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Envoyer"
        accessibilityState={{ disabled: !canSend }}
        hitSlop={6}
        style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: canSend ? colors.red : colors.line }}
      >
        <Ionicons name="send" size={18} color={canSend ? colors.cream : colors.grey} />
      </Pressable>
    </View>
  );
}
