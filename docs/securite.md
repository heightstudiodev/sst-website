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
