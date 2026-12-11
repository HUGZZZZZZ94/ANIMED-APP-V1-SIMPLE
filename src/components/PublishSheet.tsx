import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './ui';
import { colors, radius, fonts } from '../theme';

// Publication d'une annonce : barre de chargement, puis confirmation avec accès à « Mes annonces ».
// Mock : la durée simule l'envoi des photos et des informations au serveur.
const DURATION = 2200;

export function PublishSheet({ visible, onPublished, onSeeListings, onSellAnother }: {
  visible: boolean;
  onPublished: () => void; // appelé quand la barre arrive au bout (l'article est alors en ligne)
  onSeeListings: () => void;
  onSellAnother: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [done, setDone] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    const id = progress.addListener(({ value }) => setPercent(Math.round(value * 100)));
    const anim = Animated.timing(progress, { toValue: 1, duration: DURATION, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start(({ finished }) => {
      if (!finished) return;
      onPublished();
      setDone(true);
    });
    return () => { anim.stop(); progress.removeListener(id); setDone(false); setPercent(0); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- relancé uniquement à l'ouverture
  }, [visible]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (done) onSellAnother(); }}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 380, backgroundColor: colors.cream, borderRadius: radius.lg, padding: 24, alignItems: 'center', gap: 10 }}>
          {done ? (
            <>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="checkmark" size={36} color={colors.cream} />
              </View>
              <Text style={{ fontSize: 22, fontFamily: fonts.display, textAlign: 'center' }} accessibilityLiveRegion="polite">Ton article est en ligne !</Text>
              <Text style={{ color: colors.grey, textAlign: 'center' }}>Il est visible par tous les membres ANIMED.</Text>
              <Button label="Voir mes annonces" onPress={onSeeListings} style={{ alignSelf: 'stretch', marginTop: 8 }} />
              <Button label="Vendre un autre article" kind="outline" onPress={onSellAnother} style={{ alignSelf: 'stretch' }} />
            </>
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={40} color={colors.red} />
              <Text style={{ fontSize: 18, fontWeight: '800' }}>Publication en cours…</Text>
              <Text style={{ color: colors.grey, textAlign: 'center' }}>Envoi de tes photos et de ta description.</Text>
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: percent }}
                style={{ alignSelf: 'stretch', height: 10, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden', marginTop: 8 }}
              >
                <Animated.View style={{ width, height: '100%', backgroundColor: colors.red, borderRadius: radius.pill }} />
              </View>
              <Text style={{ fontWeight: '800', color: colors.red }}>{percent} %</Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
