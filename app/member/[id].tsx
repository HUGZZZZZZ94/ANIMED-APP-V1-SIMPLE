import { useState } from 'react';
import { NotFound } from '../../src/components/ScreenStates';
import { FlatList, Modal, ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../src/components/Pressable';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Article, Member, memberById, findMember } from '../../src/data/mock';
import { Review, reviewsOf } from '../../src/data/reviews';
import { reviewsForSeller, useOrders } from '../../src/lib/orders';
import { commissionDetailsOf, formatSiret, isVerifiedPro, servicePriceLabel, slotsLabel, useMyCommissions } from '../../src/lib/commissions';
import { BlogPost, lastActivity, postsOf, useBlog } from '../../src/lib/blog';
import { BlogPostCard } from '../../src/components/BlogPostCard';
import { SharePreviewSheet } from '../../src/components/SharePreviewSheet';
import { CreatorBadge, isCreator } from '../../src/components/CreatorSeal';
import { useProfileVersion } from '../../src/lib/profile';
import { PhotoStrip } from '../../src/components/PhotoPicker';
import { ArticleCard, Badge, Button, headerRightStyle, useHomeFallback } from '../../src/components/ui';
import { ProfileHeader } from '../../src/components/ProfileHeader';
import { colors, radius, fonts } from '../../src/theme';
import { followerCount, toggleFollow, useSocial } from '../../src/lib/social';
import { requireAuth, useAuth } from '../../src/lib/auth';
import { tapHaptic } from '../../src/lib/haptics';
import { useOnSale } from '../../src/lib/availability';

type Tab = 'listings' | 'reviews' | 'commissions' | 'blog' | 'about';

// Profil d'un membre : nom en haut de l'écran, bannière + photo, infos,
// puis trois onglets : Annonces, Évaluations, À propos.
export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useProfileVersion();
  const member = findMember(id);
  if (!member) return <NotFound title="Membre introuvable" message="Ce profil n’existe pas." />;
  // Compte supprimé : plus aucune donnée de profil affichée.
  if (member.deleted) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <Stack.Screen options={{ title: 'Membre supprimé' }} />
        <Ionicons name="person-remove-outline" size={40} color={colors.grey} />
        <Text style={{ fontFamily: fonts.display, fontSize: 20, textAlign: 'center' }}>Ce compte a été supprimé</Text>
        <Button label="Retour à l'accueil" onPress={() => router.navigate('/')} />
      </View>
    );
  }
  return <MemberProfile />;
}

function MemberProfile() {
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const base = memberById(id);
  // Évaluations laissées après les commandes (dont automatiques) : s'ajoutent au nombre d'avis et à la note.
  const orderReviews = reviewsForSeller(useOrders(), base.id);
  const total = base.reviews + orderReviews.length;
  const m: Member = total === base.reviews ? base : {
    ...base,
    reviews: total,
    rating: Math.round(((base.rating * base.reviews + orderReviews.reduce((s, r) => s + r.rating, 0)) / total) * 10) / 10,
  };
  const social = useSocial();
  const user = useAuth();
  const followed = user ? social.followed : []; // sans compte : on ne suit personne
  const isMe = user?.memberId === id; // mon propre profil : menu ⋯ (modifier, partager) au lieu de Suivre
  useProfileVersion(); // se met à jour après « Modifier mon profil »
  const homeFallback = useHomeFallback();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sharing, setSharing] = useState(false); // aperçu avant partage
  const following = followed.includes(m.id);
  const list = useOnSale().filter((a) => a.sellerId === id); // annonces encore en vente
  const posts = postsOf(useBlog(), base.id);
  // En-tête : nom du membre + bouton Partager (son profil et tous ses articles).
  const screenOptions = {
    ...homeFallback, // lien direct : bouton « Accueil » à la place de la flèche retour
    title: m.name,
    headerRight: () =>
      isMe ? (
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Options de mon profil" style={headerRightStyle}>
          <Ionicons name="ellipsis-horizontal" size={24} color={colors.dark} />
        </Pressable>
      ) : (
        <Pressable onPress={() => setSharing(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Partager le profil de ${m.name}`} style={headerRightStyle}>
          <Ionicons name="share-outline" size={24} color={colors.dark} />
        </Pressable>
      ),
  };
  const reviews = [...orderReviews, ...reviewsOf(base.id)];
  const [reviewSort, setReviewSort] = useState<ReviewSort>('recent');
  const sortedReviews = sortReviews(reviews, reviewSort);
  const [tab, setTab] = useState<Tab>(initialTab === 'reviews' || initialTab === 'about' || initialTab === 'commissions' || initialTab === 'blog' ? initialTab : 'listings');

  // Nombre de commissions (services) proposées par le membre.
  const serviceCount = commissionDetailsOf(m.id, useMyCommissions())?.services.length ?? 0;
  const tabs: { key: Tab; label: string }[] = [
    { key: 'listings', label: `Annonces (${list.length})` },
    { key: 'reviews', label: `Évaluations (${m.reviews})` },
    { key: 'commissions', label: serviceCount ? `Commissions (${serviceCount})` : 'Commissions' },
    { key: 'blog', label: `Blog (${posts.length})` },
    { key: 'about', label: 'À propos' },
  ];

  const header = (
    <View style={{ marginBottom: 12 }}>
      <ProfileHeader member={m} />
      <View style={{ alignItems: 'center', paddingHorizontal: 16 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 22, marginTop: 10 }}>{m.name}</Text>
        {m.username ? <Text style={{ color: colors.grey }}>@{m.username}</Text> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 6 }}>
          {isCreator(m) ? <CreatorBadge /> : <Badge label={m.status.toUpperCase()} tone="red" />}
          {m.commissions && (
            // Toucher le badge ouvre l'onglet Commissions du profil.
            <Pressable onPress={() => setTab('commissions')} accessibilityRole="button" accessibilityLabel={`Commissions ouvertes${serviceCount ? ` : ${serviceCount} proposée${serviceCount > 1 ? 's' : ''}` : ''}, voir les services`} hitSlop={6}>
              <Badge label={serviceCount ? `${serviceCount} COMMISSION${serviceCount > 1 ? 'S' : ''} · OUVERT ›` : 'COMMISSIONS · OUVERT ›'} tone="dark" />
            </Pressable>
          )}
        </View>
        <Text style={{ marginTop: 8 }}>
          {m.reviews ? `★ ${m.rating} (${m.reviews} avis)` : 'Pas encore d’évaluations'} · {followerCount(m, followed)} abonnés
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {isMe ? (
            <Button label="Modifier mon profil" kind="outline" style={{ paddingHorizontal: 24 }} onPress={() => router.push('/edit-profile')} />
          ) : (
            <Button label={following ? 'Suivi ✓' : 'Suivre'} kind={following ? 'outline' : 'dark'} style={{ paddingHorizontal: 24 }} onPress={() => requireAuth(() => { tapHaptic(); toggleFollow(m.id); })} />
          )}
        </View>

        {/* Menu ⋯ de mon profil */}
        <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={() => setMenuOpen(false)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={() => setMenuOpen(false)} accessibilityLabel="Fermer" />
          <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20, paddingBottom: 36 }}>
            <MenuItem icon="create-outline" label="Modifier mon profil" onPress={() => { setMenuOpen(false); router.push('/edit-profile'); }} />
            <MenuItem icon="share-outline" label="Partager mon profil" onPress={() => { setMenuOpen(false); setSharing(true); }} />
            <MenuItem icon="close" label="Annuler" onPress={() => setMenuOpen(false)} />
          </View>
        </Modal>
        <SharePreviewSheet m={m} mine={isMe} visible={sharing} onClose={() => setSharing(false)} />
      </View>

      {/* Onglets */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 20, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 16, minWidth: '100%' }}>
      <View style={{ flexDirection: 'row', flexGrow: 1, borderBottomWidth: 1, borderColor: colors.line }}>
        {tabs.map((t) => {
          const on = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{ flexGrow: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 3, borderColor: on ? colors.red : 'transparent', marginBottom: -1 }}
            >
              <Text style={{ fontWeight: '800', fontSize: 14, color: on ? colors.red : colors.grey }} numberOfLines={1}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      </ScrollView>
    </View>
  );

  // Une seule liste pour tout l'écran : l'en-tête défile avec le contenu de l'onglet.
  if (tab === 'listings') {
    return (
      <>
        <Stack.Screen options={screenOptions} />
        <FlatList<Article>
          key="listings"
          data={list}
          numColumns={2}
          keyExtractor={(a) => a.id}
          style={{ backgroundColor: colors.cream }}
          contentContainerStyle={{ paddingBottom: 40 }}
          columnWrapperStyle={{ paddingHorizontal: 12 }}
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <View style={{ flex: 1, maxWidth: '50%' }}>
              <ArticleCard a={item} showSeller={false} />
            </View>
          )}
          ListEmptyComponent={<Empty icon="pricetags-outline" text="Aucun article en vente pour le moment." />}
        />
      </>
    );
  }
  if (tab === 'reviews') {
    return (
      <>
        <Stack.Screen options={screenOptions} />
        <FlatList<Review>
          key="reviews"
          data={sortedReviews}
          keyExtractor={(r) => r.id}
          style={{ backgroundColor: colors.cream }}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            <>
              {header}
              {m.reviews > 0 && <RatingSummary m={m} shown={reviews.length} />}
              {reviews.length > 1 && <ReviewSortChips value={reviewSort} onChange={setReviewSort} />}
            </>
          }
          renderItem={({ item }) => <ReviewCard r={item} />}
          ListEmptyComponent={<Empty icon="star-outline" text="Pas encore d’évaluations." />}
        />
      </>
    );
  }
  if (tab === 'blog') {
    return (
      <>
        <Stack.Screen options={screenOptions} />
        <FlatList<BlogPost>
          key="blog"
          data={posts}
          keyExtractor={(p) => p.id}
          style={{ backgroundColor: colors.cream }}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            <>
              {header}
              {posts.length > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginBottom: 12 }}>
                  <Ionicons name="pulse-outline" size={16} color={colors.green} />
                  <Text style={{ color: colors.green, fontWeight: '700' }}>Actif·ve : dernière publication {lastActivity(posts[0].at)}</Text>
                </View>
              )}
            </>
          }
          renderItem={({ item }) => <View style={{ marginHorizontal: 16, marginBottom: 12 }}><BlogPostCard post={item} /></View>}
          ListEmptyComponent={<Empty icon="newspaper-outline" text="Aucune publication pour le moment." />}
        />
      </>
    );
  }
  if (tab === 'commissions') {
    return (
      <>
        <Stack.Screen options={screenOptions} />
        <ScrollView key="commissions" style={{ backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 40 }}>
          {header}
          <Commissions m={m} specialities={[...new Set(list.map((a) => a.category))]} />
        </ScrollView>
      </>
    );
  }
  return (
    <>
      <Stack.Screen options={screenOptions} />
      <ScrollView key="about" style={{ backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 40 }}>
        {header}
        <About m={m} listings={list.length} followers={followerCount(m, followed)} />
      </ScrollView>
    </>
  );
}

// Onglet Commissions : statut, spécialités et déroulé d'une commande sur mesure.
// ANIMED met seulement en relation : pas de paiement ni de suivi de commande pour une commission.
const STEPS = [
  'Décris ton projet : personnage, références, mesures et budget.',
  'Le créateur accepte ou refuse ta demande.',
  'Vous échangez dans la conversation pour fixer les détails, le prix et le délai.',
  'La réalisation et le paiement se règlent directement entre vous, en dehors d’ANIMED.',
];
function Commissions({ m, specialities: fromListings }: { m: Member; specialities: string[] }) {
  // Mon propre profil : statut et détails viennent de « Mes commissions ».
  const details = commissionDetailsOf(m.id, useMyCommissions());
  const isMe = useAuth()?.memberId === m.id; // pas de demande à soi-même
  const open = details ? details.open : !!m.commissions;
  const services = details?.services ?? [];
  // Demande depuis la carte d'un service : ce service est pré-sélectionné dans le formulaire.
  const requestCommission = (service?: string) => router.push({ pathname: '/commission-request/[id]', params: service ? { id: m.id, service } : { id: m.id } });
  const canRequest = open && !isMe;
  return (
    <View style={{ marginHorizontal: 16, gap: 12 }}>
      <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: open ? colors.green : colors.red, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={open ? 'color-palette' : 'lock-closed-outline'} size={28} color={colors.cream} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.cream }}>{open ? 'Commissions ouvertes' : 'Commissions fermées'}</Text>
          <Text style={{ color: colors.cream, marginTop: 2 }}>
            {open ? `${m.name} accepte les créations sur mesure.` : `${m.name} n’accepte pas de commandes sur mesure pour le moment.`}
          </Text>
        </View>
      </View>
      {/* Sans service détaillé : demande générale, visible tout de suite (sinon, un bouton par service) */}
      {canRequest && services.length === 0 && <Button label="Demander une commission" icon="color-palette-outline" onPress={() => requestCommission()} />}

      {/* Statut du créateur : professionnel (avec SIRET) ou particulier */}
      {details && (
        isVerifiedPro(details) ? (
          <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="briefcase" size={20} color={colors.red} />
              <Text style={{ fontWeight: '800', flex: 1 }}>{details.pro.businessName}</Text>
              <Badge label="PROFESSIONNEL" tone="red" />
            </View>
            <Text style={{ color: colors.grey, fontSize: 14 }}>{details.pro.legalForm} · SIRET {formatSiret(details.pro.siret)}</Text>
            <Text style={{ color: colors.grey, fontSize: 12, lineHeight: 17 }}>
              Commission auprès d’un professionnel : tu bénéficies des droits du consommateur (facture, garantie légale de conformité).
            </Text>
          </View>
        ) : (
          <View style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="person-outline" size={20} color={colors.grey} />
            <Text style={{ flex: 1, color: colors.grey }}><Text style={{ fontWeight: '800', color: colors.dark }}>Particulier</Text> · commissions réalisées à titre non professionnel</Text>
          </View>
        )
      )}


      {/* Services avec photos d'exemple ; à défaut, catégories des annonces du membre */}
      {services.map((s) => (
        <View key={s.id} style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 8 }}>
          {/* Le nom ouvre la fiche commission (photos en grand, détails, services similaires) */}
          <Pressable onPress={() => router.push({ pathname: '/commission/[id]', params: { id: s.id } })} accessibilityRole="link" accessibilityLabel={`Voir la fiche ${s.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, flex: 1 }}>{s.name}</Text>
            <Text style={{ color: colors.red, fontWeight: '700', fontSize: 14 }}>Voir la fiche</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.red} />
          </Pressable>
          {servicePriceLabel(s) ? <Text style={{ color: colors.red, fontWeight: '700' }}>Budget : {servicePriceLabel(s)}</Text> : null}
          {s.delay ? <Text><Text style={{ fontWeight: '800' }}>Délai de réalisation : </Text>{s.delay}</Text> : null}
          {slotsLabel(s) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="people-outline" size={16} color={colors.dark} />
              <Text style={{ fontWeight: '700' }}>{slotsLabel(s)}</Text>
            </View>
          ) : null}
          {s.description ? <Text style={{ lineHeight: 20 }}>{s.description}</Text> : null}
          {s.photos.length > 0 && <PhotoStrip photos={s.photos} size={110} />}
          {canRequest && <Button label="Demander ce service" icon="color-palette-outline" size="sm" onPress={() => requestCommission(s.name)} style={{ marginTop: 4 }} />}
        </View>
      ))}
      {open && services.length === 0 && fromListings.length > 0 && (
        <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ fontWeight: '800', marginBottom: 8 }}>Spécialités</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {fromListings.map((s) => <Badge key={s} label={s.toUpperCase()} tone="dark" />)}
          </View>
        </View>
      )}

      {/* Pas de commissions : message explicite + lien vers les créateurs ouverts */}
      {!open && (
        <View style={{ alignItems: 'center', gap: 8, padding: 20, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <Ionicons name="color-palette-outline" size={32} color={colors.grey} />
          <Text style={{ fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{m.name} ne propose pas de commissions pour le moment</Text>
          <Text style={{ color: colors.grey, textAlign: 'center', lineHeight: 20 }}>
            Tu peux suivre ce membre pour ne rien manquer de ses prochaines créations, ou découvrir les créateurs qui acceptent les commandes sur mesure.
          </Text>
          <Button label="Voir les créateurs ouverts" onPress={() => router.navigate('/commissions')} style={{ marginTop: 6, paddingHorizontal: 24 }} />
        </View>
      )}

      {open && (
        <>
          <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 12 }}>
            <Text style={{ fontWeight: '800' }}>Comment ça marche</Text>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.cream, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
                </View>
                <Text style={{ flex: 1, lineHeight: 20 }}>{s}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

// Tri des évaluations.
type ReviewSort = 'recent' | 'oldest' | 'lowest';
const REVIEW_SORTS: { key: ReviewSort; label: string }[] = [
  { key: 'recent', label: 'Plus récentes' },
  { key: 'oldest', label: 'Plus anciennes' },
  { key: 'lowest', label: 'Plus basses' },
];
function sortReviews(list: Review[], sort: ReviewSort) {
  const byDate = (a: Review, b: Review) => b.at.localeCompare(a.at); // plus récente d'abord
  return [...list].sort((a, b) =>
    sort === 'recent' ? byDate(a, b) : sort === 'oldest' ? -byDate(a, b) : a.rating - b.rating || byDate(a, b),
  );
}
function ReviewSortChips({ value, onChange }: { value: ReviewSort; onChange: (s: ReviewSort) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginBottom: 12 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {REVIEW_SORTS.map((s) => {
        const on = value === s.key;
        return (
          <Pressable
            key={s.key}
            onPress={() => onChange(s.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
          >
            <Text style={{ fontWeight: '800', color: on ? colors.cream : colors.dark }}>{s.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function MenuItem({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={22} color={colors.dark} />
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }} accessibilityLabel={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'} size={size} color={colors.red} />
      ))}
    </View>
  );
}

function RatingSummary({ m, shown }: { m: Member; shown: number }) {
  return (
    <View style={{ marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Text style={{ fontSize: 36, fontFamily: fonts.display }}>{m.rating.toString().replace('.', ',')}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <Stars value={m.rating} size={18} />
        <Text style={{ color: colors.grey, fontSize: 12 }}>
          {m.reviews} avis{shown < m.reviews ? ` · ${shown} affichés` : ''}
        </Text>
      </View>
    </View>
  );
}

function ReviewCard({ r }: { r: Review }) {
  const author = memberById(r.authorId);
  return (
    <View style={{ marginHorizontal: 16, marginBottom: 10, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 6 }}>
      <Pressable onPress={() => router.push(`/member/${author.id}`)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.cream, fontWeight: '800' }}>{author.name[0]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800' }}>{author.name}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{r.date}</Text>
        </View>
        <Stars value={r.rating} />
      </Pressable>
      {r.auto && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="time-outline" size={14} color={colors.grey} />
          <Text style={{ color: colors.grey, fontSize: 12, fontWeight: '700' }}>Évaluation automatique</Text>
        </View>
      )}
      <Text style={{ lineHeight: 20 }}>{r.text}</Text>
    </View>
  );
}

function About({ m, listings, followers }: { m: Member; listings: number; followers: number }) {
  const rows: { icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
    m.city ? { icon: 'location-outline', label: m.city } : null,
    m.since ? { icon: 'calendar-outline', label: `Membre depuis ${m.since}` } : null,
    { icon: 'ribbon-outline', label: m.status },
    { icon: 'pricetags-outline', label: `${listings} annonce${listings > 1 ? 's' : ''} en ligne` },
    { icon: 'people-outline', label: `${followers} abonné${followers > 1 ? 's' : ''}` },
    { icon: 'color-palette-outline', label: m.commissions ? 'Commissions ouvertes : accepte les créations sur mesure' : 'Commissions fermées' },
  ].filter((x): x is { icon: keyof typeof Ionicons.glyphMap; label: string } => !!x);
  return (
    <View style={{ marginHorizontal: 16, gap: 12 }}>
      <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ fontWeight: '800', marginBottom: 6 }}>Bio</Text>
        <Text style={{ color: m.bio ? colors.dark : colors.grey, lineHeight: 20 }}>{m.bio || 'Ce membre n’a pas encore écrit de bio.'}</Text>
      </View>
      <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 12 }}>
        {rows.map((r) => (
          <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={r.icon} size={20} color={colors.red} />
            <Text style={{ flex: 1 }}>{r.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Empty({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
      <Ionicons name={icon} size={32} color={colors.grey} />
      <Text style={{ color: colors.grey, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

