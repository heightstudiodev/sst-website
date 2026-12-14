# Lighthouse — mesures et corrections (SST-33)

## Méthode

- Version de production : `npm run build -w apps/web` puis `next start` (port 3100),
  API et base PostgreSQL lancées, catalogue du seed (3 catégories, 9 produits, sans photo).
- `npx lighthouse <url> --form-factor=mobile --only-categories=performance,accessibility,best-practices,seo`
  (Lighthouse 13.8, Chrome sans interface), **3 passes par page, médiane**.
- Mesures faites le 2026-12-14 sur la machine de développement (Windows). Les rapports
  JSON bruts ne sont pas commités.

## Résultats (mobile, médiane de 3 passes)

Ordre : Performance / Accessibilité / Bonnes pratiques / SEO.

| Page | Avant | Après |
| --- | --- | --- |
| `/` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/catalogue` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/catalogue/toles` | 100 / **98** / 100 / 100 | 100 / 100 / 100 / **92** |
| `/produits/bobine-galvanisee` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / **92** |
| `/devis` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/contact` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

Les 4 scores sont ≥ 90 sur les 6 pages.

**Variabilité** : une première série « après » a donné 93 et 94 en performance sur
`/catalogue` et `/catalogue/toles` (LCP 3,3 s sur 2 passes sur 3, au lieu de 0,8 s),
sans changement de rendu sur ces pages. Une deuxième série de 3 passes, machine au
repos, a redonné 100 : c'est elle qui figure dans le tableau.

## Corrections

| Problème | Correction | Effet |
| --- | --- | --- |
| `/catalogue/[slug]` : titres qui sautent un niveau (`h1` puis `h3` des cartes produits), audit `heading-order` | `h2` « Produits » en `sr-only` avant la grille | Accessibilité 98 → 100 |
| Aucun lien d'évitement : au clavier, il faut traverser tout l'en-tête à chaque page | Lien « Aller au contenu » en tête du `body`, visible au focus, vers `#contenu` (`tabIndex={-1}`) | Navigation clavier (non mesuré par Lighthouse) |
| Filtres de l'admin (devis, catalogue) sans `aria-current` | `aria-current="page"` sur le filtre actif (le catalogue public l'avait déjà) | Lecteurs d'écran |
| Pas de `metadataBase` : liens absolus impossibles | `metadataBase: new URL(SITE_URL)` dans le layout, `SITE_URL` en variable d'environnement | Canonical et Open Graph en URL complètes |
| Pas de lien canonique ; `/devis?productId=…` crée autant d'URL que de produits | `alternates.canonical` sur chaque page publique (pas dans le layout : il serait hérité par toutes) ; `/devis?productId=9` → `/devis` | Pas de contenu en double pour les moteurs |
| `/catalogue` sans titre ni description propres ; `/devis` sans description | `metadata` statique avec titre et description uniques | SEO |
| Fiche produit et page catégorie : titre et description du site entier | `generateMetadata` (titre, description, canonical par produit et catégorie), avec `cache()` de React pour un seul appel à l'API | Titres uniques (voir l'écart ci-dessous) |
| Pas d'image de partage | Open Graph commun (`lib/seo.ts`) avec `public/images/hero-port.jpg` ; la photo du produit si elle existe | Aperçu des liens partagés |
| Pas de `robots.txt` ni de `sitemap.xml` | `app/robots.ts` (`/admin` exclu) et `app/sitemap.ts` (pages fixes + catégories + produits visibles) | Exploration par les moteurs |
| Pas de données structurées | JSON-LD `Organization` dans le layout : nom, `url`, `logo`. Coordonnées ajoutées seulement si `SITE_CONTACT.isDemo` est faux. `<` échappé en `<` | Résultats enrichis Google |

### Vérifié sans changement

- **Images** : hero en `preload` (LCP 0,8 s sur l'accueil), `sizes` déjà renseignés, photos
  produits en `lazy` sauf la fiche (SST-17).
- **Polices** : `next/font`, deux familles, seules les graisses utilisées, servies par le site.
- **Contrastes** (`text-muted`, `signal-dark`, hero sur photo, bandeau) : audit `color-contrast` réussi sur les 6 pages.
- **Admin** : `noindex, nofollow` déjà présent (layout protégé et page de connexion).
- **Menu mobile** : bouton avec `aria-expanded`, Échap ferme et rend le focus, menu fermé retiré du clavier (`hidden`).

### Pistes non retenues (gain faible, scores déjà à 100)

`unused-javascript` (29 Kio), `legacy-javascript` (14 Kio) et `render-blocking` (CSS,
~150 ms simulés) viennent du socle Next/React et de Tailwind. Les réduire demanderait
de toucher à la configuration de build pour un gain invisible dans les scores.

## Écart expliqué : SEO 92 sur la fiche produit et la page catégorie

**Cause.** Avec `cacheComponents`, une `generateMetadata` qui lit `params` est calculée
à la requête. La page étant elle-même dynamique, Next **envoie les métadonnées en flux**,
après le `<head>`, à tous les navigateurs. Seuls les robots qui n'exécutent pas
JavaScript (liste `htmlLimitedBots` de Next) les reçoivent dans le `<head>`.
Lighthouse 13 se présente comme un Chrome mobile ordinaire : il reçoit le flux. Le
`<title>` est remonté dans le `<head>` par React (audit réussi), mais l'audit
`meta-description` ne trouve pas la description.

**Choix.** Garder les métadonnées par produit et par catégorie. Avant, ces pages
avaient toutes le même titre et la même description (score 100, mais doublons pour les
moteurs). Googlebot exécute JavaScript et voit les métadonnées finales.

**Alternatives écartées.**
- Métadonnées statiques : on retrouve les doublons qu'on voulait supprimer.
- Ajouter Lighthouse ou Googlebot à `htmlLimitedBots` : la première option fausserait
  la mesure ; la seconde est possible, mais ralentit la réponse de ces pages pour Google.
  À réévaluer avec Search Console une fois le site en ligne.

## À faire une fois le site en ligne

- Renseigner `SITE_URL` (adresse https définitive) dans les variables de l'hébergeur.
- Passer le JSON-LD au [test des résultats enrichis](https://search.google.com/test/rich-results).
- Déclarer `https://<domaine>/sitemap.xml` dans Google Search Console.
- Refaire la mesure sur l'adresse de production (réseau et CDN réels).
