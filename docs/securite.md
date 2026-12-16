# Sécurité

## Revue SST-50 : upload des photos (SST-28) et export CSV (SST-29)

Revue du code du 2026-12-14. **Aucune faille avérée** : rien n'a été corrigé, des
tests ont été ajoutés pour prouver chaque point (`test(api): SST-50 …`).
Fichiers lus : `apps/api/src/products/` (contrôleur, service, DTO), `apps/api/src/main.ts`,
`apps/api/src/setup-app.ts`, `apps/api/src/quote-requests/` (contrôleur admin, service,
`csv.ts`), et côté web `app/admin/(protected)/catalogue/actions.ts`,
`app/admin/(protected)/devis/export/route.ts`, `next.config.ts`, `proxy.ts`.

### a. Upload (`PUT /admin/products/:id/image`)

| Point | Preuve |
| --- | --- |
| Type lu dans le contenu, liste blanche JPEG/PNG/WebP, SVG refusé | `admin-products.service.ts` l. 28 (`ALLOWED_IMAGE_TYPES`) et l. 148-151 (`fileTypeFromBuffer`). Tests : « refuse un SVG », « fichier texte renommé en .jpg » (service), « SVG déguisé en .jpg » (e2e). |
| Taille maximale côté serveur | `admin-products.controller.ts` l. 66 (`limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }`, multer coupe à 5 Mo → 413), revérifiée dans `setImage` l. 143. Tests 413 (service et e2e). Le contrôle du formulaire (`actions.ts` l. 167) n'est qu'un confort. |
| Nom régénéré en UUID | `setImage` l. 174 (`randomUUID()`). Test e2e « ignore le nom envoyé (../../evil.png) ». |
| Ré-encodage par sharp | `setImage` l. 157-161 : WebP, 1600 px max, métadonnées retirées, `limitInputPixels` 40 Mpx (l. 31) contre les bombes de décompression. |
| Dossier servi en lecture seule | `main.ts` l. 22-33 : `useStaticAssets` (GET/HEAD seulement), `index: false`, `dotfiles: 'deny'`, `nosniff`. Vérifié avec curl sur l'API locale : `POST` et `PUT /uploads/x.webp` → 404, `/uploads/` → 404, `/uploads/.env` → 404. |
| Pas de traversée de chemin | Écriture : nom généré par l'API. Suppression : `deleteImageFile` l. 219-229 (nom lu en base, `basename`, puis regex `GENERATED_FILENAME` l. 33). Test « ne supprime jamais un fichier dont le nom n'a pas été généré par l'API » (`/uploads/../secret.txt`). Lecture : curl `/uploads/..%2f..%2fpackage.json`, `/uploads/../package.json`, `/uploads/%2e%2e/%2e%2e/package.json`, `/uploads/..%5c..%5cpackage.json` → 404. Le rewrite Next `/uploads/:file` n'accepte qu'un segment (`next.config.ts` l. 68). |
| Ancien fichier supprimé au remplacement | `setImage` l. 191, après la mise à jour de la base. Fichier neuf supprimé si la base échoue (l. 186). Test « supprime l'ancienne image après le remplacement ». |

### b. Routes admin protégées

`@UseGuards(JwtAuthGuard)` est posé sur la **classe** : `admin-products.controller.ts` l. 28 et
`admin-quote-requests.controller.ts` l. 23. Une route ajoutée plus tard est donc protégée
d'office. Le guard passe avant l'intercepteur multer : sans jeton, le fichier n'est pas lu.
Tests e2e : 401 sans jeton **et** avec un faux jeton sur les 6 routes produits et les
4 routes devis (export compris), base jamais interrogée. Nouveau test : une vraie image
envoyée sans jeton → 401, aucun fichier écrit.

### c. Pas de champ en trop

`setup-app.ts` l. 53-59 : `ValidationPipe` global avec `whitelist` + `forbidNonWhitelisted`.
Il s'applique aussi aux paramètres d'URL (`@Query()`). Aucun `create(req.body)` : le service
recopie les champs un par un (`create` l. 97-103, `update` l. 125-131) ; `imageUrl` n'est
pas dans le DTO (`create-product.dto.ts` l. 33). Les devis passent `data: dto`
(`quote-requests.service.ts`), mais seulement après validation et retrait du honeypot.
Tests : `imageUrl` / `id` en POST, `imageUrl` en PATCH, `email` au changement de statut,
`status` dans un devis public, `?isVisible=` sur la liste des produits, `?page=` à
l'export → tous 400.

### d. Export CSV (`GET /admin/quote-requests/export`)

| Point | Preuve |
| --- | --- |
| Formules neutralisées (`=` `+` `-` `@` tabulation, retour chariot) | `csv.ts` l. 10 (`FORMULA_START`) et l. 18-20 (`neutralizeFormula`, apostrophe devant). Exception : un vrai numéro de téléphone (l. 16, `PHONE_LIKE` : chiffres et ponctuation seulement, donc aucune fonction appelable). Tests `csv.spec.ts` et nouveau test e2e sur une demande piégée. |
| Guillemets et sauts de ligne échappés | `cell` l. 24-26 : chaque champ entre guillemets, guillemets doublés. Tests `csv.spec.ts` et e2e. |
| En-têtes | `admin-quote-requests.controller.ts` l. 36-43 : `text/csv; charset=utf-8`, `attachment; filename="demandes-devis-AAAA-MM-JJ.csv"` (nom fabriqué par le serveur), `no-store`, `nosniff`. Relayés par `app/admin/(protected)/devis/export/route.ts`. Test e2e. |
| Rien de plus que nécessaire | `exportCsv` l. 113-145 : 10 colonnes utiles au traitement (pas de `productId`, `updatedAt` ni champ interne), 5 000 lignes maximum (l. 40). Nouveau test e2e sur la liste des colonnes lues en base. |

### e. Limites

- JSON : 100 ko par défaut (Express), test e2e → 413.
- Upload : 1 fichier, champ `image` seulement, 5 Mo (tests e2e : 2 fichiers → 400, autre champ → 400).
- Côté web : `bodySizeLimit: '6mb'` des Server Actions (`next.config.ts` l. 79).
- Disque : une seule image par produit, l'ancienne est supprimée. Il n'y a pas de route
  de suppression de produit. L'espace utilisé est donc borné par le nombre de produits
  × une image WebP de 1600 px.

### Douteux mais non exploitable (rien changé)

| Constat | Risque | Pourquoi rien n'est changé |
| --- | --- | --- |
| Deux remplacements **simultanés** de la photo d'un même produit laissent un fichier orphelin (les deux lisent la même ancienne image, une seule nouvelle reste en base). | Faible | Il faut un admin connecté qui envoie des requêtes en parallèle exprès. Un nettoyage (fichiers absents de la base) pourra être ajouté au back-office. |
| Multer ne limite pas le nombre ni la taille des champs **texte** d'une requête multipart (`fields`, `parts`, `fieldSize` : 1 Mo par champ par défaut). | Faible | Le guard passe avant multer : seul un admin connecté peut envoyer ce corps. Durcissement possible : `limits: { fields: 0 }`. |
| Les caractères « pleine largeur » (`＝`, `＋`, `－`, `＠`) et le saut de ligne en début de cellule ne sont pas dans `FORMULA_START`. | Faible | Les champs texte des devis sont « trimés » (`create-quote-request.dto.ts` l. 32, 38, 55), donc aucun saut de ligne en tête. Pour le `＝` pleine largeur, je n'ai pas trouvé de démonstration d'exécution dans un CSV ouvert normalement (non vérifié sur un vrai Excel). Facile à ajouter à la regex si besoin. |
| L'export est un GET : un autre site peut faire **télécharger** le fichier à un admin connecté (cookie `SameSite=Lax` envoyé lors d'une navigation). | Très faible | Le fichier arrive sur le poste de l'admin : l'autre site ne peut pas le lire (même origine requise). |

## En-têtes de sécurité

### Site Next.js (`apps/web`)

Définis dans `apps/web/next.config.ts` (`headers()`, source `/(.*)`), donc
envoyés avec toutes les réponses : pages, fichiers statiques, images, redirections.

| En-tête | Valeur | Pourquoi |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | Le navigateur croit le `Content-Type` annoncé et ne « devine » jamais qu'un fichier est un script. |
| `X-Frame-Options` | `DENY` | Le site ne peut pas être affiché dans une `<iframe>`, ce qui bloque le clickjacking (pour les anciens navigateurs ; les récents lisent `frame-ancestors`). |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Vers un autre site, seul le domaine est transmis, jamais le chemin (`/admin/devis/12`…). |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Le site n'en a pas besoin : même un script injecté ne pourra pas les demander. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | **Production seulement.** Pendant un an, le navigateur n'utilise que HTTPS pour le domaine et ses sous-domaines. Il n'a d'effet que si le site est servi en HTTPS. |
| `Content-Security-Policy` | voir ci-dessous | Liste ce que la page a le droit de charger et d'exécuter. |

Content-Security-Policy :

```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none';
base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

En développement, `script-src` contient aussi `'unsafe-eval'` (débogage de React).
Il n'y est jamais en production. Pourquoi `'unsafe-inline'` plutôt qu'un nonce :
[ADR 0003](decisions/0003-csp-du-site.md).

**Ajouter une ressource externe** (analytics, carte, CDN…) : l'ajouter dans la
bonne directive de `next.config.ts`, sinon le navigateur la bloque. On vérifie
dans la console du navigateur (messages « Content Security Policy »).

Vérifier les en-têtes :

```bash
npm run build -w apps/web
npx next start -p 3100        # dans apps/web
curl -I http://localhost:3100/
```

### API NestJS (`apps/api`)

`helmet()` dans `apps/api/src/main.ts` (SST-46) : CSP stricte par défaut,
`nosniff`, `X-Frame-Options`, HSTS, `Cross-Origin-Resource-Policy: same-origin`, etc.

Swagger (`/docs`, `/docs-json`, `/docs-yaml`) n'est pas monté quand `NODE_ENV=production`, sauf `ENABLE_DOCS=true` (SST-51, `apps/api/src/setup-docs.ts`) : la liste des routes n'est plus publique. Les routes admin restent protégées par leur guard, documentation ouverte ou non.

Site de démo (`NEXT_PUBLIC_DEMO=true`, SST-51) : les pages sont en `noindex`, et `robots.txt` laisse l'exploration ouverte (sauf `/admin`) pour que les moteurs puissent lire ce `noindex`. C'est une consigne aux moteurs de recherche, pas une protection d'accès.

## Dépendances

Contrôle : `npm audit --omit=dev` à la racine (dépendances de production des deux
apps), puis `npm audit` pour les outils de développement. **Jamais
`npm audit fix --force`** : il rétrograderait Prisma en 6.12.0 (changement majeur).

### État (SST-48, 2026-12-14)

| | Critique | Haute | Modérée | Faible | Total |
| --- | --- | --- | --- | --- | --- |
| Production, avant | 1 | 3 | 0 | 0 | 4 |
| Production, après | 0 | 3 | 0 | 0 | 3 |
| Tout (dev inclus), avant | 1 | 3 | 0 | 2 | 6 |
| Tout (dev inclus), après | 0 | 3 | 0 | 2 | 5 |

### Corrigé

- **`cross-spawn` 7.0.6 → 7.1.2** (critique : injection de commande ou d'argument
  sous Windows, GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f).
  Chemins : `argon2 → cross-env` (script d'installation), `prisma → @prisma/dev →
  foreground-child`, `eslint`. Il ne sert qu'à l'installation et dans des outils, qui
  lui passent des commandes écrites par nous : la faille est donc peu exploitable.
  On l'a corrigée quand même, par un simple correctif (`npm update cross-spawn`).
- **`minimatch` 11.0.9 → 11.0.13** sous `@typescript-eslint/typescript-estree`
  (faible, outil de lint).

### Accepté ou reporté

| Paquet | Gravité | Chemin | Raison |
| --- | --- | --- | --- |
| `effect` ≤ 3.22.0 (ReDoS dans `Schema.TemplateLiteral`, GHSA-7589-6fvf-x4pw) | haute | `apps/api → prisma 7.10.1 → @prisma/config → effect 3.20.0` | **Reporté, pas exploitable ici.** `@prisma/config` fixe `effect` à 3.20.0 exactement, et 7.10.1 est la dernière version de Prisma 7 : aucun correctif n'est publié. `effect` n'est chargé que par la ligne de commande Prisma (`prisma generate` au `postinstall`, migrations), qui lit `prisma.config.ts`, un fichier écrit par nous. Il n'est pas dans le code de l'API (`dist/`) et aucune donnée de visiteur ne l'atteint. À revoir à la prochaine version de Prisma 7 ou lors du passage à Prisma 8 (changement majeur à planifier). |
| `@prisma/config`, `prisma` | haute | idem | Même faille, signalée sur les paquets parents. `prisma` est en `dependencies` (et pas en dev) parce que `prisma generate` tourne au `postinstall`, y compris en production. |
| `minimatch` 11.0.9 (GHSA-3924-r96c-gp9w) et `@nestjs/cli` | faible | `apps/api (dev) → @nestjs/cli 12.0.15 → minimatch 11.0.9` | **Accepté : outil de développement seulement.** `@nestjs/cli` 12.0.15 (dernière version) fixe `minimatch` à 11.0.9 exactement. Ce paquet n'est pas installé sur le serveur de production. |
