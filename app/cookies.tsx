import { useSyncExternalStore } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Switch } from '../src/components/Switch';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Button } from '../src/components/ui';
import { colors, radius } from '../src/theme';

// Paramètres des cookies : un interrupteur par type de traceur.
// Les traceurs nécessaires ne peuvent pas être désactivés. Les autres sont désactivés par défaut
// (consentement explicite). Choix gardés en mémoire (mock) ; descriptions à valider par ANIMED.
type Kind = 'analytics' | 'personalisation' | 'advertising';
type Consent = Record<Kind, boolean>;

let consent: Consent = { analytics: false, personalisation: false, advertising: false };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const setConsent = (next: Consent) => { consent = next; listeners.forEach((l) => l()); };

const KINDS: { key: Kind | 'necessary'; title: string; text: string }[] = [
  { key: 'necessary', title: 'Nécessaires', text: 'Indispensables au fonctionnement d’ANIMED : connexion, sécurité, panier et paiement. Toujours actifs.' },
  { key: 'analytics', title: 'Mesure d’audience', text: 'Nous aident à comprendre comment l’application est utilisée pour l’améliorer.' },
  { key: 'personalisation', title: 'Personnalisation', text: 'Adaptent les contenus et les suggestions à tes centres d’intérêt.' },
  { key: 'advertising', title: 'Publicité', text: 'Permettent d’afficher des publicités adaptées, sur ANIMED et ailleurs.' },
];

export default function Cookies() {
  const c = useSyncExternalStore(subscribe, () => consent);
  const all = (on: boolean) => setConsent({ analytics: on, personalisation: on, advertising: on });
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <Text style={{ color: colors.grey }}>
        Choisis les traceurs que tu acceptes. Tu peux changer d’avis à tout moment.
      </Text>
      {KINDS.map((k) => {
        const locked = k.key === 'necessary';
        const value = locked ? true : c[k.key as Kind];
        return (
          <View key={k.key} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 16 }}>{k.title}</Text>
              <Text style={{ color: colors.grey, marginTop: 4 }}>{k.text}</Text>
            </View>
            <Switch
              value={value}
              disabled={locked}
              onValueChange={(v) => { if (!locked) setConsent({ ...c, [k.key]: v }); }}
              trackColor={{ true: colors.red }}
              accessibilityLabel={`${k.title}${locked ? ', toujours actif' : ''}`}
            />
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
        <Button label="Tout refuser" kind="outline" style={{ flex: 1 }} onPress={() => all(false)} />
        <Button label="Tout accepter" style={{ flex: 1 }} onPress={() => all(true)} />
      </View>
      <Pressable onPress={() => router.push('/legal')} accessibilityRole="link" style={{ alignSelf: 'center', marginTop: 8 }}>
        <Text style={{ color: colors.red, fontWeight: '700' }}>Lire la politique cookies</Text>
      </Pressable>
    </ScrollView>
  );
}
