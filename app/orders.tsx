import { useEffect, useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { articleById, memberById, Order } from '../src/data/mock';
import { confirmHandover, confirmOrder, demoDeliver, HANDOVER_STATUS, demoSkip48h, formatTimeLeft, getOrders, openDispute, reviewOfOrder, runAutoReviews, timeLeftToConfirm, useOrders } from '../src/lib/orders';
import { DisputeSheet, ReviewSheet } from '../src/components/OrderSheets';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Photo } from '../src/components/ui';
import { eur } from '../src/lib/pricing';
import { colors, radius } from '../src/theme';
import { AuthGate } from '../src/components/AuthGate';
import { openConversation, openSellerConversation } from '../src/lib/store';
import { demoAdvanceParcel, isTracked, syncAllTracking } from '../src/lib/tracking';
import { TrackingPanel } from '../src/components/TrackingPanel';

type Tab = 'placed' | 'received';
const TABS: { key: Tab; label: string; empty: string }[] = [
  { key: 'received', label: 'Mes Ventes', empty: 'Aucune vente pour le moment.' },
  { key: 'placed', label: 'Mes Achats', empty: 'Aucun achat pour le moment.' },
];

// Filtre par statut. « Terminée » → Finalisées, « Annulée » → Annulées, tout le reste → En cours.
type StatusFilter = 'all' | 'ongoing' | 'cancelled' | 'done';
const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'ongoing', label: 'En cours' },
  { key: 'cancelled', label: 'Annulées' },
  { key: 'done', label: 'Finalisées' },
];
const bucketOf = (o: Order): StatusFilter => (o.status === 'Terminée' ? 'done' : o.status === 'Annulée' ? 'cancelled' : 'ongoing');

// Historique de ventes et achats, en deux colonnes : « Mes Ventes » (commandes reçues) et « Mes Achats » (commandes passées).
// Statuts : seul « Terminée » est documenté dans le cahier des charges ; les autres sont à définir.
function OrdersScreen() {
  const [tab, setTab] = useState<Tab>('received');
  const { orders } = useOrders();
  const [status, setStatus] = useState<StatusFilter>('all');
  // Vérifie chaque minute les délais de 48 h (évaluation automatique) et rafraîchit les comptes à rebours.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    // Suivi Mondial Relay : vérifié à l'ouverture puis chaque minute (le statut des commandes suit le colis).
    void syncAllTracking(getOrders());
    const t = setInterval(() => { runAutoReviews(); void syncAllTracking(getOrders()); setNow(Date.now()); }, 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const inTab = orders.filter((o) => o.kind === tab);
  const list = inTab.filter((o) => status === 'all' || bucketOf(o) === status);
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ flexDirection: 'row', marginHorizontal: 16, borderBottomWidth: 1, borderColor: colors.line }}>
        {TABS.map((t) => {
          const on = tab === t.key;
          const n = orders.filter((o) => o.kind === t.key).length;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderColor: on ? colors.red : 'transparent', marginBottom: -1 }}
            >
              <Text style={{ fontWeight: '800', color: on ? colors.red : colors.grey }}>{t.label} ({n})</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Filtre par statut */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 }}>
        {STATUS_FILTERS.map((s) => {
          const on = status === s.key;
          const n = inTab.filter((o) => s.key === 'all' || bucketOf(o) === s.key).length;
          return (
            <Pressable
              key={s.key}
              onPress={() => setStatus(s.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.red, backgroundColor: on ? colors.red : 'transparent' }}
            >
              <Text style={{ fontWeight: '800', color: on ? colors.cream : colors.red }}>{s.label} ({n})</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <FlatList
        key={`${tab}-${status}`}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        data={list}
        keyExtractor={(o) => o.id}
        renderItem={({ item }) => <OrderCard o={item} now={now} />}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.grey, marginTop: 30 }}>{status === 'all' ? TABS.find((t) => t.key === tab)!.empty : `Aucune commande « ${STATUS_FILTERS.find((s) => s.key === status)!.label.toLowerCase()} » pour le moment.`}</Text>}
      />
    </View>
  );
}

const badgeTone = (o: Order) => (bucketOf(o) === 'done' ? 'dark' : bucketOf(o) === 'cancelled' ? 'cream' : 'red');

function OrderCard({ o, now }: { o: Order; now: number }) {
  const state = useOrders();
  const [sheet, setSheet] = useState<'review' | 'dispute' | null>(null);
  const a = articleById(o.articleId);
  const other = memberById(o.otherId);
  const review = reviewOfOrder(state, o.id);
  const left = timeLeftToConfirm(o, now);
  const placed = o.kind === 'placed';
  return (
    <View style={{ backgroundColor: colors.white, borderRadius: radius.md, padding: 14 }}>
      <Pressable onPress={() => router.push(`/article/${a.id}`)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ width: 56 }}><Photo tone={a.tone} image={a.image} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800' }} numberOfLines={1}>{a.title}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>Commande {o.id} · {o.date}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{placed ? `Vendeur : ${other.name}` : `Acheteur : ${other.name}`}</Text>
        </View>
        <Text style={{ fontWeight: '800' }}>{eur(o.total)}</Text>
      </Pressable>
      <View style={{ marginTop: 10 }}><Badge label={o.status.toUpperCase()} tone={badgeTone(o)} /></View>

      {/* Remise en main propre : code de remise (acheteur) / saisie du code (vendeur) */}
      {o.delivery === 'hand' && o.status === HANDOVER_STATUS && <HandoverPanel o={o} placed={placed} />}

      {/* Suivi Mondial Relay : le statut ci-dessus suit automatiquement le transporteur */}
      {o.trackingNumber && <TrackingPanel o={o} />}

      {/* Livrée : 48 h pour confirmer ou déclarer un litige, sinon évaluation automatique */}
      {left !== null && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.cream }}>
          <Ionicons name="time-outline" size={18} color={colors.red} />
          <Text style={{ flex: 1, fontSize: 14 }}>
            {placed
              ? `Il te reste ${formatTimeLeft(left)} pour confirmer la réception ou déclarer un litige. Sans réponse, la commande sera finalisée avec une évaluation automatique.`
              : `L’acheteur a encore ${formatTimeLeft(left)} pour confirmer. Sans réponse, tu recevras une évaluation automatique.`}
          </Text>
        </View>
      )}
      {placed && left !== null && (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Button label="Tout est OK" kind="dark" style={{ flex: 1 }} onPress={() => setSheet('review')} />
          <Button label="Déclarer un litige" kind="outline" style={{ flex: 1 }} onPress={() => setSheet('dispute')} />
        </View>
      )}

      {o.status === 'Litige en cours' && (
        <Text style={{ color: colors.grey, fontSize: 14, marginTop: 10 }}>
          Litige « {o.disputeReason} » : l’équipe ANIMED examine la demande. Aucune évaluation automatique.
        </Text>
      )}

      {/* Évaluation laissée (ou automatique) */}
      {review && (
        <View style={{ marginTop: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.cream, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((i) => <Ionicons key={i} name={review.rating >= i ? 'star' : 'star-outline'} size={14} color={colors.red} />)}
            <Text style={{ fontSize: 12, fontWeight: '700', color: review.auto ? colors.grey : colors.dark }}>
              {review.auto ? 'Évaluation automatique' : placed ? 'Ton évaluation' : 'Évaluation de l’acheteur'}
            </Text>
          </View>
          <Text style={{ fontSize: 14 }}>{review.text}</Text>
        </View>
      )}

      {o.status === HANDOVER_STATUS && !placed && (
        <Button label="Contacter l’acheteur" kind="outline" style={{ marginTop: 12 }} onPress={() => router.push(`/chat/${openSellerConversation(a.id, other.id)}`)} />
      )}

      {o.status === 'À expédier' && !placed && (
        // Vente à expédier : bordereau Mondial Relay et conversation avec l'acheteur.
        <View style={{ gap: 8, marginTop: 12 }}>
          <Button label="Bordereau d’envoi" kind="dark" onPress={() => router.push(`/shipping-label/${o.id}`)} />
          <Button label="Contacter l’acheteur" kind="outline" onPress={() => router.push(`/chat/${openSellerConversation(a.id, other.id)}`)} />
        </View>
      )}

      {placed && o.status !== 'Annulée' && (
        // Achat : la conversation avec le vendeur affiche aussi le suivi du colis.
        <Button label="Contacter le vendeur" kind="outline" style={{ marginTop: 12 }} onPress={() => router.push(`/chat/${openConversation(a.id)}`)} />
      )}

      {/* Démo (pas de transporteur branché) : faire avancer la commande pour tester les 48 h */}
      {isTracked(o) ? (
        <Pressable onPress={() => demoAdvanceParcel(o)} accessibilityRole="button" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>Démo : faire avancer le colis (Mondial Relay simulé)</Text>
        </Pressable>
      ) : o.status === 'En cours de livraison' && (
        <Pressable onPress={() => demoDeliver(o.id)} accessibilityRole="button" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>Démo : marquer comme livrée</Text>
        </Pressable>
      )}
      {left !== null && (
        <Pressable onPress={() => demoSkip48h(o.id)} accessibilityRole="button" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>Démo : faire passer les 48 h</Text>
        </Pressable>
      )}

      <ReviewSheet visible={sheet === 'review'} sellerName={other.name} onClose={() => setSheet(null)} onSubmit={(r, t) => confirmOrder(o.id, r, t)} />
      <DisputeSheet visible={sheet === 'dispute'} onClose={() => setSheet(null)} onSubmit={(r) => openDispute(o.id, r)} />
    </View>
  );
}

// Remise en main propre avec paiement sécurisé.
// Acheteur : voit son code, à donner au vendeur une fois l'article vérifié. Vendeur : saisit ce code
// au rendez-vous, ce qui confirme la remise (le paiement lui sera versé, voir confirmHandover).
function HandoverPanel({ o, placed }: { o: Order; placed: boolean }) {
  const [shown, setShown] = useState(false);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = () => { if (!confirmHandover(o.id, code)) setWrong(true); };
  return (
    <View style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.cream, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="hand-left-outline" size={18} color={colors.red} />
        <Text style={{ fontWeight: '800', flex: 1 }}>Remise en main propre</Text>
        <Ionicons name="shield-checkmark" size={16} color={colors.green} />
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.green }}>Paiement sécurisé</Text>
      </View>
      {placed ? (
        <>
          <Text style={{ fontSize: 14, lineHeight: 20 }}>Au rendez-vous, vérifie l’article puis donne ce code au vendeur. Ton paiement ne lui est versé qu’à ce moment-là.</Text>
          <Pressable
            onPress={() => setShown((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={shown ? `Code de remise ${o.handoverCode?.split('').join(' ')}. Toucher pour masquer` : 'Afficher le code de remise'}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}
          >
            <Text style={{ fontSize: 26, fontWeight: '900', letterSpacing: 8 }}>{shown ? o.handoverCode : '• • • •'}</Text>
            <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.grey} />
          </Pressable>
          <Text style={{ color: colors.grey, fontSize: 12 }}>Ne le donne jamais avant d’avoir l’article en main, ni par message.</Text>
        </>
      ) : (
        <>
          <Text style={{ fontSize: 14, lineHeight: 20 }}>L’acheteur a payé : le paiement est bloqué par ANIMED. Au rendez-vous, saisis le code de remise que l’acheteur te donne pour le recevoir.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={code}
              onChangeText={(t) => { setCode(t.replace(/\D/g, '').slice(0, 4)); setWrong(false); }}
              placeholder="Code à 4 chiffres"
              placeholderTextColor={colors.grey}
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={submit}
              accessibilityLabel="Code de remise de l’acheteur"
              style={{ flex: 1, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: wrong ? 2 : 1, borderColor: wrong ? colors.red : colors.line, fontSize: 18, fontWeight: '800', letterSpacing: 4, color: colors.dark }}
            />
            <Button label="Valider" size="sm" disabled={code.length !== 4} onPress={submit} />
          </View>
          {wrong && <Text style={{ color: colors.red, fontSize: 12 }}>Code incorrect. Vérifie avec l’acheteur.</Text>}
        </>
      )}
      {/* Démo : l'autre partie n'existe pas, on simule la saisie du code par le vendeur */}
      {placed && (
        <Pressable onPress={() => confirmHandover(o.id, o.handoverCode ?? '')} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>Démo : le vendeur saisit le code</Text>
        </Pressable>
      )}
      {!placed && <Text style={{ color: colors.grey, fontSize: 12 }}>Démo : le code de cette vente est {o.handoverCode}.</Text>}
    </View>
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Orders() {
  return (
    <AuthGate icon="cube-outline" title="Historique de ventes et achats" text="Connecte-toi pour retrouver et suivre tes achats et tes ventes.">
      <OrdersScreen />
    </AuthGate>
  );
}

