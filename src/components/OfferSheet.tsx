import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Text, View } from 'react-native';
import { TextInput } from './TextInput';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Article } from '../data/mock';
import { Badge, Button } from './ui';
import { buyerFees, eur, isOfferValid, offerRange, round2 } from '../lib/pricing';
import { colors } from '../theme';

// Feuille de saisie d'une offre (ou d'une contre-offre), ouverte depuis la conversation.
export function OfferSheet({
  visible, onClose, article, mode = 'offer', above = 0, onSubmit,
}: {
  visible: boolean; onClose: () => void; article: Article;
  mode?: 'offer' | 'counter'; above?: number; // above : offre reçue, à dépasser pour une contre-offre
  onSubmit: (amount: number) => string | null;
}) {
  const { min, max } = offerRange(article.price);
  const start = mode === 'counter' ? round2((above + article.price) / 2) : round2(article.price * 0.8);
  const [value, setValue] = useState(start.toFixed(2));
  const [err, setErr] = useState<string | null>(null);
  // À chaque ouverture : montant de départ et erreur effacée (à l'affichage de la feuille, pas dans un effet).
  const reset = () => { setValue(start.toFixed(2)); setErr(null); };

  const n = parseFloat(value.replace(',', '.'));
  const valid = !isNaN(n) && isOfferValid(n, article.price) && (mode === 'offer' || n > above);
  const total = valid ? buyerFees(n, article.category).total : null;
  const shortcuts = mode === 'offer' ? [10, 20, 40] : [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={reset}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 28 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontSize: 18, fontWeight: '800' }}>{mode === 'offer' ? 'Faire une offre' : 'Faire une contre-offre'}</Text>
            <Pressable onPress={onClose}><Ionicons name="close" size={24} color={colors.dark} /></Pressable>
          </View>
          <Text style={{ color: colors.grey, marginTop: 4 }}>{article.title} · prix actuel {eur(article.price)}</Text>

          {shortcuts.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {shortcuts.map((p) => (
                <Pressable key={p} onPress={() => setValue((article.price * (1 - p / 100)).toFixed(2))}>
                  <Badge label={`−${p} %`} tone="dark" />
                </Pressable>
              ))}
            </View>
          )}

          <TextInput
            value={value}
            onChangeText={(t) => { setValue(t); setErr(null); }}
            keyboardType="decimal-pad"
            style={{ backgroundColor: colors.white, borderRadius: 14, padding: 14, fontSize: 28, fontWeight: '800', marginTop: 14, borderWidth: 1, borderColor: valid ? colors.line : colors.red }}
          />
          <Text style={{ color: valid ? colors.grey : colors.red, marginTop: 6 }}>
            {mode === 'counter' ? `Plus de ${eur(above)} et jusqu’à ${eur(max)}` : `Entre ${eur(min)} et ${eur(max)}`}
          </Text>
          {total !== null && mode === 'offer' && (
            <Text style={{ color: colors.grey, marginTop: 4 }}>Total pour toi avec les frais : {eur(total)}</Text>
          )}
          {err && <Text style={{ color: colors.red, marginTop: 6 }}>{err}</Text>}

          <Button
            label="Envoyer"
            disabled={!valid}
            style={{ marginTop: 16 }}
            onPress={() => {
              if (!valid) return;
              const e = onSubmit(round2(n));
              if (e) setErr(e); else onClose();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
