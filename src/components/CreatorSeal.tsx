// Logo « Créateur ANIMED » : un sceau dentelé rouge (comme un label de qualité), le logo « A » d'ANIMED
// (assets/images/logo-a.png) dans un rond au centre, et une petite étoile dorée.
// Réservé aux membres au statut « Créateur Animed ».
import { Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { Image } from 'expo-image';
import { Member } from '../data/mock';
import { colors, radius } from '../theme';

export const isCreator = (m: Pick<Member, 'status'>) => m.status === 'Créateur Animed';

// Contour en dents de scie (sceau) : 16 pointes autour du centre.
function sealPoints(cx: number, cy: number, outer: number, inner: number, teeth = 16) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / teeth - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}
const SEAL = sealPoints(50, 50, 49, 43);
// Petite étoile à 5 branches.
function starPath(cx: number, cy: number, r: number) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)} `;
  }
  return `${d}Z`;
}
const STAR = starPath(72, 26, 11);

// Le sceau seul.
// outline : contour beige, pour poser le sceau sur un fond rouge.
export function CreatorSeal({ size = 24, style, outline }: { size?: number; style?: ViewStyle; outline?: boolean }) {
  return (
    <View style={[{ width: size, height: size }, style]} accessibilityRole="image" accessibilityLabel="Créateur ANIMED">
      {/* Bord dentelé + anneau crème */}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Polygon points={SEAL} fill={colors.red} stroke={outline ? colors.cream : undefined} strokeWidth={outline ? 3 : 0} />
        <Circle cx={50} cy={50} r={36} fill={colors.cream} />
      </Svg>
      {/* Logo « A » d'ANIMED, dans un rond au centre (agrandi pour remplir le rond) */}
      <View style={{ position: 'absolute', left: size * 0.19, top: size * 0.19, width: size * 0.62, height: size * 0.62, borderRadius: size * 0.31, overflow: 'hidden', backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={require('../../assets/images/logo-a.png')} style={{ width: size * 0.8, height: size * 0.8 }} contentFit="contain" />
      </View>
      {/* Étoile dorée par-dessus */}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Path d={STAR} fill={colors.yellow} stroke={colors.red} strokeWidth={2} />
      </Svg>
    </View>
  );
}

// Pastille « CRÉATEUR ANIMED » avec le sceau (profils, fiches, mises en avant).
export function CreatorBadge({ size = 'md', style }: { size?: 'sm' | 'md'; style?: ViewStyle }) {
  const sm = size === 'sm';
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingLeft: 2, paddingRight: sm ? 8 : 10, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.dark }, style]}>
      <CreatorSeal size={sm ? 18 : 24} />
      <Text style={{ color: colors.cream, fontWeight: '800', fontSize: sm ? 10 : 12, letterSpacing: 0.3 }}>CRÉATEUR ANIMED</Text>
    </View>
  );
}
