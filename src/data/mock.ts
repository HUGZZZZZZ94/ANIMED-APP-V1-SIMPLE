import { Category } from '../lib/pricing';

export type Article = {
  id: string; title: string; price: number; category: Category; condition: string;
  licence: string; character?: string; size?: string; weight: number; sellerId: string;
  tone: string; description: string; fabrication?: string;
  image?: string; // photo principale (démo : photos libres de droits Unsplash)
  images?: string[]; // toutes les photos de l'annonce, la principale en premier (20 maximum)
  likes: number; // nombre de membres qui ont mis l'article en favori
  specs?: Record<string, string>; // caractéristiques propres à la catégorie (pointure, longueur, format…), utilisées par les filtres
};
export type Member = {
  id: string; name: string; status: 'Membre' | 'Vendeur' | 'Créateur Animed'; bio: string;
  rating: number; reviews: number; followers: number; commissions?: boolean;
  photo?: string; // URL de la photo de profil (absente tant que les comptes ne sont pas branchés)
  username?: string; // nom d'utilisateur (@…)
  banner?: string; // URL de la bannière de profil (à défaut : bannière aux couleurs ANIMED)
  since?: string; // membre depuis (mois et année)
  city?: string; // ville affichée sur le profil
  deleted?: boolean; // compte supprimé : profil anonymisé, plus visible
};

export const members: Member[] = [
  { id: 'm1', name: 'Léa M.', status: 'Créateur Animed', bio: 'Cosplays faits main, Genshin et Zelda.', rating: 4.9, reviews: 23, followers: 112, commissions: true, since: 'mars 2023', city: 'Lyon' },
  { id: 'm2', name: 'Nico P.', status: 'Vendeur', bio: 'Je revends mes cosplays après les conventions.', rating: 4.6, reviews: 9, followers: 31, since: 'juin 2024', city: 'Lille' },
  { id: 'm3', name: 'Sana K.', status: 'Vendeur', bio: 'Perruques stylées, expédition rapide.', rating: 5, reviews: 14, followers: 48, since: 'janv. 2024', city: 'Paris' },
  { id: 'm4', name: 'Tom R.', status: 'Membre', bio: '', rating: 0, reviews: 0, followers: 3 },
  // Créateurs fictifs supplémentaires pour remplir le carrousel de l'accueil.
  { id: 'm5', name: 'Inès D.', status: 'Créateur Animed', bio: 'Armures en EVA et props sur mesure.', rating: 4.8, reviews: 17, followers: 86, commissions: true },
  { id: 'm6', name: 'Yuki B.', status: 'Créateur Animed', bio: 'Perruques coiffées à la main.', rating: 4.7, reviews: 11, followers: 64, commissions: true },
  { id: 'm7', name: 'Hugo L.', status: 'Créateur Animed', bio: 'Patrons de couture pour cosplays.', rating: 5, reviews: 8, followers: 40 },
  { id: 'm8', name: 'Clara V.', status: 'Créateur Animed', bio: 'Robes de princesses et tenues Disney.', rating: 4.9, reviews: 21, followers: 97, commissions: true },
  { id: 'm10', name: 'Maëlle R.', status: 'Créateur Animed', bio: 'Props, armures et décors de shooting, le week-end entre deux conventions.', rating: 4.6, reviews: 5, followers: 29, commissions: true, since: 'févr. 2025', city: 'Bordeaux' },
  { id: 'm11', name: 'Kenji T.', status: 'Créateur Animed', bio: 'Couturier costumier : tenues sur mesure, broderie et cuir.', rating: 4.9, reviews: 38, followers: 154, commissions: true, since: 'nov. 2022', city: 'Toulouse' },
  { id: 'm12', name: 'Zoé F.', status: 'Vendeur', bio: 'Perruques et petits accessoires, je fais aussi quelques commissions.', rating: 4.5, reviews: 7, followers: 22, commissions: true, since: 'août 2025', city: 'Rennes' },
  // Le compte de la personne connectée (connexion simulée, voir src/lib/auth.ts).
  { id: 'm9', name: 'Alex', username: 'alex.cosplay', status: 'Vendeur', bio: 'Cosplayeuse depuis 2018, je vends les tenues de mes anciennes conventions.', rating: 4.8, reviews: 6, followers: 27, since: 'sept. 2025', city: 'Nantes' },
];

export const articles: Article[] = [
  { id: 'a1', title: 'Cosplay Ganyu', price: 60, category: 'Cosplay', condition: 'Neuf avec étiquette', licence: 'Genshin Impact', character: 'Ganyu', size: 'M', weight: 2, sellerId: 'm1', likes: 24, tone: '#8FB6E8', description: 'Cosplay complet, jamais porté.', fabrication: 'Industrielle', specs: { cosplayType: 'Tenue complète', euSize: '38', gender: 'Femme' } },
  { id: 'a2', title: 'Perruque Furina', price: 15, category: 'Perruques', condition: 'Très bon état', licence: 'Genshin Impact', character: 'Furina', weight: 0.5, sellerId: 'm3', likes: 9, tone: '#B8D5F0', description: 'Perruque prête à porter.', specs: { wigType: 'Classique', wigStyle: 'Lisse', fiber: 'Synthétique', cap: 'Ajustable', universe: 'Jeux-Vidéo', length: 'Mi-longue (30–60 cm)' } },
  { id: 'a3', title: 'Dague Lohen', price: 62, category: 'Accessoires', condition: 'Bon état', licence: 'Genshin Impact', weight: 1, sellerId: 'm1', likes: 31, tone: '#6C8EBF', description: 'Impression 3D peinte à la main.', fabrication: 'Fait main', specs: { accType: 'Armes', usage: 'Porté et Décoration / Scène', material: 'Thermoplastique', dimensions: '35 x 6 x 3 cm', led: 'Non' } },
  { id: 'a4', title: 'Cosplay Maki Zenin', price: 85, category: 'Cosplay', condition: 'Très bon état', licence: 'Jujutsu Kaisen', character: 'Maki', size: 'S', weight: 2.5, sellerId: 'm2', likes: 17, tone: '#7BA68A', description: 'Tenue complète avec ceinture.', specs: { cosplayType: 'Uniforme', euSize: '36', gender: 'Femme' } },
  { id: 'a5', title: 'Patron veste Kakashi', price: 14, category: 'Patrons', condition: '', licence: 'Naruto', weight: 0, sellerId: 'm1', likes: 12, tone: '#E8C27B', description: 'Patron PDF, tailles XS à XXL, notice incluse.', specs: { patternType: 'Couture (tissu)', format: 'PDF', pdfDetails: 'PDF A4, Avec calques, Avec marges de couture', level: 'Intermédiaire', sizes: 'XS, S, M, L, XL, XXL', pages: '24', language: 'Français', instructions: 'Oui' } },
  { id: 'a6', title: 'Cosplay Ahri Star Guardian', price: 95, category: 'Cosplay', condition: 'Bon état', licence: 'League of Legends', character: 'Ahri', size: 'M', weight: 3, sellerId: 'm2', likes: 42, tone: '#E8A0C0', description: 'Tenue complète, perruque non incluse.', specs: { cosplayType: 'Tenue complète', euSize: '38', gender: 'Femme' } },
  // Annonces de la personne connectée (Alex, m9).
  { id: 'a7', title: 'Cosplay Nami (Wano)', price: 48, category: 'Cosplay', condition: 'Très bon état', licence: 'One Piece', character: 'Nami', size: 'S', weight: 1.5, sellerId: 'm9', likes: 11, tone: '#F2A65A', description: 'Kimono complet porté une fois en convention.', fabrication: 'Industrielle', specs: { cosplayType: 'Tenue complète', euSize: '36', gender: 'Femme' } },
  { id: 'a8', title: 'Bouclier Hylien', price: 35, category: 'Accessoires', condition: 'Bon état', licence: 'Zelda', weight: 2, sellerId: 'm9', likes: 7, tone: '#5B7DB1', description: 'Bouclier en mousse EVA, peint à la main.', fabrication: 'Fait main', specs: { accType: 'Prop', usage: 'Porté', material: 'Mousse EVA', dimensions: '50 x 40 x 5 cm', led: 'Non' } },
  { id: 'a37', title: 'Perruque arc-en-ciel à recoiffer', price: 8, category: 'Restes & incomplets', condition: 'Moyen', licence: 'Original', weight: 0.4, sellerId: 'm9', likes: 2, tone: '#E8A0C0', description: 'Perruque colorée, quelques nœuds : à démêler et recoiffer.', specs: { leftoverType: 'Perruque à retravailler', pieces: '1', work: 'Démêler, recouper la frange, refaire le volume.' } },

  // ——— Cosplays ———
  { id: 'a9', title: 'Cosplay Raiden Shogun', price: 120, category: 'Cosplay', condition: 'Très bon état', licence: 'Genshin Impact', character: 'Raiden Shogun', size: 'M', weight: 3, sellerId: 'm11', likes: 58, tone: '#9B7BC8', description: 'Kimono violet doublé, obi et ornements cousus main. Porté deux fois.', fabrication: 'Fait main', specs: { cosplayType: 'Tenue complète', euSize: '38', gender: 'Femme' } },
  { id: 'a10', title: 'Cosplay Nezuko', price: 45, category: 'Cosplay', condition: 'Bon état', licence: 'Demon Slayer', character: 'Nezuko', size: 'S', weight: 1.5, sellerId: 'm3', likes: 33, tone: '#F2B8C6', description: 'Kimono rose, haori et obi. Bambou non inclus.', fabrication: 'Industrielle', specs: { cosplayType: 'Tenue complète', euSize: '36', gender: 'Femme' } },
  { id: 'a11', title: 'Uniforme Nobara Kugisaki', price: 55, category: 'Cosplay', condition: 'Très bon état', licence: 'Jujutsu Kaisen', character: 'Nobara', size: 'M', weight: 1.5, sellerId: 'm2', likes: 19, tone: '#3B3B58', description: 'Veste et jupe d’uniforme de Jujutsu Tech, boutons dorés.', fabrication: 'Industrielle', specs: { cosplayType: 'Uniforme', euSize: '38', gender: 'Femme' } },
  { id: 'a12', title: 'Cosplay Firefly', price: 110, category: 'Cosplay', condition: 'Neuf sans étiquette', licence: 'Honkai Star Rail', character: 'Firefly', size: 'S', weight: 2, sellerId: 'm8', likes: 47, tone: '#CFE3D0', description: 'Robe et accessoires de tête, réalisée sur mesure puis jamais portée.', fabrication: 'Fait main', specs: { cosplayType: 'Robe', euSize: '36', gender: 'Femme' } },
  { id: 'a13', title: 'Robe Maléfique', price: 70, category: 'Cosplay', condition: 'Bon état', licence: 'Disney', character: 'Maléfique', size: 'L', weight: 2, sellerId: 'm8', likes: 26, tone: '#2C2C2C', description: 'Longue robe noire avec col montant, cornes vendues à part.', fabrication: 'Fait main', specs: { cosplayType: 'Robe', euSize: '40', gender: 'Femme' } },
  { id: 'a14', title: 'Cosplay Kai’Sa', price: 90, category: 'Cosplay', condition: 'Très bon état', licence: 'League of Legends', character: 'Kai’Sa', size: 'M', weight: 2.5, sellerId: 'm5', likes: 21, tone: '#7D4CC2', description: 'Combinaison et pièces d’armure en EVA, perruque violette incluse.', fabrication: 'Fait main', specs: { cosplayType: 'Combinaison', euSize: '38', gender: 'Femme' } },
  { id: 'a15', title: 'Lot 3 cosplays Mugiwara', price: 130, category: 'Cosplay', condition: 'Bon état', licence: 'One Piece', character: 'Luffy, Zoro, Sanji', size: 'L', weight: 4, sellerId: 'm4', likes: 14, tone: '#F2A65A', description: 'Lot de trois tenues pour un groupe, tailles M à XL.', fabrication: 'Industrielle', specs: { cosplayType: 'Tenue complète', euSize: '42', gender: 'Unisexe' } },

  // ——— Perruques ———
  { id: 'a16', title: 'Lot de 3 perruques', price: 35, category: 'Perruques', condition: 'Très bon état', licence: 'Original', weight: 1, sellerId: 'm12', likes: 12, tone: '#D9C4A0', description: 'Trois perruques courtes, couleurs naturelles, portées une fois.', specs: { wigType: 'Classique', wigStyle: 'Lisse', fiber: 'Synthétique', cap: 'Ajustable', universe: 'Original', length: 'Courte (< 30 cm)' } },
  { id: 'a17', title: 'Perruque Kai’Sa violette', price: 28, category: 'Perruques', condition: 'Bon état', licence: 'League of Legends', character: 'Kai’Sa', weight: 0.5, sellerId: 'm6', likes: 18, tone: '#B59AD8', description: 'Lace front violette, mèches dégradées, coiffée à la main.', specs: { wigType: 'Lace Front', wigStyle: 'Lisse', fiber: 'Synthétique', cap: 'Ajustable', universe: 'Jeux-Vidéo', length: 'Longue (> 60 cm)' } },
  { id: 'a18', title: 'Perruque Ganyu lace front', price: 42, category: 'Perruques', condition: 'Neuf sans étiquette', licence: 'Genshin Impact', character: 'Ganyu', weight: 0.6, sellerId: 'm6', likes: 29, tone: '#9EC5EF', description: 'Bleu glacier, cornes non incluses, résiste à la chaleur.', specs: { wigType: 'Lace Front', wigStyle: 'Ondulée', fiber: 'Synthétique', cap: 'Ajustable', universe: 'Jeux-Vidéo', length: 'Longue (> 60 cm)' } },
  { id: 'a19', title: 'Perruque carré gris perle', price: 18, category: 'Perruques', condition: 'Très bon état', licence: 'Honkai Star Rail', character: 'Jing Yuan', weight: 0.4, sellerId: 'm12', likes: 6, tone: '#C9C9C9', description: 'Carré gris lisse, frange droite, idéal pour plusieurs personnages.', specs: { wigType: 'Classique', wigStyle: 'Lisse', fiber: 'Synthétique', cap: 'Ajustable', universe: 'Jeux-Vidéo', length: 'Courte (< 30 cm)' } },
  { id: 'a20', title: 'Perruque multicolore Jinx', price: 22, category: 'Perruques', condition: 'Bon état', licence: 'League of Legends', character: 'Jinx', weight: 0.5, sellerId: 'm3', likes: 15, tone: '#5BB7D6', description: 'Longues mèches colorées, à tresser selon le personnage.', specs: { wigType: 'Classique', wigStyle: 'Tressée', fiber: 'Synthétique', cap: 'Non-ajustable', universe: 'Jeux-Vidéo', length: 'Longue (> 60 cm)' } },

  // ——— Chaussures ———
  { id: 'a21', title: 'Bottes de Link', price: 40, category: 'Chaussures', condition: 'Bon état', licence: 'Zelda', character: 'Link', weight: 1.5, sellerId: 'm2', likes: 20, tone: '#8B5A2B', description: 'Bottes en cuir marron à lacets, patinées pour le cosplay.', specs: { shoeSize: '42', heelHeight: 'Petit talon (1 à 3 cm)', heelType: 'Bloc', closure: 'Lacets', gender: 'Mixte' } },
  { id: 'a22', title: 'Rangers noires Maki', price: 32, category: 'Chaussures', condition: 'Très bon état', licence: 'Jujutsu Kaisen', character: 'Maki', weight: 1.4, sellerId: 'm4', likes: 9, tone: '#2C2C2C', description: 'Rangers noires montantes à lacets, semelle crantée.', specs: { shoeSize: '38', heelHeight: 'Petit talon (1 à 3 cm)', heelType: 'Bloc', closure: 'Lacets', gender: 'Femme' } },
  { id: 'a23', title: 'Sandales dorées Raiden', price: 26, category: 'Chaussures', condition: 'Neuf avec étiquette', licence: 'Genshin Impact', character: 'Raiden Shogun', weight: 0.8, sellerId: 'm11', likes: 11, tone: '#D9B45B', description: 'Talons dorés pour compléter le kimono, jamais portés.', specs: { shoeSize: '39', heelHeight: 'Haut talon (6 à 9 cm)', heelType: 'Aiguille', closure: 'Boucle', gender: 'Femme' } },
  { id: 'a24', title: 'Escarpins perlés de princesse', price: 38, category: 'Chaussures', condition: 'Très bon état', licence: 'Disney', character: 'Cendrillon', weight: 0.9, sellerId: 'm8', likes: 24, tone: '#F4E4EC', description: 'Plateformes ornées de perles et de nœuds.', specs: { shoeSize: '37', heelHeight: 'Talon moyen (3 à 6 cm)', heelType: 'Plateforme', closure: 'Sans fermeture (à enfiler)', gender: 'Femme' } },
  { id: 'a25', title: 'Cuissardes Tifa', price: 45, category: 'Chaussures', condition: 'Bon état', licence: 'Final Fantasy', character: 'Tifa', weight: 1.6, sellerId: 'm9', likes: 8, tone: '#3A2E2A', description: 'Bottes noires souples, montent au-dessus du genou.', specs: { shoeSize: '39', heelHeight: 'Talon moyen (3 à 6 cm)', heelType: 'Bloc', closure: 'Zip', gender: 'Femme' } },

  // ——— Patrons ———
  { id: 'a26', title: 'Patron épaulières EVA', price: 9, category: 'Patrons', condition: '', licence: 'Original', weight: 0, sellerId: 'm7', likes: 16, tone: '#E0D6C2', description: 'Gabarits d’épaulières et de brassards pour mousse EVA, notice pas à pas.', specs: { patternType: 'Armures et accessoires', format: 'SVG', level: 'Débutant', sizes: 'Taille unique', pages: '8', language: 'Français', instructions: 'Oui' } },
  { id: 'a27', title: 'Patron kimono Raiden', price: 16, category: 'Patrons', condition: '', licence: 'Genshin Impact', character: 'Raiden Shogun', weight: 0, sellerId: 'm7', likes: 22, tone: '#D7C4EC', description: 'Kimono, obi et manches, tailles XS à 3XL.', specs: { patternType: 'Couture (tissu)', format: 'PDF', pdfDetails: 'PDF A4, PDF A0, Avec marges de couture', level: 'Avancé', sizes: 'XS, S, M, L, XL, XXL, 3XL', pages: '36', language: 'Français', instructions: 'Oui' } },
  { id: 'a28', title: 'Patron cape de Link', price: 6, category: 'Patrons', condition: '', licence: 'Zelda', character: 'Link', weight: 0, sellerId: 'm11', likes: 10, tone: '#C9E4C5', description: 'Cape et capuche, patron simple pour débuter.', specs: { patternType: 'Couture (tissu)', format: 'PDF', pdfDetails: 'PDF A4, Projection', level: 'Débutant', sizes: 'Taille unique', pages: '12', language: 'Français', instructions: 'Oui' } },

  // ——— Accessoires ———
  { id: 'a29', title: 'Couronne de reine', price: 24, category: 'Accessoires', condition: 'Très bon état', licence: 'Disney', character: 'Reine', weight: 0.3, sellerId: 'm8', likes: 13, tone: '#D9B45B', description: 'Couronne dorée sertie de strass, tient avec des peignes.', fabrication: 'Industrielle', specs: { accType: 'Accessoire de tête', usage: 'Porté', material: 'Métal', dimensions: '15 x 12 x 8 cm', led: 'Non' } },
  { id: 'a30', title: 'Tiare d’Elsa', price: 19, category: 'Accessoires', condition: 'Bon état', licence: 'Disney', character: 'Elsa', weight: 0.2, sellerId: 'm12', likes: 9, tone: '#CFE3F5', description: 'Tiare argentée à cristaux, légère.', fabrication: 'Industrielle', specs: { accType: 'Bijou', usage: 'Porté', material: 'Métal', dimensions: '14 x 6 cm', led: 'Non' } },
  { id: 'a31', title: 'Katana de Zoro', price: 55, category: 'Accessoires', condition: 'Très bon état', licence: 'One Piece', character: 'Zoro', weight: 1.2, sellerId: 'm5', likes: 27, tone: '#8A8A8A', description: 'Réplique en bois peint et résine, lame non tranchante, autorisée en convention.', fabrication: 'Fait main', specs: { accType: 'Armes', usage: 'Porté et Décoration / Scène', material: 'Résine', dimensions: '100 x 4 x 3 cm', led: 'Non' } },
  { id: 'a32', title: 'Casque de chevalier hylien', price: 80, category: 'Accessoires', condition: 'Bon état', licence: 'Zelda', weight: 1.8, sellerId: 'm10', likes: 18, tone: '#6C6C6C', description: 'Casque en EVA, finition métal vieilli, mousse de confort à l’intérieur.', fabrication: 'Fait main', specs: { accType: 'Accessoire de tête', usage: 'Porté et Décoration / Scène', material: 'Mousse EVA', dimensions: '30 x 25 x 28 cm', led: 'Non' } },
  { id: 'a33', title: 'Épée de Cloud', price: 95, category: 'Accessoires', condition: 'Bon état', licence: 'Final Fantasy', character: 'Cloud', weight: 2.5, sellerId: 'm10', likes: 31, tone: '#9BA4AE', description: 'Grande épée en EVA renforcée, LED dans la garde.', fabrication: 'Fait main', specs: { accType: 'Armes', usage: 'Décoration / Scène', material: 'Mousse EVA', dimensions: '150 x 25 x 4 cm', led: 'Oui' } },

  // ——— Restes & incomplets ———
  { id: 'a34', title: 'Lot de coupons de tissu', price: 15, category: 'Restes & incomplets', condition: 'Neuf sans étiquette', licence: 'Original', weight: 2, sellerId: 'm11', likes: 12, tone: '#E8C27B', description: 'Coupons de satin et coton imprimé, environ 4 m au total.', specs: { leftoverType: 'Tissu', pieces: '8', work: 'Aucun : tissus neufs, juste à laver avant couture.' } },
  { id: 'a35', title: 'Boutons et mercerie en vrac', price: 7, category: 'Restes & incomplets', condition: 'Bon état', licence: 'Original', weight: 0.5, sellerId: 'm3', likes: 5, tone: '#C9E4C5', description: 'Boutons de toutes tailles, fermetures éclair et rubans.', specs: { leftoverType: 'Mercerie (boutons, fermetures…)', pieces: '120', work: 'Trier selon le projet.' } },
  { id: 'a36', title: 'Cosplay Nezuko incomplet', price: 20, category: 'Restes & incomplets', condition: 'Moyen', licence: 'Demon Slayer', character: 'Nezuko', weight: 1, sellerId: 'm4', likes: 4, tone: '#F2B8C6', description: 'Kimono et haori seuls : il manque l’obi et le ruban.', specs: { leftoverType: 'Cosplay incomplet', pieces: '2', work: 'Coudre un obi et un ruban, reprendre l’ourlet du kimono.' } },
  { id: 'a38', title: 'Bobines de fil assorties', price: 6, category: 'Restes & incomplets', condition: 'Très bon état', licence: 'Original', weight: 0.6, sellerId: 'm12', likes: 3, tone: '#B8D5F0', description: 'Une vingtaine de bobines, couleurs variées, entamées.', specs: { leftoverType: 'Mercerie (boutons, fermetures…)', pieces: '20', work: 'Aucun.' } },
];

// Photos de démo (licence Unsplash : utilisation libre, y compris commerciale).
// À remplacer par les photos envoyées par les vendeurs quand le serveur sera branché.
export const unsplash = (id: string, w = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${w}&q=70&auto=format&fit=crop`;
const DEMO_IMAGES: Record<string, string> = {
  a1: '1727409048076-182d2907a59e', // cosplayeuse aux longs cheveux bleus
  a2: '1778865575987-6233adfc5e75', // perruque colorée
  a3: '1590505029111-371381f65018', // lame sur table en bois
  a4: '1575454723382-16899c8ae4e1', // uniforme scolaire
  a5: '1786276479250-e5840e89742e', // découpe d'un patron papier
  a6: '1766066015103-ac971bfcf794', // cosplay oreilles et queue
  a7: '1727409051606-16c4ae5d57d4', // cosplay cheveux roux
  a8: '1777151324854-e0f378833144', // bouclier peint
  a9: '1494588024300-e9df7ff98d78', // kimonos violet et rose
  a10: '1608451993851-f5364e09027f', // kimono rose fleuri
  a11: '1735720518739-3f519a8b5a73', // uniforme scolaire, grand parapluie
  a12: '1577210944661-d982e8dae6e5', // cosplayeuse
  a13: '1599083481037-679e78b4bf34', // robe noire et blanche
  a14: '1717185891319-6bf096fba62f', // cheveux violets
  a15: '1766066015280-f004210299ca', // groupe de cosplayeurs
  a16: '1634315775834-3e1ac73de6b6', // perruques exposées
  a17: '1756982562219-62fc63d55c39', // perruque violette
  a18: '1727409059001-e7a3e40de86e', // longs cheveux bleus
  a19: '1788629794814-0ac5631e9811', // carré gris
  a20: '1546561925-a427a021303a', // cheveux multicolores
  a21: '1608256246200-53e635b5b65f', // bottes en cuir marron
  a22: '1760817074821-329c6a9e78d9', // bottes noires à lacets
  a23: '1784821926301-400ec420e621', // sandales dorées
  a24: '1768071739283-c4bed7048f85', // talons perlés à nœuds
  a25: '1763661300203-aa3e2702f510', // bottes souples noires
  a26: '1761864293839-95dcd7d2a6b3', // gabarits, règle et papier
  a27: '1771587756631-6cffb69fc434', // tracé d'un patron de vêtement
  a28: '1787046426124-6f071dade5a6', // découpe d'un patron papier
  a29: '1673640525972-3c0dd5e6a933', // couronne dorée
  a30: '1693833968509-78c08545a714', // tiare
  a31: '1636075219672-a422660ce589', // sabre sur parquet
  a32: '1680888757148-0d0c31d99d7c', // casque d'armure
  a33: '1542403764-c26462c4697e', // épée
  a34: '1771098403201-8d0d32e2a062', // rouleaux de tissu
  a35: '1762960137224-8b1eab363075', // boutons colorés
  a36: '1608451994760-ea44a25e80a0', // kimono blanc et rouge
  a37: '1554519515-242161756769', // cheveux multicolores
  a38: '1517146783983-418c681b56c5', // bobines de fil
};
// Vues de détail de démo : la même photo recadrée sur une zone (point focal x, y et zoom).
// Elles remplissent la galerie de la fiche article en attendant les vraies photos des vendeurs.
const detail = (id: string, x: number, y: number, zoom: number, w = 900) => `${unsplash(id, w)}&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${zoom}`;
for (const a of articles) {
  const id = DEMO_IMAGES[a.id];
  if (!id) continue;
  a.image = unsplash(id);
  a.images = [unsplash(id, 900), detail(id, 0.5, 0.35, 1.8), detail(id, 0.35, 0.65, 2.2), detail(id, 0.65, 0.55, 2.5)];
}

// Photos d'une annonce pour la galerie (la principale seule si l'annonce n'en a qu'une).
export const articlePhotos = (a: Article): string[] => a.images?.length ? a.images : a.image ? [a.image] : [];

// Photos de profil des membres de démo (Alex garde l’initiale : sa photo viendra de son compte).
const DEMO_AVATARS: Record<string, string> = {
  m1: '1580489944761-15a19d654956', // Léa
  m2: '1568602471122-7832951cc4c5', // Nico
  m3: '1489278353717-f64c6ee8a4d2', // Sana
  m4: '1522529599102-193c0d76b5b6', // Tom
  m5: '1534180477871-5d6cc81f3920', // Inès
  m6: '1611695434369-a8f5d76ceb7b', // Yuki
  m7: '1507003211169-0a1dd7228f2d', // Hugo
  m8: '1548382131-e0ebb1f0cdea', // Clara
  m10: '1662850886700-4ec19bd30d11', // Maëlle
  m11: '1757744705465-ea08b0ddc38a', // Kenji
  m12: '1567516364473-233c4b6fcfbe', // Zoé
};
for (const m of members) if (DEMO_AVATARS[m.id] && !m.photo) m.photo = unsplash(DEMO_AVATARS[m.id], 200);

// Commandes. kind : « placed » = passée (j'achète), « received » = reçue (on m'achète un de mes articles).
// otherId : le vendeur (commande passée) ou l'acheteur (commande reçue).
// Suivi transporteur, déjà traduit dans le vocabulaire ANIMED (voir src/lib/tracking.ts).
export type CarrierStatus = 'label_created' | 'dropped_off' | 'in_transit' | 'at_relay' | 'delivered' | 'returning' | 'returned' | 'incident' | 'unknown';
export type TrackingEvent = { label: string; at: string; location?: string };
export type ParcelTracking = { carrierCode?: string; status: CarrierStatus; label: string; events: TrackingEvent[]; checkedAt: number };

export type Order = {
  id: string; kind: 'placed' | 'received'; date: string; status: string; articleId: string; otherId: string; total: number;
  deliveredAt?: number; // horodatage de la livraison (ms) : lance le délai de 48 h pour confirmer ou signaler un litige
  disputeReason?: string; // motif du litige déclaré par l'acheteur
  trackingNumber?: string; // numéro de suivi Mondial Relay (bordereau)
  tracking?: ParcelTracking; // dernier suivi reçu du transporteur
  delivery?: 'relay' | 'digital'; // Mondial Relay (par défaut), ou fichier à télécharger (Patrons)
  downloads?: Record<string, number>; // Patrons : nombre de téléchargements déjà faits, par fichier (3 au maximum)
};
const HOUR = 3600 * 1000;
const NOW = Date.now();
// Statuts : En cours de livraison → Livrée → Terminée (ou Litige en cours). Aussi : À expédier, Annulée.
export const orders: Order[] = [
  { id: 'N-1042', kind: 'placed', date: '12 nov. 2026', status: 'En cours de livraison', articleId: 'a2', otherId: 'm3', total: 25.0, trackingNumber: 'MR00001042FR' },
  // Livrée il y a 40 h : il reste 8 h pour confirmer, sinon évaluation automatique.
  { id: 'N-1075', kind: 'placed', date: '1 déc. 2026', status: 'Livrée', articleId: 'a1', otherId: 'm1', total: 68.5, deliveredAt: NOW - 40 * HOUR, trackingNumber: 'MR00001075FR' },
  { id: 'N-0987', kind: 'placed', date: '28 sept. 2026', status: 'Terminée', articleId: 'a3', otherId: 'm1', total: 74.2, trackingNumber: 'MR00000987FR' },
  { id: 'N-1061', kind: 'received', date: '06 déc. 2026', status: 'À expédier', articleId: 'a8', otherId: 'm4', total: 35.0, trackingNumber: 'MR00001061FR' },
  // Vente livrée il y a 50 h sans réponse de l'acheteur : évaluée automatiquement au lancement.
  { id: 'N-1049', kind: 'received', date: '27 nov. 2026', status: 'Livrée', articleId: 'a7', otherId: 'm2', total: 54.3, deliveredAt: NOW - 50 * HOUR, trackingNumber: 'MR00001049FR' },
  { id: 'N-1013', kind: 'placed', date: '14 oct. 2026', status: 'Annulée', articleId: 'a4', otherId: 'm2', total: 95.5 },
];
export const memberById = (id: string) => members.find((m) => m.id === id)!;
// Annonces supprimées par leur vendeur : retirées du catalogue mais gardées ici pour les commandes,
// conversations et notifications qui les mentionnent encore.
export const deletedArticles: Article[] = [];
// Recherche sûre pour un identifiant venu d'un lien (partagé, notification, URL saisie) : peut ne rien trouver.
export const findArticle = (id: unknown): Article | undefined =>
  typeof id === 'string' ? articles.find((a) => a.id === id) ?? deletedArticles.find((a) => a.id === id) : undefined;
export const findMember = (id: unknown): Member | undefined => (typeof id === 'string' ? members.find((m) => m.id === id) : undefined);
// Accès direct pour un identifiant issu des données elles-mêmes (toujours valide).
export const articleById = (id: string) => (articles.find((a) => a.id === id) ?? deletedArticles.find((a) => a.id === id))!;
export const licences = ['Genshin Impact', 'League of Legends', 'Jujutsu Kaisen', 'One Piece', 'Naruto', 'Zelda', 'Disney', 'Honkai Star Rail', 'Demon Slayer', 'Final Fantasy', 'Original'];
// Ajout d'une licence par un vendeur : elle rejoint la liste (mock, en mémoire) et sera proposée aux dépôts suivants.
// Renvoie le nom retenu (celui déjà existant si la licence est déjà connue, quelle que soit la casse).
export function addLicence(name: string) {
  const clean = name.trim().replace(/\s+/g, ' ');
  const existing = licences.find((l) => l.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  licences.push(clean);
  return clean;
}
export const categories: Category[] = ['Cosplay', 'Perruques', 'Accessoires', 'Chaussures', 'Patrons', 'Restes & incomplets'];
