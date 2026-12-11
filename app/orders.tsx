import { useEffect, useState } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { articleById, memberById, Order } from '../src/data/mock';
import { confirmOrder, DOWNLOAD_STATUS, downloadFile, downloadsLeft, MAX_DOWNLOADS, demoDeliver, demoSkip48h, formatTimeLeft, getOrders, openDispute, reviewOfOrder, runAutoReviews, timeLeftToConfirm, useOrders } from '../src/lib/orders';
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
  const params = useLocalSearchParams<{ tab?: string }>(); // ?tab=placed : ouvre directement Mes Achats (après un paiement)
  const [tab, setTab] = useState<Tab>(params.tab === 'placed' ? 'placed' : 'received');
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
              style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
            >
              <Text style={{ fontWeight: '800', color: on ? colors.cream : colors.dark }}>{s.label} ({n})</Text>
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
    <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14 }}>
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

      {/* Suivi Mondial Relay : le statut ci-dessus suit automatiquement le transporteur */}
      {o.trackingNumber && <TrackingPanel o={o} />}

      {/* Patron : fichier à télécharger (pas de colis) */}
      {o.delivery === 'digital' && o.status !== 'Annulée' && <DownloadPanel o={o} placed={placed} />}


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

// Patron (fichier numérique) : l'acheteur télécharge ses fichiers ici, 3 fois au maximum par fichier.
// ⚠️ Maquette : en production, le bouton ouvre un lien de téléchargement sécurisé généré par le serveur ANIMED.
function DownloadPanel({ o, placed }: { o: Order; placed: boolean }) {
  const a = articleById(o.articleId);
  const files = a.specs?.files
    ? a.specs.files.split(',').map((f) => f.trim()).filter(Boolean)
    : [`${a.title}.${(a.specs?.format ?? 'pdf').toLowerCase()}`];
  return (
    <View style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.cream, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="document-attach-outline" size={18} color={colors.red} />
        <Text style={{ fontWeight: '800', flex: 1 }}>Fichier numérique</Text>
      </View>
      {placed ? (
        <>
          {files.map((f) => {
            const left = downloadsLeft(o, f);
            return (
              <Pressable
                key={f}
                onPress={() => downloadFile(o.id, f)}
                disabled={left === 0}
                accessibilityRole="button"
                accessibilityState={{ disabled: left === 0 }}
                accessibilityLabel={left ? `Télécharger ${f}, ${left} téléchargement${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}` : `${f} : plus de téléchargement possible`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, opacity: left ? 1 : 0.5 }}
              >
                <Ionicons name="document-text-outline" size={20} color={colors.dark} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1}>{f}</Text>
                  <Text style={{ color: left ? colors.grey : colors.red, fontSize: 12 }}>
                    {left ? `${left}/${MAX_DOWNLOADS} téléchargement${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}` : 'Limite de téléchargements atteinte'}
                  </Text>
                </View>
                <Ionicons name={left ? 'cloud-download-outline' : 'lock-closed-outline'} size={20} color={left ? colors.red : colors.grey} />
              </Pressable>
            );
          })}
          <Text style={{ color: colors.grey, fontSize: 12 }}>
            {files.every((f) => downloadsLeft(o, f) === 0)
              ? 'Tous les téléchargements ont été utilisés. Cet achat reste dans ton historique.'
              : `Chaque fichier peut être téléchargé ${MAX_DOWNLOADS} fois : enregistre-le bien sur ton appareil.`}
            {o.status === DOWNLOAD_STATUS ? ' Après ton premier téléchargement, tu pourras donner ton avis sur le patron.' : ''}
          </Text>
        </>
      ) : (
        <Text style={{ fontSize: 14, lineHeight: 20 }}>
          Pas de colis à envoyer : l’acheteur télécharge le patron depuis son historique d’achats.
          {o.status === DOWNLOAD_STATUS ? ' Il pourra laisser son avis après son premier téléchargement.' : ''}
        </Text>
      )}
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

