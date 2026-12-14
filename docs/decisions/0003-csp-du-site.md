# 0003 — Content-Security-Policy du site Next.js

- **Statut** : accepté
- **Date** : 2026-12-14
- **Ticket** : SST-47

## Contexte

La Content-Security-Policy (CSP) dit au navigateur ce qu'une page a le droit de
charger et d'exécuter. Son principal intérêt est de limiter les dégâts d'une
faille XSS : un script injecté ne doit pas pouvoir s'exécuter.

La protection la plus forte pour `script-src` est un **nonce** : un nombre
aléatoire, différent à chaque requête, généré dans `proxy.ts`. Seuls les
`<script nonce="…">` portant le bon nombre s'exécutent.

Mais le site utilise `cacheComponents` (prérendu partiel, PPR) : la « coquille »
statique de chaque page (en-tête, menu, pied de page, et les `<script>` en ligne
de Next qui vont avec) est calculée **au build**, une seule fois. Elle ne peut pas
contenir un nonce qui change à chaque requête. La documentation de Next 16 le dit
explicitement : *« Partial Prerendering (PPR) is incompatible with nonce-based
CSP »*.

### Ce qui a été mesuré

Build de production, `next start`, Chrome headless qui lit les rapports CSP de
la console :

1. **Politique stricte** (`script-src 'self'; style-src 'self'`, en Report-Only)
   sur `/` et `/catalogue` : 27 violations.
   - `<script>` en ligne de Next (`self.__next_f.push(...)`, données RSC) :
     environ 11 par page, **différents d'une page à l'autre**. Une liste de hash
     (`'sha256-…'`) est donc impossible à maintenir.
   - Attributs `style="…"` posés par `next/image` (et `next/font`).
   - Pas de violation pour les images, les polices ou `fetch`.
2. **Essai avec nonce** (`proxy.ts` sur toutes les routes, `'nonce-…'
   'strict-dynamic'`) : sur `/`, seuls **8 `<script>` sur 20** reçoivent le
   nonce (ceux de la partie dynamique). Les scripts de la coquille prérendue
   n'en ont pas, et avec `'strict-dynamic'` les fichiers `/_next/static/*.js`
   sont bloqués aussi : 23 violations par page, le site ne fonctionnerait plus.
   Pour que le nonce marche, il faudrait rendre **toutes** les pages en
   dynamique (abandonner `cacheComponents` et le prérendu), ce que SST-33
   (performances) a justement mis en place.

## Décision

On garde `cacheComponents` et on applique, dans `next.config.ts` (`headers()`),
la politique la moins permissive qui fonctionne :

```
default-src 'self';
script-src 'self' 'unsafe-inline';          (+ 'unsafe-eval' en développement seulement)
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none'
```

- **`'unsafe-inline'` pour les scripts** : obligatoire tant que Next écrit des
  scripts en ligne dans une coquille prérendue (voir mesures).
- **`'unsafe-inline'` pour les styles** : `next/image` pose des `style="…"`.
  Le risque d'un style injecté est bien plus faible que celui d'un script.
- **`'unsafe-eval'` jamais en production** : ajouté seulement si
  `NODE_ENV === "development"` (les outils de débogage de React en ont besoin).
- Aucune source externe : le site ne charge rien d'un autre domaine (polices
  auto-hébergées par `next/font`, photos relayées par le rewrite `/uploads`).

Résultat mesuré : 0 violation sur `/`, `/catalogue`, `/catalogue/toles`,
`/produits/bobine-galvanisee`, `/devis`, `/admin/login`, une page 404, le menu
mobile ouvert et une navigation côté client.

## Conséquences

- La CSP ne bloque **pas** un script en ligne injecté : la protection contre le
  XSS repose d'abord sur React, qui échappe le texte, et sur l'absence de
  `dangerouslySetInnerHTML` avec des données utilisateur (le seul usage est le
  JSON-LD de `layout.tsx`, construit par le code et dont les `<` sont échappés).
- La CSP garde de la valeur : pas de script ni de ressource d'un autre domaine,
  pas d'`eval` en production, pas de `<object>`, pas de `<base>` détourné, pas
  de formulaire vers un autre site, pas d'affichage dans une `<iframe>`.
- À revoir si Next permet un jour de combiner nonce et prérendu partiel, ou si
  `experimental.sri` couvre aussi les scripts en ligne. Il ne couvre
  aujourd'hui que les fichiers `.js` externes.
- Toute nouvelle ressource externe (analytics, carte, police Google chargée
  depuis leurs serveurs, CDN d'images) devra être ajoutée explicitement à la
  directive concernée, sinon elle sera bloquée.
