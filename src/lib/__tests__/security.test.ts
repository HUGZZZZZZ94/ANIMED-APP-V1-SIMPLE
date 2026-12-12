import { apiUrl, cleanText, isInternalPath, isSafeId, isStrongPassword, isValidEmail, looksOffPlatform, TEXT_MAX, withinSize } from '../security';

describe('mots de passe', () => {
  it('exige 12 caractères, majuscule, minuscule, chiffre et caractère spécial', () => {
    expect(isStrongPassword('Cosplay-2026!')).toBe(true);
    expect(isStrongPassword('Court-1!')).toBe(false); // trop court
    expect(isStrongPassword('cosplay-2026!')).toBe(false); // pas de majuscule
    expect(isStrongPassword('Cosplay-anime!')).toBe(false); // pas de chiffre
    expect(isStrongPassword('Cosplay20262026')).toBe(false); // pas de caractère spécial
  });
  it('refuse un mot de passe démesuré', () => {
    expect(isStrongPassword(`Aa1!${'x'.repeat(200)}`)).toBe(false);
  });
});

describe('e-mail', () => {
  it('valide le format', () => {
    expect(isValidEmail('membre@animed.fr')).toBe(true);
    expect(isValidEmail(' membre@animed.fr ')).toBe(true);
    expect(isValidEmail('membre@animed')).toBe(false);
    expect(isValidEmail('membre animed.fr')).toBe(false);
  });
});

describe('nettoyage des textes', () => {
  it('retire les caractères invisibles et d’inversion de sens', () => {
    expect(cleanText('  bonjour‮txt.exe​  ')).toBe('bonjourtxt.exe');
  });
  it('limite la longueur', () => {
    expect(cleanText('a'.repeat(TEXT_MAX + 50))).toHaveLength(TEXT_MAX);
  });
});

describe('alerte anti-arnaque', () => {
  it.each([
    'Mon IBAN : FR76 3000 6000 0112 3456 7890 189',
    'Paie-moi par PayPal',
    'Appelle-moi au 06 12 34 56 78',
    'Écris-moi : vendeur@gmail.com',
    'Contacte-moi sur WhatsApp',
    'Regarde ici https://site-externe.com/paiement',
  ])('repère « %s »', (text) => expect(looksOffPlatform(text)).toBe(true));
  it('laisse passer un message normal', () => {
    expect(looksOffPlatform('Bonjour, il est encore disponible ? Taille M ?')).toBe(false);
  });
});

describe('identifiants et liens', () => {
  it('n’accepte que des identifiants au format attendu', () => {
    expect(isSafeId('a12')).toBe(true);
    expect(isSafeId('../etc')).toBe(false);
    expect(isSafeId('')).toBe(false);
    expect(isSafeId(42)).toBe(false);
  });
  it('n’ouvre que des chemins internes', () => {
    expect(isInternalPath('/article/a1')).toBe(true);
    expect(isInternalPath('/orders?tab=sales')).toBe(true);
    expect(isInternalPath('//site-pirate.com')).toBe(false);
    expect(isInternalPath('https://site-pirate.com')).toBe(false);
    expect(isInternalPath('javascript:alert(1)')).toBe(false);
    expect(isInternalPath(undefined)).toBe(false);
  });
});

describe('fichiers et serveur', () => {
  it('contrôle la taille des fichiers', () => {
    expect(withinSize(10, 100)).toBe(true);
    expect(withinSize(101, 100)).toBe(false);
    expect(withinSize(undefined, 100)).toBe(true); // taille inconnue : revérifiée par le serveur
  });
  it('n’appelle aucun serveur tant qu’il n’est pas configuré', () => {
    expect(apiUrl('/push/devices')).toBeNull();
  });
});
