# Mise en ligne et branchement de l'administration

Ce guide se suit une seule fois, par la personne qui installe le site. Il demande un compte GitHub (propriétaire du dépôt) et un compte Cloudflare gratuit. Comptez une heure.

Le principe : le site public est fait de pages statiques hébergées sur Cloudflare. L'administration (`/keystatic`) enregistre chaque modification sous forme de commit dans le dépôt GitHub. Cloudflare voit ce commit, reconstruit le site et le remet en ligne, en deux à cinq minutes.

## 1. Choisir la branche de production

Keystatic enregistre dans la branche par défaut du dépôt GitHub, et Cloudflare publie une branche que vous choisissez. Les deux doivent être la même.

La branche `main` existe. Faites-en la branche par défaut : GitHub, dépôt, Settings, General, Default branch, choisir `main`. Les évolutions du site arrivent dans `main` par des pull requests.

## 2. Créer le site sur Cloudflare

1. Cloudflare, Workers & Pages, Create, Import a repository.
2. Choisir le dépôt `nathanayubu03-code/RAPDFEM` et la branche de production.
3. Build command : `npm run build`. Deploy command : `npx wrangler deploy`.
4. Dans Build variables, ajouter `NODE_VERSION` = `22.23.4` (Astro 7 refuse les versions plus anciennes).
5. Lancer le premier déploiement. Cloudflare donne une adresse en `.workers.dev`. Notez-la.
6. Onglet Domaines, « Ajouter un domaine » : `www` puis la case vide, pour brancher `www.rapdfem.org` et `rapdfem.org`.

Le stockage KV nommé `SESSION` est créé automatiquement au premier déploiement.

## 3. Créer l'application GitHub de Keystatic

Keystatic a besoin d'une « GitHub App » pour que les administrateurs se connectent avec leur compte GitHub et écrivent dans le dépôt.

GitHub, photo de profil, Settings, Developer settings, GitHub Apps, New GitHub App :

- GitHub App name : par exemple `rapdfem-admin`. Ce nom est le « slug » de l'étape 4.
- Homepage URL : l'adresse du site.
- Callback URL (« Rediriger l'URI ») : `https://www.rapdfem.org/api/keystatic/github/oauth/callback`. La connexion à l'admin ne marche que sur l'adresse inscrite ici : c'est pourquoi l'admin s'ouvre par https://www.rapdfem.org/keystatic, avec le « www ».
- Cocher « Request user authorization (OAuth) during installation ».
- Webhook : décocher « Active ».
- Repository permissions : Contents en Read and write, Metadata en Read-only, Pull requests en Read and write.
- Where can this GitHub App be installed : Only on this account.

Après création : noter le Client ID, cliquer « Generate a new client secret » et noter le secret, puis « Install App » sur le dépôt RAPDFEM seulement.

## 4. Donner les clés à Cloudflare

Cloudflare, le Worker `rapdfem`, Settings.

Dans Variables and Secrets (type Secret) :

- `KEYSTATIC_GITHUB_CLIENT_ID` : le Client ID de l'application GitHub.
- `KEYSTATIC_GITHUB_CLIENT_SECRET` : le client secret.
- `KEYSTATIC_SECRET` : une longue chaîne aléatoire, par exemple le résultat de `openssl rand -hex 32`.

Dans Build, Variables and secrets (variable de build, lue pendant la construction) :

- `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` : le nom de l'application GitHub, par exemple `rapdfem-admin`.

Relancer un déploiement pour que la variable de build soit prise en compte.

Pour contrôler ces réglages à tout moment : https://www.rapdfem.org/api/keystatic/diagnostic (aucune clé n'y est affichée). Une `KEYSTATIC_SECRET` trop courte ou absente est compensée automatiquement par le site, mais une valeur d'au moins 32 caractères reste conseillée.

## 4 bis. Mode « lien + mot de passe » (recommandé)

Dans ce mode, l'équipe ouvre https://www.rapdfem.org/keystatic, tape un mot de passe, et l'admin s'ouvre. Personne n'a besoin d'un compte GitHub. C'est le site qui fournit à l'admin la clé d'accès au dépôt, une fois le mot de passe vérifié. Tant que ces deux secrets n'existent pas, l'admin reste en mode « compte GitHub » (étapes 3 et 4).

**1. Créer la clé GitHub du site** (une seule fois, avec le compte propriétaire du dépôt)

Ouvrir https://github.com/settings/personal-access-tokens/new, puis :

- Token name : `rapdfem-site`.
- Expiration : la durée la plus longue proposée (« No expiration » si GitHub le permet, sinon un an). Noter la date dans un agenda.
- Repository access : « Only select repositories », choisir `RAPDFEM`.
- Permissions, Repository permissions : **Contents** en « Read and write », **Pull requests** en « Read and write ». Metadata passe seul en « Read-only ».
- Cliquer sur « Generate token » et copier la clé (elle commence par `github_pat_`). Elle ne s'affiche qu'une fois.

**2. La donner à Cloudflare**

Cloudflare, Workers & Pages, rapdfem, Settings (Décors), Variables and Secrets, « + Ajouter », type **Secret** :

- `ADMIN_GITHUB_TOKEN` : la clé copiée à l'étape 1.
- `ADMIN_MOT_DE_PASSE` : le mot de passe de l'admin, au moins 12 caractères, par exemple trois mots et un nombre.

Cliquer sur « Déployer ».

**3. Vérifier**

https://www.rapdfem.org/api/keystatic/diagnostic doit afficher « Mode lien + mot de passe actif » et deux lignes OK, avec la date d'expiration de la clé. Puis ouvrir https://www.rapdfem.org/keystatic en navigation privée et taper le mot de passe.

**Au quotidien**

- Changer le mot de passe : modifier le secret `ADMIN_MOT_DE_PASSE` dans Cloudflare, puis Déployer. Tout le monde est déconnecté et doit taper le nouveau mot de passe.
- Une connexion reste valable 30 jours sur un même navigateur.
- Avant l'expiration de la clé GitHub : refaire l'étape 1 et remplacer `ADMIN_GITHUB_TOKEN` dans Cloudflare. Si on l'oublie, l'admin affiche une page qui explique quoi faire ; le site public, lui, continue de fonctionner.
- Les modifications faites dans l'admin apparaissent sur GitHub au nom du compte qui a créé la clé.
- Toute personne qui a le mot de passe peut modifier le site : ne le donner qu'à l'équipe, et le changer quand quelqu'un quitte l'équipe.

## 5. Vérifier

1. Ouvrir `https://ADRESSE-DU-SITE/keystatic`, cliquer « Log in with GitHub », autoriser.
2. Ouvrir Identité, puis Logo et coordonnées, modifier un téléphone, cliquer « Sauvegarder ».
3. Sur GitHub, un nouveau commit apparaît dans la branche de production.
4. Sur Cloudflare, un nouveau build démarre. Quand il est terminé, le téléphone modifié apparaît dans le pied de page.
5. Remettre le téléphone d'origine.

Pour ajouter un autre administrateur : l'inviter comme collaborateur du dépôt sur GitHub (Settings, Collaborators). Il pourra ensuite se connecter à `/keystatic`.

## 6. Reconstruction quotidienne (offres clôturées)

Une offre passe dans « offres clôturées » le lendemain de sa date limite. Pour que ça se fasse sans intervention, la tâche GitHub `Reconstruction quotidienne` demande chaque nuit à Cloudflare de reconstruire le site (00 h 07, heure de Goma). Réglage unique :

1. Cloudflare, Workers & Pages, rapdfem, Settings, partie Builds, bloc **Deploy Hooks** : créer un hook (nom : `quotidien`, branche : la branche de production). Copier l'adresse obtenue.
2. GitHub, dépôt, Settings, Secrets and variables, Actions, **New repository secret** : nom `CLOUDFLARE_DEPLOY_HOOK`, valeur : l'adresse copiée.
3. Pour tester : onglet Actions, « Reconstruction quotidienne », Run workflow. Un nouveau build doit apparaître dans Cloudflare.

Tant que ce secret n'existe pas, la tâche s'arrête proprement, sans erreur.

## 7. Les garde-fous

Trois protections empêchent qu'une erreur de saisie bloque le site :

- **Avant chaque construction**, `scripts/preparer-contenu.mjs` contrôle chaque image et chaque PDF du contenu. Une photo au format iPhone (HEIC), abîmée ou supprimée est mise de côté pour cette publication, et le reste du site est publié normalement. Le journal de build Cloudflare indique quoi corriger dans l'admin.
- **Après chaque construction**, `scripts/verifier-site.mjs` contrôle toutes les pages : liens internes, version française et anglaise, un seul grand titre, texte alternatif des images, aucune valeur technique affichée (« undefined »…).
- **À chaque modification**, la tâche GitHub `Contrôle du site` refait tout ça et affiche une coche verte ou une croix rouge dans l'onglet Actions. Une croix rouge ne touche pas le site en ligne.

Si un build Cloudflare échoue malgré tout, **la version précédente du site reste en ligne** : rien ne disparaît. Pour être prévenu par e-mail : Cloudflare, Notifications, Add, « Workers Builds », événement « Build failed ».

## Travailler en local

```bash
npm install
npm run dev
```

L'administration locale est sur http://localhost:4321/keystatic. En local, Keystatic écrit directement dans les fichiers du dépôt, sans passer par GitHub.

## Limites de taille

Keystatic ne sait pas refuser un fichier trop lourd au téléversement. Le build signale donc dans son journal les images de plus de 3 Mo et les PDF de plus de 10 Mo, sans bloquer : les images sont de toute façon réduites. Seul un PDF de plus de 25 Mo bloque, parce que Cloudflare le refuserait.
