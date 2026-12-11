import { ReactNode, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ProfileHeader } from '../../src/components/ProfileHeader';
import { Button } from '../../src/components/ui';
import { SignInPrompt } from '../../src/components/AuthGate';
import { memberById } from '../../src/data/mock';
import { canSell, useAccount } from '../../src/lib/account';
import { signOut, useAuth } from '../../src/lib/auth';
import { useMyCommissions } from '../../src/lib/commissions';
import { reviewsForSeller, useOrders } from '../../src/lib/orders';
import { useProfileVersion } from '../../src/lib/profile';
import { SharePreviewSheet } from '../../src/components/SharePreviewSheet';
import { useSocial } from '../../src/lib/social';
import { colors, radius, fonts } from '../../src/theme';
import { onSale } from '../../src/lib/availability';
import { useDrafts } from '../../src/lib/drafts';
import { receivedBy, useCommissionRequests } from '../../src/lib/commissionRequests';

type Icon = keyof typeof Ionicons.glyphMap;

// Mon profil :
// 1. en-tête (bannière, photo, nom, bio) → touche pour voir ma page publique ;
// 2. chiffres clés (annonces, abonnés, note, favoris) ;
// 3. actions rapides (mes annonces, modifier, partager) ;
// 4. rappel « Complète ton compte » si l'adresse ou le compte Stripe manquent ;
// 5. rubriques regroupées en cartes : achats et ventes, espace créateur, mon compte, aide et informations.
export default function Profile() {
  const user = useAuth();
  const drafts = useDrafts(user?.memberId); // annonces commencées, pas encore publiées
  const [sharing, setSharing] = useState(false); // aperçu avant partage du profil
  const commissionRequests = useCommissionRequests();
  const newRequests = user ? receivedBy(commissionRequests, user.memberId).filter((r) => r.status === 'new').length : 0; // demandes en attente de réponse
  const account = useAccount();
  const social = useSocial();
  const orders = useOrders();
  const commissions = useMyCommissions();
  useProfileVersion(); // photo, bannière et bio à jour après « Modifier mon profil »

  if (!user) {
    return (
      <SignInPrompt
        icon="person-outline"
        title="Bienvenue sur ANIMED"
        text="Connecte-toi ou crée ton compte pour acheter, vendre, liker des articles et suivre des membres."
        footer={
          // Sans compte : l'aide et les informations restent accessibles (obligation légale pour les mentions et les cookies).
          <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
            <InfoGroup />
          </View>
        }
      />
    );
  }

  const me = memberById(user.memberId);
  const myListings = onSale().filter((a) => a.sellerId === me.id).length; // annonces en vente
  const extraReviews = reviewsForSeller(orders, me.id);
  const reviewCount = me.reviews + extraReviews.length;
  const rating = reviewCount ? (me.rating * me.reviews + extraReviews.reduce((s, r) => s + r.rating, 0)) / reviewCount : 0;
  const pendingOrders = orders.orders.filter((o) => o.status !== 'Terminée' && o.status !== 'Annulée').length;
  const ready = canSell(account);

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* 1. En-tête : touche pour ouvrir ma page publique (Annonces, Évaluations, À propos…) */}
      <Pressable onPress={() => router.push(`/member/${me.id}`)} accessibilityRole="button" accessibilityLabel="Voir mon profil public" style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
        <ProfileHeader member={me} />
        <View style={{ alignItems: 'center', paddingHorizontal: 24, marginTop: 10 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22 }}>{me.name}</Text>
          <Text style={{ color: colors.grey, marginTop: 2 }}>@{user.username} · {me.status}</Text>
          {me.bio ? <Text style={{ textAlign: 'center', marginTop: 8, lineHeight: 20 }} numberOfLines={3}>{me.bio}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 6 }}>
            <Text style={{ color: colors.red, fontWeight: '800' }}>Voir mon profil public</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.red} />
          </View>
        </View>
      </Pressable>

      {/* 2. Chiffres clés */}
      <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingVertical: 14 }}>
        <Stat value={String(myListings)} label="Annonces" onPress={() => router.push('/my-listings')} />
        <Stat value={String(me.followers)} label="Abonnés" />
        <Stat value={reviewCount ? `★ ${rating.toFixed(1)}` : '–'} label={`${reviewCount} avis`} onPress={() => router.push({ pathname: '/member/[id]', params: { id: me.id, tab: 'reviews' } })} />
        <Stat value={String(social.liked.length)} label="Favoris" onPress={() => router.push('/favorites')} />
      </View>

      {/* 3. Actions rapides */}
      <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 12 }}>
        <QuickAction icon="pricetags-outline" label="Mes annonces" onPress={() => router.push('/my-listings')} />
        <QuickAction icon="document-text-outline" label="Brouillons" count={drafts.length} onPress={() => router.push('/drafts')} />
        <QuickAction icon="create-outline" label="Modifier" onPress={() => router.push('/edit-profile')} />
        <QuickAction icon="share-social-outline" label="Partager" onPress={() => setSharing(true)} />
      </View>

      {/* 4. Rappel : il faut une adresse et un compte Stripe pour vendre */}
      {!ready && (
        <Pressable
          onPress={() => router.push(account.address ? '/payment-account' : '/address')}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 16, padding: 14, borderRadius: radius.md, backgroundColor: colors.warningBg, borderWidth: 1, borderColor: colors.yellow }}
        >
          <Ionicons name="alert-circle-outline" size={26} color={colors.dark} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800' }}>Complète ton compte pour vendre</Text>
            <Text style={{ color: colors.grey, marginTop: 2, fontSize: 14 }}>
              {!account.address && !account.stripe.connected
                ? 'Il manque ton adresse de livraison et ton compte Stripe.'
                : !account.address ? 'Il manque ton adresse de livraison.' : 'Il manque ton compte Stripe.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.dark} />
        </Pressable>
      )}

      {/* 5. Rubriques */}
      <View style={{ paddingHorizontal: 16 }}>
        <Group title="Mes achats et ventes">
          <Item icon="cube-outline" label="Historique de ventes et achats" badge={pendingOrders ? `${pendingOrders} en cours` : undefined} onPress={() => router.push('/orders')} />
          <Item icon="pricetag-outline" label="Mes offres" onPress={() => router.push('/offers')} />
          <Item icon="heart-outline" label="Mes favoris" right={String(social.liked.length)} onPress={() => router.push('/favorites')} />
          <Item icon="options-outline" label="Personnaliser mes recherches" onPress={() => router.push('/preferences')} last />
        </Group>

        <Group title="Espace créateur">
          <Item
            icon="color-palette-outline"
            label="Mes commissions"
            badge={commissions.open ? 'Ouvertes' : 'Fermées'}
            badgeColor={commissions.open ? colors.green : colors.red}
            onPress={() => router.push('/my-commissions')}
          />
          <Item
            icon="mail-outline"
            label="Demandes de commission"
            badge={newRequests ? `${newRequests} nouvelle${newRequests > 1 ? 's' : ''}` : undefined}
            onPress={() => router.push('/commission-requests')}
          />
          <Item icon="newspaper-outline" label="Mon blog" onPress={() => router.push('/my-blog')} last />
        </Group>

        <Group title="Mon compte">
          <Item icon="home-outline" label="Adresse de livraison" done={!!account.address} onPress={() => router.push('/address')} />
          <Item icon="card-outline" label="Compte Stripe" done={account.stripe.connected} onPress={() => router.push('/payment-account')} />
          <Item icon="settings-outline" label="Paramètres" onPress={() => router.push('/settings')} last />
        </Group>

        <InfoGroup />

        <Button label="Se déconnecter" kind="outline" onPress={signOut} style={{ marginTop: 24 }} />
        <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 12 }}>
          Membre depuis {me.since ?? '2025'}{me.city ? ` · ${me.city}` : ''}
        </Text>
      </View>
      <SharePreviewSheet m={me} mine visible={sharing} onClose={() => setSharing(false)} />
    </ScrollView>
  );
}

// Aide et informations : affichées avec ou sans compte.
function InfoGroup() {
  return (
    <Group title="Aide et informations">
      <Item icon="help-circle-outline" label="Centre d’aide" onPress={() => router.push('/help')} />
      <Item icon="storefront-outline" label="Notre plateforme" onPress={() => router.push('/platform')} />
      <Item icon="information-circle-outline" label="À propos de nous" onPress={() => router.push('/about')} />
      <Item icon="shield-half-outline" label="Paramètres des cookies" onPress={() => router.push('/cookies')} />
      <Item icon="document-text-outline" label="Informations légales" onPress={() => router.push('/legal')} last />
    </Group>
  );
}

function Stat({ value, label, onPress }: { value: string; label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontWeight: '800', fontSize: 18 }}>{value}</Text>
      <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }}>{label}</Text>
    </Pressable>
  );
}

function QuickAction({ icon, label, count, onPress }: { icon: Icon; label: string; count?: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: radius.md, backgroundColor: pressed ? colors.line : colors.white, borderWidth: 1, borderColor: colors.line })}
    >
      <View>
        <Ionicons name={icon} size={22} color={colors.red} />
        {!!count && (
          <View style={{ position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>{count}</Text>
          </View>
        )}
      </View>
      <Text style={{ fontWeight: '700', fontSize: 14, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={{ fontWeight: '700', color: colors.grey, fontSize: 12, letterSpacing: 0.5, marginBottom: 8, marginLeft: 4 }}>{title.toUpperCase()}</Text>
      <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function Item({ icon, label, onPress, right, badge, badgeColor, done, last }: {
  icon: Icon; label: string; onPress: () => void; right?: string; badge?: string; badgeColor?: string; done?: boolean; last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 14,
        borderBottomWidth: last ? 0 : 1, borderColor: colors.line, backgroundColor: pressed ? colors.line : 'transparent',
      })}
    >
      <Ionicons name={icon} size={22} color={colors.red} />
      <Text style={{ flex: 1, fontSize: 16 }}>{label}</Text>
      {badge ? (
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: badgeColor ?? colors.red }}>
          <Text style={{ color: colors.white, fontSize: 12, fontWeight: '700' }}>{badge}</Text>
        </View>
      ) : null}
      {done !== undefined ? (
        <Ionicons name={done ? 'checkmark-circle' : 'alert-circle'} size={20} color={done ? colors.green : colors.warning} accessibilityLabel={done ? 'Renseigné' : 'À compléter'} />
      ) : null}
      {right ? <Text style={{ color: colors.grey }}>{right}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.grey} />
    </Pressable>
  );
}
