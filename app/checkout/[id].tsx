import { ReactNode, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { successHaptic } from '../../src/lib/haptics';
import { Pressable } from '../../src/components/Pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { articleById, memberById } from '../../src/data/mock';
import { Button, Photo } from '../../src/components/ui';
import { AuthGate } from '../../src/components/AuthGate';
import { Address, formatAddress, useAccount } from '../../src/lib/account';
import { useAuth } from '../../src/lib/auth';
import { useAvailability } from '../../src/lib/availability';
import { placeOrder } from '../../src/lib/orders';
import { buyerFees, eur } from '../../src/lib/pricing';
import { RelayPoint, relayPointsNear } from '../../src/lib/relay';
import { WEIGHT_BRACKETS } from '../../src/lib/shipping';
import { agreedPriceFor, useStore } from '../../src/lib/store';
import { colors, radius } from '../../src/theme';

type PayMethod = 'card' | 'apple' | 'google';
type Billing = Pick<Address, 'fullName' | 'street' | 'zip' | 'city' | 'country'>;
const EMPTY_BILLING: Billing = { fullName: '', street: '', zip: '', city: '', country: 'France' };

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Carte bancaire : contrôles de forme uniquement (le vrai contrôle est fait par Stripe).
const digits = (s: string) => s.replace(/\D/g, '');
const formatCardNumber = (s: string) => digits(s).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
const formatExpiry = (s: string) => { const d = digits(s).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
function luhnOk(num: string) {
  const d = digits(num);
  if (d.length < 13) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
function expiryOk(exp: string) {
  const m = /^(\d{2})\/(\d{2})$/.exec(exp);
  if (!m) return false;
  const month = Number(m[1]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const year = 2000 + Number(m[2]);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}
// Codes promo de démonstration (à remplacer par la vérification côté serveur).
// La réduction s'applique au prix de l'article uniquement (pas aux frais ni à la livraison).
const PROMO_CODES: Record<string, { label: string; discount: (price: number) => number }> = {
  BIENVENUE10: { label: '-10 % sur l’article', discount: (p) => Math.round(p * 10) / 100 },
  ANIMED5: { label: '-5 € sur l’article', discount: (p) => Math.min(5, p) },
};

const shippingFor = (kg: number) => WEIGHT_BRACKETS.find((b) => kg <= b.max)?.price ?? WEIGHT_BRACKETS[WEIGHT_BRACKETS.length - 1].price;

// Écran d'achat, dans l'ordre :
// 1. e-mail · 2. adresse de livraison (reprise du profil, modifiable) · 3. facturation (même adresse ou autre)
// 4. mode de livraison (Mondial Relay + point de retrait) · 5. paiement (carte, Apple Pay, Google Pay) · résumé.
// ⚠️ MAQUETTE : aucun paiement réel. En production, la saisie de carte et Apple Pay / Google Pay passent par
// le module Stripe (PaymentSheet) : les numéros de carte ne transitent jamais par l'app ni par ANIMED.
function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useStore(); // se met à jour quand une offre change
  const user = useAuth()!;
  const account = useAccount();
  const a = articleById(id);
  const sold = useAvailability(a.id).status === 'sold'; // déjà acheté : plus de paiement possible
  const agreed = agreedPriceFor(id)?.amount ?? a.price; // prix convenu : réservé à cet acheteur pendant 48 h
  const f = buyerFees(agreed, a.category);
  const digital = a.category === 'Patrons';
  // Mode de livraison : point relais Mondial Relay, ou remise en main propre (gratuite, paiement sécurisé).
  const [delivery, setDelivery] = useState<'relay' | 'hand'>('relay');
  const hand = !digital && delivery === 'hand';
  const sellerCity = memberById(a.sellerId).city;
  const shipping = digital || hand ? 0 : shippingFor(a.weight);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');
  const discount = promo ? PROMO_CODES[promo].discount(agreed) : 0;
  const subtotal = Math.round((f.total - discount) * 100) / 100; // article + frais - réduction
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) { setPromo(code); setPromoError(''); setPromoInput(''); }
    else setPromoError('Ce code promo n’est pas valide.');
  };

  const [email, setEmail] = useState(user.email);
  const [sameBilling, setSameBilling] = useState(true);
  const [billing, setBilling] = useState<Billing>(EMPTY_BILLING);
  const [relay, setRelay] = useState<RelayPoint | null>(null);
  const [relayOpen, setRelayOpen] = useState(false);
  const [method, setMethod] = useState<PayMethod>('card');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' });
  const [tried, setTried] = useState(false);
  const [paying, setPaying] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  // Position de chaque étape dans la page : « Payer » avec une erreur fait défiler jusqu'à la première.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const blockY = useRef<Record<string, number>>({});
  const setBlockY = (key: string, y: number) => { blockY.current[key] = y; };

  const address = account.address;
  const errors = {
    email: !EMAIL_RE.test(email.trim()) ? 'Adresse e-mail invalide.' : undefined,
    // En main propre, l'adresse ne sert qu'à la facturation (si « même adresse » est coché).
    address: !address && (!hand || sameBilling) ? (hand ? 'Renseigne ton adresse (facturation).' : 'Renseigne ton adresse de livraison.') : undefined,
    billing: !sameBilling && (!billing.fullName.trim() || !billing.street.trim() || !/^\d{5}$/.test(billing.zip) || !billing.city.trim())
      ? 'Complète l’adresse de facturation (code postal à 5 chiffres).' : undefined,
    relay: !digital && !hand && !relay ? 'Choisis un point de retrait.' : undefined,
    card: method === 'card' && (!luhnOk(card.number) || !expiryOk(card.expiry) || !/^\d{3,4}$/.test(card.cvc) || !card.name.trim())
      ? 'Vérifie les informations de ta carte.' : undefined,
  };
  const firstError = Object.values(errors).find(Boolean);
  // Étape (bloc) de chaque erreur, dans l'ordre de la page.
  const ERROR_BLOCK: Record<keyof typeof errors, string> = { email: 'email', address: 'address', billing: 'billing', relay: 'delivery', card: 'payment' };
  const firstErrorKey = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k]);
  const blockHasError = (block: string) => tried && (Object.keys(errors) as (keyof typeof errors)[]).some((k) => errors[k] && ERROR_BLOCK[k] === block);

  const pay = () => {
    setTried(true);
    if (firstErrorKey) {
      const y = blockY.current[ERROR_BLOCK[firstErrorKey]];
      if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      return;
    }
    setPaying(true);
    setTimeout(() => { // simulation du paiement
      setOrderId(placeOrder(a.id, a.sellerId, total, hand ? 'hand' : 'relay'));
      successHaptic();
      setPaying(false);
    }, 1500);
  };

  // Commande validée
  if (orderId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="checkmark-circle" size={56} color={colors.green} />
        <Text style={{ fontWeight: '900', fontSize: 22, textAlign: 'center' }}>Commande confirmée !</Text>
        <Text style={{ color: colors.grey, textAlign: 'center', lineHeight: 20, maxWidth: 320 }}>
          {a.title} · {eur(total)}{'\n'}Un récapitulatif a été envoyé à {email.trim()}.
          {!digital && !hand && relay ? `\nLivraison au point relais : ${relay.name}.` : ''}
        </Text>
        {hand && (
          <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.white, maxWidth: 360, marginTop: 4 }}>
            <Ionicons name="key-outline" size={22} color={colors.red} />
            <Text style={{ flex: 1, lineHeight: 20 }}>
              Remise en main propre : convenez d’un rendez-vous avec le vendeur. Ton <Text style={{ fontWeight: '800' }}>code de remise</Text> est dans « Suivre ma commande » : donne-le seulement après avoir vérifié l’article.
            </Text>
          </View>
        )}
        <Button label="Suivre ma commande" onPress={() => router.replace('/orders')} style={{ marginTop: 12, alignSelf: 'stretch' }} />
        <Button label="Continuer mes achats" kind="outline" onPress={() => router.navigate('/')} style={{ alignSelf: 'stretch' }} />
        <Text style={{ color: colors.grey, fontSize: 12, marginTop: 6 }}>Maquette : aucun paiement réel n’a été effectué.</Text>
      </View>
    );
  }

  // Article déjà vendu (sauf juste après mon propre achat, géré ci-dessus).
  if (sold) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="close-circle-outline" size={48} color={colors.grey} />
        <Text style={{ fontWeight: '800', fontSize: 18, textAlign: 'center' }}>Cet article n’est plus disponible</Text>
        <Text style={{ color: colors.grey, textAlign: 'center' }}>Il vient d’être vendu. Découvre d’autres articles similaires.</Text>
        <Button label="Retour" kind="outline" onPress={() => router.back()} style={{ marginTop: 10, paddingHorizontal: 32 }} />
      </View>
    );
  }

  const showError = (e?: string) => (tried && e ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 6 }}>{e}</Text> : null);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView ref={scrollRef} style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {/* Rappel de l'article acheté, en haut de la page */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <View style={{ width: 56 }}><Photo tone={a.tone} image={a.image} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800' }} numberOfLines={1}>{a.title}</Text>
            <Text style={{ color: colors.grey, fontSize: 12 }}>{eur(agreed)} · couvert par la Protection acheteurs</Text>
          </View>
        </View>

        {/* 1. E-mail */}
        <Block step={1} title="Adresse e-mail" error={blockHasError('email')} id="email" onY={setBlockY}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ton.email@exemple.fr"
            placeholderTextColor={colors.grey}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            style={[input, tried && errors.email ? { borderColor: colors.red } : null]}
          />
          <Text style={{ color: colors.grey, fontSize: 12, marginTop: 6 }}>Pour la confirmation de commande et le suivi du colis.</Text>
          {showError(errors.email)}
        </Block>

        {/* 2. Adresse de livraison (reprise du profil) */}
        <Block step={2} title={hand ? 'Ton adresse' : 'Adresse de livraison'} error={blockHasError('address')} id="address" onY={setBlockY}>
          {address ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <Ionicons name="home-outline" size={20} color={colors.red} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700' }}>{address.fullName}</Text>
                <Text style={{ color: colors.grey, marginTop: 2 }}>{formatAddress(address)}</Text>
                {address.phone ? <Text style={{ color: colors.grey }}>{address.phone}</Text> : null}
              </View>
              <Pressable onPress={() => router.push('/address')} hitSlop={8} accessibilityRole="button">
                <Text style={{ color: colors.red, fontWeight: '800' }}>Modifier</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={{ color: colors.grey }}>Aucune adresse enregistrée sur ton profil.</Text>
              <Button label="Renseigner mon adresse" kind="outline" onPress={() => router.push('/address')} style={{ marginTop: 10 }} />
            </>
          )}
          {showError(errors.address)}
        </Block>

        {/* 3. Facturation : case « même adresse » au-dessus */}
        <Block step={3} title="Adresse de facturation" error={blockHasError('billing')} id="billing" onY={setBlockY}>
          <Pressable onPress={() => setSameBilling((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: sameBilling }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name={sameBilling ? 'checkbox' : 'square-outline'} size={24} color={sameBilling ? colors.red : colors.grey} />
            <Text style={{ flex: 1 }}>Utiliser la même adresse pour la facturation</Text>
          </Pressable>
          {!sameBilling && (
            <View style={{ marginTop: 6 }}>
              <SmallInput label="Nom et prénom" value={billing.fullName} onChange={(t) => setBilling((b) => ({ ...b, fullName: t }))} autoComplete="name" />
              <SmallInput label="Adresse" value={billing.street} onChange={(t) => setBilling((b) => ({ ...b, street: t }))} autoComplete="street-address" />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ width: 110 }}>
                  <SmallInput label="Code postal" value={billing.zip} onChange={(t) => setBilling((b) => ({ ...b, zip: digits(t).slice(0, 5) }))} keyboardType="number-pad" autoComplete="postal-code" />
                </View>
                <View style={{ flex: 1 }}>
                  <SmallInput label="Ville" value={billing.city} onChange={(t) => setBilling((b) => ({ ...b, city: t }))} />
                </View>
              </View>
              <SmallInput label="Pays" value={billing.country} onChange={(t) => setBilling((b) => ({ ...b, country: t }))} />
            </View>
          )}
          {showError(errors.billing)}
        </Block>

        {/* 4. Mode de livraison */}
        {digital ? (
          <Block step={4} title="Livraison">
            <Text>Patron numérique : fichier disponible au téléchargement après le paiement. Pas de frais de port.</Text>
          </Block>
        ) : (
          <Block step={4} title="Mode de livraison" error={blockHasError('delivery')} id="delivery" onY={setBlockY}>
            {/* Choix du mode : point relais (payant) ou remise en main propre (gratuite) */}
            <DeliveryOption
              selected={!hand}
              onPress={() => setDelivery('relay')}
              icon="cube-outline"
              title="Mondial Relay · Point relais"
              text="Livraison estimée en 3 à 5 jours ouvrés"
              price={eur(shippingFor(a.weight))}
            />
            <DeliveryOption
              selected={hand}
              onPress={() => setDelivery('hand')}
              icon="hand-left-outline"
              title="Remise en main propre"
              text={sellerCity ? `Rendez-vous avec le vendeur · ${sellerCity}` : 'Rendez-vous avec le vendeur'}
              price="Gratuit"
            />

            {hand ? (
              // Paiement sécurisé : l'argent reste chez ANIMED jusqu'à la remise (code donné au vendeur).
              <View style={{ marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.successBg, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="shield-checkmark" size={20} color={colors.successText} />
                  <Text style={{ fontWeight: '800', color: colors.successText }}>Paiement sécurisé</Text>
                </View>
                {[
                  'Tu paies maintenant dans l’app : ANIMED garde l’argent, le vendeur ne le reçoit pas encore.',
                  'Convenez d’un rendez-vous par messagerie, de préférence dans un lieu public.',
                  'Sur place, vérifie l’article puis donne ton code de remise au vendeur : c’est ce qui déclenche son paiement.',
                ].map((t, i) => (
                  <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={{ fontWeight: '800', color: colors.successText }}>{i + 1}.</Text>
                    <Text style={{ flex: 1, lineHeight: 20 }}>{t}</Text>
                  </View>
                ))}
                <Text style={{ color: colors.grey, fontSize: 12 }}>Ne donne jamais ton code avant d’avoir l’article en main, et ne paie jamais en dehors de l’app.</Text>
              </View>
            ) : (
              <>
                <Text style={{ fontWeight: '700', marginTop: 14, marginBottom: 6 }}>Point de retrait</Text>
                {relay ? (
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                    <Ionicons name="location" size={20} color={colors.red} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700' }}>{relay.name}</Text>
                      <Text style={{ color: colors.grey }}>{relay.street}, {relay.city}</Text>
                      <Text style={{ color: colors.grey, fontSize: 12 }}>{relay.hours}</Text>
                    </View>
                    <Pressable onPress={() => setRelayOpen(true)} hitSlop={8} accessibilityRole="button">
                      <Text style={{ color: colors.red, fontWeight: '800' }}>Changer</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Button
                    label={address ? 'Choisir un point de retrait' : 'Renseigne d’abord ton adresse'}
                    kind="outline"
                    onPress={() => (address ? setRelayOpen(true) : router.push('/address'))}
                  />
                )}
              </>
            )}
            {showError(errors.relay)}
          </Block>
        )}

        {/* 5. Paiement */}
        <Block step={5} title="Paiement" error={blockHasError('payment')} id="payment" onY={setBlockY}>
          <PayOption icon="card-outline" label="Carte bancaire" sub="CB, Visa, Mastercard" selected={method === 'card'} onPress={() => setMethod('card')} />
          {method === 'card' && (
            <View style={{ marginTop: 4, marginBottom: 8 }}>
              <SmallInput label="Numéro de carte" value={card.number} onChange={(t) => setCard((c) => ({ ...c, number: formatCardNumber(t) }))} placeholder="1234 5678 9012 3456" keyboardType="number-pad" autoComplete="cc-number" />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <SmallInput label="Expiration" value={card.expiry} onChange={(t) => setCard((c) => ({ ...c, expiry: formatExpiry(t) }))} placeholder="MM/AA" keyboardType="number-pad" autoComplete="cc-exp" />
                </View>
                <View style={{ flex: 1 }}>
                  <SmallInput label="CVC" value={card.cvc} onChange={(t) => setCard((c) => ({ ...c, cvc: digits(t).slice(0, 4) }))} placeholder="123" keyboardType="number-pad" autoComplete="cc-csc" secure />
                </View>
              </View>
              <SmallInput label="Nom sur la carte" value={card.name} onChange={(t) => setCard((c) => ({ ...c, name: t }))} autoComplete="cc-name" />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                <Ionicons name="lock-closed" size={14} color={colors.green} />
                <Text style={{ color: colors.grey, fontSize: 12, flex: 1 }}>Paiement sécurisé par Stripe. ANIMED ne voit ni ne conserve tes données de carte.</Text>
              </View>
              {showError(errors.card)}
            </View>
          )}
          <PayOption icon="logo-apple" label="Apple Pay" selected={method === 'apple'} onPress={() => setMethod('apple')} />
          <PayOption icon="logo-google" label="Google Pay" selected={method === 'google'} onPress={() => setMethod('google')} last />
        </Block>

        {/* Résumé */}
        <Block title="Résumé de la commande">
          {/* Article : photo, titre, détails */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <View style={{ width: 72 }}>
              <Photo tone={a.tone} image={a.image} size={72} />
            </View>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800' }} numberOfLines={2}>{a.title}</Text>
              <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                {[a.category, a.size ? `Taille ${a.size}` : '', digital ? '' : a.condition].filter(Boolean).join(' · ')}
              </Text>
              <Text style={{ fontWeight: '800', marginTop: 4 }}>{eur(agreed)}</Text>
            </View>
          </View>

          {/* Code promo */}
          {promo ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.successBg, marginBottom: 10 }}>
              <Ionicons name="pricetag" size={18} color={colors.green} />
              <Text style={{ flex: 1, color: colors.green, fontWeight: '800' }}>{promo} · {PROMO_CODES[promo].label}</Text>
              <Pressable onPress={() => setPromo(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Retirer le code promo">
                <Ionicons name="close-circle" size={20} color={colors.green} />
              </Pressable>
            </View>
          ) : (
            <View style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={promoInput}
                  onChangeText={(t) => { setPromoInput(t); setPromoError(''); }}
                  placeholder="Code promo"
                  placeholderTextColor={colors.grey}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  onSubmitEditing={applyPromo}
                  style={[input, { flex: 1, paddingVertical: 10 }, promoError ? { borderColor: colors.red } : null]}
                />
                <Pressable
                  onPress={applyPromo}
                  accessibilityRole="button"
                  style={{ paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, backgroundColor: promoInput.trim() ? colors.dark : colors.line }}
                >
                  <Text style={{ color: promoInput.trim() ? colors.white : colors.grey, fontWeight: '800' }}>Appliquer</Text>
                </Pressable>
              </View>
              {promoError ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>{promoError}</Text> : null}
            </View>
          )}

          <Line k={agreed !== a.price ? `Article (offre acceptée, au lieu de ${eur(a.price)})` : 'Article'} v={eur(agreed)} />
          <Line k="Frais de protection (10 %)" v={eur(f.protection)} />
          <Line k="Frais fixes" v={eur(f.fixed)} />
          {discount > 0 ? <Line k={`Code promo ${promo}`} v={`- ${eur(discount)}`} /> : null}
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 6 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
            <Text style={{ fontWeight: '800' }}>Sous-total</Text>
            <Text style={{ fontWeight: '800' }}>{eur(subtotal)}</Text>
          </View>
          <Line k={digital ? 'Livraison' : hand ? 'Remise en main propre' : 'Frais de transport (Mondial Relay)'} v={digital || hand ? 'Gratuite' : eur(shipping)} />
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 8 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', fontSize: 18 }}>Total</Text>
            <Text style={{ fontWeight: '800', fontSize: 18 }}>{eur(total)}</Text>
          </View>
        </Block>

        <Text style={{ color: colors.grey, fontSize: 12, textAlign: 'center', marginTop: 4 }}>
          {hand ? 'Ton paiement est conservé par ANIMED jusqu’à la remise de l’article (code de remise).' : 'Ton paiement est conservé par ANIMED jusqu’à la bonne réception de l’article.'}
        </Text>
      </ScrollView>

      {/* Barre fixe : total + paiement, toujours visibles pendant le défilement */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 10), backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line, gap: 6 }}>
        {tried && firstError ? (
          <Text style={{ color: colors.red, fontSize: 12, textAlign: 'center' }} accessibilityLiveRegion="polite">{firstError}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View>
            <Text style={{ color: colors.grey, fontSize: 12 }}>Total</Text>
            <Text style={{ fontWeight: '900', fontSize: 18 }}>{eur(total)}</Text>
          </View>
          {method === 'card' || paying ? (
            <Button label={paying ? 'Paiement…' : 'Payer'} loading={paying} onPress={pay} style={{ flex: 1 }} />
          ) : (
            <Pressable onPress={pay} accessibilityRole="button" accessibilityLabel={`Payer ${eur(total)} avec ${method === 'apple' ? 'Apple' : 'Google'} Pay`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52, borderRadius: radius.pill, backgroundColor: '#000', opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '800', fontSize: 16 }}>Payer avec</Text>
              <Ionicons name={method === 'apple' ? 'logo-apple' : 'logo-google'} size={20} color={colors.white} />
              <Text style={{ color: colors.white, fontWeight: '800', fontSize: 16 }}>Pay</Text>
            </Pressable>
          )}
        </View>
      </View>

      {relayOpen && address && (
        <RelaySheet points={relayPointsNear(address.zip, address.city)} selected={relay?.id} onPick={(p) => { setRelay(p); setRelayOpen(false); }} onClose={() => setRelayOpen(false)} />
      )}
    </KeyboardAvoidingView>
  );
}

// Une étape de l'achat. `error` : bordure rouge tant qu'elle est incomplète (après « Payer »).
function Block({ step, title, children, error, id, onY }: { step?: number; title: string; children: ReactNode; error?: boolean; id?: string; onY?: (id: string, y: number) => void }) {
  return (
    <View
      onLayout={onY && id ? (e) => onY(id, e.nativeEvent.layout.y) : undefined}
      style={{ backgroundColor: colors.white, borderRadius: radius.md, padding: 14, marginBottom: 12, borderWidth: 2, borderColor: error ? colors.red : 'transparent' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        {step ? (
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.white, fontWeight: '800', fontSize: 14 }}>{step}</Text>
          </View>
        ) : null}
        <Text style={{ fontWeight: '800', fontSize: 16 }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 }}>
      <Text style={{ color: colors.grey, flexShrink: 1 }}>{k}</Text>
      <Text style={{ fontWeight: '600' }}>{v}</Text>
    </View>
  );
}

function SmallInput({ label, value, onChange, placeholder, keyboardType, autoComplete, secure }: {
  label: string; value: string; onChange: (t: string) => void; placeholder?: string; keyboardType?: 'default' | 'number-pad';
  autoComplete?: 'name' | 'street-address' | 'postal-code' | 'cc-number' | 'cc-exp' | 'cc-csc' | 'cc-name'; secure?: boolean;
}) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ fontWeight: '700', marginBottom: 4, fontSize: 14 }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.grey} keyboardType={keyboardType} autoComplete={autoComplete} secureTextEntry={secure} style={input} />
    </View>
  );
}

function PayOption({ icon, label, sub, selected, onPress, last }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; sub?: string; selected: boolean; onPress: () => void; last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 2, borderColor: selected ? colors.red : colors.line, marginBottom: last ? 0 : 8 }}
    >
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? colors.red : colors.grey} />
      <Ionicons name={icon} size={22} color={colors.dark} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800' }}>{label}</Text>
        {sub ? <Text style={{ color: colors.grey, fontSize: 12 }}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

// Option de livraison (bouton radio) : icône, titre, détail, prix.
function DeliveryOption({ selected, onPress, icon, title, text, price }: {
  selected: boolean; onPress: () => void; icon: keyof typeof Ionicons.glyphMap; title: string; text: string; price: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: 12, borderWidth: 2, borderColor: selected ? colors.red : colors.line, backgroundColor: selected ? colors.cream : colors.white }}
    >
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? colors.red : colors.grey} />
      <Ionicons name={icon} size={20} color={colors.dark} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800' }}>{title}</Text>
        <Text style={{ color: colors.grey, fontSize: 12 }}>{text}</Text>
      </View>
      <Text style={{ fontWeight: '800', color: price === 'Gratuit' ? colors.green : colors.dark }}>{price}</Text>
    </Pressable>
  );
}

// Choix du point de retrait Mondial Relay (liste de démo ; carte et API à brancher).
function RelaySheet({ points, selected, onPick, onClose }: { points: RelayPoint[]; selected?: string; onPick: (p: RelayPoint) => void; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '80%' }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 10 }}>
          <Text style={{ fontSize: 22, fontWeight: '900' }}>Points relais près de chez toi</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>Liste de démonstration : la carte Mondial Relay sera intégrée plus tard.</Text>
          {points.map((p) => {
            const on = p.id === selected;
            return (
              <Pressable
                key={p.id}
                onPress={() => onPick(p)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 2, borderColor: on ? colors.red : 'transparent' }}
              >
                <Ionicons name="location-outline" size={22} color={colors.red} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800' }}>{p.name}</Text>
                  <Text style={{ color: colors.grey }}>{p.street}, {p.city}</Text>
                  <Text style={{ color: colors.grey, fontSize: 12, marginTop: 2 }}>{p.hours}</Text>
                </View>
                <Text style={{ fontWeight: '700', color: colors.grey }}>{p.distance}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

// Espace personnel : réservé aux personnes connectées.
export default function Checkout() {
  return (
    <AuthGate icon="card-outline" title="Acheter" text="Connecte-toi pour acheter cet article.">
      <CheckoutScreen />
    </AuthGate>
  );
}
