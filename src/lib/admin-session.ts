import { getSecret } from 'astro:env/server';

// Outils partagés entre le middleware de l'admin et les pages serveur (inscriptions à la communauté) :
// lecture des clés, session signée de l'admin en mode « lien + mot de passe ».

export const encodeur = new TextEncoder();

export async function empreinte(texte: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', encodeur.encode(texte));
  return Array.from(new Uint8Array(h), (o) => o.toString(16).padStart(2, '0')).join('');
}

export function lire(nom: string): string {
  try {
    return (getSecret(nom) ?? '').trim();
  } catch {
    return '';
  }
}

export interface Cles { clientId: string; clientSecret: string; secret: string; secretBrut: string }

export async function cles(): Promise<Cles> {
  const clientId = lire('KEYSTATIC_GITHUB_CLIENT_ID');
  const clientSecret = lire('KEYSTATIC_GITHUB_CLIENT_SECRET');
  const secretBrut = lire('KEYSTATIC_SECRET');
  // Clé longue : utilisée telle quelle. Clé courte : allongée de façon stable. Clé absente :
  // dérivée du secret client GitHub, lui-même secret. Dans tous les cas, plus de plantage.
  const secret =
    secretBrut.length >= 32
      ? secretBrut
      : await empreinte(`rapdfem-keystatic:${secretBrut || clientSecret}`);
  return { clientId, clientSecret, secret, secretBrut };
}

/* ---------- Mode « lien + mot de passe » ---------- */

export const COOKIE_SESSION = 'rapdfem-admin';
export const COOKIE_JETON = 'keystatic-gh-access-token'; // nom attendu par l'admin Keystatic
export const DUREE_SESSION = 30 * 24 * 3600; // rester connecté 30 jours sur un ordinateur
export const DUREE_JETON = 8 * 3600; // la clé est redonnée automatiquement toutes les 8 heures

export interface ModeMdp { motDePasse: string; jeton: string }

export function modeMotDePasse(): ModeMdp | null {
  const motDePasse = lire('ADMIN_MOT_DE_PASSE');
  const jeton = lire('ADMIN_GITHUB_TOKEN');
  return motDePasse && jeton ? { motDePasse, jeton } : null;
}

export async function hmac(cle: string, texte: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', encodeur.encode(cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, encodeur.encode(texte));
  return Array.from(new Uint8Array(sig), (o) => o.toString(16).padStart(2, '0')).join('');
}

export function egaux(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// La session dépend du mot de passe : changer le mot de passe dans Cloudflare déconnecte tout le monde.
export async function signerSession(m: ModeMdp, secret: string, expire: number): Promise<string> {
  return `${expire}.${await hmac(`${secret}:${m.motDePasse}`, `session:${expire}`)}`;
}

export async function sessionValide(requete: Request, m: ModeMdp, secret: string): Promise<boolean> {
  const valeur = lireCookie(requete, COOKIE_SESSION);
  const [exp, sig] = valeur.split('.');
  const expire = Number(exp);
  if (!sig || !Number.isFinite(expire) || expire * 1000 < Date.now()) return false;
  return egaux(valeur, await signerSession(m, secret, expire));
}

export function lireCookie(requete: Request, nom: string): string {
  const brut = requete.headers.get('cookie') ?? '';
  for (const morceau of brut.split(';')) {
    const [k, ...v] = morceau.trim().split('=');
    if (k === nom) return decodeURIComponent(v.join('='));
  }
  return '';
}

export function cookie(nom: string, valeur: string, duree: number, httpOnly: boolean): string {
  return `${nom}=${encodeURIComponent(valeur)}; Path=/; Max-Age=${duree}; SameSite=Lax; Secure${httpOnly ? '; HttpOnly' : ''}`;
}

