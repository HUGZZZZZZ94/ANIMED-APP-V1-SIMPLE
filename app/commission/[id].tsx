// Fiche commission : même fonctionnement que la fiche article, pour un service d'un créateur.
// Photos d'exemple (galerie), nom, budget, créateur, détails, description, puis les autres services
// du créateur et des services similaires ; barre fixe en bas avec « Demander ce service ».
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { memberById } from '../../src/data/mock';
import { PhotoGallery } from '../../src/components/PhotoGallery';
import { Badge, Button, HomeFallback, SectionHeader, SellerRow } from '../../src/components/ui';
import { CommissionCard, commissionOffers, CommissionOffer } from '../../src/components/CommissionCard';
import {
  commissionDetailsOf, commissionsOpen, findService, isVerifiedPro, openCommissionCreators, servicePriceLabel, slotsLabel, useMyCommissions,
} from '../../src/lib/commissions';
import { requireAuth, useAuth } from '../../src/lib/auth';
import { colors, radius, fonts } from '../../src/theme';

// Ligne « libellé : valeur » (comme sur la fiche article).
const Line = ({ k, v }: { k: string; v?: string }) => {
  if (!v) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 }}>
      <Text style={{ color: colors.grey }}>{k}</Text>
      <Text style={{ fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>{v}</Text>
    </View>
  );
};

// Rangée horizontale de cartes commission (comme ArticleCarousel).
function CommissionCarousel({ items }: { items: CommissionOffer[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4, marginHorizontal: -6 }}>
      {items.map((o) => (
        <View key={`${o.m.id}-${o.service?.id ?? 'all'}`} style={{ width: 170 }}>
          <CommissionCard offer={o} />
        </View>
      ))}
    </ScrollView>
  );
}

export default function CommissionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const mineState = useMyCommissions(); // suit mes services (ouverture, modifications)
  const user = useAuth();
  const found = findService(id, mineState);

  if (!found) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="color-palette-outline" size={48} color={colors.grey} />
        <Text style={{ fontWeight: '800', fontSize: 18, textAlign: 'center' }}>Cette commission n’est plus proposée</Text>
        <Text style={{ color: colors.grey, textAlign: 'center' }}>Le créateur l’a fermée ou retirée. Découvre les autres commissions ouvertes.</Text>
        <Button label="Voir les commissions" onPress={() => router.navigate('/commissions')} style={{ marginTop: 10, paddingHorizontal: 32 }} />
      </View>
    );
  }

  const { creatorId, service: s } = found;
  const creator = memberById(creatorId);
  const details = commissionDetailsOf(creatorId, mineState);
  const mine = user?.memberId === creatorId; // mon propre service : pas de demande, mais modification
  const open = commissionsOpen(creatorId) && !s.closed;
  const price = servicePriceLabel(s);
  const pro = details ? isVerifiedPro(details) : false;
  const detailsOf = (mid: string) => commissionDetailsOf(mid, mineState);
  // Les autres services du même créateur, puis le même service chez d'autres créateurs (hors moi).
  const fromCreator = commissionOffers([creator], detailsOf).filter((o) => o.service && o.service.id !== s.id);
  const similar = commissionOffers(openCommissionCreators().filter((m) => m.id !== creatorId), detailsOf)
    .filter((o) => o.service?.name === s.name)
    .slice(0, 10);
  const request = () => requireAuth(() => router.push({ pathname: '/commission-request/[id]', params: { id: creatorId, service: s.name } }));

  return (
    <View style={{ flex: 1 }}>
      <HomeFallback />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} style={{ backgroundColor: colors.cream }}>
        <View>
          <PhotoGallery photos={s.photos.flatMap((p) => (p.uri ? [p.uri] : []))} tone={s.photos[0]?.tone ?? colors.line} height={320} alt={s.name} />
          <View style={{ position: 'absolute', left: 12, top: 12 }}><Badge label="COMMISSION" tone="dark" /></View>
        </View>

        {!open && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.dark }}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.yellow} />
            <Text style={{ flex: 1, color: colors.white, fontWeight: '800' }}>
              {mine ? 'Ce service est fermé : les visiteurs ne le voient pas.' : `${creator.name} n’accepte pas de demandes pour le moment.`}
            </Text>
          </View>
        )}

        <Text style={{ fontSize: 22, fontFamily: fonts.display, marginTop: 14 }}>{s.name}</Text>
        <Text style={{ fontSize: 22, fontWeight: '800' }}>{price || 'Sur devis'}</Text>
        <Text style={{ color: colors.grey }}>Budget indicatif, à affiner avec {mine ? 'ton client' : creator.name} selon ton projet.</Text>
        {pro && <View style={{ marginTop: 8 }}><Badge label="PROFESSIONNEL" tone="dark" /></View>}

        {/* Créateur : toucher l'encadré ouvre son profil */}
        <SellerRow id={creatorId} card />

        {/* Détails du service */}
        <View style={{ marginTop: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 4 }}>Détails du service</Text>
          <Line k="Budget" v={price || 'Sur devis'} />
          <Line k="Délai de réalisation" v={s.delay} />
          <Line k="Places" v={slotsLabel(s)} />
          <Line k="Statut du créateur" v={pro ? 'Professionnel' : 'Particulier'} />
          <Line k="Photos d’exemple" v={s.photos.length ? String(s.photos.length) : undefined} />
        </View>

        {s.description ? (
          <View style={{ marginTop: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 6 }}>Description</Text>
            <Text style={{ lineHeight: 20 }}>{s.description}</Text>
          </View>
        ) : null}

        {/* Comment ça marche (CGU : la prestation et son paiement se règlent directement avec le créateur) */}
        <View style={{ marginTop: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>Comment ça marche</Text>
          {[
            'Envoie ta demande : ton projet, tes références, ton budget et ta date.',
            `${mine ? 'Tu réponds' : `${creator.name} répond`} : devis, questions, ajustements dans la conversation.`,
            'Vous vous mettez d’accord, puis la réalisation et le paiement se règlent directement entre vous.',
          ].map((t, i) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.cream, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1, lineHeight: 20 }}>{t}</Text>
            </View>
          ))}
        </View>
        <Text style={{ color: colors.grey, fontSize: 12, marginTop: 14 }}>
          ANIMED met en relation : la commission (acompte et solde) se paie directement au créateur, en dehors de la plateforme, et n’est pas couverte par la Protection acheteurs.
        </Text>

        {fromCreator.length > 0 && (
          <>
            <SectionHeader title={`Les autres services de ${creator.name}`} action="Voir tout" onAction={() => router.push({ pathname: '/member/[id]', params: { id: creatorId, tab: 'commissions' } })} />
            <CommissionCarousel items={fromCreator} />
          </>
        )}
        {similar.length > 0 && (
          <>
            <SectionHeader title="Commissions similaires" />
            <CommissionCarousel items={similar} />
          </>
        )}
      </ScrollView>

      {/* Barre fixe en bas : budget + action, toujours visibles pendant le défilement */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line }}>
        {mine ? (
          <Button label="Modifier mon service" style={{ flex: 1 }} onPress={() => router.push('/my-commissions')} />
        ) : !open ? (
          <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.pill }}>
            <Text style={{ fontWeight: '800', color: colors.grey }}>Commissions fermées</Text>
          </View>
        ) : (
          <>
            <View style={{ minWidth: 80, flexShrink: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 16 }} numberOfLines={1}>{servicePriceLabel(s, true) || 'Sur devis'}</Text>
              <Text style={{ color: colors.grey, fontSize: 11 }} numberOfLines={1}>{s.delay ? `Délai : ${s.delay}` : 'Budget indicatif'}</Text>
            </View>
            <Button label="Demander ce service" icon="color-palette-outline" style={{ flex: 1.6, paddingVertical: 12 }} onPress={request} />
          </>
        )}
      </View>
    </View>
  );
}
