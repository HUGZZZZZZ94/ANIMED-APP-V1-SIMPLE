import { ReactNode, useState } from 'react';
import { NotFound } from '../../src/components/ScreenStates';
import { Modal, ScrollView, Text, View } from 'react-native';
import { TextInput } from '../../src/components/TextInput';
import { Pressable } from '../../src/components/Pressable';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { articleById, memberById } from '../../src/data/mock';
import { Badge, Button, Photo } from '../../src/components/ui';
import { AuthGate } from '../../src/components/AuthGate';
import { eur } from '../../src/lib/pricing';
import {
  ArticleStatus, articleStatusLabel, articleStatusOf, deleteConversation, isBlocked,
  REPORT_REASONS, reportMember, setArticleStatus, toggleBlock, useStore,
} from '../../src/lib/store';
import { colors, radius, fonts } from '../../src/theme';

// Détails d'une conversation (icône « i » en haut à droite de la messagerie) :
// le membre et son profil, le statut de l'article (vendeur), signaler, bloquer, supprimer.
function ChatInfoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { conversations } = useStore();
  const conv = conversations.find((c) => c.id === id);
  const [confirm, setConfirm] = useState<null | 'sold' | 'block' | 'delete'>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);

  if (!conv) return <NotFound title="Conversation introuvable" message="Cette conversation n’existe pas ou a été supprimée." />;

  const m = memberById(conv.otherId);
  const a = articleById(conv.articleId);
  const status = articleStatusOf(a.id);
  const blocked = isBlocked(m.id);
  const isSeller = conv.role === 'seller';

  const doConfirm = () => {
    if (confirm === 'sold') setArticleStatus(conv.id, 'sold');
    if (confirm === 'block') toggleBlock(m.id);
    if (confirm === 'delete') {
      setConfirm(null);
      deleteConversation(conv.id);
      router.dismiss(2); // ferme « Détails » et la conversation supprimée
      return;
    }
    setConfirm(null);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
      <Stack.Screen options={{ title: 'Détails' }} />

      {/* Le membre */}
      <Pressable
        onPress={() => router.push(`/member/${m.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Voir le profil de ${m.name}`}
        style={({ pressed }) => ({ alignItems: 'center', padding: 20, borderRadius: radius.md, backgroundColor: pressed ? colors.line : colors.white, borderWidth: 1, borderColor: colors.line, gap: 6 })}
      >
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.cream, fontSize: 28, fontFamily: fonts.display }}>{m.name[0]}</Text>
        </View>
        <Text style={{ fontWeight: '800', fontSize: 18 }}>{m.name}</Text>
        <Text style={{ color: colors.grey }}>{m.reviews ? `★ ${m.rating} (${m.reviews} avis)` : 'Pas encore d’évaluations'}</Text>
        {blocked && <Badge label="BLOQUÉ" tone="dark" />}
        <Text style={{ color: colors.red, fontWeight: '800', marginTop: 4 }}>Voir le profil ›</Text>
      </Pressable>

      {/* L'article */}
      <Section title="Article">
        <Pressable onPress={() => router.push(`/article/${a.id}`)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 54 }}><Photo tone={a.tone} image={a.image} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800' }} numberOfLines={1}>{a.title}</Text>
            <Text style={{ color: colors.grey }}>{eur(a.price)}</Text>
          </View>
          <Badge label={articleStatusLabel[status].toUpperCase()} tone={status === 'available' ? 'cream' : status === 'sold' ? 'dark' : 'red'} />
        </Pressable>
        {isSeller ? (
          <View style={{ gap: 8, marginTop: 12 }}>
            {status !== 'sold' && (
              <Action icon="checkmark-circle-outline" label="Marquer l’article comme vendu" onPress={() => setConfirm('sold')} />
            )}
            {status === 'available' && (
              <Action icon="bookmark-outline" label={`Réserver l’article pour ${m.name}`} onPress={() => setArticleStatus(conv.id, 'reserved')} />
            )}
            {status !== 'available' && (
              <Action icon="refresh-outline" label="Remettre l’article en vente" onPress={() => setArticleStatus(conv.id, 'available' as ArticleStatus)} />
            )}
          </View>
        ) : (
          <Text style={{ color: colors.grey, fontSize: 12, marginTop: 10 }}>Seul le vendeur peut marquer l’article comme réservé ou vendu.</Text>
        )}
      </Section>

      {/* Le membre : signaler, bloquer */}
      <Section title="Sécurité">
        <Action icon="flag-outline" label={reported ? 'Signalement envoyé ✓' : `Signaler ${m.name}`} onPress={() => setReporting(true)} disabled={reported} />
        <Action
          icon={blocked ? 'lock-open-outline' : 'ban-outline'}
          label={blocked ? `Débloquer ${m.name}` : `Bloquer ${m.name}`}
          danger={!blocked}
          onPress={() => (blocked ? toggleBlock(m.id) : setConfirm('block'))}
        />
      </Section>

      <Section title="Conversation">
        <Action icon="trash-outline" label="Supprimer la conversation" danger onPress={() => setConfirm('delete')} />
      </Section>

      <ConfirmSheet
        visible={!!confirm}
        onCancel={() => setConfirm(null)}
        onConfirm={doConfirm}
        {...(confirm === 'sold'
          ? { title: 'Marquer comme vendu ?', text: 'L’annonce ne sera plus proposée à la vente.', cta: 'Marquer comme vendu', danger: false }
          : confirm === 'block'
            ? { title: `Bloquer ${m.name} ?`, text: `${m.name} ne pourra plus t’envoyer de messages ni d’offres. Tu pourras le débloquer à tout moment.`, cta: 'Bloquer', danger: true }
            : { title: 'Supprimer la conversation ?', text: 'Les messages seront supprimés de ta messagerie. Cette action est définitive.', cta: 'Supprimer', danger: true })}
      />

      <ReportSheet
        visible={reporting}
        name={m.name}
        onCancel={() => setReporting(false)}
        onSend={(reason, comment) => {
          reportMember(m.id, reason, comment);
          setReporting(false);
          setReported(true);
        }}
      />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 4 }}>
      <Text style={{ fontWeight: '700', color: colors.grey, fontSize: 12, marginBottom: 6 }}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

function Action({ icon, label, onPress, danger, disabled }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  const color = disabled ? colors.grey : danger ? colors.red : colors.dark;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderRadius: radius.sm, backgroundColor: pressed ? colors.cream : 'transparent' })}
    >
      <Ionicons name={icon} size={22} color={color} />
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color }}>{label}</Text>
    </Pressable>
  );
}

// Feuille de confirmation (les alertes système n'affichent pas plusieurs boutons sur le web).
function ConfirmSheet({ visible, title, text, cta, danger, onCancel, onConfirm }: { visible: boolean; title: string; text: string; cta: string; danger: boolean; onCancel: () => void; onConfirm: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onCancel} accessibilityLabel="Annuler" />
      <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: insets.bottom + 20, gap: 10 }}>
        <Text style={{ fontSize: 18, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', marginBottom: 8 }}>{text}</Text>
        <Button label={cta} onPress={onConfirm} style={danger ? undefined : { backgroundColor: colors.dark, borderColor: colors.dark }} />
        <Button label="Annuler" kind="outline" onPress={onCancel} />
      </View>
    </Modal>
  );
}

// Signaler un membre : raison choisie dans une liste déroulante + précisions facultatives.
function ReportSheet({ visible, name, onCancel, onSend }: { visible: boolean; name: string; onCancel: () => void; onSend: (reason: string, comment: string) => void }) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState('');
  const reset = () => { setReason(null); setOpen(false); setComment(''); };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} onShow={reset}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onCancel} accessibilityLabel="Annuler" />
      <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '90%' }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>Signaler {name}</Text>
          <Text style={{ color: colors.grey }}>Ton signalement est anonyme. L’équipe ANIMED l’examinera.</Text>

          <Text style={{ fontWeight: '800', marginTop: 6 }}>Raison du signalement</Text>
          <Pressable
            onPress={() => setOpen(!open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: reason ? colors.red : colors.line }}
          >
            <Text style={{ flex: 1, color: reason ? colors.dark : colors.grey, fontWeight: reason ? '700' : '400' }}>{reason ?? 'Choisis une raison'}</Text>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dark} />
          </Pressable>
          {open && (
            <View style={{ borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line }}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => { setReason(r); setOpen(false); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: reason === r }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.cream : 'transparent' })}
                >
                  <Text style={{ flex: 1, color: reason === r ? colors.red : colors.dark, fontWeight: reason === r ? '800' : '400' }}>{r}</Text>
                  {reason === r ? <Ionicons name="checkmark" size={18} color={colors.red} /> : null}
                </Pressable>
              ))}
            </View>
          )}

          <Text style={{ fontWeight: '800', marginTop: 6 }}>Précisions {reason === 'Autre' ? '' : '(facultatif)'}</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Décris ce qui s’est passé"
            multiline
            style={{ minHeight: 90, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, padding: 12, textAlignVertical: 'top' }}
          />

          {(() => {
            const ok = !!reason && (reason !== 'Autre' || comment.trim().length > 0);
            return <Button label="Envoyer le signalement" disabled={!ok} style={{ marginTop: 8 }} onPress={() => ok && onSend(reason!, comment)} />;
          })()}
          <Button label="Annuler" kind="outline" onPress={onCancel} />
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function ChatInfo() {
  return (
    <AuthGate icon="chatbubble-outline" title="Messagerie" text="Connecte-toi pour accéder à tes conversations.">
      <ChatInfoScreen />
    </AuthGate>
  );
}
