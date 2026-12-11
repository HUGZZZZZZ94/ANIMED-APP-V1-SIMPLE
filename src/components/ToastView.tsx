import { useEffect, useState } from 'react';
import { Animated, Text } from 'react-native';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { hideToast, useToast } from '../lib/toast';
import { colors, radius } from '../theme';

// Affiche la confirmation en cours, juste au-dessus de la barre d'onglets. Toucher pour la fermer.
export function ToastView({ bottom }: { bottom: number }) {
  const t = useToast();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!t) return;
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [t, opacity]);
  if (!t) return null;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom, alignItems: 'center', opacity }}>
      <Pressable
        onPress={hideToast}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 460, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.dark, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 }}
      >
        <Ionicons name={t.icon} size={20} color={colors.yellow} />
        <Text style={{ color: colors.white, fontWeight: '700', flexShrink: 1 }}>{t.text}</Text>
      </Pressable>
    </Animated.View>
  );
}
