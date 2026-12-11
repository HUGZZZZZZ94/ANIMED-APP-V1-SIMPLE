import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TextInput } from './TextInput';
import { BottomSheet, SheetOption } from './BottomSheet';
import { Button } from './ui';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { RequiredHint, useRequiredField } from './FormValidation';

// Champ « liste déroulante » : ouvre une feuille en bas de l'écran (BottomSheet) avec les choix.
// Avec `onAdd`, la feuille propose aussi d'ajouter une valeur absente de la liste
// (ex. une nouvelle licence) ; `onAdd` renvoie la valeur retenue, qui est alors sélectionnée.
export function SelectField({ label, value, options, onChange, placeholder = 'Choisir', onAdd, addLabel = 'Ajouter', searchable, swatches }: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
  onAdd?: (v: string) => string;
  addLabel?: string;
  searchable?: boolean;
  swatches?: Record<string, string>; // option → couleur (hex, ou « multicolor ») : pastille à gauche
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const close = () => { setOpen(false); setText(''); };

  // Avec ajout possible, la saisie sert aussi à filtrer la liste.
  const filterable = searchable || !!onAdd;
  const q = text.trim().toLowerCase();
  const shown = filterable && q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
  const exact = options.some((o) => o.toLowerCase() === q);
  const title = label.replace(/\*$/, '');
  const { ref: reqRef, error: reqError } = useRequiredField(label, !value);

  return (
    <View ref={reqRef} style={{ marginTop: 12 }}>
      <Text style={{ fontWeight: '700', marginBottom: 4, color: reqError ? colors.red : colors.dark }}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${title} : ${value || 'non renseigné'}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: reqError ? 2 : 1, borderColor: reqError ? colors.red : colors.line }}
      >
        {swatches && value ? <Swatch color={swatches[value]} /> : null}
        <Text style={{ flex: 1, color: value ? colors.dark : colors.grey }}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.dark} />
      </Pressable>
      <RequiredHint show={reqError} />
      <BottomSheet visible={open} onClose={close} title={title}>
        {(dismiss) => (
          <>
            {filterable && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, marginBottom: 12 }}>
                <Ionicons name="search-outline" size={18} color={colors.grey} />
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder={onAdd ? 'Rechercher ou ajouter…' : 'Rechercher…'}
                  placeholderTextColor={colors.grey}
                  returnKeyType={onAdd ? 'done' : 'search'}
                  onSubmitEditing={() => { if (onAdd && q && !exact) dismiss(() => onChange(onAdd(text))); }}
                  style={{ flex: 1, paddingVertical: 12, color: colors.dark }}
                />
              </View>
            )}
            {/* Ajout possible : on le dit tant que rien n'est tapé (sinon personne ne le devine) */}
            {onAdd && !q && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 10, paddingHorizontal: 4 }}>
                <Ionicons name="information-circle-outline" size={16} color={colors.grey} />
                <Text style={{ flex: 1, color: colors.grey, fontSize: 12 }}>Pas dans la liste ? Tape son nom ci-dessus pour l’ajouter.</Text>
              </View>
            )}
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
              {onAdd && !!q && !exact && (
                <Pressable
                  onPress={() => dismiss(() => onChange(onAdd(text)))}
                  accessibilityRole="button"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 16, marginBottom: 8, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.red }}
                >
                  <Ionicons name="add-circle" size={22} color={colors.red} />
                  <Text style={{ flex: 1, color: colors.red, fontWeight: '700' }}>{addLabel} « {text.trim()} »</Text>
                </Pressable>
              )}
              {shown.map((o, i) => (
                <SheetOption
                  key={o}
                  label={o}
                  selected={o === value}
                  first={i === 0}
                  last={i === shown.length - 1}
                  left={swatches ? <Swatch color={swatches[o]} /> : undefined}
                  onPress={() => dismiss(() => onChange(o))}
                />
              ))}
              {shown.length === 0 && !onAdd && <Text style={{ color: colors.grey, paddingVertical: 14, textAlign: 'center' }}>Aucun résultat.</Text>}
            </ScrollView>
          </>
        )}
      </BottomSheet>
    </View>
  );
}

// Pastille de couleur. « multicolor » : trois bandes ; pas de couleur (ex. « Aucune ») : rond en pointillés.
const MULTI = ['#D62828', '#F5D547', '#3A7BD5'];
function Swatch({ color }: { color?: string }) {
  const base = { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' as const };
  if (!color) return <View style={{ ...base, borderStyle: 'dashed', borderColor: colors.grey }} />;
  if (color === 'multicolor') {
    return (
      <View style={{ ...base, flexDirection: 'row' }}>
        {MULTI.map((c) => <View key={c} style={{ flex: 1, backgroundColor: c }} />)}
      </View>
    );
  }
  return <View style={{ ...base, backgroundColor: color }} />;
}

// Liste déroulante à choix multiples : on coche plusieurs options puis on valide.
export function MultiSelectField({ label, values, options, onChange, placeholder = 'Choisir' }: {
  label: string;
  values: string[];
  options: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const title = label.replace(/\*$/, '');
  const toggle = (o: string) => onChange(values.includes(o) ? values.filter((x) => x !== o) : options.filter((x) => x === o || values.includes(x)));
  const { ref: reqRef, error: reqError } = useRequiredField(label, values.length === 0);
  return (
    <View ref={reqRef} style={{ marginTop: 12 }}>
      <Text style={{ fontWeight: '700', marginBottom: 4, color: reqError ? colors.red : colors.dark }}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${title} : ${values.length ? values.join(', ') : 'non renseigné'}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: 12, padding: 12, borderWidth: reqError ? 2 : 1, borderColor: reqError ? colors.red : colors.line }}
      >
        <Text style={{ flex: 1, color: values.length ? colors.dark : colors.grey }} numberOfLines={2}>{values.length ? values.join(', ') : placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.dark} />
      </Pressable>
      <RequiredHint show={reqError} />
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={title}
        subtitle="Plusieurs choix possibles."
        footer={(dismiss) => <Button label={values.length ? `Valider (${values.length})` : 'Valider'} onPress={() => dismiss()} />}
      >
        {() => (
          <ScrollView style={{ flexShrink: 1 }}>
            {options.map((o, i) => (
              <SheetOption key={o} label={o} role="checkbox" selected={values.includes(o)} first={i === 0} last={i === options.length - 1} onPress={() => toggle(o)} />
            ))}
          </ScrollView>
        )}
      </BottomSheet>
    </View>
  );
}
