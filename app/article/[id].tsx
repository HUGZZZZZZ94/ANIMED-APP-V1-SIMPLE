import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Article, articleById, articlePhotos, memberById } from '../../src/data/mock';
import { PhotoGallery } from '../../src/components/PhotoGallery';
import { ArticleCarousel, Badge, Button, LikeButton, SectionHeader, SellerRow } from '../../src/components/ui';
import { buyerFees, eur } from '../../src/lib/pricing';
import { agreedPriceFor, openConversation, timeLeft, useStore } from '../../src/lib/store';
import { useSocial } from '../../src/lib/social';
import { requireAuth, useAuth } from '../../src/lib/auth';
import { colors } from '../../src/theme';
import { articleDetails } from '../../src/lib/articleDetails';
import { notMine, useAvailability, useOnSale } from '../../src/lib/availability';
import { CategoryBadge } from '../../src/components/CategoryBadge';

// Ligne « libellé : valeur ». Les textes longs (éléments inclus, compatibilité…) passent sous le libellé.
const Line = ({ k, v }: { k: string; v?: string }) => {
  if (!v) return null;
  const long = v.length > 26;
  return (
    <View style={{ flexDirection: long ? 'column' : 'row', justifyContent: 'space-between', gap: long ? 2 : 12, paddingVertical: 6 }}>
      <Text style={{ color: colors.grey }}>{k}</Text>
      <Text style={{ fontWeight: '600', flexShrink: 1, textAlign: long ? 'left' : 'right' }}>{v}</Text>
    </View>
  );
};

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useStore(); // se met à jour quand une offre change
  useSocial(); // se met à jour quand le prix baisse (mock)
  const user = useAuth();
  const [showFees, setShowFees] = useState(false); // détail des frais, replié par défaut
  const a = articleById(id);
  const f = buyerFees(a.price, a.category);
  const seller = memberById(a.sellerId);
  // Les autres annonces du même membre.
  const forSale = useOnSale(); // suggestions : uniquement des articles encore en vente
  const fromSeller = forSale.filter((x) => x.sellerId === a.sellerId && x.id !== a.id);
  // Articles similaires : même catégorie et/ou même licence (les deux en premier), hors annonces du membre, puis les plus likés.
  const score = (x: Article) => (x.category === a.category ? 2 : 0) + (x.licence === a.licence ? 1 : 0);
  const similar = notMine(forSale, user?.memberId)
    .filter((x) => x.id !== a.id && x.sellerId !== a.sellerId && score(x) > 0)
    .sort((x, y) => score(y) - score(x) || y.likes - x.likes)
    .slice(0, 10);
  const deal = agreedPriceFor(a.id); // visible uniquement par l'acheteur dont l'offre a été acceptée
  const mine = user?.memberId === a.sellerId; // ma propre annonce : pas d'achat ni d'offre
  // Article vendu (commande passée) : plus d'achat ni d'offre, pour personne.
  const { status: availability, order: sale } = useAvailability(a.id);
  const sold = availability === 'sold';
  const boughtByMe = !!sale && sale.kind === 'placed';
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
      <View>
        <PhotoGallery photos={articlePhotos(a)} tone={a.tone} height={320} alt={a.title} />
        {/* Logo de la catégorie, bien visible sur la photo */}
        <CategoryBadge category={a.category} style={{ position: 'absolute', left: 12, top: 12 }} />
      </View>
      {sold && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.dark }}>
          <Ionicons name="checkmark-done" size={20} color={colors.yellow} />
          <Text style={{ flex: 1, color: colors.white, fontWeight: '800' }}>
            {boughtByMe ? 'Tu as acheté cet article.' : mine ? 'Tu as vendu cet article.' : 'Cet article a été vendu.'}
          </Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 }}>
        <Text style={{ fontSize: 22, fontWeight: '900', flex: 1 }}>{a.title}</Text>
        <LikeButton a={a} size={22} />
      </View>
      {/* Prix, puis le total frais inclus : le toucher déplie le détail des frais (un seul endroit) */}
      <Text style={{ fontSize: 22, fontWeight: '800' }}>{eur(a.price)}</Text>
      <Pressable
        onPress={() => setShowFees(!showFees)}
        accessibilityRole="button"
        accessibilityState={{ expanded: showFees }}
        accessibilityLabel={`${eur(f.total)} frais inclus. ${showFees ? 'Masquer' : 'Voir'} le détail des frais`}
        hitSlop={6}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 2 }}
      >
        <Text style={{ color: colors.grey }}>{eur(f.total)} frais inclus</Text>
        <Ionicons name={showFees ? 'chevron-up' : 'information-circle-outline'} size={16} color={colors.grey} />
      </Pressable>
      {showFees && (
        <View style={{ marginTop: 8, backgroundColor: colors.white, borderRadius: 12, padding: 12 }}>
          <Line k="Article" v={eur(a.price)} />
          <Line k="Frais de protection (10 %)" v={`+ ${eur(f.protection)}`} />
          <Line k="Frais fixes" v={`+ ${eur(f.fixed)}`} />
          <Line k="Total" v={eur(f.total)} />
        </View>
      )}
      <View style={{ marginTop: 8 }}>
        <Badge label="PROTECTION ACHETEURS" tone="dark" />
      </View>
      {/* Vendeur : toucher l'encadré ouvre son profil */}
      <SellerRow id={a.sellerId} card />
      {/* Toutes les informations saisies lors de la mise en vente */}
      {articleDetails(a).map((g) => (
        <View key={g.title} style={{ marginTop: 14, backgroundColor: colors.white, borderRadius: 12, padding: 12 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 4 }}>{g.title}</Text>
          {g.rows.map((r) => <Line key={r.label} k={r.label} v={r.value} />)}
        </View>
      ))}
      {a.description ? (
        <View style={{ marginTop: 14, backgroundColor: colors.white, borderRadius: 12, padding: 12 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 6 }}>Description</Text>
          <Text style={{ lineHeight: 20 }}>{a.description}</Text>
        </View>
      ) : null}
      {deal && (
        <View style={{ backgroundColor: colors.successBg, borderRadius: 12, padding: 12, marginTop: 14 }}>
          <Text style={{ fontWeight: '800', color: colors.successText }}>Ton prix convenu : {eur(deal.amount!)}</Text>
          <Text style={{ color: colors.successText }}>Réservé pour toi, à payer sous {timeLeft(deal)}. Les autres membres ne le voient pas.</Text>
        </View>
      )}
      {!mine && !sold && (
        <Button label={`Poser une question à ${seller.name}`} kind="outline" style={{ marginTop: 14 }} onPress={() => requireAuth(() => router.push(`/chat/${openConversation(a.id)}`))} />
      )}
      <Text style={{ color: colors.grey, fontSize: 12, marginTop: 14 }}>
        Achat entre particuliers : pas de droit de rétractation ni de garantie légale de conformité ; garantie des vices cachés applicable. Les achats via « Acheter » sont couverts par la Protection acheteurs.
      </Text>

      {fromSeller.length > 0 && (
        <>
          <SectionHeader title={`Les articles de ${seller.name}`} action="Voir tout" onAction={() => router.push(`/member/${seller.id}`)} />
          <ArticleCarousel items={fromSeller} />
        </>
      )}

      {similar.length > 0 && (
        <>
          <SectionHeader title="Articles similaires" />
          <ArticleCarousel items={similar} />
        </>
      )}
    </ScrollView>

      {/* Barre fixe en bas : prix + actions, toujours visibles pendant le défilement */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line }}>
        {sold ? (
          // Vendu : l'acheteur et le vendeur retrouvent la commande, les autres voient seulement « Vendu ».
          boughtByMe || mine ? (
            <Button label={boughtByMe ? 'Suivre ma commande' : 'Voir la vente'} kind="dark" style={{ flex: 1 }} onPress={() => router.push('/orders')} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12 }}>
              <Text style={{ fontWeight: '800', color: colors.grey }}>Article vendu · {eur(a.price)}</Text>
            </View>
          )
        ) : mine ? (
          <Button label="Modifier mon annonce" style={{ flex: 1 }} onPress={() => router.push(`/edit-listing/${a.id}`)} />
        ) : (
          <>
            <View style={{ minWidth: 80 }}>
              <Text style={{ fontWeight: '800', fontSize: 18 }}>{eur(deal ? deal.amount! : a.price)}</Text>
              <Text style={{ color: colors.grey, fontSize: 11 }}>{deal ? 'Prix convenu' : `${eur(f.total)} avec frais`}</Text>
            </View>
            {!deal && (
              <Button label="Offre" kind="outline" style={{ flex: 1, paddingVertical: 12 }} onPress={() => requireAuth(() => router.push(`/chat/${openConversation(a.id)}?offer=1`))} />
            )}
            <Button label="Acheter" style={{ flex: 1.4, paddingVertical: 12 }} onPress={() => requireAuth(() => router.push(`/checkout/${a.id}`))} />
          </>
        )}
      </View>
    </View>
  );
}
