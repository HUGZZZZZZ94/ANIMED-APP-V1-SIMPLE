// Galerie de la fiche article : les photos défilent horizontalement, une par écran,
// avec un compteur « 2 / 4 » et des points en bas. Sans photo : la couleur + icône de remplacement.
import { useState } from 'react';
import { FlatList, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Image } from 'expo-image';
import { Photo } from './ui';
import { colors, radius } from '../theme';

export function PhotoGallery({ photos, tone, height, alt }: { photos: string[]; tone: string; height: number; alt: string }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  if (photos.length <= 1) return <Photo tone={tone} image={photos[0]} size={height} />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(Math.max(0, Math.min(photos.length - 1, i)));
  };

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: tone }}
      accessibilityLabel={`${alt}, photo ${index + 1} sur ${photos.length}. Balaie vers la gauche ou la droite pour voir les autres photos.`}
    >
      {width > 0 && (
        <FlatList
          data={photos}
          keyExtractor={(uri, i) => `${i}-${uri}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={32}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height }} contentFit="cover" transition={200} />}
        />
      )}
      {/* Compteur en haut à droite */}
      <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <Text style={{ color: colors.white, fontSize: 12, fontWeight: '700' }}>{index + 1} / {photos.length}</Text>
      </View>
      {/* Points en bas */}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        {photos.map((_, i) => (
          <View key={i} style={{ width: i === index ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === index ? colors.white : 'rgba(255,255,255,0.6)' }} />
        ))}
      </View>
    </View>
  );
}
