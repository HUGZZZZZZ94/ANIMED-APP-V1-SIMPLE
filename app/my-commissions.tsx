import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TextInput } from '../src/components/TextInput';
import { Switch } from '../src/components/Switch';
import { Pressable } from '../src/components/Pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/ui';
import { SelectField } from '../src/components/SelectField';
import { BottomSheet } from '../src/components/BottomSheet';
import { PhotoStrip } from '../src/components/PhotoPicker';
import { AuthGate } from '../src/components/AuthGate';
import { useAuth } from '../src/lib/auth';
import { receivedBy, useCommissionRequests } from '../src/lib/commissionRequests';
import {
  COMMISSION_DELAYS, formatSiret, isPriceRangeInvalid, isValidSiret, LEGAL_FORMS, MAX_SERVICE_PHOTOS, Pic, Pro, removeService, saveService, Service, setServiceOpen, slotsLabel, SERVICE_SUGGESTIONS, servicePriceLabel, updateMyCommissions, useMyCommissions,
} from '../src/lib/commissions';
import { colors, radius } from '../src/theme';

const input = { backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line, color: colors.dark } as const;

// Profil › Mes commissions : ouvrir / fermer ses commissions, présenter ses services (avec photos d'exemple).
// Les choix sont enregistrés tout de suite et visibles sur le profil public (onglet Commissions).
function MyCommissionsScreen() {
  const user = useAuth()!;
  const c = useMyCommissions();
  const pendingRequests = receivedBy(useCommissionRequests(), user.memberId).filter((r) => r.status === 'new').length;
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const [picked, setPicked] = useState<string[]>([]); // ajout rapide : plusieurs services d'un coup
  const available = SERVICE_SUGGESTIONS.filter((n) => !c.services.some((s) => s.name === n));
  const togglePick = (n: string) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  // Service hors liste : saisi à la main, il rejoint les services cochés.
  const [custom, setCustom] = useState<string | null>(null); // null : champ fermé
  const customName = (custom ?? '').trim();
  const customTaken = !!customName && [...c.services.map((s) => s.name), ...picked].some((n) => n.toLowerCase() === customName.toLowerCase());
  const addCustom = () => {
    if (!customName || customTaken) return;
    const suggestion = available.find((n) => n.toLowerCase() === customName.toLowerCase());
    setPicked((p) => [...p, suggestion ?? customName]);
    setCustom(null);
  };
  // Puces : suggestions encore libres, puis services saisis à la main (déjà cochés).
  const chips = [...available, ...picked.filter((n) => !available.includes(n))];
  const addPicked = () => {
    picked.forEach((name) => saveService({ name, description: '', startingPrice: '', photos: [] }));
    setPicked([]);
  };
  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {/* Statut : vert si ouvertes, rouge si fermées (comme sur le profil public) */}
      <View style={{ padding: 16, borderRadius: radius.md, backgroundColor: c.open ? colors.green : colors.red, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={c.open ? 'color-palette' : 'lock-closed-outline'} size={28} color={colors.cream} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.cream }}>{c.open ? 'Commissions ouvertes' : 'Commissions fermées'}</Text>
          <Text style={{ color: colors.cream, marginTop: 2, fontSize: 14 }}>
            {c.open ? 'Tu apparais dans la liste des créateurs ouverts aux commissions.' : 'Ouvre tes commissions pour recevoir des demandes sur mesure.'}
          </Text>
        </View>
        <Switch
          value={c.open}
          onValueChange={(open) => updateMyCommissions({ open })}
          trackColor={{ true: colors.cream, false: colors.cream }}
          thumbColor={c.open ? colors.green : colors.red}
          accessibilityLabel="Commissions ouvertes"
        />
      </View>

      <SellerStatus />

      {/* Services, chacun avec ses photos d'exemple */}
      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 24 }}>Mes services{c.services.length ? ` (${c.services.length})` : ''}</Text>
      <Text style={{ color: colors.grey, marginTop: 4 }}>Propose autant de services que tu veux, chacun avec son tarif, sa description et {MAX_SERVICE_PHOTOS} photos d’exemple maximum.</Text>

      {/* Ajout rapide : coche plusieurs services suggérés (ou saisis-en un autre), puis ajoute-les en une fois */}
        <View style={{ marginTop: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 10 }}>
          <Text style={{ fontWeight: '800' }}>Ajout rapide</Text>
          <Text style={{ color: colors.grey, fontSize: 14 }}>Sélectionne un ou plusieurs services (ou ajoute le tien avec « Autre service »), puis complète chacun (tarif, photos) avec le crayon.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {chips.map((n) => {
              const on = picked.includes(n);
              return (
                <Pressable
                  key={n}
                  onPress={() => togglePick(n)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.red : colors.cream }}
                >
                  <Ionicons name={on ? 'checkmark' : 'add'} size={16} color={on ? colors.white : colors.dark} />
                  <Text style={{ color: on ? colors.white : colors.dark, fontWeight: '700', fontSize: 14 }}>{n}</Text>
                </Pressable>
              );
            })}
            {/* Service qui n'est pas dans la liste */}
            {custom === null && (
              <Pressable
                onPress={() => setCustom('')}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.red }}
              >
                <Ionicons name="create-outline" size={16} color={colors.red} />
                <Text style={{ color: colors.red, fontWeight: '700', fontSize: 14 }}>Autre service</Text>
              </Pressable>
            )}
          </View>
          {custom !== null && (
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TextInput
                  value={custom}
                  onChangeText={setCustom}
                  autoFocus
                  placeholder="Ex : Retouches, Maquillage SFX, Lentilles…"
                  placeholderTextColor={colors.grey}
                  returnKeyType="done"
                  onSubmitEditing={addCustom}
                  accessibilityLabel="Nom du service"
                  style={{ flex: 1, backgroundColor: colors.cream, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: customTaken ? colors.red : colors.line, color: colors.dark }}
                />
                <Button label="OK" size="sm" disabled={!customName || customTaken} onPress={addCustom} />
                <Pressable onPress={() => setCustom(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Annuler">
                  <Ionicons name="close-circle" size={24} color={colors.grey} />
                </Pressable>
              </View>
              {customTaken && <Text style={{ color: colors.red, fontSize: 12 }}>Ce service est déjà dans ta liste.</Text>}
            </View>
          )}
          {picked.length > 0 && <Button label={picked.length === 1 ? 'Ajouter 1 service' : `Ajouter ${picked.length} services`} onPress={addPicked} />}
        </View>
      {c.services.map((s) => (
        <View key={s.id} style={{ marginTop: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, gap: 8, borderWidth: s.closed ? 1 : 0, borderColor: colors.line, borderStyle: 'dashed' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: s.closed ? colors.grey : colors.dark }}>{s.name}</Text>
            {((!s.startingPrice && !s.maxPrice && s.photos.length === 0) || !s.delay) && (
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.warningBg }}>
                <Text style={{ fontSize: 11, fontWeight: '700' }}>À compléter</Text>
              </View>
            )}
            <Pressable onPress={() => setEditing(s)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Modifier ${s.name}`}>
              <Ionicons name="create-outline" size={22} color={colors.dark} />
            </Pressable>
            <Pressable onPress={() => removeService(s.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Supprimer ${s.name}`}>
              <Ionicons name="trash-outline" size={22} color={colors.red} />
            </Pressable>
          </View>
          {/* Ouvert / fermé : un service fermé n'apparaît plus pour les visiteurs du profil */}
          <Pressable
            onPress={() => setServiceOpen(s.id, !!s.closed)}
            accessibilityRole="switch"
            accessibilityState={{ checked: !s.closed }}
            accessibilityLabel={`${s.name} : ${s.closed ? 'fermé' : 'ouvert'}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.md, backgroundColor: s.closed ? colors.cream : colors.successBg }}
          >
            <Ionicons name={s.closed ? 'eye-off-outline' : 'eye-outline'} size={20} color={s.closed ? colors.grey : colors.successText} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: s.closed ? colors.dark : colors.successText }}>{s.closed ? 'Fermé' : 'Ouvert'}</Text>
              <Text style={{ color: colors.grey, fontSize: 12 }}>{s.closed ? 'Masqué sur ton profil : personne ne peut le demander.' : 'Visible sur ton profil, les visiteurs peuvent le demander.'}</Text>
            </View>
            <Switch value={!s.closed} onValueChange={(on) => setServiceOpen(s.id, on)} trackColor={{ true: colors.green }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
          </Pressable>
          {servicePriceLabel(s) ? <Text style={{ color: colors.grey }}>Budget : {servicePriceLabel(s)}</Text> : null}
          {slotsLabel(s) ? <Text style={{ color: colors.grey }}>{slotsLabel(s)}</Text> : null}
          <Text style={{ color: s.delay ? colors.grey : colors.red }}>{s.delay ? `Délai de réalisation : ${s.delay}` : 'Délai de réalisation à indiquer (crayon)'}</Text>
          {s.description ? <Text style={{ lineHeight: 20 }}>{s.description}</Text> : null}
          {/* Photos d'exemple modifiables directement sur la carte (sans passer par le crayon) */}
          <PhotoStrip photos={s.photos} size={84} max={MAX_SERVICE_PHOTOS} onChange={(photos) => saveService({ ...s, photos })} />
          {s.photos.length === 0 && <Text style={{ color: colors.grey, fontSize: 12 }}>Ajoute jusqu’à {MAX_SERVICE_PHOTOS} photos d’exemple pour convaincre.</Text>}
        </View>
      ))}
      <Pressable
        onPress={() => setEditing('new')}
        accessibilityRole="button"
        style={{ marginTop: 12, padding: 14, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
      >
        <Ionicons name="add-circle-outline" size={22} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: '800' }}>{c.services.length ? 'Ajouter un autre service' : 'Ajouter un service'}</Text>
      </Pressable>

      <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 24 }}>Demandes reçues</Text>
      <Pressable
        onPress={() => router.push('/commission-requests')}
        accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginTop: 8, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}
      >
        <Ionicons name="mail-outline" size={26} color={colors.red} />
        <Text style={{ flex: 1, fontWeight: '700' }}>
          {pendingRequests ? `${pendingRequests} demande${pendingRequests > 1 ? 's' : ''} en attente de réponse` : 'Voir mes demandes de commission'}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={colors.grey} />
      </Pressable>

      <Button label="Voir mon profil public" kind="outline" onPress={() => router.push(`/member/${user.memberId}`)} style={{ marginTop: 24 }} />

      {editing && <ServiceSheet service={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </ScrollView>
  );
}

// Statut du créateur : une case à cocher « professionnel », puis un mini-formulaire (3 champs) si cochée.
// Visible sur le profil public, onglet Commissions.
function SellerStatus() {
  const c = useMyCommissions();
  const setPro = (patch: Partial<Pro>) => updateMyCommissions({ pro: { ...c.pro, ...patch } });
  const digits = c.pro.siret.replace(/\D/g, '');
  const siretError = c.professional && digits.length > 0 && (digits.length < 14 ? `${14 - digits.length} chiffre${14 - digits.length > 1 ? 's' : ''} manquant${14 - digits.length > 1 ? 's' : ''}` : !isValidSiret(digits) ? 'Ce numéro SIRET n’est pas valide' : null);
  const incomplete = c.professional && (!c.pro.businessName.trim() || !isValidSiret(digits) || !c.pro.legalForm);
  return (
    <View style={{ marginTop: 16, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 10 }}>
      <Text style={{ fontWeight: '800', fontSize: 16 }}>Ton statut</Text>
      <Pressable
        onPress={() => updateMyCommissions({ professional: !c.professional })}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: c.professional }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
      >
        <Ionicons name={c.professional ? 'checkbox' : 'square-outline'} size={26} color={c.professional ? colors.red : colors.grey} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700' }}>Je suis professionnel·le</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>Coche si tu réalises tes commissions dans le cadre d’une activité déclarée (SIRET).</Text>
        </View>
      </Pressable>

      {c.professional ? (
        <View style={{ gap: 4 }}>
          <Text style={{ fontWeight: '700', marginTop: 4 }}>Nom de l’entreprise*</Text>
          <TextInput value={c.pro.businessName} onChangeText={(businessName) => setPro({ businessName })} placeholder="Ex : Léa Couture Cosplay" placeholderTextColor={colors.grey} style={input} />
          <Text style={{ fontWeight: '700', marginTop: 8 }}>Numéro SIRET*</Text>
          <TextInput
            value={formatSiret(c.pro.siret)}
            onChangeText={(t) => setPro({ siret: t.replace(/\D/g, '').slice(0, 14) })}
            placeholder="14 chiffres, ex : 732 829 320 00074"
            placeholderTextColor={colors.grey}
            keyboardType="number-pad"
            style={[input, siretError ? { borderColor: colors.red } : null]}
          />
          {siretError ? <Text style={{ color: colors.red, fontSize: 12 }}>{siretError}</Text> : null}
          <SelectField label="Forme juridique*" value={c.pro.legalForm} options={LEGAL_FORMS} onChange={(legalForm) => setPro({ legalForm })} />
          <Text style={{ color: colors.grey, fontSize: 12, marginTop: 8 }}>
            {incomplete ? 'Complète ces 3 champs : ton badge « Professionnel » apparaîtra ensuite sur ton profil.' : '✓ Ton badge « Professionnel » et ton SIRET sont visibles sur ton profil, onglet Commissions.'}
          </Text>
        </View>
      ) : (
        <Text style={{ color: colors.grey, fontSize: 12 }}>Tu apparais comme « Particulier » sur ton profil.</Text>
      )}
    </View>
  );
}

// Ajout / modification d'un service : nom (suggestions ou saisie libre), tarif, description, photos.
// Le nom se choisit directement dans la feuille (puces + champ libre) : pas de liste déroulante
// ouverte par-dessus, car deux fenêtres empilées bloquent l'écran sur iOS à la fermeture.
function ServiceSheet({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const [name, setName] = useState(service?.name ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [startingPrice, setStartingPrice] = useState(service?.startingPrice ?? '');
  const [maxPrice, setMaxPrice] = useState(service?.maxPrice ?? '');
  const badRange = isPriceRangeInvalid(startingPrice, maxPrice);
  const [photos, setPhotos] = useState<Pic[]>(service?.photos ?? []);
  const [delay, setDelay] = useState(service?.delay ?? '');
  const [slots, setSlots] = useState(service?.slots ?? '');
  const isSuggestion = SERVICE_SUGGESTIONS.includes(name);
  const [otherText, setOtherText] = useState(name && !isSuggestion ? name : '');
  const canSave = !!name.trim() && !!delay && !badRange;

  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={service ? 'Modifier le service' : 'Nouveau service'}
      maxHeight="90%"
      footer={(dismiss) => (
        <Button
          label={!name.trim() ? 'Choisis un service' : !delay ? 'Choisis un délai de réalisation' : badRange ? 'Corrige la fourchette de prix' : 'Enregistrer'}
          disabled={!canSave}
          onPress={() => dismiss(() => saveService({ id: service?.id, name: name.trim(), description: description.trim(), startingPrice, maxPrice, delay, slots: slots.replace(/^0+/, ''), photos }))}
        />
      )}
    >
      {() => (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 4, paddingBottom: 8 }}>
          {/* Service : une puce par suggestion, ou un nom libre */}
          <Text style={{ fontWeight: '700' }}>Service*</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {SERVICE_SUGGESTIONS.map((n) => {
              const on = name === n;
              return (
                <Pressable
                  key={n}
                  onPress={() => { setName(n); setOtherText(''); }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
                >
                  <Text style={{ color: on ? colors.white : colors.dark, fontWeight: '700', fontSize: 14 }}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={otherText}
            onChangeText={(t) => { setOtherText(t); setName(t); }}
            placeholder="Autre service : ex. Retouches, Maquillage SFX…"
            placeholderTextColor={colors.grey}
            accessibilityLabel="Autre service"
            style={[input, { marginTop: 10 }, otherText.trim() && !isSuggestion ? { borderColor: colors.red, borderWidth: 1.5 } : null]}
          />

          <Text style={{ fontWeight: '700', marginTop: 16 }}>Budget / fourchette de prix (€)</Text>
          <Text style={{ color: colors.grey, fontSize: 12, marginBottom: 6 }}>Laisse le maximum vide pour afficher « À partir de ».</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput value={startingPrice} onChangeText={(t) => setStartingPrice(t.replace(/[^\d,.]/g, ''))} placeholder="Min. ex : 60" placeholderTextColor={colors.grey} keyboardType="decimal-pad" accessibilityLabel="Prix minimum" style={[input, { flex: 1, minWidth: 0, width: undefined }]} />
            <Text style={{ fontWeight: '700' }}>à</Text>
            <TextInput value={maxPrice} onChangeText={(t) => setMaxPrice(t.replace(/[^\d,.]/g, ''))} placeholder="Max. ex : 150" placeholderTextColor={colors.grey} keyboardType="decimal-pad" accessibilityLabel="Prix maximum" style={[input, { flex: 1, minWidth: 0, width: undefined }, badRange && { borderColor: colors.red }]} />
          </View>
          {badRange ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>Le prix maximum doit être supérieur au minimum.</Text> : servicePriceLabel({ startingPrice, maxPrice }) ? <Text style={{ color: colors.grey, fontSize: 12, marginTop: 4 }}>Affiché : {servicePriceLabel({ startingPrice, maxPrice })}</Text> : null}
          {/* Délai de réalisation, propre à chaque service (puces : pas de liste déroulante dans la feuille) */}
          <Text style={{ fontWeight: '700', marginTop: 16 }}>Délai de réalisation*</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {COMMISSION_DELAYS.map((d) => {
              const on = delay === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setDelay(d)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.dark : colors.white }}
                >
                  <Text style={{ color: on ? colors.white : colors.dark, fontWeight: '700', fontSize: 14 }}>{d}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ fontWeight: '700', marginTop: 16, marginBottom: 4 }}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Ex : perruques coiffées à la main, fibres résistantes à la chaleur."
            placeholderTextColor={colors.grey}
            multiline
            textAlignVertical="top"
            style={[input, { minHeight: 80 }]}
          />
          {/* Places disponibles pour ce service */}
          <Text style={{ fontWeight: '700', marginTop: 16 }}>Nombre de places</Text>
          <Text style={{ color: colors.grey, fontSize: 12, marginBottom: 6 }}>Combien de commandes tu peux prendre pour ce service. Laisse vide pour ne pas l’afficher.</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              onPress={() => { const n = parseInt(slots || '0', 10); setSlots(n > 1 ? String(n - 1) : ''); }}
              disabled={!slots}
              accessibilityRole="button"
              accessibilityLabel="Une place de moins"
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, opacity: slots ? 1 : 0.4 }}
            >
              <Ionicons name="remove" size={20} color={colors.dark} />
            </Pressable>
            <TextInput
              value={slots}
              onChangeText={(t) => setSlots(t.replace(/\D/g, '').slice(0, 2))}
              placeholder="—"
              placeholderTextColor={colors.grey}
              keyboardType="number-pad"
              accessibilityLabel="Nombre de places"
              style={[input, { width: 64, textAlign: 'center', fontWeight: '800', fontSize: 16 }]}
            />
            <Pressable
              onPress={() => setSlots(String(Math.min(99, parseInt(slots || '0', 10) + 1)))}
              accessibilityRole="button"
              accessibilityLabel="Une place de plus"
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}
            >
              <Ionicons name="add" size={20} color={colors.dark} />
            </Pressable>
            <Text style={{ flex: 1, color: colors.grey }}>{slotsLabel({ slots }) || 'Non affiché'}</Text>
          </View>
          <Text style={{ fontWeight: '700', marginTop: 16, marginBottom: 6 }}>Photos d’exemple ({photos.length}/{MAX_SERVICE_PHOTOS})</Text>
          <PhotoStrip photos={photos} max={MAX_SERVICE_PHOTOS} onChange={setPhotos} />
        </ScrollView>
      )}
    </BottomSheet>
  );
}

export default function MyCommissions() {
  return (
    <AuthGate icon="color-palette-outline" title="Mes commissions" text="Connecte-toi pour gérer tes commissions.">
      <MyCommissionsScreen />
    </AuthGate>
  );
}
