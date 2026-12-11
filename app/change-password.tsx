import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { useAuth } from '../src/lib/auth';
import { colors } from '../src/theme';

const PROVIDER_LABEL = { apple: 'Apple', google: 'Google', facebook: 'Facebook', email: 'e-mail' } as const;

// Règles du nouveau mot de passe, affichées en direct.
const RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: '8 caractères minimum', test: (p) => p.length >= 8 },
  { label: 'Une majuscule', test: (p) => /[A-Z]/.test(p) },
  { label: 'Un chiffre', test: (p) => /\d/.test(p) },
];

// Modifier mon mot de passe.
// ⚠️ Simulation : en production, la vérification de l'ancien mot de passe et l'enregistrement
// du nouveau se font côté serveur (jamais de mot de passe stocké dans l'app).
function ChangePasswordScreen() {
  const user = useAuth()!;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);

  // Connexion via Apple / Google / Facebook : pas de mot de passe ANIMED.
  if (user.provider !== 'email') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="key-outline" size={40} color={colors.grey} />
        <Text style={{ fontWeight: '800', fontSize: 18, textAlign: 'center' }}>Pas de mot de passe ANIMED</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', lineHeight: 20, maxWidth: 320 }}>
          Tu te connectes avec {PROVIDER_LABEL[user.provider]}. Ton mot de passe se gère directement dans ton compte {PROVIDER_LABEL[user.provider]}.
        </Text>
        <Button label="Retour" kind="outline" onPress={() => router.back()} style={{ marginTop: 10, paddingHorizontal: 32 }} />
      </View>
    );
  }

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="checkmark-circle" size={48} color={colors.green} />
        <Text style={{ fontWeight: '800', fontSize: 18 }}>Mot de passe modifié</Text>
        <Text style={{ color: colors.grey, textAlign: 'center' }}>Utilise-le dès ta prochaine connexion.</Text>
        <Button label="Retour" onPress={() => router.back()} style={{ marginTop: 10, paddingHorizontal: 32 }} />
      </View>
    );
  }

  const rulesOk = RULES.every((r) => r.test(next));
  const errors = {
    current: !current ? 'Indique ton mot de passe actuel.' : undefined,
    next: !rulesOk ? 'Le nouveau mot de passe ne respecte pas les règles.' : next === current ? 'Choisis un mot de passe différent de l’actuel.' : undefined,
    confirm: confirm !== next ? 'Les deux mots de passe ne correspondent pas.' : undefined,
  };
  const valid = !errors.current && !errors.next && !errors.confirm;
  const save = () => {
    setTried(true);
    if (valid) setDone(true);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <PasswordInput label="Mot de passe actuel" value={current} onChange={setCurrent} error={tried ? errors.current : undefined} autoComplete="current-password" />
      <PasswordInput label="Nouveau mot de passe" value={next} onChange={setNext} error={tried ? errors.next : undefined} autoComplete="new-password" />
      <View style={{ marginTop: 8, gap: 4 }}>
        {RULES.map((r) => {
          const ok = r.test(next);
          return (
            <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={ok ? colors.green : colors.grey} />
              <Text style={{ color: ok ? colors.green : colors.grey, fontSize: 14 }}>{r.label}</Text>
            </View>
          );
        })}
      </View>
      <PasswordInput label="Confirmer le nouveau mot de passe" value={confirm} onChange={setConfirm} error={tried ? errors.confirm : undefined} autoComplete="new-password" />
      <Button label="Modifier mon mot de passe" onPress={save} style={{ marginTop: 24 }} />
      <Pressable onPress={() => router.push('/help')} style={{ alignSelf: 'center', marginTop: 16 }} accessibilityRole="link">
        <Text style={{ color: colors.red, fontWeight: '700' }}>Mot de passe actuel oublié ?</Text>
      </Pressable>
    </ScrollView>
  );
}

function PasswordInput({ label, value, onChange, error, autoComplete }: {
  label: string; value: string; onChange: (t: string) => void; error?: string; autoComplete: 'current-password' | 'new-password';
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ fontWeight: '700', marginBottom: 4 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: error ? colors.red : colors.line, paddingRight: 12 }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          style={{ flex: 1, padding: 12, color: colors.dark }}
        />
        <Pressable onPress={() => setVisible((v) => !v)} hitSlop={8} accessibilityRole="button" accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.grey} />
        </Pressable>
      </View>
      {error ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>{error}</Text> : null}
    </View>
  );
}

export default function ChangePassword() {
  return (
    <AuthGate icon="key-outline" title="Mot de passe" text="Connecte-toi pour modifier ton mot de passe.">
      <ChangePasswordScreen />
    </AuthGate>
  );
}
