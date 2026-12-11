// Feuille de choix (listes déroulantes…).
// Téléphone : elle monte du bas de l'écran, avec une poignée.
// Écran large (tablette, ordinateur, ≥ 600 pt) : fenêtre centrée de 480 pt maximum, qui apparaît en fondu.
// Le fond s'assombrit en fondu ; titre et bouton « Fermer » en haut.
// `children` reçoit `dismiss(after?)` : ferme la feuille en douceur, puis exécute `after` (ex. enregistrer le choix).
import { ReactNode, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable as RNPressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from './Pressable';
import { colors, radius, type } from '../theme';

const native = Platform.OS !== 'web';
const WIDE = 600; // au-delà : fenêtre centrée plutôt que feuille en bas

export function BottomSheet({ visible, onClose, title, subtitle, children, footer, maxHeight = '80%' }: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: (dismiss: (after?: () => void) => void) => ReactNode;
  footer?: (dismiss: (after?: () => void) => void) => ReactNode;
  maxHeight?: `${number}%`;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = width >= WIDE;
  const [progress] = useState(() => new Animated.Value(0));

  const show = () => {
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  };
  const dismiss = (after?: () => void) => {
    Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(() => {
      onClose();
      after?.();
    });
  };

  // Téléphone : glisse depuis le bas. Écran large : léger glissement + zoom, en fondu.
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [wide ? 16 : height * 0.8, 0] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [wide ? 0.97 : 1, 1] });

  return (
    <Modal visible={visible} transparent animationType="none" onShow={show} onRequestClose={() => dismiss()} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: wide ? 'center' : 'stretch', padding: wide ? 24 : 0 }}>
        {/* Fond assombri : le toucher ferme la feuille (sans effet de fondu au toucher) */}
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(17,17,17,0.45)', opacity: progress }}>
          <RNPressable style={{ flex: 1 }} onPress={() => dismiss()} accessibilityRole="button" accessibilityLabel="Fermer" />
        </Animated.View>

        <Animated.View
          style={{
            transform: [{ translateY }, { scale }],
            opacity: wide ? progress : 1,
            maxHeight,
            width: wide ? '100%' : undefined,
            maxWidth: wide ? 480 : undefined,
            backgroundColor: colors.cream,
            borderRadius: wide ? radius.lg : 0,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            paddingBottom: wide ? 16 : Math.max(insets.bottom, 16),
            shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: wide ? 8 : -4 }, elevation: 16,
          }}
          accessibilityViewIsModal
        >
          {/* Poignée (téléphone seulement) */}
          {wide ? <View style={{ height: 12 }} /> : (
            <View style={{ alignItems: 'center', paddingTop: 8 }}>
              <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line }} />
            </View>
          )}
          {/* En-tête : titre + fermer */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={type.heading} accessibilityRole="header">{title}</Text>
              {subtitle ? <Text style={[type.caption, { marginTop: 2 }]}>{subtitle}</Text> : null}
            </View>
            <Pressable
              onPress={() => dismiss()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.line }}
            >
              <Ionicons name="close" size={18} color={colors.dark} />
            </Pressable>
          </View>
          <View style={{ flexShrink: 1, paddingHorizontal: 16 }}>{children(dismiss)}</View>
          {footer ? <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>{footer(dismiss)}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Ligne d'option dans une feuille : grande zone de toucher, coche à droite si choisie.
export function SheetOption({ label, selected, onPress, left, role = 'radio', first, last }: {
  label: string; selected: boolean; onPress: () => void; left?: ReactNode; role?: 'radio' | 'checkbox'; first?: boolean; last?: boolean;
}) {
  return (
    <RNPressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16,
        backgroundColor: pressed ? colors.cream : selected ? colors.redSoft : colors.white,
        borderTopLeftRadius: first ? radius.md : 0, borderTopRightRadius: first ? radius.md : 0,
        borderBottomLeftRadius: last ? radius.md : 0, borderBottomRightRadius: last ? radius.md : 0,
        borderBottomWidth: last ? 0 : 1, borderColor: colors.line,
      })}
    >
      {left}
      <Text style={{ flex: 1, fontSize: 16, fontWeight: selected ? '700' : '400', color: selected ? colors.red : colors.dark }}>{label}</Text>
      {role === 'checkbox' ? (
        <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={22} color={selected ? colors.red : colors.grey} />
      ) : selected ? (
        <Ionicons name="checkmark-circle" size={22} color={colors.red} />
      ) : null}
    </RNPressable>
  );
}
