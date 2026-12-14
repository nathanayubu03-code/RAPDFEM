import type { APIRoute } from 'astro';
import keystaticConfig from '../../../../keystatic.config';
import { lire, empreinte } from '../../../lib/admin-session';
import {
  kv, slugifier, yamlTexte, nettoyer, emailValide, base64Utf8, PREFIXE_INSCRIT, type Inscription,
} from '../../../lib/communaute';

// Formulaire « Devenir membre de la communauté ».
// 1. Contrôles : champs, consentement, piège à robots, nombre d'inscriptions par connexion.
// 2. La fiche publique (nom, ville, organisation) est ajoutée au dépôt, NON publiée :
//    elle n'apparaît sur le site qu'après validation dans l'admin (Communauté RAPDFEM, case Publié).
// 3. L'e-mail et le message sont gardés en privé dans le stockage KV de Cloudflare.
export const prerender = false;

const MAX_PAR_JOUR = 5;

function depot(): string {
  const r = keystaticConfig.storage.kind === 'github' ? keystaticConfig.storage.repo : '';
  return typeof r === 'string' ? r : `${r.owner}/${r.name}`;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const form = await request.formData().catch(() => null);
  const langue = nettoyer(form?.get('langue') ?? 'fr', 2) === 'en' ? 'en' : 'fr';
  const page = langue === 'en' ? '/en/community/' : '/fr/communaute/';
  const fin = (etat: string) =>
    new Response(null, { status: 303, headers: { Location: `${page}?inscription=${etat}#rejoindre`, 'Cache-Control': 'no-store' } });

  if (!form) return fin('erreur');

  // Piège à robots : champ invisible que seuls les robots remplissent, et formulaire envoyé trop vite.
  const ouvert = Number(form.get('ouvert'));
  if (nettoyer(form.get('site_web'), 200) || (ouvert > 0 && Date.now() - ouvert < 2500)) return fin('ok');

  const nom = nettoyer(form.get('nom'), 80);
  const email = nettoyer(form.get('email'), 120).toLowerCase();
  const ville = nettoyer(form.get('ville'), 80);
  const organisation = nettoyer(form.get('organisation'), 100);
  const message = nettoyer(form.get('message'), 600);
  if (nom.length < 2 || !emailValide(email) || form.get('consentement') !== 'oui') return fin('erreur');

  const jeton = lire('ADMIN_GITHUB_TOKEN');
  const stockage = await kv();
  if (!jeton || !stockage) {
    console.error('[communauté] Réglage manquant :', !jeton ? 'ADMIN_GITHUB_TOKEN' : 'stockage KV SESSION');
    return fin('erreur');
  }

  // Limite d'inscriptions par connexion et par jour.
  const jour = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('cf-connecting-ip') ?? clientAddress ?? 'inconnue';
  const cleLimite = `communaute:limite:${await empreinte(ip)}:${jour}`;
  const deja = Number((await stockage.get(cleLimite)) ?? 0);
  if (deja >= MAX_PAR_JOUR) return fin('limite');
  await stockage.put(cleLimite, String(deja + 1), { expirationTtl: 60 * 60 * 26 });

  // Même e-mail déjà inscrit : on remercie sans créer de doublon.
  const cleEmail = `communaute:email:${await empreinte(email)}`;
  if (await stockage.get(cleEmail)) return fin('ok');

  // Fiche publique dans le dépôt, non publiée.
  const base = slugifier(nom) || 'membre';
  const contenu = (slug: string) =>
    [
      `nom: ${yamlTexte(nom)}`,
      'publie: false',
      `ville: ${yamlTexte(ville)}`,
      `organisation: ${yamlTexte(organisation)}`,
      `dateInscription: ${jour}`,
      '',
    ].join('\n');

  let slug = '';
  for (let essai = 0; essai < 3 && !slug; essai++) {
    const candidat = `${base}-${crypto.randomUUID().slice(0, 4)}`;
    const r = await fetch(`https://api.github.com/repos/${depot()}/contents/src/content/communaute/${candidat}/index.yaml`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${jeton}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'rapdfem-site',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `Communauté : nouvelle inscription à valider (${nom})`,
        content: base64Utf8(contenu(candidat)),
      }),
    });
    if (r.status === 201) slug = candidat;
    else if (r.status !== 422) {
      console.error('[communauté] GitHub a refusé la fiche :', r.status, await r.text().catch(() => ''));
      return fin('erreur');
    }
  }
  if (!slug) return fin('erreur');

  const inscription: Inscription = { slug, nom, email, ville, organisation, message, date: new Date().toISOString(), langue };
  await stockage.put(`${PREFIXE_INSCRIT}${inscription.date}:${slug}`, JSON.stringify(inscription));
  await stockage.put(cleEmail, slug);
  return fin('ok');
};

// Une adresse ouverte directement dans le navigateur renvoie vers la page Communauté.
export const GET: APIRoute = () => new Response(null, { status: 302, headers: { Location: '/fr/communaute/' } });
