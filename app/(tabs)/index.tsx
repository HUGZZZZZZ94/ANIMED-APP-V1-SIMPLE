import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View, FlatList, type ScrollViewInstance } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from '../../src/components/Pressable';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { licences, members } from '../../src/data/mock';
import { ArticleCard, ArticleCarousel, Badge, Button, SectionHeader } from '../../src/components/ui';
import { colors, radius, type, fonts, outline } from '../../src/theme';
import { CATEGORIES } from '../../src/lib/categories';
import { CategoryArt } from '../../src/components/CategoryBadge';
import { useSocial } from '../../src/lib/social';
import { useMarketplace } from '../../src/lib/availability';
import { saveSearch } from '../../src/lib/searchHistory';
import { onScrollHomeToTop, useAuth } from '../../src/lib/auth';
import { forYou, hasPreferences, usePreferences } from '../../src/lib/preferences';
import { commissionDetailsOf, openCommissionCreators, useMyCommissions } from '../../src/lib/commissions';
import { CommissionCard, commissionOffers } from '../../src/components/CommissionCard';
import { CreatorSeal, isCreator } from '../../src/components/CreatorSeal';

const creators = members.filter((m) => m.status === 'Créateur Animed');
const NEW_STEP = 6; // Nouveautés : nombre d'articles affichés, puis ajoutés à chaque « Afficher plus »

export default function Home() {
  useSocial(); // se met à jour quand un article est publié ou baisse de prix (mock)
  const user = useAuth(); // connexion / déconnexion : la vitrine se met à jour (sans mes annonces)
  const forSale = useMarketplace(); // en vente, sans les articles achetés ni les miens
  const patterns = forSale.filter((a) => a.category === 'Patrons');
  const insets = useSafeAreaInsets();
  // Après une connexion, on arrive en haut de l'Accueil (et non là où on l'avait laissé).
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [newCount, setNewCount] = useState(NEW_STEP);
  useEffect(() => onScrollHomeToTop(() => scrollRef.current?.scrollTo({ y: 0, animated: false })), []);
  const myCommissions = useMyCommissions(); // suit l'ouverture / fermeture de mes commissions
  // Commissions ouvertes : une carte par service, créateurs les mieux notés d'abord (format fiche article).
  const commissionCards = commissionOffers(openCommissionCreators(), (id) => commissionDetailsOf(id, myCommissions)).slice(0, 12);
  // Créateurs ANIMED : leurs annonces en vente et leurs services ouverts.
  const creatorListings = forSale.filter((a) => creators.some((m) => m.id === a.sellerId)).slice(0, 12);
  const creatorCommissions = commissionOffers(openCommissionCreators().filter(isCreator), (id) => commissionDetailsOf(id, myCommissions)).slice(0, 12);
  const prefs = usePreferences();
  // Préférences prises en compte seulement pour une personne connectée.
  const personalised = !!user && hasPreferences(prefs);
  const myLicences = personalised ? prefs.licences : [];
  const orderedLicences = [...myLicences.filter((l) => licences.includes(l)), ...licences.filter((l) => !myLicences.includes(l))];
  const selection = personalised ? forYou(forSale, prefs).slice(0, 10) : [];

  // Une licence lance directement une recherche d'articles (enregistrée dans l'historique).
  const pickLicence = (l: string) => {
    saveSearch('Articles', l);
    router.push({ pathname: '/search', params: { q: l, mode: 'Articles' } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {/* Barre du haut : recherche (ouvre l'écran de recherche Articles / Membres) puis licences */}
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: colors.cream }}>
        {/* Logo ANIMED à gauche de la recherche */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Image source={require('../../assets/images/logo-rouge-app.png')} style={{ width: 60, height: 45 }} contentFit="contain" accessibilityLabel="ANIMED, cosplay marketplace" />
        <Pressable
          onPress={() => router.push('/search')}
          accessibilityRole="search"
          accessibilityLabel="Rechercher un article ou un membre"
          style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 }, outline]}
        >
          <Ionicons name="search" size={18} color={colors.dark} />
          <Text style={{ color: colors.grey, flex: 1 }} numberOfLines={1}>Rechercher un article ou un membre</Text>
        </Pressable>
        </View>

        <Text style={{ fontWeight: '800', fontSize: 14, marginTop: 14 }}>Explorer par licence</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8, flexGrow: 0, flexShrink: 0 }}>
          {orderedLicences.map((l) => (
            <Pressable key={l} onPress={() => pickLicence(l)} style={{ marginRight: 8 }} accessibilityRole="button" accessibilityLabel={`${l}${myLicences.includes(l) ? ', licence préférée' : ''}`}>
              <Badge label={myLicences.includes(l) ? `★ ${l}` : l} tone={myLicences.includes(l) ? 'red' : 'cream'} />
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Bandeau d'accueil */}
        <View style={{ backgroundColor: colors.red, borderRadius: 20, padding: 18, overflow: 'hidden' }}>
          <Text style={[type.display, { color: colors.cream, fontSize: 28, lineHeight: 30 }]}>Ton costume{'\n'}a déjà servi ?</Text>
          <Text style={{ color: colors.cream, marginTop: 8, marginBottom: 14, maxWidth: 260, lineHeight: 20 }}>Donne-lui une deuxième convention. Cosplays, perruques, accessoires et patrons de seconde main.</Text>
          <Pressable
            onPress={() => router.navigate('/sell')}
            accessibilityRole="link"
            style={[{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.cream }, outline]}
          >
            <Text style={{ fontWeight: '700', fontSize: 15 }}>Déposer une annonce</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.dark} />
          </Pressable>
        </View>

        {/* Catégories : les icônes ANIMED, ouvrent la catégorie dans Découvrir */}
        <SectionHeader title="Catégories" action="Tout voir" onAction={() => router.navigate('/discover')} />
        {/* Grille de 3 colonnes : les 6 catégories visibles d'un coup, rien de coupé au bord de l'écran */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, rowGap: 14 }}>
          {CATEGORIES.map((c) => (
            <Pressable key={c.key} onPress={() => router.push({ pathname: '/discover/[slug]', params: { slug: c.slug } }, { withAnchor: true })} accessibilityRole="link" accessibilityLabel={c.label} style={{ width: '33.33%', alignItems: 'center', gap: 6 }}>
              <CategoryArt category={c.key} size={56} />
              <Text style={{ fontSize: 12, fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>{c.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Personnalisation (connecté·e) : sélection selon « Personnaliser mes recherches », ou invitation à le faire */}
        {user && personalised && (
          <>
            <SectionHeader title="Sélection pour toi" action="Modifier" onAction={() => router.push('/preferences')} />
            {selection.length ? (
              <ArticleCarousel items={selection} showSeller={false} />
            ) : (
              <Text style={{ color: colors.grey, paddingVertical: 12 }}>Aucun article ne correspond encore à tes préférences.</Text>
            )}
          </>
        )}

        <SectionHeader title="Nouveautés ANIMED" />
        {/* Quelques articles seulement, pour que les sections suivantes restent visibles */}
        <FlatList data={forSale.slice(0, newCount)} numColumns={2} scrollEnabled={false} keyExtractor={(a) => a.id} renderItem={({ item }) => <View style={{ width: '50%' }}><ArticleCard a={item} showSeller={false} /></View>} />
        {forSale.length > newCount && (
          <Button label={`Afficher plus (${forSale.length - newCount})`} kind="outline" size="sm" style={{ alignSelf: 'center', marginTop: 8 }} onPress={() => setNewCount((n) => n + NEW_STEP)} />
        )}

        <SectionHeader title="Patrons disponibles" />
        {patterns.length ? (
          <ArticleCarousel items={patterns} showSeller={false} />
        ) : (
          <Text style={{ color: colors.grey, paddingVertical: 12 }}>Aucun patron disponible pour le moment.</Text>
        )}

        {/* Mise en avant des Créateurs ANIMED : label, créateurs, leurs annonces et leurs commissions */}
        <View style={{ marginTop: 28, marginHorizontal: -16, paddingVertical: 18, paddingHorizontal: 16, backgroundColor: colors.red }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <CreatorSeal size={56} outline />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.cream, fontFamily: fonts.display, fontSize: 22 }}>Créateurs ANIMED</Text>
              <Text style={{ color: colors.cream, fontSize: 14, marginTop: 2 }}>Les créations et commissions des membres au label Créateur ANIMED.</Text>
            </View>
          </View>
        {creators.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }} contentContainerStyle={{ gap: 14 }}>
            {creators.map((m) => (
              <Pressable key={m.id} onPress={() => router.push(`/member/${m.id}`)} accessibilityRole="button" accessibilityLabel={`Profil de ${m.name}`} style={{ width: 72, alignItems: 'center' }}>
<View>
                <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: colors.cream, padding: 2 }}>
                  {m.photo ? (
                    <Image source={{ uri: m.photo }} style={{ flex: 1, borderRadius: 30 }} contentFit="cover" transition={200} />
                  ) : (
                    <View style={{ flex: 1, borderRadius: 30, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: colors.cream, fontSize: 28, fontFamily: fonts.display }}>{m.name[0]}</Text>
                    </View>
                  )}
                </View>
                  <CreatorSeal size={22} outline style={{ position: 'absolute', right: -4, bottom: -2 }} />
                </View>
                <Text numberOfLines={1} style={{ marginTop: 6, fontSize: 12, fontWeight: '700', color: colors.cream }}>{m.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={{ color: colors.cream, paddingVertical: 12 }}>Aucun créateur pour le moment.</Text>
        )}

        </View>

        {/* Leurs annonces et commissions, sous le bandeau, sur le fond crème (comme les autres rangées) */}
        {creatorListings.length > 0 && (
          <>
            <SectionHeader title="Annonces des créateurs" />
            <ArticleCarousel items={creatorListings} />
          </>
        )}
        {creatorCommissions.length > 0 && (
          <>
            <SectionHeader title="Commissions des créateurs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4, marginHorizontal: -6 }}>
              {creatorCommissions.map((o) => (
                <View key={`c-${o.m.id}-${o.service?.id ?? 'all'}`} style={{ width: 170 }}>
                  <CommissionCard offer={o} />
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Créateurs qui acceptent les commandes sur mesure */}
        <SectionHeader title="Commissions ouvertes" action="Voir tout" onAction={() => router.navigate('/commissions')} />
        {commissionCards.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4, marginHorizontal: -6 }}>
            {commissionCards.map((o) => (
              <View key={`${o.m.id}-${o.service?.id ?? 'all'}`} style={{ width: 170 }}>
                <CommissionCard offer={o} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <Text style={{ color: colors.grey, paddingVertical: 12 }}>Aucune commission ouverte pour le moment.</Text>
        )}
      </ScrollView>
    </View>
  );
}
