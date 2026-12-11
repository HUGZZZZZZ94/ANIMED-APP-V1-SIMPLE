import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Pressable } from '../src/components/Pressable';
import { Ionicons } from '@expo/vector-icons';
import { helpTopics } from '../src/data/help';
import { colors, radius, fonts } from '../src/theme';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Centre d'aide : accessible à tout le monde, avec ou sans compte.
// Contenu dans src/data/help.ts (rubriques provisoires, questions à venir).
export default function Help() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [openArticle, setOpenArticle] = useState<string | null>(null);
  const query = norm(q.trim());

  // Recherche dans les titres de rubriques, les questions et les réponses.
  const topics = helpTopics
    .map((t) => ({
      ...t,
      articles: query && !norm(t.title).includes(query) ? t.articles.filter((a) => norm(`${a.question} ${a.answer}`).includes(query)) : t.articles,
    }))
    .filter((t) => !query || norm(t.title).includes(query) || t.articles.length > 0);

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 22, fontFamily: fonts.display }}>Comment pouvons-nous t’aider ?</Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 }}>
        <Ionicons name="search-outline" size={18} color={colors.grey} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Rechercher dans l’aide"
          placeholderTextColor={colors.grey}
          returnKeyType="search"
          style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, color: colors.dark }}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Effacer la recherche">
            <Ionicons name="close-circle" size={18} color={colors.grey} />
          </Pressable>
        ) : null}
      </View>

      {topics.length === 0 && <Text style={{ color: colors.grey, textAlign: 'center', padding: 20 }}>Aucun résultat pour « {q.trim()} ».</Text>}

      {topics.map((t) => {
        const expanded = open === t.id || (!!query && t.articles.length > 0);
        return (
          <View key={t.id} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, overflow: 'hidden' }}>
            <Pressable
              onPress={() => setOpen(open === t.id ? null : t.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: pressed ? colors.line : 'transparent' })}
            >
              <Ionicons name={t.icon} size={22} color={colors.red} />
              <Text style={{ flex: 1, fontWeight: '800', fontSize: 16 }}>{t.title}</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.dark} />
            </Pressable>
            {expanded && (
              <View style={{ borderTopWidth: 1, borderColor: colors.line }}>
                {t.articles.length === 0 ? (
                  <Text style={{ color: colors.grey, padding: 16 }}>Contenu à venir.</Text>
                ) : (
                  t.articles.map((a) => {
                    const key = `${t.id}:${a.question}`;
                    const shown = openArticle === key;
                    return (
                      <Pressable
                        key={key}
                        onPress={() => setOpenArticle(shown ? null : key)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: shown }}
                        style={{ padding: 16, borderBottomWidth: 1, borderColor: colors.line }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={{ flex: 1, fontWeight: '700' }}>{a.question}</Text>
                          <Ionicons name={shown ? 'remove' : 'add'} size={18} color={colors.red} />
                        </View>
                        {shown && <Text style={{ marginTop: 8, color: colors.dark, lineHeight: 20 }}>{a.answer}</Text>}
                      </Pressable>
                    );
                  })
                )}
              </View>
            )}
          </View>
        );
      })}

      {/* Contact : adresse provisoire, à remplacer par l'e-mail ou le formulaire officiel ANIMED. */}
      <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 16, alignItems: 'center', gap: 6, marginTop: 8 }}>
        <Ionicons name="chatbubbles-outline" size={28} color={colors.red} />
        <Text style={{ fontWeight: '800', fontSize: 16 }}>Tu n’as pas trouvé ta réponse ?</Text>
        <Text style={{ color: colors.grey, textAlign: 'center' }}>Écris à l’équipe ANIMED : contact@animedfrance.fr. Réponse sous 48 h ouvrées.</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', fontSize: 12 }}>Pour une commande, indique son numéro et joins des photos si besoin.</Text>
      </View>
    </ScrollView>
  );
}
