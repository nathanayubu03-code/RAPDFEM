# Guide de l'administration du site RAPDFEM

Ce guide explique comment modifier le site sans toucher au code. Il est écrit pour une personne qui n'a jamais fait de site web.

L'administration se trouve à l'adresse **https://www.rapdfem.org/keystatic**, avec le « www ». Sans le « www », ou par l'ancienne adresse en `workers.dev`, la page s'affiche mais la connexion échoue.

## 1. Le principe en deux phrases

Tout ce que vous écrivez dans l'administration est enregistré, puis le site se reconstruit tout seul. Deux à cinq minutes après avoir cliqué sur « Sauvegarder », la modification est visible sur le site public.

Un contenu n'apparaît sur le site que si la case **Publié** est cochée. Tant qu'elle est décochée, c'est un brouillon que seules les personnes de l'administration voient.

## 2. Se connecter

1. Ouvrez **https://www.rapdfem.org/keystatic**.
2. Tapez le mot de passe de l'administration, puis cliquez sur « Entrer ».

C'est tout. La connexion reste valable 30 jours sur le même ordinateur. Aucun compte GitHub n'est nécessaire.

Le mot de passe est donné par la personne qui gère l'hébergement du site. Ne le partagez qu'avec l'équipe. Si quelqu'un quitte l'équipe, demandez à cette personne de changer le mot de passe : tout le monde devra alors taper le nouveau.

Si la page affiche un problème de connexion, ouvrez https://www.rapdfem.org/api/keystatic/diagnostic : elle indique ce qui ne va pas, sans dévoiler aucune clé.

## 3. L'écran de l'administration

À gauche, le menu liste tout ce que vous pouvez modifier :

- **Page d'accueil** : textes de l'accueil et de la page À propos, chiffres clés, et le **personnel** affiché sur l'accueil.
- **Communauté** : Communauté RAPDFEM.
- **Le réseau** : Projets, Activités, Zones d'intervention, Partenaires.
- **Actualité** : Actualités, Événements, Galerie photos.
- **Documents et offres** : Offres, Rapports et publications, Questions fréquentes.
- **Identité** : Logo et coordonnées (logo de l'ONG, favicon, adresses, téléphones, courriels), Réseaux sociaux (liens des icônes), et Faire un don (coordonnées bancaires).

Quelques boutons restent en anglais, parce que l'outil n'est pas entièrement traduit :

| Bouton | Signification |
|---|---|
| Choose file | Choisir un fichier sur l'ordinateur |
| Unsaved | Modifications pas encore enregistrées |
| Regenerate | Recréer l'adresse de la page à partir du titre |

## 4. Règles valables partout

- **Français obligatoire, anglais facultatif.** Si l'anglais est vide, la version anglaise du site affiche le texte français avec un petit bandeau.
- **Texte alternatif obligatoire.** Pour chaque image, écrivez en une phrase ce qu'elle montre, par exemple « Femmes médiatrices réunies au centre de Turunga ». Ce texte est lu aux personnes aveugles. S'il est oublié, la publication passe quand même et le site utilise le titre à la place, mais un vrai texte est préférable.
- **Des photos assez grandes, mais pas trop lourdes.** Ce qui compte pour la qualité, c'est la taille en pixels et la netteté, pas le poids. Visez **au moins 2 000 pixels de large** et **1 à 3 Mo** en JPG. Le site fabrique lui-même des versions optimisées pour chaque écran : une photo de 10 Mo ne s'afficherait pas mieux qu'une de 3 Mo, elle serait seulement plus longue à envoyer. Une photo plus lourde est quand même publiée. Si elle dépasse 3 Mo, passez-la sur https://squoosh.app (qualité 80, largeur 2 500 pixels) : on ne voit aucune différence. Évitez les captures d'écran et les photos reçues par WhatsApp en « qualité standard » : elles font souvent moins de 1 000 pixels et paraissent floues en grand. Un PDF de plus de 25 Mo est refusé par l'hébergement, 10 Mo maximum sont conseillés.
- **Formats de photo : JPG, PNG ou WebP.** Les photos d'iPhone au format HEIC ne sont pas lisibles par le site : elles sont mises de côté et n'apparaissent pas. Sur iPhone, choisissez « Le plus compatible » dans Réglages, Appareil photo, Formats, ou convertissez la photo en JPG sur https://squoosh.app.
- **Consentement.** Ne publiez une photo de personnes que si elles ont donné leur accord.
- **Un champ vide n'affiche rien.** Vous pouvez laisser vide tout ce que vous ne connaissez pas.

## 5. Ajouter et publier un projet

Les 13 projets du réseau existent déjà en brouillon, avec leur titre. Il reste à écrire leur contenu.

1. Menu de gauche, **Projets**. Cliquez sur le projet.
2. **Image principale** : « Choose file », choisissez la photo, puis écrivez le texte alternatif en français.
3. **Contenu en français** : écrivez librement. La barre d'outils permet de mettre des titres (par exemple « Objectifs », « Résultats »), du gras, des listes, des liens et des images.
4. **Contenu en anglais** : facultatif.
5. **Photos** : cliquez sur « Ajouter » pour chaque photo, une par une.
6. **Ordre d'affichage** : les petits nombres apparaissent en premier sur la page Projets.
7. Cochez **Publié**.
8. Cliquez sur **Sauvegarder** en haut à droite.

Pour un nouveau projet : bouton **Ajouter** en haut de la liste des projets, puis les mêmes étapes. Le bouton s'appelle « Créer » au moment du premier enregistrement.

## 6. Publier une actualité

1. **Actualités**, puis **Ajouter**.
2. Titre, date, résumé de deux ou trois phrases (affiché dans les listes), image principale, puis le texte de l'article.
3. **Projet lié** : facultatif. Si vous choisissez un projet, l'actualité apparaît aussi sur la page de ce projet.
4. Cochez **Publié**, puis cliquez sur **Créer**.

Les trois dernières actualités publiées apparaissent sur la page d'accueil.

## 7. Ajouter des photos

Il y a deux façons, selon l'usage :

- **Photos d'un projet, d'une activité ou d'une offre** : ouvrez l'élément, section « Photos », bouton « Ajouter », une photo à la fois.
- **Galerie photos** : menu **Galerie photos**, puis **Ajouter**. Une entrée correspond à une photo, avec son titre, sa légende et sa date. Vous pouvez la relier à un projet ou à un événement : elle apparaît alors aussi sur la page du projet. Les photos publiées s'affichent sur la page **Galerie** du site (dans le menu principal) et les six plus récentes sur l'accueil.

L'outil ne permet pas d'envoyer plusieurs photos d'un seul coup.

## 8. Publier une offre (emploi, stage, appel d'offres)

1. **Offres**, puis **Ajouter**.
2. Titre, par exemple « Stage en communication » ou « Appel d'offres : construction d'un pavillon ».
3. **Date limite** : le lendemain de cette date, l'offre passe toute seule dans « Offres clôturées ». Sans date, elle reste ouverte jusqu'à ce que vous la dépubliiez.
4. **Contenu** : écrivez librement de quoi il s'agit, le profil recherché, comment postuler, l'adresse e-mail de candidature.
5. **Document PDF** : facultatif, par exemple les termes de référence.
6. Cochez **Publié**, puis cliquez sur **Créer**.

## 9. Publier un rapport

1. **Rapports et publications**, puis **Ajouter**.
2. Titre, année, type (écrivez librement : rapport annuel, étude…), résumé.
3. **Fichier PDF** : obligatoire pour que le rapport s'affiche. Le site montre le poids du fichier à côté du lien.
4. Cochez **Publié**, puis cliquez sur **Créer**.

Les politiques internes (égalité de genre, PSEA…) se trouvent dans **Page d'accueil**, en bas. Chacune apparaît sur la page « Publications et transparence » dès que son PDF est ajouté.

## 10. Changer le logo ou les coordonnées

Menu **Identité**, puis **Logo et coordonnées**. Le logo est le premier champ en haut de la page :

- **Logo de l'ONG** : celui de l'en-tête. Format PNG avec fond transparent, carré, au moins 400 × 400 pixels. Pour le remplacer, cliquez sur le petit bouton de suppression de l'image actuelle, puis sur « Choose file ».
- **Logo pour fond sombre** : celui du pied de page, sur fond noir. S'il est vide, le logo principal est utilisé.
- **Favicon** : la petite icône de l'onglet du navigateur.
- **Image de partage** : l'image qui s'affiche quand on partage le site sur WhatsApp ou Facebook.
- **Adresses des bureaux**, **Téléphones**, **Courriels** : ajoutez, modifiez ou supprimez une ligne.
- **Réseaux sociaux** : ils ont leur propre rubrique, voir ci-dessous.

Cliquez sur **Sauvegarder**. Les coordonnées changent partout à la fois : en-tête, pied de page, page Contact.

### Les icônes des réseaux sociaux

Menu **Identité**, puis **Réseaux sociaux (icônes du site)**. Six cases : Facebook, LinkedIn, X, Instagram, WhatsApp et TikTok.

- Collez l'adresse de la page, copiée depuis la barre d'adresse du navigateur.
- Pour X, Instagram et TikTok, le nom du compte avec @ suffit, par exemple @rapdfem.
- Pour WhatsApp, écrivez le numéro avec l'indicatif, par exemple +243 997 786 466.

Cliquez sur **Sauvegarder**. Deux à cinq minutes plus tard, l'icône devient cliquable au bout du menu (sur ordinateur), en haut de l'écran (sur téléphone), dans le pied de page et sur la page Contact. Tant qu'une case est vide, son icône reste visible mais ne réagit pas au clic. Pour n'afficher que les icônes qui ont un lien, décochez « Afficher aussi les icônes sans lien ».

Les textes de l'accueil et de la page À propos (accroche, chiffres clés, mission, vision, axes) se changent dans **Page d'accueil**.

## 11. Modifier la page « Faire un don »

Menu **Identité**, puis **Faire un don (coordonnées bancaires)**.

- **Texte d'introduction** : facultatif. S'il est vide, le site affiche une phrase standard.
- **Comptes bancaires** : un bloc par compte, avec la banque, l'intitulé, le numéro, le code SWIFT et la devise. Cliquez sur « Ajouter » pour un deuxième compte (par exemple en francs congolais), ou sur la corbeille pour en retirer un.

Vérifiez chaque chiffre avant de sauvegarder : ces coordonnées sont publiques et servent aux donateurs.

## 12. Dépublier ou supprimer un contenu

- **Dépublier** (le cacher sans le perdre) : ouvrez l'élément, décochez **Publié**, cliquez sur **Sauvegarder**. Il disparaît du site mais reste dans l'administration.
- **Supprimer** définitivement : ouvrez l'élément, cliquez sur l'icône de corbeille en haut à droite, puis confirmez.

Avant de supprimer un projet, vérifiez qu'aucune actualité, activité ou photo de la galerie n'y est reliée. Sinon, changez d'abord le lien dans ces éléments.

## 13. La publication n'apparaît pas après quelques minutes

Suivez ces étapes dans l'ordre :

1. **La case Publié est-elle cochée ?** Ouvrez l'élément et vérifiez.
2. **Avez-vous cliqué sur Sauvegarder ?** Si « Unsaved » est affiché en haut, la modification n'est pas enregistrée.
3. **Attendez cinq minutes**, puis rechargez la page du site en appuyant sur Ctrl + F5 (ou en tirant la page vers le bas sur un téléphone).
4. **Ouvrez toujours l'administration par https://www.rapdfem.org/keystatic**, avec le « www » et sans rien après. N'utilisez pas un ancien favori qui contient `/branch/main` : ce qui est enregistré sur une autre branche n'est jamais publié.
5. **Si l'administration bloque ou affiche « Internal error »**, ouvrez-la dans une fenêtre de navigation privée (Ctrl + Maj + N). Si ça marche là, videz les données du site dans votre navigateur habituel : icône à gauche de l'adresse, « Paramètres du site », « Supprimer les données ». Puis reconnectez-vous.
6. **Une photo n'apparaît pas alors que le reste est publié ?** Elle a sans doute été mise de côté : format HEIC, fichier abîmé, ou fichier supprimé. Supprimez-la dans l'admin et téléversez-la à nouveau en JPG.
7. **La connexion à l'admin échoue ?** Ouvrez https://www.rapdfem.org/api/keystatic/diagnostic. Cette page vérifie les réglages de connexion, sans afficher aucune clé, et dit quoi corriger.
8. **Si rien ne marche**, la personne qui gère le site peut lire le message d'erreur exact. Sur Cloudflare : Workers & Pages, rapdfem, Deployments, puis le dernier déploiement en rouge. Le message nomme le fichier en cause.

## 13 bis. Le personnel et la communauté

**Le personnel** se gère dans **Page d'accueil**, rubrique « Personnel du RAPDFEM », sans onglet séparé :

1. Menu **Page d'accueil**, puis descendez jusqu'à « Personnel du RAPDFEM ».
2. Cliquez sur **Ajouter**, puis remplissez le **nom**, le **titre du poste** et la **photo** (de face, cadrée sur le visage et les épaules ; elle s'affiche en rond).
3. Recommencez pour chaque personne. Faites glisser les fiches pour changer l'ordre.
4. Cliquez sur **Sauvegarder**. La section « Notre personnel » apparaît sur l'accueil, avec les portraits animés. Sans photo, le site affiche les initiales. Tant que la liste est vide, la section ne s'affiche pas.

**Communauté RAPDFEM** : les personnes qui remplissent le formulaire « Devenir membre de la communauté » sur le site arrivent ici automatiquement, **non publiées**. Pour les afficher sur la page Communauté et sur l'accueil :

1. Ouvrez **Communauté RAPDFEM** et cliquez sur le nom.
2. Vérifiez les informations, ajoutez une photo si vous en avez une.
3. Cochez **Publié**, puis **Sauvegarder**.

Vous pouvez aussi ajouter un membre vous-même avec le bouton **Ajouter**.

Les adresses e-mail et les messages des inscrits ne sont jamais enregistrés dans l'admin, parce que le dépôt du site est public. Ils sont gardés à part, en privé : https://www.rapdfem.org/api/communaute/inscriptions (connectez-vous d'abord à l'admin avec le mot de passe). Le bouton « Télécharger pour Excel » donne la liste complète. Ne publiez jamais ces adresses.

Le formulaire est protégé contre les robots et limite à 5 inscriptions par jour et par connexion. Une même adresse e-mail ne peut s'inscrire qu'une fois.

## 14. Bonnes pratiques

- Écrivez d'abord en brouillon (case **Publié** décochée), relisez, puis publiez.
- Une personne à la fois sur le même élément. Si deux personnes modifient le même projet au même moment, la deuxième sauvegarde peut être refusée : rechargez la page et recommencez.
- Ne publiez jamais de coordonnées bancaires ni d'informations personnelles sur les bénéficiaires.
