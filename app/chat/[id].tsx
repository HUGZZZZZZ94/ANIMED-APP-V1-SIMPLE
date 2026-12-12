import { useEffect, useRef, useState } from 'react';
import { NotFound } from '../../src/components/ScreenStates';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Pressable } from '../../src/components/Pressable';
import { Ionicons } from '@expo/vector-icons';
import { useAvailability } from '../../src/lib/availability';
import { useOrders } from '../../src/lib/orders';
import { TrackingPanel } from '../../src/components/TrackingPanel';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { articleById, memberById } from '../../src/data/mock';
import { Badge, Button, headerRightStyle, Photo } from '../../src/components/ui';
import { OfferSheet } from '../../src/components/OfferSheet';
import { MediaBubble, pickMedia } from '../../src/components/ChatMedia';
import { ChatComposer, TextBubble } from '../../src/components/ChatComposer';
import {
  acceptedOffer, cancelOffer, counterOffer, markRead, Msg, offerStatusLabel, pendingOffer,
  articleStatusLabel, isBlocked, receiptOf, respondOffer, sendMedia, sendOffer, sendText, statusOf, timeLeft, toggleBlock, useStore,
} from '../../src/lib/store';
import { buyerFees, eur, round2 } from '../../src/lib/pricing';
import { colors, fonts } from '../../src/theme';
import { AuthGate } from '../../src/components/AuthGate';
import { CommissionChat } from '../../src/components/CommissionChat';

// Conversation d'article (offres, achat) ou de demande de commission.
function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { conversations } = useStore();
  const conv = conversations.find((c) => c.id === id);
  // Conversation inconnue ou supprimée : jamais d'affichage d'une autre conversation à la place.
  if (!conv) return <NotFound title="Conversation introuvable" message="Cette conversation n’existe pas ou a été supprimée." />;
  return conv.requestId ? <CommissionChat conv={conv} /> : <ArticleChat />;
}

function ArticleChat() {
  const { id, offer } = useLocalSearchParams<{ id: string; offer?: string }>();
  const { conversations, messages } = useStore();
  const conv = conversations.find((c) => c.id === id)!; // vérifiée par ChatScreen
  const a = articleById(conv.articleId);
  const other = memberById(conv.otherId);
  const list = messages[conv.id] ?? [];
  const isBuyer = conv.role === 'buyer';

  const [t, setT] = useState('');
  const [sheet, setSheet] = useState<null | { mode: 'offer' | 'counter'; msg?: Msg; by: 'me' | 'them' }>(
    offer === '1' && isBuyer ? { mode: 'offer', by: 'me' } : null,
  );
  const ref = useRef<FlatList>(null);
  useEffect(() => { markRead(conv.id); }, [conv.id]);
  useEffect(() => { setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 50); }, [list.length]);

  const pending = pendingOffer(conv.id);
  const accepted = acceptedOffer(conv.id);
  const myPending = pending && pending.from === 'me' ? pending : undefined;
  const receipt = receiptOf(conv.id);
  const blocked = isBlocked(other.id);
  const articleStatus = useAvailability(a.id).status; // vendu dès qu'une commande existe
  // Commande liée à cette conversation (mon achat chez ce vendeur, ou ma vente à cet acheteur) : suivi du colis.
  const { orders } = useOrders();
  const order = orders.find((o) => o.articleId === a.id && o.otherId === other.id && o.status !== 'Annulée' && o.kind === (isBuyer ? 'placed' : 'received'));

  const send = () => { if (t.trim()) { sendText(conv.id, t.trim()); setT(''); } };
  const [picking, setPicking] = useState(false);
  const attach = async (source: 'camera' | 'library') => {
    setPicking(true);
    try {
      sendMedia(conv.id, await pickMedia(source));
    } finally {
      setPicking(false);
    }
  };

  const renderMsg = ({ item }: { item: Msg }) => {
    if (item.kind === 'system') {
      return <Text style={{ alignSelf: 'center', color: colors.grey, fontSize: 12, marginVertical: 4 }}>{item.text}</Text>;
    }
    const mine = item.from === 'me';
    if (item.kind === 'offer') {
      const status = statusOf(item)!;
      const canAnswer = !mine && status === 'pending';
      return (
        <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', width: '78%', backgroundColor: colors.white, borderRadius: 16, padding: 14, borderWidth: 2, borderColor: status === 'accepted' ? colors.green : colors.line }}>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{mine ? 'Ton offre' : `Offre de ${other.name}`}</Text>
          <Text style={{ fontSize: 28, fontFamily: fonts.display, marginVertical: 2 }}>{eur(item.amount!)}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>sur {eur(a.price)}</Text>
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Badge label={offerStatusLabel[status].toUpperCase()} tone={status === 'accepted' ? 'dark' : status === 'pending' ? 'red' : 'cream'} />
            {status === 'pending' && <Text style={{ color: colors.grey, fontSize: 12 }}>expire dans {timeLeft(item)}</Text>}
            {status === 'accepted' && <Text style={{ color: colors.grey, fontSize: 12 }}>à payer sous {timeLeft(item)}</Text>}
          </View>
          {canAnswer && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Button label="Accepter" onPress={() => respondOffer(conv.id, item.id, 'accepted', 'me')} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Refuser" kind="outline" style={{ flex: 1 }} onPress={() => respondOffer(conv.id, item.id, 'declined', 'me')} />
                <Button label="Contre-offre" kind="outline" style={{ flex: 1 }} onPress={() => setSheet({ mode: 'counter', msg: item, by: 'me' })} />
              </View>
            </View>
          )}
          {mine && status === 'pending' && (
            <Pressable onPress={() => cancelOffer(conv.id, item.id)} style={{ marginTop: 10 }}>
              <Text style={{ color: colors.red, fontWeight: '700' }}>Annuler mon offre</Text>
            </Pressable>
          )}
          {isBuyer && status === 'accepted' && articleStatus !== 'sold' && (
            <Button label={`Acheter à ${eur(item.amount!)}`} style={{ marginTop: 12 }} onPress={() => router.push(`/checkout/${a.id}`)} />
          )}
          {!isBuyer && status === 'accepted' && <Text style={{ marginTop: 8, color: colors.grey }}>L’acheteur a 48 h pour payer à ce prix.</Text>}
          {status === 'lapsed' && <Text style={{ marginTop: 8, color: colors.grey }}>Le prix convenu n’est plus réservé. {isBuyer ? 'Tu peux faire une nouvelle offre.' : ''}</Text>}
        </View>
      );
    }
    if (item.kind === 'media') {
      return <MediaBubble media={item.media ?? []} mine={mine} time={item.time} />;
    }
    return <TextBubble text={item.text ?? ''} time={item.time} mine={mine} />;
  };

  const fees = buyerFees(a.price, a.category);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: other.name,
          // « i » : détails de la conversation (profil, statut de l'article, signaler, bloquer, supprimer)
          headerRight: () => (
            <Pressable onPress={() => router.push(`/chat-info/${conv.id}`)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Détails de la conversation" style={headerRightStyle}>
              <Ionicons name="information-circle-outline" size={26} color={colors.dark} />
            </Pressable>
          ),
        }}
      />

      {/* Carte de l'article : la conversation est liée à cet article */}
      <Pressable onPress={() => router.push(`/article/${a.id}`)} style={{ flexDirection: 'row', gap: 12, padding: 12, backgroundColor: colors.white, alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line }}>
        <View style={{ width: 54 }}><Photo tone={a.tone} image={a.image} /></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: '800', flexShrink: 1 }} numberOfLines={1}>{a.title}</Text>
            {articleStatus !== 'available' && <Badge label={articleStatusLabel[articleStatus].toUpperCase()} tone={articleStatus === 'sold' ? 'dark' : 'red'} />}
          </View>
          {accepted && isBuyer ? (
            <Text style={{ color: colors.green, fontWeight: '800' }}>Prix réservé pour toi : {eur(accepted.amount!)} · {timeLeft(accepted)}</Text>
          ) : (
            <Text style={{ fontWeight: '700' }}>{eur(fees.total)} <Text style={{ color: colors.grey, fontWeight: '400', fontSize: 12 }}>frais inclus · article {eur(a.price)}</Text></Text>
          )}
          {/* Faire une offre : juste sous le prix (acheteur uniquement) */}
          {isBuyer && articleStatus !== 'sold' && (
            <Pressable
              disabled={!!pending}
              onPress={(e) => { e.stopPropagation(); setSheet({ mode: 'offer', by: 'me' }); }}
              accessibilityRole="button"
              style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 2, borderColor: colors.red, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginTop: 6, opacity: pending ? 0.4 : 1 }}>
              <Ionicons name="pricetag-outline" size={14} color={colors.red} />
              <Text style={{ color: colors.red, fontWeight: '800', fontSize: 14 }}>{pending ? 'Une offre est en attente' : 'Faire une offre'}</Text>
            </Pressable>
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.grey} />
      </Pressable>

      {/* Après l'achat : statut de la commande et suivi Mondial Relay, visibles dans la conversation */}
      {order && (
        <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
              Commande {order.id} · <Text style={{ color: colors.red }}>{order.status}</Text>
            </Text>
            <Pressable onPress={() => router.push('/orders')} hitSlop={8} accessibilityRole="link">
              <Text style={{ color: colors.red, fontWeight: '700', fontSize: 14 }}>{isBuyer ? 'Mes Achats' : 'Mes Ventes'} ›</Text>
            </Pressable>
          </View>
          {order.trackingNumber && <TrackingPanel o={order} />}
        </View>
      )}

      <FlatList
        ref={ref}
        data={list}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <>
            {renderMsg({ item })}
            {/* Accusé de réception sous mon dernier message */}
            {receipt && receipt.msgId === item.id && (
              <View style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }} accessibilityLiveRegion="polite">
                <Ionicons name={receipt.read ? 'checkmark-done' : 'checkmark'} size={14} color={receipt.read ? colors.red : colors.grey} />
                <Text style={{ fontSize: 12, color: receipt.read ? colors.red : colors.grey, fontWeight: receipt.read ? '700' : '400' }}>{receipt.label}</Text>
              </View>
            )}
          </>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.grey, marginTop: 30 }}>{order || articleStatus === 'sold' ? `Écris un message à ${other.name}` : `Écris un message ou fais une offre à ${other.name}`}</Text>}
      />

      {/* Démo : simule la réponse de l'autre personne à ma propre offre (supprimé quand le back-end existera) */}
      {myPending && (
        <View style={{ backgroundColor: colors.warningBg, padding: 10, gap: 6 }}>
          <Text style={{ fontSize: 12, color: colors.warningText, fontWeight: '700' }}>MODE DÉMO · réponse de {other.name} à ton offre</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Accepte" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }} onPress={() => respondOffer(conv.id, myPending.id, 'accepted', 'them')} />
            <Button label="Refuse" kind="outline" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }} onPress={() => respondOffer(conv.id, myPending.id, 'declined', 'them')} />
            <Button label="Contre-offre" kind="outline" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }} onPress={() => counterOffer(conv.id, myPending.id, round2((myPending.amount! + a.price) / 2), 'them')} />
          </View>
        </View>
      )}

      {blocked ? (
        // Membre bloqué : plus d'envoi possible dans cette conversation.
        <View style={{ padding: 14, alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.grey, textAlign: 'center' }}>Tu as bloqué {other.name}. Vous ne pouvez plus échanger de messages.</Text>
          <Pressable onPress={() => toggleBlock(other.id)} accessibilityRole="button">
            <Text style={{ color: colors.red, fontWeight: '800' }}>Débloquer</Text>
          </Pressable>
        </View>
      ) : (
        <ChatComposer value={t} onChange={setT} onSend={send} picking={picking} onPick={attach} />
      )}

      <OfferSheet
        visible={!!sheet}
        onClose={() => setSheet(null)}
        article={a}
        mode={sheet?.mode}
        above={sheet?.msg?.amount ?? 0}
        onSubmit={(amount) =>
          sheet?.mode === 'counter' && sheet.msg
            ? counterOffer(conv.id, sheet.msg.id, amount, 'me')
            : sendOffer(conv.id, amount)
        }
      />
    </KeyboardAvoidingView>
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Chat() {
  return (
    <AuthGate icon="chatbubble-outline" title="Messagerie" text="Connecte-toi pour envoyer un message ou faire une offre.">
      <ChatScreen />
    </AuthGate>
  );
}
