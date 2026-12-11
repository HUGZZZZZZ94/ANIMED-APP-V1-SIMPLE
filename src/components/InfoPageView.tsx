import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { InfoPageId, infoPages } from '../data/pages';
import { colors, radius } from '../theme';

// Page d'information : une intro puis des rubriques qu'on déplie (contenu dans src/data/pages.ts).
export function InfoPageView({ id }: { id: InfoPageId }) {
  const page = infoPages[id];
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <Stack.Screen options={{ title: page.title }} />
      <Text style={{ color: colors.grey }}>{page.intro}</Text>
      {page.sections.map((s) => {
        const expanded = open === s.title;
        return (
          <View key={s.title} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, overflow: 'hidden' }}>
            <Pressable
              onPress={() => setOpen(expanded ? null : s.title)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: pressed ? colors.line : 'transparent' })}
            >
              <Text style={{ flex: 1, fontWeight: '800', fontSize: 16 }}>{s.title}</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dark} />
            </Pressable>
            {expanded && (
              <View style={{ padding: 16, paddingTop: 0, gap: 10 }}>
                {s.body ? (
                  // Paragraphes séparés par une ligne vide.
                  // « # Titre » ou « 1. Titre » = intertitre rouge · « ## Sous-titre » = gras · « • élément » = liste.
                  s.body.split('\n\n').map((p, i) => {
                    if (p.startsWith('## ')) {
                      return <Text key={i} accessibilityRole="header" style={{ fontWeight: '800', marginTop: 4, color: colors.dark }}>{p.slice(3)}</Text>;
                    }
                    const heading = p.startsWith('# ') || (/^\d+\.\s\S[^\n]*$/.test(p) && p.length < 80);
                    if (heading) {
                      return (
                        <Text key={i} accessibilityRole="header" style={{ fontWeight: '800', fontSize: 16, marginTop: i ? 10 : 0, color: colors.red }}>
                          {p.replace(/^# /, '')}
                        </Text>
                      );
                    }
                    if (p.startsWith('• ')) {
                      return (
                        <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4, marginTop: -4 }}>
                          <Text style={{ color: colors.red, lineHeight: 20 }}>•</Text>
                          <Text style={{ flex: 1, lineHeight: 20, color: colors.dark }}>{p.slice(2)}</Text>
                        </View>
                      );
                    }
                    return <Text key={i} style={{ lineHeight: 20, color: colors.dark }}>{p}</Text>;
                  })
                ) : (
                  <Text style={{ color: colors.grey }}>Contenu à venir.</Text>
                )}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
