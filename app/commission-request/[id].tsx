// Formulaire « Demander une commission » : 4 questions simples, envoyées au créateur.
// Le créateur la retrouve dans Profil › Demandes de commission.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { TextInput } from '../../src/components/TextInput';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { memberById, members } from '../../src/data/mock';
import { Button, MiniAvatar } from '../../src/components/ui';
import { SelectField } from '../../src/components/SelectField';
import { PhotoStrip } from '../../src/components/PhotoPicker';
import { AuthGate } from '../../src/components/AuthGate';
import { useAuth } from '../../src/lib/auth';
import { commissionDetailsOf, commissionsOpen, Pic, SERVICE_SUGGESTIONS, servicePriceLabel, slotsLabel, useMyCommissions } from '../../src/lib/commissions';
import { MAX_REFERENCE_PHOTOS, REQUEST_DEADLINES, sendCommissionRequest } from '../../src/lib/commissionRequests';
import { useConfirmLeave } from '../../src/lib/confirmLeave';
import { colors, radius } from '../../src/theme';

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;
const DESC_MIN = 20;

// Titre numéroté d'une question du formulaire.
function Label({ n, text, optional }: { n: number; text: string; optional?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, marginBottom: 6 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.cream, fontWeight: '800', fontSize: 12 }}>{n}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 16, flex: 1 }}>{text}{optional ? <Text style={{ color: colors.grey, fontWeight: '400', fontSize: 14 }}> · facultatif</Text> : '*'}</Text>
    </View>
  );
}

// `preset` : service choisi depuis sa carte sur le profil du créateur (fixé, non redemandé).
function RequestForm({ creatorId, preset }: { creatorId: string; preset?: string }) {
  const user = useAuth()!;
  const creator = memberById(creatorId);
  const details = commissionDetailsOf(creatorId, useMyCommissions());
  const open = details ? details.open : commissionsOpen(creatorId); // fermées : pas de demande possible
  // Services proposés par le créateur (sinon, les suggestions générales), plus « Autre ».
  const services = [...(details?.services.length ? details.services.map((s) => s.name) : SERVICE_SUGGESTIONS), 'Autre'];

  // Venu de la carte d'un service : le service est fixé (affiché en haut, pas redemandé).
  const presetService = preset ? details?.services.find((s) => s.name === preset) : undefined;
  const [service, setService] = useState(presetService?.name ?? '');
  const n = (k: number) => (presetService ? k - 1 : k); // numéros d'étapes, sans l'étape « Quel service ? »
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [convention, setConvention] = useState('');
  const [photos, setPhotos] = useState<Pic[]>([]);
  const [tried, setTried] = useState(false); // erreurs affichées après un premier essai d'envoi

  const dirty = !!((service && !presetService) || description.trim() || budget || deadline || photos.length);
  const allowLeave = useConfirmLeave(dirty);

  const errors = {
    service: !service ? 'Choisis le service souhaité' : null,
    description: description.trim().length < DESC_MIN ? `Décris ton projet (${DESC_MIN} caractères minimum)` : null,
  };
  const valid = !errors.service && !errors.description;

  const send = () => {
    if (!valid) { setTried(true); return; }
    const sent = sendCommissionRequest(
      {
        creatorId, fromId: user.memberId, service, description: description.trim(), budget,
        deadline: deadline || 'Pas de date précise', convention: deadline === 'Pour une convention' ? convention.trim() || undefined : undefined, photos,
      },
      creator.name,
    );
    if (!sent) return; // commissions fermées entre-temps : rien n'est envoyé
    allowLeave();
    router.back();
  };


  // Commissions fermées (ou mon propre profil) : pas de formulaire, explication + retour au profil.
  if (!open || creatorId === user.memberId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ionicons name="lock-closed-outline" size={44} color={colors.red} />
        <Text style={{ fontWeight: '800', fontSize: 18, textAlign: 'center' }}>
          {creatorId === user.memberId ? 'Tu ne peux pas t’envoyer une demande' : `Les commissions de ${creator.name} sont fermées`}
        </Text>
        <Text style={{ color: colors.grey, textAlign: 'center', lineHeight: 20 }}>
          {creatorId === user.memberId
            ? 'Les demandes de commission sont envoyées par les autres membres depuis ton profil.'
            : `${creator.name} n’accepte pas de nouvelles demandes pour le moment. Suis ce membre pour savoir quand ses commissions rouvrent, ou découvre les créateurs ouverts.`}
        </Text>
        <Button label="Voir les créateurs ouverts" onPress={() => router.navigate('/commissions')} style={{ marginTop: 8, paddingHorizontal: 24 }} />
        <Button label="Retour au profil" kind="outline" onPress={() => router.back()} style={{ paddingHorizontal: 24 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* À qui j'écris */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <MiniAvatar m={creator} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.grey, fontSize: 12 }}>Demande de commission à</Text>
            <Text style={{ fontWeight: '800', fontSize: 16 }}>{creator.name}</Text>
          </View>
        </View>
        {presetService && (
          <View style={{ marginTop: 8, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderLeftWidth: 4, borderLeftColor: colors.red, gap: 2 }}>
            <Text style={{ color: colors.grey, fontSize: 12 }}>Service demandé</Text>
            <Text style={{ fontWeight: '800', fontSize: 16 }}>{presetService.name}</Text>
            {[servicePriceLabel(presetService), presetService.delay ? `Délai : ${presetService.delay}` : '', slotsLabel(presetService)].filter(Boolean).length > 0 && (
              <Text style={{ color: colors.grey, fontSize: 14 }}>{[servicePriceLabel(presetService), presetService.delay ? `Délai : ${presetService.delay}` : '', slotsLabel(presetService)].filter(Boolean).join(' · ')}</Text>
            )}
          </View>
        )}

        {!presetService && (
          <>
            <Label n={1} text="Quel service ?" />
            <SelectField label="" value={service} options={services} onChange={setService} placeholder="Choisir un service" />
            {tried && errors.service ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>{errors.service}</Text> : null}
          </>
        )}

        <Label n={n(2)} text="Ton projet" />
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Ex : perruque de Furina (Genshin), mèches bleues et blanches, tour de tête 56 cm."
          placeholderTextColor={colors.grey}
          multiline
          maxLength={1000}
          textAlignVertical="top"
          style={[input, { minHeight: 120 }, tried && errors.description ? { borderColor: colors.red } : null]}
        />
        <Text style={{ color: tried && errors.description ? colors.red : colors.grey, fontSize: 12, marginTop: 4 }}>
          {tried && errors.description ? errors.description : 'Personnage, tailles, matières, détails importants…'}
        </Text>
        <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 6 }}>Photos de référence ({photos.length}/{MAX_REFERENCE_PHOTOS})</Text>
        <PhotoStrip photos={photos} max={MAX_REFERENCE_PHOTOS} onChange={setPhotos} size={84} />

        <Label n={n(3)} text="Ton budget" optional />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput value={budget} onChangeText={(t) => setBudget(t.replace(/[^\d]/g, '').slice(0, 5))} placeholder="Ex : 80" placeholderTextColor={colors.grey} keyboardType="number-pad" style={[input, { flex: 1 }]} />
          <Text style={{ fontWeight: '800', fontSize: 16, marginRight: 4 }}>€</Text>
        </View>

        <Label n={n(4)} text="Pour quand ?" optional />
        <SelectField label="" value={deadline} options={REQUEST_DEADLINES} onChange={setDeadline} placeholder="Choisir" />
        {deadline === 'Pour une convention' && (
          <TextInput value={convention} onChangeText={setConvention} placeholder="Nom et date de la convention (ex : Japan Expo, juillet)" placeholderTextColor={colors.grey} style={[input, { marginTop: 8 }]} />
        )}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 22, padding: 12, borderRadius: radius.sm, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
          <Ionicons name="information-circle-outline" size={18} color={colors.grey} />
          <Text style={{ flex: 1, color: colors.grey, fontSize: 12, lineHeight: 17 }}>
            {creator.name} reçoit ta demande et te répond dans la conversation. Le prix et le paiement se règlent ensuite directement entre vous, en dehors d’ANIMED.
          </Text>
        </View>
        <Button label="Envoyer ma demande" onPress={send} style={{ marginTop: 16, opacity: valid ? 1 : 0.6 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default function CommissionRequestScreen() {
  const { id, service } = useLocalSearchParams<{ id: string; service?: string }>();
  return (
    <>
      <Stack.Screen options={{ title: 'Demande de commission' }} />
      <AuthGate icon="color-palette-outline" title="Demander une commission" text="Connecte-toi pour envoyer ta demande au créateur.">
        {members.some((m) => m.id === id) ? (
          <RequestForm creatorId={id} preset={service} />
        ) : (
          // Lien invalide (créateur inconnu ou supprimé) : message au lieu d'un plantage.
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8, backgroundColor: colors.cream }}>
            <Ionicons name="color-palette-outline" size={44} color={colors.grey} />
            <Text style={{ fontWeight: '800', fontSize: 16, textAlign: 'center' }}>Ce créateur est introuvable</Text>
            <Button label="Voir les commissions" onPress={() => router.replace('/commissions')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
          </View>
        )}
      </AuthGate>
    </>
  );
}
