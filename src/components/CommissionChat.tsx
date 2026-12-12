// Conversation liée à une demande de commission (pas d'article, pas d'offre) :
// rappel de la demande en haut, messages texte / photos, accepter ou refuser pour le créateur.
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { memberById } from '../data/mock';
import { Button, headerRightStyle, MiniAvatar } from './ui';
import { MediaBubble, pickMedia } from './ChatMedia';
import { ChatComposer, TextBubble } from './ChatComposer';
import { Conversation, isBlocked, markRead, Msg, receiptOf, sendMedia, sendText, toggleBlock, useStore } from '../lib/store';
import { requestStatusLabel, respondCommissionRequest, useCommissionRequests } from '../lib/commissionRequests';
import { colors, radius } from '../theme';

const STATUS_COLOR = { new: colors.red, accepted: colors.green, declined: colors.grey } as const;

export function CommissionChat({ conv }: { conv: Conversation }) {
  const { messages } = useStore();
  const request = useCommissionRequests().find((r) => r.id === conv.requestId);
  const other = memberById(conv.otherId);
  const list = messages[conv.id] ?? [];
  const incoming = conv.role === 'seller'; // je suis le créateur
  const receipt = receiptOf(conv.id);
  const blocked = isBlocked(other.id);
  const [t, setT] = useState('');
  const [picking, setPicking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const ref = useRef<FlatList>(null);
  useEffect(() => { markRead(conv.id); }, [conv.id]);
  useEffect(() => { setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 50); }, [list.length]);

  const send = () => { if (t.trim()) { sendText(conv.id, t.trim()); setT(''); } };
  const attach = async (source: 'camera' | 'library') => {
    setPicking(true);
    try { sendMedia(conv.id, await pickMedia(source)); } finally { setPicking(false); }
  };

  const renderMsg = (item: Msg) => {
    if (item.kind === 'system') return <Text style={{ alignSelf: 'center', textAlign: 'center', color: colors.grey, fontSize: 12, marginVertical: 4, maxWidth: '90%' }}>{item.text}</Text>;
    const mine = item.from === 'me';
    if (item.kind === 'media') return <MediaBubble media={item.media ?? []} mine={mine} time={item.time} />;
    return <TextBubble text={item.text ?? ''} time={item.time} mine={mine} />;
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: other.name,
          headerRight: () => (
            <Pressable onPress={() => router.push(`/member/${other.id}`)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Voir le profil de ${other.name}`} style={headerRightStyle}>
              <MiniAvatar m={other} size={30} />
            </Pressable>
          ),
        }}
      />

      {/* Rappel de la demande */}
      {request && (
        <View style={{ padding: 12, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="color-palette" size={20} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.grey, fontSize: 11 }}>{incoming ? 'Demande de commission reçue' : 'Ta demande de commission'}</Text>
              <Text style={{ fontWeight: '800' }} numberOfLines={1}>{request.service}</Text>
            </View>
            <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: STATUS_COLOR[request.status] }}>
              <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>{requestStatusLabel[request.status].toUpperCase()}</Text>
            </View>
          </View>
          <Pressable onPress={() => setExpanded((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded }}>
            <Text style={{ fontSize: 14, lineHeight: 18 }} numberOfLines={expanded ? undefined : 2}>{request.description}</Text>
            <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12, marginTop: 2 }}>{expanded ? 'Réduire' : 'Voir toute la demande'}</Text>
          </Pressable>
          {incoming && request.status === 'new' && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Accepter" kind="dark" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }} onPress={() => respondCommissionRequest(request.id, 'accepted')} />
              <Button label="Refuser" kind="outline" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }} onPress={() => respondCommissionRequest(request.id, 'declined')} />
            </View>
          )}
        </View>
      )}

      <FlatList
        ref={ref}
        data={list}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item }) => (
          <>
            {renderMsg(item)}
            {receipt && receipt.msgId === item.id && (
              <View style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                <Ionicons name={receipt.read ? 'checkmark-done' : 'checkmark'} size={14} color={receipt.read ? colors.red : colors.grey} />
                <Text style={{ fontSize: 12, color: receipt.read ? colors.red : colors.grey }}>{receipt.label}</Text>
              </View>
            )}
          </>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.grey, marginTop: 30 }}>Écris à {other.name} pour parler de ton projet.</Text>}
      />

      {blocked ? (
        <View style={{ padding: 14, alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.grey, textAlign: 'center' }}>Tu as bloqué {other.name}. Vous ne pouvez plus échanger de messages.</Text>
          <Pressable onPress={() => toggleBlock(other.id)} accessibilityRole="button">
            <Text style={{ color: colors.red, fontWeight: '800' }}>Débloquer</Text>
          </Pressable>
        </View>
      ) : (
        <ChatComposer value={t} onChange={setT} onSend={send} picking={picking} onPick={attach} />
      )}
    </KeyboardAvoidingView>
  );
}
