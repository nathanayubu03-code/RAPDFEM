// Module fourni par Cloudflare Workers à l'exécution (accès aux liaisons, dont le stockage KV « SESSION »).
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
