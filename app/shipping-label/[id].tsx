import { ScrollView, Text, View } from 'react-native';
import { NotFound } from '../../src/components/ScreenStates';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { articleById, memberById } from '../../src/data/mock';
import { Button } from '../../src/components/ui';
import { AuthGate } from '../../src/components/AuthGate';
import { formatAddress, useAccount } from '../../src/lib/account';
import { showAlert } from '../../src/lib/dialog';
import { useOrders } from '../../src/lib/orders';
import { relayPointsNear } from '../../src/lib/relay';
import { WEIGHT_BRACKETS } from '../../src/lib/shipping';
import { openSellerConversation } from '../../src/lib/store';
import { colors, radius } from '../../src/theme';

// Faux code-barres (barres de largeurs variables) à partir du numéro de suivi.
const bars = (code: string) => code.split('').flatMap((c, i) => [{ w: (c.charCodeAt(0) % 3) + 1, dark: true, k: `${i}a` }, { w: (i % 2) + 1, dark: false, k: `${i}b` }]);

// Bordereau d'envoi Mondial Relay d'une vente (MAQUETTE).
// ⚠️ En production : bordereau prépayé généré par l'API Mondial Relay (PDF + QR code), envoyé aussi par e-mail.
function ShippingLabelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders } = useOrders();
  const account = useAccount();
  const o = orders.find((x) => x.id === id);
  // Bordereau : uniquement pour une de mes ventes.
  if (!o || o.kind !== 'received') return <NotFound title="Commande introuvable" message="Ce bordereau ne correspond à aucune de tes ventes." />;

  const a = articleById(o.articleId);
  const buyer = memberById(o.otherId);
  const relay = relayPointsNear('75011', buyer.city ?? 'Paris')[1]; // point choisi par l'acheteur (démo)
  const tracking = o.trackingNumber ?? `MR${o.id.replace(/\D/g, '').padStart(8, '0')}FR`; // numéro Mondial Relay du colis
  const weight = WEIGHT_BRACKETS.find((b) => a.weight <= b.max)?.label ?? `${a.weight} kg`;

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      {/* Délai */}
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: colors.warningBg }}>
        <Ionicons name="time-outline" size={22} color={colors.dark} />
        <Text style={{ flex: 1 }}>Dépose ton colis dans un point relais Mondial Relay <Text style={{ fontWeight: '800' }}>sous 5 jours ouvrés</Text>, sinon la commande sera annulée.</Text>
      </View>

      {/* Bordereau */}
      <View style={{ backgroundColor: colors.white, borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 18, color: colors.red }}>Mondial Relay</Text>
          <Text style={{ fontWeight: '800' }}>Commande {o.id}</Text>
        </View>

        <View style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', height: 60 }} accessibilityLabel={`Code-barres ${tracking}`}>
            {bars(tracking).map((b) => <View key={b.k} style={{ width: b.w * 2, backgroundColor: b.dark ? colors.dark : 'transparent' }} />)}
          </View>
          <Text style={{ fontWeight: '800', letterSpacing: 2 }}>{tracking}</Text>
        </View>

        <LabelBlock title="Expéditeur (toi)" lines={account.address ? [account.address.fullName, formatAddress(account.address)] : ['Adresse non renseignée']} />
        <LabelBlock title="Destinataire" lines={[buyer.name, `Point relais : ${relay.name}`, `${relay.street}, ${relay.city}`]} />
        <LabelBlock title="Colis" lines={[a.title, `Poids déclaré : ${weight}`]} />
      </View>

      {/* Étapes */}
      <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 16, gap: 8 }}>
        <Text style={{ fontWeight: '800', fontSize: 16 }}>Comment expédier</Text>
        {[
          'Emballe soigneusement l’article (protège les parties fragiles).',
          'Prends une photo du colis avant de le fermer.',
          'Imprime ce bordereau et colle-le sur le colis, ou montre le code-barres au point relais.',
          'Dépose le colis dans n’importe quel point relais Mondial Relay et garde la preuve de dépôt.',
        ].map((s, i) => (
          <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={{ color: colors.red, fontWeight: '800' }}>{i + 1}.</Text>
            <Text style={{ flex: 1, lineHeight: 20 }}>{s}</Text>
          </View>
        ))}
      </View>

      <Button label="Télécharger le bordereau (PDF)" kind="dark" onPress={() => showAlert('Bordereau', 'Démo : le PDF Mondial Relay sera disponible une fois le transporteur branché.')} />
      <Button label="Contacter l’acheteur" kind="outline" onPress={() => router.push(`/chat/${openSellerConversation(a.id, buyer.id)}`)} />
    </ScrollView>
  );
}

function LabelBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={{ borderTopWidth: 1, borderColor: colors.line, paddingTop: 10 }}>
      <Text style={{ color: colors.grey, fontSize: 12, fontWeight: '700', marginBottom: 2 }}>{title.toUpperCase()}</Text>
      {lines.map((l, i) => <Text key={l} style={{ fontWeight: i === 0 ? '800' : '400' }}>{l}</Text>)}
    </View>
  );
}

export default function ShippingLabel() {
  return (
    <AuthGate icon="cube-outline" title="Bordereau d’envoi" text="Connecte-toi pour voir tes bordereaux.">
      <ShippingLabelScreen />
    </AuthGate>
  );
}
