// Carte « commission » au format des fiches articles : créateur en haut, photo d'exemple,
// service, tarif « à partir de ». Ouvre le profil du créateur sur l'onglet Commissions.
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from './Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Member } from '../data/mock';
import { isVerifiedPro, MyCommissions, Service, servicePriceLabel } from '../lib/commissions';
import { MiniAvatar } from './ui';
import { CreatorSeal, isCreator } from './CreatorSeal';
import { colors, radius } from '../theme';

export type CommissionOffer = { m: Member; service?: Service; details: MyCommissions | null; others: number };

// Une carte par service des créateurs ouverts (un créateur sans service détaillé : une carte générale).
export function commissionOffers(creators: Member[], detailsOf: (id: string) => MyCommissions | null): CommissionOffer[] {
  return creators.flatMap((m) => {
    const details = detailsOf(m.id);
    const services = details?.services ?? [];
    if (!services.length) return [{ m, details, others: 0 }];
    return services.map((service) => ({ m, service, details, others: services.length - 1 }));
  });
}

export function CommissionCard({ offer: { m, service, details } }: { offer: CommissionOffer }) {
  const photo = service?.photos[0];
  const price = service ? servicePriceLabel(service, true) : details?.startingPrice ? `Dès ${details.startingPrice} €` : '';
  const pro = details ? isVerifiedPro(details) : false;
  // Un service ouvre sa fiche commission (comme une fiche article) ; sans service détaillé, le profil du créateur.
  const open = () => (service
    ? router.push({ pathname: '/commission/[id]', params: { id: service.id } })
    : router.push({ pathname: '/member/[id]', params: { id: m.id, tab: 'commissions' } }));
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${service?.name ?? 'Commissions'} par ${m.name}${price ? `, ${price}` : ''}`} style={{ flex: 1, margin: 6, minWidth: 150 }}>
      {/* Créateur, comme le vendeur sur une fiche article */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <MiniAvatar m={m} size={22} />
        <Text style={{ fontSize: 12, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>{m.name}</Text>
        {isCreator(m) && <CreatorSeal size={16} />}
      </View>

      {/* Photo d'exemple du service (sinon, visuel palette) */}
      <View style={{ aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: photo?.tone ?? colors.red, alignItems: 'center', justifyContent: 'center' }}>
        {photo?.uri ? (
          <Image source={{ uri: photo.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
        ) : (
          <Ionicons name="color-palette-outline" size={36} color="rgba(255,255,255,0.85)" />
        )}
        <View style={{ position: 'absolute', left: 8, top: 8, flexDirection: 'row', gap: 4 }}>
          <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.green }}>
            <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>OUVERT</Text>
          </View>
          {pro && (
            <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.dark }}>
              <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>PRO</Text>
            </View>
          )}
        </View>
        {m.reviews > 0 && (
          <View style={{ position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Ionicons name="star" size={12} color={colors.dark} />
            <Text style={{ fontSize: 12, fontWeight: '700' }}>{m.rating}</Text>
          </View>
        )}
      </View>

      <Text style={{ fontWeight: '700', marginTop: 8 }} numberOfLines={1}>{service?.name ?? 'Créations sur mesure'}</Text>
      <Text style={{ color: colors.grey, fontSize: 12 }} numberOfLines={1}>{service?.delay ? `Délai : ${service.delay}` : 'Commission sur mesure'}</Text>
      <Text style={{ fontWeight: '800', fontSize: 16 }}>{price || 'Sur devis'}</Text>
    </Pressable>
  );
}
