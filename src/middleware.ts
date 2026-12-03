import { defineMiddleware } from 'astro:middleware';
import { getSecret } from 'astro:env/server';
import { makeGenericAPIRouteHandler } from '@keystatic/core/api/generic';
import keystaticConfig from '../keystatic.config';

// Garde-fous de l'administration (/keystatic). Ce code ne tourne que pour les pages de l'admin :
// les pages du site sont des fichiers statiques servis directement par Cloudflare.
//
// 1. Une seule adresse : l'application GitHub n'accepte la connexion que sur www.rapdfem.org.
// 2. Des clés tolérantes : espaces copiés par erreur retirés, KEYSTATIC_SECRET trop courte
//    (Keystatic exige 32 caractères et plante sinon) ou absente rendue utilisable.
// 3. Des erreurs lisibles : en cas d'échec de connexion, une page en français explique quoi faire.
// 4. Une page de diagnostic : /api/keystatic/diagnostic vérifie les réglages sans rien dévoiler.
// 5. Le mode « lien + mot de passe » : quand les secrets ADMIN_MOT_DE_PASSE et ADMIN_GITHUB_TOKEN
//    existent dans Cloudflare, l'admin s'ouvre avec un simple mot de passe. Personne n'a besoin d'un
//    compte GitHub : c'est le serveur qui fournit à l'admin la clé d'accès au dépôt, après le mot de passe.
//    Sans ces deux secrets, l'admin garde la connexion par compte GitHub.

const ADRESSE_ADMIN = 'www.rapdfem.org';
const encodeur = new TextEncoder();

async function empreinte(texte: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', encodeur.encode(texte));
  return Array.from(new Uint8Array(h), (o) => o.toString(16).padStart(2, '0')).join('');
}

function lire(nom: string): string {
  try {
    return (getSecret(nom) ?? '').trim();
  } catch {
    return '';
  }
}

interface Cles { clientId: string; clientSecret: string; secret: string; secretBrut: string }

async function cles(): Promise<Cles> {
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

/** Les identifiants de l'application GitHub sont-ils acceptés par GitHub ? */
async function identifiantsValides(c: Cles): Promise<boolean | null> {
  if (!c.clientId || !c.clientSecret) return false;
  try {
    const r = await fetch(`https://api.github.com/applications/${encodeURIComponent(c.clientId)}/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${c.clientId}:${c.clientSecret}`)}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'rapdfem-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ access_token: 'ghu_verification_rapdfem' }),
    });
    // 404 ou 422 : GitHub a accepté les identifiants (le jeton de test, lui, n'existe pas).
    if (r.status === 404 || r.status === 422) return true;
    if (r.status === 401 || r.status === 403) return false;
    return null;
  } catch {
    return null;
  }
}

/* ---------- Mode « lien + mot de passe » ---------- */

const COOKIE_SESSION = 'rapdfem-admin';
const COOKIE_JETON = 'keystatic-gh-access-token'; // nom attendu par l'admin Keystatic
const DUREE_SESSION = 30 * 24 * 3600; // rester connecté 30 jours sur un ordinateur
const DUREE_JETON = 8 * 3600; // la clé est redonnée automatiquement toutes les 8 heures

interface ModeMdp { motDePasse: string; jeton: string }

function modeMotDePasse(): ModeMdp | null {
  const motDePasse = lire('ADMIN_MOT_DE_PASSE');
  const jeton = lire('ADMIN_GITHUB_TOKEN');
  return motDePasse && jeton ? { motDePasse, jeton } : null;
}

async function hmac(cle: string, texte: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', encodeur.encode(cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, encodeur.encode(texte));
  return Array.from(new Uint8Array(sig), (o) => o.toString(16).padStart(2, '0')).join('');
}

function egaux(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// La session dépend du mot de passe : changer le mot de passe dans Cloudflare déconnecte tout le monde.
async function signerSession(m: ModeMdp, secret: string, expire: number): Promise<string> {
  return `${expire}.${await hmac(`${secret}:${m.motDePasse}`, `session:${expire}`)}`;
}

async function sessionValide(requete: Request, m: ModeMdp, secret: string): Promise<boolean> {
  const valeur = lireCookie(requete, COOKIE_SESSION);
  const [exp, sig] = valeur.split('.');
  const expire = Number(exp);
  if (!sig || !Number.isFinite(expire) || expire * 1000 < Date.now()) return false;
  return egaux(valeur, await signerSession(m, secret, expire));
}

function lireCookie(requete: Request, nom: string): string {
  const brut = requete.headers.get('cookie') ?? '';
  for (const morceau of brut.split(';')) {
    const [k, ...v] = morceau.trim().split('=');
    if (k === nom) return decodeURIComponent(v.join('='));
  }
  return '';
}

function cookie(nom: string, valeur: string, duree: number, httpOnly: boolean): string {
  return `${nom}=${encodeURIComponent(valeur)}; Path=/; Max-Age=${duree}; SameSite=Lax; Secure${httpOnly ? '; HttpOnly' : ''}`;
}

/** Chemin de retour dans l'admin, sans possibilité de sortir du site. */
function retour(brut: string | null | undefined): string {
  const v = (brut ?? '').replace(/^\/?keystatic\/?/, '');
  return /^[\w\-./%]*$/.test(v) && !v.includes('..') && !v.includes('//') ? `/keystatic${v ? `/${v}` : ''}` : '/keystatic';
}

function depot(): string {
  const r = keystaticConfig.storage.kind === 'github' ? keystaticConfig.storage.repo : '';
  return typeof r === 'string' ? r : `${r.owner}/${r.name}`;
}

/** La clé GitHub du site ouvre-t-elle bien le dépôt ? Renvoie aussi sa date d'expiration. */
async function verifierJeton(jeton: string): Promise<{ ok: boolean | null; expire: string; detail: string }> {
  try {
    const r = await fetch(`https://api.github.com/repos/${depot()}`, {
      headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rapdfem-admin' },
    });
    const expire = r.headers.get('github-authentication-token-expiration') ?? '';
    if (r.status === 200) {
      const d = (await r.json()) as { permissions?: { push?: boolean } };
      return d.permissions?.push === false
        ? { ok: false, expire, detail: 'la clé lit le dépôt mais ne peut pas y écrire' }
        : { ok: true, expire, detail: '' };
    }
    if (r.status === 401) return { ok: false, expire, detail: 'GitHub refuse la clé : elle a expiré ou a été supprimée' };
    if (r.status === 403 || r.status === 404) return { ok: false, expire, detail: `la clé n'a pas accès au dépôt ${depot()}` };
    return { ok: null, expire, detail: '' };
  } catch {
    return { ok: null, expire: '', detail: '' };
  }
}

function pageConnexion(depuis: string, erreur = '', statut = 200): Response {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Administration · RAPDFEM</title><link rel="icon" href="/images/reglages/favicon.png">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;font:16px/1.5 system-ui,Arial,sans-serif;
background:radial-gradient(circle at 50% 30%,#22397A,#1A2E66 50%,#121F45);color:#1F2328}
form{width:100%;max-width:380px;padding:32px 28px;background:#fff;border-top:4px solid #F5C518;border-radius:12px;box-shadow:0 24px 60px -20px rgba(0,0,0,.6);text-align:center}
img{width:88px;height:88px;border-radius:50%}h1{margin:12px 0 4px;font-size:22px;color:#1A2E66}p{margin:0 0 20px;color:#4B5563;font-size:15px}
label{display:block;text-align:left;font-weight:700;font-size:14px;margin-bottom:6px}
input{width:100%;min-height:46px;padding:10px 12px;border:2px solid #D1D5DB;border-radius:6px;font:inherit}input:focus{outline:3px solid #1F4AA8;outline-offset:1px;border-color:#1F4AA8}
button{width:100%;min-height:46px;margin-top:16px;border:0;border-radius:6px;background:#1F4AA8;color:#fff;font:700 16px system-ui,Arial,sans-serif;cursor:pointer}button:hover{background:#163A86}
.err{margin:0 0 14px;padding:10px;border-radius:6px;background:#FEF3F2;color:#B42318;font-weight:700;font-size:14px}.aide{margin:18px 0 0;font-size:13px}</style></head>
<body><form method="post" action="/api/keystatic/connexion">
<img src="/images/reglages/favicon.png" alt="Logo du RAPDFEM"><h1>Administration du site</h1><p>RAPDFEM · réservé à l'équipe</p>
${erreur ? `<p class="err" role="alert">${erreur}</p>` : ''}
<label for="mdp">Mot de passe</label><input id="mdp" name="mot_de_passe" type="password" autocomplete="current-password" required autofocus>
<input type="hidden" name="depuis" value="${depuis.replace(/"/g, '')}">
<button type="submit">Entrer</button>
<p class="aide">Mot de passe oublié ? Demandez-le à la personne qui gère l'hébergement du site.</p></form></body></html>`;
  return new Response(html, { status: statut, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function page(titre: string, corps: string, statut = 200): Response {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${titre} · Admin RAPDFEM</title>
<style>body{margin:0;font:16px/1.6 system-ui,Arial,sans-serif;background:#F4F6FB;color:#1F2328}
main{max-width:640px;margin:48px auto;padding:32px;background:#fff;border-top:4px solid #F5C518;border-radius:8px;box-shadow:0 10px 30px -18px rgba(26,46,102,.5)}
h1{margin:0 0 16px;font-size:24px;color:#1A2E66}li{margin:6px 0}.ok{color:#1F7A3D;font-weight:700}.ko{color:#B42318;font-weight:700}
a.btn{display:inline-block;margin-top:16px;padding:10px 18px;background:#1F4AA8;color:#fff;border-radius:4px;text-decoration:none;font-weight:700}
code{background:#F4F6FB;padding:1px 5px;border-radius:3px}</style></head><body><main><h1>${titre}</h1>${corps}</main></body></html>`;
  return new Response(html, { status: statut, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function rapport(c: Cles): Promise<string> {
  const ligne = (ok: boolean | null, texte: string, aide: string) =>
    `<li>${ok === null ? '<span>?</span>' : ok ? '<span class="ok">OK</span>' : '<span class="ko">À corriger</span>'} ${texte}${ok === false ? `<br><small>${aide}</small>` : ''}</li>`;
  const m = modeMotDePasse();
  if (m) {
    const j = await verifierJeton(m.jeton);
    const exp = j.expire ? ` Elle expire le ${new Date(j.expire.replace(' UTC', 'Z').replace(' ', 'T')).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} : pensez à la renouveler avant.` : '';
    return `<p><b>Mode « lien + mot de passe » actif.</b> Aucun compte GitHub n'est demandé aux utilisateurs.</p><ul>
${ligne(true, 'Mot de passe de l\'admin (<code>ADMIN_MOT_DE_PASSE</code>) enregistré' + (m.motDePasse.length < 10 ? ' : il est court, 12 caractères ou plus sont conseillés' : ''), '')}
${ligne(j.ok, `Clé GitHub du site (<code>ADMIN_GITHUB_TOKEN</code>) : ${j.ok ? 'acceptée, accès au dépôt en écriture.' + exp : j.detail || 'vérification impossible pour le moment'}`, 'Sur GitHub, créer un nouveau jeton (Settings, Developer settings, Personal access tokens, Fine-grained tokens) limité au dépôt RAPDFEM, avec Contents et Pull requests en « Read and write », puis le coller dans Cloudflare à la place de l\'ancien.')}
</ul>`;
  }
  const valides = await identifiantsValides(c);
  return `<p>Mode « compte GitHub » : chaque personne se connecte avec son propre compte GitHub, invité sur le dépôt.</p><ul>
${ligne(!!c.clientId, 'Identifiant de l\'application GitHub (<code>KEYSTATIC_GITHUB_CLIENT_ID</code>)', 'Cloudflare, rapdfem, Décors : ajouter ce secret avec l\'« ID client » affiché sur la page GitHub de l\'application rapdfem-admin.')}
${ligne(!!c.clientSecret, 'Clé secrète de l\'application GitHub (<code>KEYSTATIC_GITHUB_CLIENT_SECRET</code>)', 'GitHub, application rapdfem-admin, Références : générer un nouveau secret client, puis le coller dans Cloudflare.')}
${ligne(valides, 'GitHub accepte ces deux identifiants ensemble', 'La clé secrète ne correspond pas à l\'application : en générer une nouvelle sur GitHub (Références) et la coller dans Cloudflare, puis Déployer.')}
${ligne(c.secretBrut.length >= 32 ? true : null, `Clé de session (<code>KEYSTATIC_SECRET</code>) : ${c.secretBrut.length >= 32 ? 'longue, parfaite' : c.secretBrut ? 'courte, compensée automatiquement (une clé de 32 caractères ou plus reste conseillée)' : 'absente, compensée automatiquement'}`, '')}
</ul>`;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const url = context.url;
  const hote = url.hostname;
  const chemin = url.pathname;
  const estAdmin = chemin.startsWith('/keystatic') || chemin.startsWith('/api/keystatic');
  if (!estAdmin) return next();

  const enLigne = hote.endsWith('rapdfem.org') || hote.endsWith('.workers.dev');
  if (enLigne && hote !== ADRESSE_ADMIN) {
    return context.redirect(`https://${ADRESSE_ADMIN}${chemin}${url.search}`, 302);
  }

  // En développement local, Keystatic écrit dans les fichiers : rien à renforcer.
  if (keystaticConfig.storage.kind !== 'github') return next();

  const c = await cles();
  const route = chemin.replace(/\/$/, '');

  if (route === '/api/keystatic/diagnostic') {
    return page(
      'Vérification de l\'administration',
      `<p>Cette page contrôle les réglages de connexion, sans afficher aucune clé.</p>${await rapport(c)}
<p>Si tout est OK et que la connexion échoue quand même, ouvrez l'admin dans une fenêtre de navigation privée.</p>
<a class="btn" href="/keystatic">Ouvrir l'administration</a>`,
    );
  }

  /* ----- Mode « lien + mot de passe » ----- */
  const m = modeMotDePasse();
  if (m) {
    const requete = context.request;
    const connecte = await sessionValide(requete, m, c.secret);
    const avecJeton = (redirection: string, statut = 303) => {
      const h = new Headers({ Location: redirection, 'Cache-Control': 'no-store' });
      h.append('Set-Cookie', cookie(COOKIE_JETON, m.jeton, DUREE_JETON, false));
      return new Response(null, { status: statut, headers: h });
    };

    if (route === '/api/keystatic/connexion' && requete.method === 'POST') {
      const form = await requete.formData().catch(() => null);
      const saisi = String(form?.get('mot_de_passe') ?? '').trim();
      const depuis = retour(String(form?.get('depuis') ?? ''));
      // Comparaison d'empreintes : même durée de calcul quel que soit le mot de passe saisi.
      const bon = egaux(await hmac(c.secret, saisi), await hmac(c.secret, m.motDePasse));
      if (!bon) {
        await new Promise((r) => setTimeout(r, 1200)); // freine les essais en série
        return pageConnexion(depuis, 'Mot de passe incorrect. Vérifiez les majuscules et réessayez.', 401);
      }
      const expire = Math.floor(Date.now() / 1000) + DUREE_SESSION;
      const h = new Headers({ Location: depuis, 'Cache-Control': 'no-store' });
      h.append('Set-Cookie', cookie(COOKIE_SESSION, await signerSession(m, c.secret, expire), DUREE_SESSION, true));
      h.append('Set-Cookie', cookie(COOKIE_JETON, m.jeton, DUREE_JETON, false));
      return new Response(null, { status: 303, headers: h });
    }

    if (route === '/api/keystatic/deconnexion' || route === '/api/keystatic/github/logout') {
      const h = new Headers({ Location: '/keystatic', 'Cache-Control': 'no-store' });
      h.append('Set-Cookie', cookie(COOKIE_SESSION, '', 0, true));
      h.append('Set-Cookie', cookie(COOKIE_JETON, '', 0, false));
      h.append('Set-Cookie', cookie('keystatic-gh-refresh-token', '', 0, true));
      return new Response(null, { status: 303, headers: h });
    }

    // Pages de l'admin : le mot de passe d'abord.
    if (chemin.startsWith('/keystatic')) {
      if (!connecte) return pageConnexion(chemin + url.search);
      return next();
    }

    // L'admin redemande sa clé quand elle a expiré (toutes les 8 heures) : on la redonne si la session est valide.
    if (route === '/api/keystatic/github/refresh-token') {
      if (!connecte) return new Response('Unauthorized', { status: 401 });
      const h = new Headers({ 'Cache-Control': 'no-store' });
      h.append('Set-Cookie', cookie(COOKIE_JETON, m.jeton, DUREE_JETON, false));
      return new Response('', { status: 200, headers: h });
    }

    // L'admin envoie ici quand GitHub refuse la clé : on vérifie au lieu de tourner en rond.
    if (route === '/api/keystatic/github/login' || route === '/api/keystatic/github/oauth/callback' || route === '/api/keystatic/github/repo-not-found') {
      if (!connecte) return Response.redirect(new URL('/keystatic', url), 303);
      const j = await verifierJeton(m.jeton);
      if (j.ok === false) {
        console.error('[admin] Clé GitHub du site refusée :', j.detail);
        return page(
          'L\'administration ne peut pas accéder au site',
          `<p>Le mot de passe est bon, mais la clé GitHub enregistrée pour le site ne fonctionne plus : ${j.detail}.</p>
<p>La personne qui gère l'hébergement doit créer une nouvelle clé GitHub et la coller dans Cloudflare. La marche à suivre est dans le fichier DEPLOIEMENT.md, et la page <a href="/api/keystatic/diagnostic">de diagnostic</a> indique l'état exact.</p>
<a class="btn" href="/keystatic">Réessayer</a>`,
          503,
        );
      }
      return avecJeton(retour(url.searchParams.get('from')));
    }

    if (!chemin.startsWith('/api/keystatic')) return next();
  } else if (!chemin.startsWith('/api/keystatic')) {
    return next();
  }

  /* ----- Mode « compte GitHub » et autres routes de l'API Keystatic ----- */
  const estRetourGithub = route === '/api/keystatic/github/oauth/callback';
  try {
    const handler = makeGenericAPIRouteHandler(
      { config: keystaticConfig, clientId: c.clientId, clientSecret: c.clientSecret, secret: c.secret },
      { slugEnvName: 'PUBLIC_KEYSTATIC_GITHUB_APP_SLUG' },
    );
    const { body, headers, status: statutBrut } = await handler(context.request);
    const status = statutBrut ?? 200;
    if (estRetourGithub && status >= 400) {
      console.error('[admin] Échec de la connexion GitHub', status, typeof body === 'string' ? body : '');
      return page(
        'La connexion n\'a pas abouti',
        `<p>GitHub a bien répondu, mais le site n'a pas pu finaliser la connexion. Voici l'état des réglages :</p>${await rapport(c)}
<p>Si tous les réglages sont OK, il s'agit souvent d'un lien de connexion utilisé deux fois ou trop ancien : recommencez simplement.</p>
<a class="btn" href="/keystatic">Réessayer</a>`,
        status,
      );
    }
    return new Response(body as BodyInit, { status, headers: headers as HeadersInit });
  } catch (erreur) {
    console.error('[admin] Erreur de l\'API Keystatic', erreur);
    return page(
      'L\'administration a rencontré un problème',
      `<p>Voici l'état des réglages :</p>${await rapport(c)}<a class="btn" href="/keystatic">Réessayer</a>`,
      500,
    );
  }
});
