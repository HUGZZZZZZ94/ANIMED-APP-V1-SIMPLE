import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Text, View } from 'react-native';
import { TextInput } from './TextInput';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './ui';
import { DISPUTE_REASONS } from '../lib/orders';
import { colors, radius, fonts } from '../theme';

// Feuilles du bas pour une commande livrée : évaluer le vendeur (« Tout est OK ») ou déclarer un litige.

function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: 36, gap: 12 }}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ReviewSheet({ visible, sellerName, onClose, onSubmit }: {
  visible: boolean; sellerName: string; onClose: () => void; onSubmit: (rating: number, text: string) => void;
}) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const close = () => { setRating(0); setText(''); onClose(); };
  return (
    <Sheet visible={visible} onClose={close}>
      <Text style={{ fontSize: 22, fontFamily: fonts.display }}>Tout est OK ?</Text>
      <Text style={{ color: colors.grey }}>Confirme la bonne réception et évalue {sellerName}. La commande sera finalisée et le paiement versé au vendeur.</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 4 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} onPress={() => setRating(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i} étoile${i > 1 ? 's' : ''}`} accessibilityState={{ selected: rating === i }}>
            <Ionicons name={rating >= i ? 'star' : 'star-outline'} size={36} color={colors.red} />
          </Pressable>
        ))}
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Ton avis (facultatif)"
        placeholderTextColor={colors.grey}
        multiline
        textAlignVertical="top"
        style={{ backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, minHeight: 80, color: colors.dark }}
      />
      <Button
        label={rating ? 'Envoyer mon évaluation' : 'Choisis une note'}
        kind={rating ? 'primary' : 'outline'}
        onPress={() => { if (!rating) return; onSubmit(rating, text); close(); }}
      />
    </Sheet>
  );
}

export function DisputeSheet({ visible, onClose, onSubmit }: { visible: boolean; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const close = () => { setReason(''); onClose(); };
  return (
    <Sheet visible={visible} onClose={close}>
      <Text style={{ fontSize: 22, fontFamily: fonts.display }}>Déclarer un litige</Text>
      <Text style={{ color: colors.grey }}>Le paiement reste bloqué le temps que l’équipe ANIMED examine ta demande.</Text>
      {DISPUTE_REASONS.map((r) => {
        const on = reason === r;
        return (
          <Pressable key={r} onPress={() => setReason(r)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
            <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.red : colors.grey} />
            <Text style={{ flex: 1, fontWeight: on ? '800' : '400' }}>{r}</Text>
          </Pressable>
        );
      })}
      <Button label="Déclarer le litige" kind={reason ? 'primary' : 'outline'} onPress={() => { if (!reason) return; onSubmit(reason); close(); }} />
    </Sheet>
  );
}
