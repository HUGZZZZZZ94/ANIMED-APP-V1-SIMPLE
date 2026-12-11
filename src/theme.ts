import type { TextStyle, ViewStyle } from 'react-native';

// Style ANIMED : fond crème, cartes blanc papier au contour fin, rouge pour les actions,
// titres en Bricolage Grotesque très gras (formes rondes et épaisses, comme le logo).

export const colors = {
  red: '#CC392B',
  cream: '#FBF3E0',
  dark: '#1E1A16', // encre : texte, contours
  yellow: '#FFD23F',
  white: '#FFFDF7', // papier : cartes et champs, un peu plus clair que le fond crème
  grey: '#6F675E', // textes secondaires : contraste 5:1 sur le beige (minimum d'accessibilité : 4,5:1)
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
  redPale: '#F6D9CF', // pastille de l'onglet actif, avatar sans photo
};
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const space = (n: number) => n * 4;

// Police des titres et des prix (chargée dans app/_layout.tsx). Le texte courant reste la police du système.
export const fonts = { display: 'BricolageGrotesque_800ExtraBold' };

// Contour fin des cartes, champs et photos.
export const outline: ViewStyle = { borderWidth: 1, borderColor: colors.line };

// Échelle de texte : n'utiliser que ces tailles, pour une hiérarchie lisible.
// Titres : police d'affichage ; le texte courant reste normal.
export const type = {
  display: { fontSize: 30, fontFamily: fonts.display, letterSpacing: -0.5 },
  title: { fontSize: 22, fontFamily: fonts.display },
  heading: { fontSize: 20, fontFamily: fonts.display },
  subheading: { fontSize: 16, fontWeight: '800' },
  body: { fontSize: 14 },
  label: { fontSize: 14, fontWeight: '700' },
  caption: { fontSize: 12, color: colors.grey },
  micro: { fontSize: 11, fontWeight: '700' },
} satisfies Record<string, TextStyle>;
