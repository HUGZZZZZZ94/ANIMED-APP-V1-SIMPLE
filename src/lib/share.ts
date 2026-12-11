import { Platform, Share } from 'react-native';
import * as Linking from 'expo-linking';
import { Member } from '../data/mock';
import { onSale } from './availability';

// Partager un profil (le mien ou celui d'un membre) : ouvre la feuille de partage du téléphone
// (Messages, WhatsApp, Instagram, copier…) avec un lien qui ouvre le profil dans l'app.
// ⚠️ Le lien utilise le schéma de l'app (animed://…) : il ne s'ouvre que si l'app est installée
// (et vaut exp://… dans Expo Go). Pour un lien web public (https://…), il faudra un site et des
// « universal links » / « app links ».
// Contenu partagé (texte + lien), aussi affiché dans l'aperçu avant partage.
export function profileShareContent(m: Member, mine = false) {
  const url = Linking.createURL(`/member/${m.id}`);
  const listings = onSale().filter((a) => a.sellerId === m.id); // articles encore en vente
  const n = listings.length;
  const who = m.username ? `@${m.username}` : m.name;
  const intro = mine ? `Retrouve mon profil ${who} sur ANIMED` : `Découvre le profil de ${who} sur ANIMED`;
  const text = `${intro} : ${n} article${n > 1 ? 's' : ''} en vente, la marketplace 100 % cosplay.`;
  return { url, text, who, listings };
}

export async function shareProfile(m: Member, mine = false) {
  const { url, text, who } = profileShareContent(m, mine);
  try {
    // iOS : le lien passe dans `url` (sinon il apparaît deux fois) ; Android : il doit être dans le message.
    await Share.share(Platform.OS === 'ios' ? { message: text, url } : { message: `${text}\n${url}`, title: `${who} sur ANIMED` });
  } catch {
    // Partage annulé ou indisponible : rien à faire.
  }
}
