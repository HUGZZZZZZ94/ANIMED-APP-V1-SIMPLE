// Sécurité côté app : règles partagées par les écrans.
// ⚠️ L'app n'est qu'une première barrière : tout ce qui est vérifié ici doit l'être AUSSI sur le serveur
// (une personne malveillante peut contourner l'app et appeler l'API directement). Voir docs/SECURITE.md.

// ─── Mots de passe (recommandation CNIL 2022 : 12 caractères, 4 types de caractères) ──────────────
export const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: '12 caractères minimum', test: (p) => p.length >= 12 },
  { label: 'Une majuscule et une minuscule', test: (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { label: 'Un chiffre', test: (p) => /\d/.test(p) },
  { label: 'Un caractère spécial (! ? @ # …)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];
export const PASSWORD_MAX = 128;
export const isStrongPassword = (p: string) => p.length <= PASSWORD_MAX && PASSWORD_RULES.every((r) => r.test(p));

export const isValidEmail = (e: string) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

// ─── Textes saisis ─────────────────────────────────────────────────────────────────────────────
// Longueur maximale par défaut de tout champ (évite les textes géants qui saturent l'app ou le serveur).
export const TEXT_MAX = 2000;
// Nettoie un texte avant de l'enregistrer ou de l'envoyer : caractères de contrôle invisibles
// et caractères d'inversion de sens (utilisés pour maquiller des liens) retirés, longueur limitée.
export function cleanText(text: string, max = TEXT_MAX) {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
    .trim()
    .slice(0, max);
}

// ─── Fichiers envoyés ──────────────────────────────────────────────────────────────────────────
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 Mo par photo
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 Mo par vidéo
export const MAX_FILE_BYTES = 30 * 1024 * 1024; // 30 Mo par fichier de patron
// true si le fichier est accepté (taille inconnue : acceptée, le serveur revérifie).
export const withinSize = (bytes: number | null | undefined, max: number) => !bytes || bytes <= max;

// ─── Messagerie : protection contre les arnaques ──────────────────────────────────────────────
// Repère les messages qui poussent à sortir d'ANIMED (paiement ou contact en direct) : c'est la
// première cause d'arnaque sur les sites de seconde main. On ne bloque pas, on prévient.
const OFF_PLATFORM = [
  /\bFR\d{2}[ ]?(\d{4}[ ]?){5}\d{3}\b/i, // IBAN français
  /\b(paypal|lydia|wero|western ?union|virement|iban|rib|mandat cash|crypto|bitcoin)\b/i,
  /(\+33|0033|\b0)[1-9]([ .-]?\d{2}){4}\b/, // numéro de téléphone
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, // adresse e-mail
  /\b(whats ?app|telegram|signal|snap(chat)?)\b/i,
  /https?:\/\/(?!([a-z0-9-]+\.)*animed\.)/i, // lien vers un autre site
];
export const looksOffPlatform = (text: string) => OFF_PLATFORM.some((r) => r.test(text));
export const OFF_PLATFORM_WARNING =
  'Pour être protégé·e, paie et échange uniquement sur ANIMED. Ne communique jamais tes coordonnées bancaires, et méfie-toi des liens et des demandes de paiement en dehors de l’app.';

// ─── Identifiants reçus dans un lien (animed://article/…) ─────────────────────────────────────
// Un lien peut être fabriqué par n'importe qui : on n'accepte que des identifiants au format attendu.
export const isSafeId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id);

// Chemin interne à l'app (« /article/a1 ») : pas de schéma (https:, javascript:…) ni de domaine (« //site »).
export const isInternalPath = (url: unknown): url is string =>
  typeof url === 'string' && url.length <= 512 && /^\/(?!\/)[A-Za-z0-9\-._~/?=&%[\]]*$/.test(url);

// ─── Appels au serveur ANIMED ─────────────────────────────────────────────────────────────────
// - HTTPS obligatoire (sauf serveur local de développement) : rien ne circule en clair ;
// - délai maximal : l'app ne reste pas bloquée si le serveur ne répond pas ;
// - jeton de session envoyé dans l'en-tête Authorization : le serveur identifie le membre grâce à lui,
//   et ne fait JAMAIS confiance à un identifiant de membre envoyé dans la requête.
const API_URL = process.env.EXPO_PUBLIC_ANIMED_API_URL;
let sessionToken: string | null = null; // jeton de session (à stocker avec expo-secure-store quand l'auth sera branchée)
export const setSessionToken = (t: string | null) => { sessionToken = t; };

export function apiUrl(path: string): string | null {
  if (!API_URL) return null;
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.)/.test(API_URL);
  if (!API_URL.startsWith('https://') && !(__DEV__ && local)) throw new Error('Le serveur ANIMED doit être en HTTPS.');
  return `${API_URL.replace(/\/$/, '')}${path}`;
}

export async function apiFetch(path: string, init: RequestInit = {}, timeoutMs = 15000): Promise<Response> {
  const url = apiUrl(path);
  if (!url) throw new Error('Serveur ANIMED non configuré');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : null),
        ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : null),
        ...init.headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}
