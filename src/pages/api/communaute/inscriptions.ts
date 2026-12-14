import type { APIRoute } from 'astro';
import { cles, modeMotDePasse, sessionValide } from '../../../lib/admin-session';
import { kv, echapperHtml, PREFIXE_INSCRIT, type Inscription } from '../../../lib/communaute';

// Liste privée des inscriptions à la communauté (avec les e-mails), réservée à l'équipe :
// il faut être connecté à l'admin avec le mot de passe. ?format=csv télécharge un fichier pour Excel.
export const prerender = false;

function page(corps: string, statut = 200): Response {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Inscriptions à la communauté · Admin RAPDFEM</title>
<style>body{margin:0;font:15px/1.5 system-ui,Arial,sans-serif;background:#F4F6FB;color:#1F2328}
main{max-width:1100px;margin:32px auto;padding:24px;background:#fff;border-top:4px solid #F5C518;border-radius:8px}
h1{margin:0 0 12px;font-size:24px;color:#1A2E66}table{width:100%;border-collapse:collapse;margin-top:16px}
th,td{padding:8px 10px;border-bottom:1px solid #D1D5DB;text-align:left;vertical-align:top}th{background:#F4F6FB}
a.btn{display:inline-block;margin:4px 8px 4px 0;padding:9px 16px;background:#1F4AA8;color:#fff;border-radius:4px;text-decoration:none;font-weight:700}
.muted{color:#4B5563}.wrap{overflow-x:auto}</style></head><body><main>${corps}</main></body></html>`;
  return new Response(html, { status: statut, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export const GET: APIRoute = async ({ request, url }) => {
  const m = modeMotDePasse();
  const c = await cles();
  if (!m) {
    return page(`<h1>Inscriptions à la communauté</h1><p>Cette liste n'est disponible qu'avec le mode « lien + mot de passe » de l'admin (secrets ADMIN_MOT_DE_PASSE et ADMIN_GITHUB_TOKEN dans Cloudflare).</p>`, 403);
  }
  if (!(await sessionValide(request, m, c.secret))) {
    return page(`<h1>Inscriptions à la communauté</h1><p>Cette liste contient des adresses e-mail : connectez-vous d'abord à l'administration, puis revenez sur cette page.</p>
<a class="btn" href="/keystatic">Se connecter à l'admin</a> <a class="btn" href="/api/communaute/inscriptions">J'y suis connecté, actualiser</a>`, 401);
  }

  const stockage = await kv();
  if (!stockage) return page('<h1>Inscriptions à la communauté</h1><p>Le stockage des inscriptions est indisponible pour le moment.</p>', 503);

  const liste: Inscription[] = [];
  let cursor: string | undefined;
  do {
    const r = await stockage.list({ prefix: PREFIXE_INSCRIT, cursor, limit: 1000 });
    for (const k of r.keys) {
      const v = await stockage.get(k.name);
      if (v) {
        try { liste.push(JSON.parse(v) as Inscription); } catch { /* entrée illisible ignorée */ }
      }
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  liste.sort((a, b) => b.date.localeCompare(a.date));

  if (url.searchParams.get('format') === 'csv') {
    const cel = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lignes = [
      ['Date', 'Nom', 'E-mail', 'Ville ou pays', 'Organisation', 'Message', 'Fiche dans l\'admin'].map(cel).join(';'),
      ...liste.map((i) => [i.date.slice(0, 10), i.nom, i.email, i.ville, i.organisation, i.message, i.slug].map(cel).join(';')),
    ];
    return new Response('﻿' + lignes.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="communaute-rapdfem-${new Date().toISOString().slice(0, 10)}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  const e = echapperHtml;
  const lignes = liste
    .map((i) => `<tr><td>${e(i.date.slice(0, 10))}</td><td><a href="/keystatic/collection/communaute/item/${encodeURIComponent(i.slug)}">${e(i.nom)}</a></td><td><a href="mailto:${e(i.email)}">${e(i.email)}</a></td><td>${e(i.ville)}</td><td>${e(i.organisation)}</td><td>${e(i.message)}</td></tr>`)
    .join('');
  return page(`<h1>Inscriptions à la communauté</h1>
<p class="muted">${liste.length} inscription${liste.length > 1 ? 's' : ''}. Ces adresses sont privées : ne les publiez pas. Pour afficher une personne sur le site, cliquez sur son nom, cochez « Publié », puis sauvegardez.</p>
<a class="btn" href="/api/communaute/inscriptions?format=csv">Télécharger pour Excel</a> <a class="btn" href="/keystatic/collection/communaute">Ouvrir la Communauté dans l'admin</a>
${liste.length ? `<div class="wrap"><table><thead><tr><th>Date</th><th>Nom</th><th>E-mail</th><th>Ville ou pays</th><th>Organisation</th><th>Message</th></tr></thead><tbody>${lignes}</tbody></table></div>` : '<p>Aucune inscription pour le moment.</p>'}`);
};
