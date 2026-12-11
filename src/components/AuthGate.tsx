import { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { goHomeAfterSignIn, Provider, signIn, useAuth } from '../lib/auth';
import { colors, radius } from '../theme';

const PROVIDERS: { id: Exclude<Provider, 'email'>; label: string; icon: keyof typeof Ionicons.glyphMap; bg: string; fg: string }[] = [
  { id: 'apple', label: 'Continuer avec Apple', icon: 'logo-apple', bg: colors.dark, fg: colors.white },
  { id: 'google', label: 'Continuer avec Google', icon: 'logo-google', bg: colors.white, fg: colors.dark },
  { id: 'facebook', label: 'Continuer avec Facebook', icon: 'logo-facebook', bg: '#1877F2', fg: colors.white },
];

// Boutons de connexion / inscription : Apple, Google, Facebook, puis e-mail.
// `onDone` : appelé après une connexion réussie (ex. fermer la fenêtre de connexion).
// `onEmail` : choix « e-mail » (par défaut : ouvre le formulaire e-mail).
export function SignInOptions({ onDone, onEmail }: { onDone?: () => void; onEmail?: () => void }) {
  return (
    <View style={{ gap: 10, alignSelf: 'stretch' }}>
      {PROVIDERS.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => { signIn(p.id); onDone?.(); }}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: p.bg === colors.white ? colors.line : p.bg, backgroundColor: p.bg, opacity: pressed ? 0.8 : 1 })}
        >
          <Ionicons name={p.icon} size={20} color={p.fg} />
          <Text style={{ fontWeight: '800', fontSize: 16, color: p.fg }}>{p.label}</Text>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
        <Text style={{ color: colors.grey, fontSize: 12 }}>ou</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
      </View>
      <Pressable
        onPress={onEmail ?? (() => router.push('/auth?mode=email'))}
        accessibilityRole="button"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 14, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.dark, opacity: pressed ? 0.8 : 1 })}
      >
        <Ionicons name="mail-outline" size={20} color={colors.dark} />
        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.dark }}>Continuer avec un e-mail</Text>
      </Pressable>
      <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 4 }}>
        Pas encore de compte ? Il est créé automatiquement à ta première connexion.
      </Text>
    </View>
  );
}

// Écran affiché à la place d'un espace personnel quand la personne n'a pas de compte.
// Centré horizontalement et verticalement dans l'espace entre l'en-tête et la barre d'onglets ;
// la colonne est limitée en largeur (tablette, web) et défile si l'écran est trop petit.
export function SignInPrompt({ icon, title, text, footer }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string; footer?: ReactNode }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 32 }}
    >
      <View style={{ width: '100%', maxWidth: 400, alignItems: 'center' }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={34} color={colors.red} />
        </View>
        <Text style={{ fontSize: 22, fontWeight: '900', textAlign: 'center', marginTop: 16 }}>{title}</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', marginTop: 8, marginBottom: 24, maxWidth: 320 }}>{text}</Text>
        <SignInOptions onDone={goHomeAfterSignIn} />
        {footer}
      </View>
    </ScrollView>
  );
}

// Affiche `children` seulement si la personne est connectée, sinon l'invitation à se connecter.
export function AuthGate({ children, ...prompt }: { children: ReactNode; icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) {
  const user = useAuth();
  return user ? <>{children}</> : <SignInPrompt {...prompt} />;
}
