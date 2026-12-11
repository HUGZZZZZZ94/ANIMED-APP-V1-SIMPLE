import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { articleById, memberById } from '../src/data/mock';
import { Badge } from '../src/components/ui';
import { offerStatusLabel, statusOf, timeLeft, useStore } from '../src/lib/store';
import { eur } from '../src/lib/pricing';
import { colors } from '../src/theme';
import { AuthGate } from '../src/components/AuthGate';

// Les offres vivent dans les conversations : cet écran en est la vue d'ensemble (Reçues / Envoyées).
function OffersScreen() {
  const { conversations, messages } = useStore();
  const [tab, setTab] = useState<'Reçues' | 'Envoyées'>('Reçues');
  const rows = conversations.flatMap((c) =>
    (messages[c.id] ?? []).filter((m) => m.kind === 'offer' && (tab === 'Reçues' ? m.from === 'them' : m.from === 'me')).map((m) => ({ c, m })),
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', padding: 16, paddingBottom: 4, gap: 8 }}>
        {(['Reçues', 'Envoyées'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: tab === t ? colors.dark : colors.white, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ color: tab === t ? colors.cream : colors.dark, fontWeight: '800' }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        contentContainerStyle={{ padding: 16, gap: 12 }}
        data={rows}
        keyExtractor={(r) => r.m.id}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.grey, marginTop: 30 }}>{tab === 'Reçues' ? 'Aucune offre reçue pour le moment' : 'Aucune offre envoyée pour le moment'}</Text>}
        renderItem={({ item: { c, m } }) => (
          <Pressable onPress={() => router.push(`/chat/${c.id}`)} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14 }}>
            <Badge label={offerStatusLabel[statusOf(m)!].toUpperCase()} tone={statusOf(m) === 'pending' ? 'red' : 'dark'} />
            <Text style={{ fontWeight: '800', marginTop: 6 }}>{articleById(c.articleId).title} · {eur(m.amount!)}</Text>
            <Text style={{ color: colors.grey }}>{tab === 'Reçues' ? 'De' : 'À'} {memberById(c.otherId).name} · {statusOf(m) === 'pending' ? `expire dans ${timeLeft(m)}` : 'voir la conversation'}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Offers() {
  return (
    <AuthGate icon="pricetag-outline" title="Tes offres" text="Connecte-toi pour voir les offres que tu as faites et reçues.">
      <OffersScreen />
    </AuthGate>
  );
}
