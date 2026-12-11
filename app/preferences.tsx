import { ReactNode, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { licences } from '../src/data/mock';
import { Badge, Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { CATEGORIES } from '../src/lib/categories';
import { clearPreferences, hasPreferences, Preferences, SIZES, togglePreference, usePreferences } from '../src/lib/preferences';
import { colors, radius } from '../src/theme';

type Key = keyof Preferences;

// Personnaliser mes recherches : catégories, licences / univers et tailles.
// Les choix sont enregistrés tout de suite et personnalisent l'accueil.
function PreferencesScreen() {
  const prefs = usePreferences();
  const [open, setOpen] = useState<Key | null>('categories');

  const sections: { key: Key; title: string; icon: keyof typeof Ionicons.glyphMap; hint: string; options: { value: string; label: string }[] }[] = [
    { key: 'categories', title: 'Catégories', icon: 'grid-outline', hint: 'Ce que tu cherches le plus souvent.', options: CATEGORIES.map((c) => ({ value: c.key, label: c.label })) },
    { key: 'licences', title: 'Licence / Univers', icon: 'planet-outline', hint: 'Tes fandoms préférés.', options: licences.map((l) => ({ value: l, label: l })) },
    { key: 'sizes', title: 'Taille', icon: 'resize-outline', hint: 'Taille étiquette des cosplays (les accessoires et patrons ne sont pas concernés).', options: SIZES.map((s) => ({ value: s, label: s })) },
  ];

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <Text style={{ color: colors.grey }}>
        Choisis ce qui t’intéresse : ton accueil affichera une « Sélection pour toi » et tes licences préférées en premier.
      </Text>

      {sections.map((s) => {
        const selected = prefs[s.key] as string[];
        const expanded = open === s.key;
        return (
          <Card key={s.key}>
            <Pressable
              onPress={() => setOpen(expanded ? null : s.key)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <Ionicons name={s.icon} size={22} color={colors.red} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>{s.title}</Text>
                <Text style={{ color: selected.length ? colors.red : colors.grey, fontSize: 12 }} numberOfLines={1}>
                  {selected.length ? selected.map((v) => s.options.find((o) => o.value === v)?.label ?? v).join(', ') : 'Aucune préférence'}
                </Text>
              </View>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dark} />
            </Pressable>
            {expanded && (
              <View style={{ marginTop: 12 }}>
                <Text style={{ color: colors.grey, fontSize: 12, marginBottom: 10 }}>{s.hint} Plusieurs choix possibles.</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {s.options.map((o) => {
                    const on = selected.includes(o.value);
                    return (
                      <Pressable
                        key={o.value}
                        onPress={() => togglePreference(s.key, o.value as never)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
                      >
                        {on && <Ionicons name="checkmark" size={14} color={colors.cream} />}
                        <Text style={{ fontWeight: '700', color: on ? colors.cream : colors.dark }}>{o.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {selected.length > 0 && (
                  <Pressable onPress={() => clearPreferences(s.key)} style={{ marginTop: 12 }} accessibilityRole="button">
                    <Text style={{ color: colors.red, fontWeight: '700' }}>Tout désélectionner</Text>
                  </Pressable>
                )}
              </View>
            )}
          </Card>
        );
      })}

      {hasPreferences(prefs) && (
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <Badge label="ENREGISTRÉ AUTOMATIQUEMENT" tone="dark" />
        </View>
      )}
      <Button label="Voir mon accueil" onPress={() => router.navigate('/')} style={{ marginTop: 8 }} />
      {hasPreferences(prefs) && <Button label="Tout réinitialiser" kind="outline" onPress={() => clearPreferences()} />}
    </ScrollView>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 16 }}>{children}</View>;
}

export default function PreferencesPage() {
  return (
    <AuthGate icon="options-outline" title="Personnaliser mes recherches" text="Connecte-toi pour personnaliser ton accueil selon tes catégories, licences et tailles.">
      <PreferencesScreen />
    </AuthGate>
  );
}
