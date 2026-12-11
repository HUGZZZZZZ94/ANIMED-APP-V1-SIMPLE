import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { router } from 'expo-router';
import { Button } from '../src/components/ui';
import { AuthGate } from '../src/components/AuthGate';
import { Address, saveAddress, useAccount } from '../src/lib/account';
import { useConfirmLeave } from '../src/lib/confirmLeave';
import { colors } from '../src/theme';

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;
const EMPTY: Address = { fullName: '', street: '', complement: '', zip: '', city: '', country: 'France', phone: '' };

// Mon adresse de livraison : utilisée pour expédier mes ventes (bordereaux, retours) et recevoir mes achats.
function AddressScreen() {
  const account = useAccount();
  const [a, setA] = useState<Address>(account.address ?? EMPTY);
  const [tried, setTried] = useState(false);
  const initial = account.address ?? EMPTY;
  const dirty = (Object.keys(a) as (keyof Address)[]).some((k) => a[k] !== initial[k]); // saisie non enregistrée
  const allowLeave = useConfirmLeave(dirty);
  const field = (k: keyof Address) => (t: string) => setA((x) => ({ ...x, [k]: t }));

  const errors: Partial<Record<keyof Address, string>> = {};
  if (!a.fullName.trim()) errors.fullName = 'Indique ton nom et ton prénom.';
  if (!a.street.trim()) errors.street = 'Indique ton adresse.';
  if (!/^\d{5}$/.test(a.zip.trim())) errors.zip = 'Code postal à 5 chiffres.';
  if (!a.city.trim()) errors.city = 'Indique ta ville.';
  if (!a.country.trim()) errors.country = 'Indique ton pays.';
  if (a.phone.trim() && !/^[+\d][\d\s.]{8,}$/.test(a.phone.trim())) errors.phone = 'Numéro de téléphone invalide.';
  const valid = Object.keys(errors).length === 0;

  const save = () => {
    setTried(true);
    if (!valid) return;
    saveAddress({ ...a, fullName: a.fullName.trim(), street: a.street.trim(), complement: a.complement.trim(), zip: a.zip.trim(), city: a.city.trim(), country: a.country.trim(), phone: a.phone.trim() });
    allowLeave();
    router.back();
  };

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: colors.grey }}>Elle sert à expédier tes ventes (bordereau Mondial Relay) et à recevoir tes achats. Elle n’est jamais affichée sur ton profil.</Text>
      <AddressInput label="Nom et prénom*" value={a.fullName} onChange={field('fullName')} error={tried ? errors.fullName : undefined} autoComplete="name" />
      <AddressInput label="Adresse*" value={a.street} onChange={field('street')} error={tried ? errors.street : undefined} placeholder="Ex : 12 rue des Lilas" autoComplete="street-address" />
      <AddressInput label="Complément d’adresse" value={a.complement} onChange={field('complement')} placeholder="Bâtiment, étage, digicode…" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ width: 120 }}>
          <AddressInput label="Code postal*" value={a.zip} onChange={(t) => field('zip')(t.replace(/\D/g, '').slice(0, 5))} error={tried ? errors.zip : undefined} keyboardType="number-pad" autoComplete="postal-code" />
        </View>
        <View style={{ flex: 1 }}>
          <AddressInput label="Ville*" value={a.city} onChange={field('city')} error={tried ? errors.city : undefined} />
        </View>
      </View>
      <AddressInput label="Pays*" value={a.country} onChange={field('country')} error={tried ? errors.country : undefined} />
      <AddressInput label="Téléphone" value={a.phone} onChange={field('phone')} error={tried ? errors.phone : undefined} placeholder="Pour le suivi du colis" keyboardType="phone-pad" autoComplete="tel" />
      <Button label="Enregistrer mon adresse" onPress={save} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

function AddressInput({ label, value, onChange, error, placeholder, keyboardType, autoComplete }: {
  label: string; value: string; onChange: (t: string) => void; error?: string; placeholder?: string;
  keyboardType?: 'default' | 'number-pad' | 'phone-pad'; autoComplete?: 'name' | 'street-address' | 'postal-code' | 'tel';
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ fontWeight: '700', marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.grey}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        style={[input, error ? { borderColor: colors.red } : null]}
      />
      {error ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>{error}</Text> : null}
    </View>
  );
}

export default function AddressPage() {
  return (
    <AuthGate icon="home-outline" title="Adresse de livraison" text="Connecte-toi pour renseigner ton adresse.">
      <AddressScreen />
    </AuthGate>
  );
}
