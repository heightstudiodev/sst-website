# Sécurité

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
