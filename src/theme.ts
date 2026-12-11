import type { TextStyle } from 'react-native';

export const colors = {
  red: '#CC392B',
  cream: '#FBF3E0',
  dark: '#111111',
  yellow: '#FFD23F',
  white: '#FFFFFF',
  grey: '#8A8178',
  line: '#E8DEC8',
  green: '#2E7D4F', // statut positif (ex. commissions ouvertes)
  // Encadrés d'état : fond clair + texte foncé, lisibles sur la crème.
  successBg: '#E6F4EA',
  successText: '#1E6B3C',
  warning: '#E0A800',
  warningBg: '#FFF4D1',
  warningText: '#6B5B00',
  dangerBg: '#FDECEC',
  redSoft: '#FDF1EF', // fond d'une option choisie
};
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const space = (n: number) => n * 4;

// Échelle de texte : n'utiliser que ces tailles, pour une hiérarchie lisible.
// Le très gras (900) est réservé aux titres ; le texte courant reste normal.
export const type = {
  display: { fontSize: 28, fontWeight: '900' },
  title: { fontSize: 22, fontWeight: '900' },
  heading: { fontSize: 18, fontWeight: '800' },
  subheading: { fontSize: 16, fontWeight: '800' },
  body: { fontSize: 14 },
  label: { fontSize: 14, fontWeight: '700' },
  caption: { fontSize: 12, color: colors.grey },
  micro: { fontSize: 11, fontWeight: '700' },
} satisfies Record<string, TextStyle>;
