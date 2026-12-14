// Inscriptions à la communauté RAPDFEM.
// Le dépôt GitHub du site est public : on n'y écrit que ce qui sera affiché (nom, ville, organisation).
// L'e-mail et le message restent privés, dans le stockage KV de Cloudflare (liaison SESSION),
// consultables seulement avec le mot de passe de l'admin.

export interface KV {
  get(cle: string): Promise<string | null>;
  put(cle: string, valeur: string, options?: { expirationTtl?: number }): Promise<void>;
  list(options: { prefix: string; cursor?: string; limit?: number }): Promise<{
    keys: { name: string }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

export interface Inscription {
  slug: string;
  nom: string;
  email: string;
  ville: string;
  organisation: string;
  message: string;
  date: string; // ISO
  langue: string;
}

export const PREFIXE_INSCRIT = 'communaute:inscrit:';

/** Stockage KV du site, ou null hors de Cloudflare. */
export async function kv(): Promise<KV | null> {
  try {
    const mod = (await import('cloudflare:workers')) as { env?: Record<string, unknown> };
    const s = mod.env?.SESSION as KV | undefined;
    return s && typeof s.get === 'function' ? s : null;
  } catch {
    return null;
  }
}

/** « Marie-Josée Kahindo » devient « marie-josee-kahindo ». */
export function slugifier(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
}

/** Chaîne YAML sûre (guillemets doubles, caractères spéciaux échappés). */
export function yamlTexte(v: string): string {
  return JSON.stringify(v);
}

/** Texte propre : espaces normalisés, longueur limitée, sans caractères de contrôle. */
export function nettoyer(v: FormDataEntryValue | null, max: number): string {
  return String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function emailValide(e: string): boolean {
  return e.length <= 120 && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(e);
}

/** Encode en base64 un texte UTF-8 (accents compris). */
export function base64Utf8(texte: string): string {
  const octets = new TextEncoder().encode(texte);
  let binaire = '';
  for (const o of octets) binaire += String.fromCharCode(o);
  return btoa(binaire);
}

export function echapperHtml(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}
