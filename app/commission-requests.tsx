// Profil › Demandes de commission : les demandes reçues (à accepter ou refuser) et celles que j'ai envoyées.
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { memberById } from '../src/data/mock';
import { Button, MiniAvatar } from '../src/components/ui';
import { PhotoStrip } from '../src/components/PhotoPicker';
import { AuthGate } from '../src/components/AuthGate';
import { useAuth } from '../src/lib/auth';
import {
  CommissionRequest, openRequestConversation, receivedBy, requestStatusLabel, respondCommissionRequest, sentBy, useCommissionRequests,
} from '../src/lib/commissionRequests';
import { showAlert } from '../src/lib/dialog';
import { colors, radius } from '../src/theme';

type Tab = 'received' | 'sent';

const ago = (t: number) => {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return `il y a ${d} jour${d > 1 ? 's' : ''}`;
};
const STATUS_COLOR = { new: colors.red, accepted: colors.green, declined: colors.grey } as const;

function RequestsScreen() {
  const user = useAuth()!;
  const all = useCommissionRequests();
  const { tab: initial } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(initial === 'sent' ? 'sent' : 'received');
  const received = receivedBy(all, user.memberId);
  const sent = sentBy(all, user.memberId);
  const list = tab === 'received' ? received : sent;
  const newCount = received.filter((r) => r.status === 'new').length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, marginHorizontal: 16 }}>
        {([['received', `Reçues (${received.length})`], ['sent', `Envoyées (${sent.length})`]] as const).map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: tab === key }} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderColor: tab === key ? colors.red : 'transparent' }}>
            <Text style={{ fontWeight: '800', color: tab === key ? colors.red : colors.grey }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40, flexGrow: 1 }}
        ListHeaderComponent={tab === 'received' && newCount > 0 ? <Text style={{ color: colors.grey }}>{newCount} demande{newCount > 1 ? 's' : ''} en attente de ta réponse</Text> : undefined}
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 }}>
            <Ionicons name={tab === 'received' ? 'mail-open-outline' : 'paper-plane-outline'} size={40} color={colors.grey} />
            <Text style={{ fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{tab === 'received' ? 'Aucune demande reçue' : 'Aucune demande envoyée'}</Text>
            <Text style={{ color: colors.grey, textAlign: 'center' }}>
              {tab === 'received' ? 'Ouvre tes commissions pour que les membres puissent t’envoyer leurs projets.' : 'Trouve un créateur et envoie-lui ton projet depuis son profil, onglet Commissions.'}
            </Text>
            <Button
              label={tab === 'received' ? 'Mes commissions' : 'Voir les créateurs'}
              kind="outline"
              onPress={() => (tab === 'received' ? router.push('/my-commissions') : router.navigate('/commissions'))}
              style={{ marginTop: 6, paddingHorizontal: 24 }}
            />
          </View>
        }
        renderItem={({ item }) => <RequestCard r={item} incoming={tab === 'received'} />}
      />
    </View>
  );
}

function RequestCard({ r, incoming }: { r: CommissionRequest; incoming: boolean }) {
  const user = useAuth()!;
  const chat = () => router.push(`/chat/${openRequestConversation(r, user.memberId)}`);
  const other = memberById(incoming ? r.fromId : r.creatorId);
  const decline = () =>
    showAlert('Refuser cette demande ?', `${other.name} sera prévenu·e que tu ne peux pas réaliser ce projet.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Refuser', style: 'destructive', onPress: () => respondCommissionRequest(r.id, 'declined') },
    ]);
  return (
    <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, gap: 10 }}>
      <Pressable onPress={() => router.push(`/member/${other.id}`)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <MiniAvatar m={other} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800' }}>{incoming ? other.name : `À ${other.name}`}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{ago(r.createdAt)}</Text>
        </View>
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: STATUS_COLOR[r.status] }}>
          <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>{requestStatusLabel[r.status].toUpperCase()}</Text>
        </View>
      </Pressable>

      <Text style={{ fontWeight: '800', fontSize: 16 }}>{r.service}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Chip icon="wallet-outline" text={r.budget ? `Budget : ${r.budget} €` : 'Budget à définir'} />
        <Chip icon="calendar-outline" text={r.convention ? `${r.deadline} : ${r.convention}` : r.deadline} />
      </View>
      <Text style={{ lineHeight: 20 }}>{r.description}</Text>
      {r.photos.length > 0 && <PhotoStrip photos={r.photos} size={72} />}

      {/* Discuter directement de la demande avec l'autre membre */}
      <Button label={`Discuter avec ${other.name}`} kind={incoming && r.status === 'new' ? 'outline' : 'dark'} style={{ paddingVertical: 10 }} onPress={chat} />
      {incoming && r.status === 'new' && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Accepter" kind="dark" style={{ flex: 1, paddingVertical: 10 }} onPress={() => respondCommissionRequest(r.id, 'accepted')} />
          <Button label="Refuser" kind="outline" style={{ flex: 1, paddingVertical: 10 }} onPress={decline} />
        </View>
      )}
      {/* Démo : le créateur répond à ma demande (notification + message dans la conversation) */}
      {!incoming && r.status === 'new' && (
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Text onPress={() => respondCommissionRequest(r.id, 'accepted', 'them')} style={{ color: colors.red, fontWeight: '700', fontSize: 12 }} accessibilityRole="button">Démo : {other.name} accepte</Text>
          <Text onPress={() => respondCommissionRequest(r.id, 'declined', 'them')} style={{ color: colors.grey, fontWeight: '700', fontSize: 12 }} accessibilityRole="button">Démo : {other.name} refuse</Text>
        </View>
      )}
      {r.status === 'accepted' && (
        <Text style={{ color: colors.green, fontWeight: '700', fontSize: 14 }}>
          {incoming ? `Demande acceptée : continue avec ${other.name} dans la conversation.` : `${other.name} a accepté : continuez dans la conversation.`}
        </Text>
      )}
      {r.status === 'accepted' && (
        <Text style={{ color: colors.grey, fontSize: 12 }}>La réalisation et le paiement se règlent directement entre vous, en dehors d’ANIMED (non couverts par la Protection acheteurs).</Text>
      )}
    </View>
  );
}

function Chip({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.cream }}>
      <Ionicons name={icon} size={14} color={colors.dark} />
      <Text style={{ fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export default function CommissionRequests() {
  return (
    <AuthGate icon="mail-outline" title="Demandes de commission" text="Connecte-toi pour voir tes demandes de commission.">
      <RequestsScreen />
    </AuthGate>
  );
}
