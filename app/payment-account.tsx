import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { connectStripe, disconnectStripe, useAccount } from '../src/lib/account';
import { colors, radius } from '../src/theme';
import { toast } from '../src/lib/toast';

const STEPS = [
  'Vérification de ton identité (pièce d’identité).',
  'Ajout de ton IBAN pour recevoir tes virements.',
  'Acceptation des conditions de Stripe.',
];

// Compte de paiement Stripe : nécessaire pour vendre et recevoir l'argent des ventes.
// ⚠️ Simulation : en production, le bouton ouvre le parcours Stripe Connect (lien généré par le
// serveur ANIMED), et c'est le serveur qui confirme ensuite que le compte est actif.
// Ouvert depuis « Vendre » (from=sell) : une fois le compte créé, on revient directement au formulaire de vente.
function PaymentAccountScreen() {
  const { stripe } = useAccount();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!connecting) return;
    const t = setTimeout(() => {
      connectStripe();
      setConnecting(false);
      if (from === 'sell') {
        toast('Compte de paiement créé');
        router.back();
      }
    }, 1800); // simule le parcours Stripe
    return () => clearTimeout(t);
  }, [connecting, from]);

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: stripe.connected ? colors.green : colors.white, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={stripe.connected ? 'checkmark-circle' : 'card-outline'} size={30} color={stripe.connected ? colors.cream : colors.red} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: stripe.connected ? colors.cream : colors.dark }}>
            {stripe.connected ? 'Compte de paiement actif' : 'Aucun compte de paiement'}
          </Text>
          <Text style={{ marginTop: 2, color: stripe.connected ? colors.cream : colors.grey }}>
            {stripe.connected ? stripe.accountLabel : 'Crée ton compte Stripe pour recevoir l’argent de tes ventes.'}
          </Text>
        </View>
      </View>

      {!stripe.connected && (
        <>
          <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 10 }}>
            <Text style={{ fontWeight: '800' }}>Pourquoi Stripe ?</Text>
            <Text style={{ color: colors.grey, lineHeight: 20 }}>
              ANIMED utilise Stripe, un prestataire de paiement sécurisé, pour bloquer le paiement de l’acheteur jusqu’à la bonne réception, puis te le verser.
            </Text>
            <Text style={{ fontWeight: '800', marginTop: 4 }}>Ce qui te sera demandé (environ 5 minutes)</Text>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Text style={{ color: colors.red, fontWeight: '800' }}>{i + 1}.</Text>
                <Text style={{ flex: 1 }}>{s}</Text>
              </View>
            ))}
          </View>
          {connecting ? (
            <View style={{ alignItems: 'center', gap: 8, padding: 16 }}>
              <ActivityIndicator color={colors.red} />
              <Text style={{ color: colors.grey }}>Création de ton compte Stripe… (simulation)</Text>
            </View>
          ) : (
            <Button label="Créer mon compte de paiement Stripe" onPress={() => setConnecting(true)} />
          )}
        </>
      )}

      {stripe.connected && (
        <>
          <Button label="Retour" onPress={() => router.back()} />
          <Button label="Déconnecter (démo)" kind="outline" onPress={disconnectStripe} />
        </>
      )}
    </ScrollView>
  );
}

export default function PaymentAccount() {
  return (
    <AuthGate icon="card-outline" title="Compte de paiement" text="Connecte-toi pour créer ton compte de paiement.">
      <PaymentAccountScreen />
    </AuthGate>
  );
}
