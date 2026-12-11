import { useRef, useState } from 'react';
import { ScrollView, Text, View, type TextInputInstance } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable } from '../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '../src/components/ui';
import { SignInOptions } from '../src/components/AuthGate';
import { goHomeAfterSignIn, signIn } from '../src/lib/auth';
import { isStrongPassword, isValidEmail, PASSWORD_MAX, PASSWORD_RULES } from '../src/lib/security';
import { colors, type } from '../src/theme';

// Connexion / inscription (simulées). Ouvert en fenêtre depuis toute action qui demande un compte.
// ?mode=email : affiche directement le formulaire e-mail.
export default function Auth() {
  const { mode, from } = useLocalSearchParams<{ mode?: string; from?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signup, setSignup] = useState(false);
  const [emailMode, setEmailMode] = useState(mode === 'email');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const passwordRef = useRef<TextInputInstance>(null);
  const errorText = { color: colors.red, fontSize: 12, marginTop: 4, marginLeft: 4 } as const;
  const input = { backgroundColor: colors.white, borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: colors.line } as const;
  // Connexion demandée pour une action (acheter, liker, écrire…) : on revient sur l'écran de l'action.
  // Sinon : direction l'Accueil.
  const close = () => (from === 'action' ? router.back() : goHomeAfterSignIn());
  // Contenu centré (horizontalement et verticalement), colonne limitée en largeur.
  const page = { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 } as const;
  const column = { width: '100%', maxWidth: 400 } as const;

  if (emailMode) {
    // Erreurs affichées une fois le champ quitté (pas pendant la saisie).
    // Inscription : mot de passe robuste (règles CNIL). Connexion : on ne révèle rien sur le compte,
    // c'est le serveur qui vérifie (et qui limite les tentatives).
    const emailError = touched.email && !isValidEmail(email) ? 'Adresse e-mail invalide.' : '';
    const missing = signup ? PASSWORD_RULES.filter((r) => !r.test(password)) : [];
    const passwordError = touched.password && (signup ? missing.length > 0 : !password) ? (signup ? `Il manque : ${missing.map((r) => r.label.toLowerCase()).join(', ')}.` : 'Saisis ton mot de passe.') : '';
    const ok = isValidEmail(email) && (signup ? isStrongPassword(password) : password.length > 0);
    const submit = () => { if (!ok) return; signIn('email', email.trim()); close(); };
    return (
      <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={page} keyboardShouldPersistTaps="handled">
        <View style={column}>
          <Text style={[type.title, { textAlign: 'center', marginBottom: 8 }]} accessibilityRole="header">{signup ? 'Créer un compte' : 'Se connecter'}</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="Adresse e-mail"
            accessibilityLabel="Adresse e-mail"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            style={[input, emailError ? { borderColor: colors.red } : null]}
          />
          {emailError ? <Text style={errorText}>{emailError}</Text> : null}
          <View style={[input, { flexDirection: 'row', alignItems: 'center', paddingVertical: 0, paddingRight: 4 }, passwordError ? { borderColor: colors.red } : null]}>
            <TextInput
              ref={passwordRef}
              value={password}
              onChangeText={setPassword}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              placeholder={signup ? 'Mot de passe (12 caractères minimum)' : 'Mot de passe'}
              maxLength={PASSWORD_MAX}
              accessibilityLabel="Mot de passe"
              secureTextEntry={!showPassword}
              autoComplete={signup ? 'new-password' : 'current-password'}
              textContentType={signup ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={submit}
              style={{ flex: 1, paddingVertical: 14 }}
            />
            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              style={{ padding: 10 }}
            >
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.grey} />
            </Pressable>
          </View>
          {passwordError ? <Text style={errorText}>{passwordError}</Text> : null}
          <Button label={signup ? 'Créer mon compte' : 'Se connecter'} disabled={!ok} style={{ marginTop: 18 }} onPress={submit} />
          <Pressable onPress={() => setSignup(!signup)} style={{ marginTop: 16, paddingVertical: 6 }} accessibilityRole="button">
            <Text style={{ textAlign: 'center', color: colors.red, fontWeight: '700' }}>
              {signup ? 'J’ai déjà un compte : me connecter' : 'Pas encore de compte ? En créer un'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={page}>
      <View style={[column, { alignItems: 'center' }]}>
        <Image source={require('../assets/images/logo-rouge-app.png')} style={{ width: 160, height: 120, marginBottom: 16 }} contentFit="contain" accessibilityLabel="ANIMED, cosplay marketplace" />
        <Text style={[type.title, { textAlign: 'center' }]} accessibilityRole="header">Rejoins ANIMED</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', marginTop: 8, marginBottom: 24, maxWidth: 320 }}>Connecte-toi ou crée ton compte pour acheter, vendre, liker et suivre des membres.</Text>
        <SignInOptions onDone={close} onEmail={() => setEmailMode(true)} />
      </View>
    </ScrollView>
  );
}
