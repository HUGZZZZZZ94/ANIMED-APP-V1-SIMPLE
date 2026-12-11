import { ReactNode, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Switch } from '../src/components/Switch';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { formatAddress, useAccount } from '../src/lib/account';
import { useAuth } from '../src/lib/auth';
import { deleteAccount, deletionBlocker } from '../src/lib/deleteAccount';
import { enablePush, prefsOf, PUSH_CATEGORIES, PushCategory, PushPermission, refreshPermission, setPushPref, usePush } from '../src/lib/push';
import { colors, radius } from '../src/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const PROVIDER_LABEL = { apple: 'Apple', google: 'Google', email: 'E-mail' } as const;


// Paramètres : compte, vente, notifications, suppression du compte.
function SettingsScreen() {
  const user = useAuth()!;
  const account = useAccount();
  // Notifications push : préférences propres au membre connecté.
  const push = usePush();
  const prefs = prefsOf(user.memberId, push);
  useEffect(() => { void refreshPermission(); }, []);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const blocker = confirmDelete ? deletionBlocker() : null; // commandes en cours : suppression impossible
  const toggle = (k: PushCategory) => (on: boolean) => { void setPushPref(user.memberId, k, on); };

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Group title="Détails du compte">
        <Info label="Nom" value={user.name} />
        <Info label="Nom d’utilisateur" value={`@${user.username}`} />
        <Info label="E-mail" value={user.email} />
        <Info label="Connexion" value={PROVIDER_LABEL[user.provider]} />
        <Link icon="create-outline" label="Modifier mon profil" onPress={() => router.push('/edit-profile')} last />
      </Group>

      <Group title="Vente">
        <Link icon="home-outline" label="Adresse de livraison" sub={account.address ? formatAddress(account.address) : 'À renseigner pour vendre'} onPress={() => router.push('/address')} />
        <Link icon="card-outline" label="Compte Stripe" sub={account.stripe.connected ? account.stripe.accountLabel : 'À créer pour vendre'} onPress={() => router.push('/payment-account')} />
        <Link icon="color-palette-outline" label="Commissions" sub="Services, tarifs et ouverture" onPress={() => router.push('/my-commissions')} last />
      </Group>

      <Group title="Notifications push">
        {/* État de l'autorisation sur cet appareil */}
        <PushStatus permission={push.permission} />
        {PUSH_CATEGORIES.map((n, i) => (
          <View key={n.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: i === PUSH_CATEGORIES.length - 1 ? 0 : 1, borderColor: colors.line, opacity: push.permission === 'granted' ? 1 : 0.6 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16 }}>{n.label}</Text>
              <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }}>{n.hint}</Text>
            </View>
            <Switch value={prefs[n.key]} onValueChange={toggle(n.key)} disabled={push.permission === 'denied' || push.permission === 'unsupported'} trackColor={{ true: colors.red }} thumbColor={colors.white} accessibilityLabel={n.label} />
          </View>
        ))}
      </Group>

      <Group title="Confidentialité">
        <Link icon="shield-half-outline" label="Paramètres des cookies" onPress={() => router.push('/cookies')} />
        <Link icon="document-text-outline" label="Informations légales" onPress={() => router.push('/legal')} last />
      </Group>

      {/* Suppression du compte : confirmation affichée sur la page (fonctionne aussi sur le web). */}
      {!confirmDelete ? (
        <Pressable onPress={() => setConfirmDelete(true)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 28, padding: 12 }}>
          <Ionicons name="trash-outline" size={20} color={colors.red} />
          <Text style={{ color: colors.red, fontWeight: '800' }}>Supprimer mon compte</Text>
        </Pressable>
      ) : (
        <View style={{ marginTop: 24, padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.red, gap: 10 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>Supprimer ton compte ?</Text>
          <Text style={{ color: colors.grey, lineHeight: 20 }}>
            Seront effacés : ton profil, tes annonces et brouillons, tes messages, tes publications, tes services de commission, tes favoris, abonnements, préférences, ton adresse et le lien vers ton compte de paiement.
          </Text>
          <Text style={{ color: colors.grey, lineHeight: 20 }}>
            Seront gardés sans ton profil, comme la loi l’exige : tes commandes passées et leurs paiements (10 ans, obligations comptables), tes avis laissés (signés « Membre supprimé ») et tes signalements. Cette action est définitive.
          </Text>
          {blocker ? (
            <Text style={{ color: colors.red, fontWeight: '700', lineHeight: 20 }}>{blocker}</Text>
          ) : (
            <Button
              label="Oui, supprimer mon compte"
              onPress={() => {
                if (user && deleteAccount(user.memberId)) router.navigate('/');
              }}
            />
          )}
          <Button label="Annuler" kind="outline" onPress={() => setConfirmDelete(false)} />
        </View>
      )}
    </ScrollView>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontWeight: '700', color: colors.grey, fontSize: 12, letterSpacing: 0.5, marginBottom: 8, marginLeft: 4 }}>{title.toUpperCase()}</Text>
      <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, padding: 14, borderBottomWidth: 1, borderColor: colors.line }}>
      <Text style={{ color: colors.grey }}>{label}</Text>
      <Text style={{ fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

function Link({ icon, label, sub, onPress, last }: { icon: Icon; label: string; sub?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: last ? 0 : 1, borderColor: colors.line, backgroundColor: pressed ? colors.line : 'transparent' })}
    >
      <Ionicons name={icon} size={22} color={colors.red} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16 }}>{label}</Text>
        {sub ? <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.grey} />
    </Pressable>
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Settings() {
  return (
    <AuthGate icon="settings-outline" title="Paramètres" text="Connecte-toi pour gérer ton compte.">
      <SettingsScreen />
    </AuthGate>
  );
}

// Bandeau d'état des notifications push sur cet appareil.
function PushStatus({ permission }: { permission: PushPermission }) {
  const info = {
    granted: { icon: 'notifications' as const, color: colors.green, title: 'Notifications activées sur cet appareil', text: 'Tu reçois uniquement les catégories cochées ci-dessous.' },
    unknown: { icon: 'notifications-off-outline' as const, color: colors.red, title: 'Notifications désactivées', text: 'Autorise ANIMED à t’envoyer des notifications pour être prévenu·e même app fermée.' },
    denied: { icon: 'notifications-off-outline' as const, color: colors.red, title: 'Notifications bloquées', text: 'Tu les as refusées : réactive-les dans les réglages de ton téléphone ou de ton navigateur.' },
    unsupported: { icon: 'alert-circle-outline' as const, color: colors.grey, title: 'Non disponible ici', text: 'Ce navigateur ne gère pas les notifications. Elles fonctionneront dans l’application mobile.' },
  }[permission];
  return (
    <View style={{ padding: 14, gap: 10, borderBottomWidth: 1, borderColor: colors.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={info.icon} size={22} color={info.color} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800' }}>{info.title}</Text>
          <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }}>{info.text}</Text>
        </View>
      </View>
      {permission === 'unknown' && <Button label="Activer les notifications" onPress={() => void enablePush()} style={{ paddingVertical: 10 }} />}
    </View>
  );
}
