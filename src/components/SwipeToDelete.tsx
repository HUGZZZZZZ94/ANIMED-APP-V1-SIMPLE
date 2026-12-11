import { ReactNode, useState } from 'react';
import { Animated, PanResponder, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

const ACTION_WIDTH = 96;

// Ligne qu'on glisse vers la gauche pour faire apparaître « Supprimer ».
// Toucher « Supprimer » retire la ligne. (Lecteurs d'écran : mettre une action « Supprimer » sur le contenu.)
export function SwipeToDelete({ children, onDelete }: { children: ReactNode; onDelete: () => void }) {
  // Valeur animée + gestion du geste, créées une seule fois.
  const [{ x, pan, slideOut }] = useState(() => {
    const x = new Animated.Value(0);
    let open = false;
    const snap = (to: number) => {
      open = to !== 0;
      Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0 }).start();
    };
    const slideOut = (done: () => void) => Animated.timing(x, { toValue: -600, duration: 180, useNativeDriver: true }).start(() => done());
    const pan = PanResponder.create({
      // On ne prend la main que pour un geste nettement horizontal (le défilement vertical reste possible).
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => x.setValue(Math.min(0, (open ? -ACTION_WIDTH : 0) + g.dx)),
      onPanResponderRelease: (_, g) => {
        const pos = (open ? -ACTION_WIDTH : 0) + g.dx;
        if (pos < -ACTION_WIDTH / 2) snap(-ACTION_WIDTH);
        else snap(0);
      },
      onPanResponderTerminate: () => snap(open ? -ACTION_WIDTH : 0),
    });
    return { x, pan, slideOut };
  });

  return (
    <View style={{ overflow: 'hidden' }}>
      <Pressable
        onPress={() => slideOut(onDelete)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: ACTION_WIDTH, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', gap: 2 }}
      >
        <Ionicons name="trash-outline" size={20} color={colors.white} />
        <Text style={{ color: colors.white, fontWeight: '700', fontSize: 12 }}>Supprimer</Text>
      </Pressable>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }], backgroundColor: colors.cream }}>
        {children}
      </Animated.View>
    </View>
  );
}
