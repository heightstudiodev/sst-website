# Cahier des charges — site SST

## Objectif

Site vitrine de SST (Steel Service Trading), négociant en acier. Le site présente
le catalogue de produits et permet aux visiteurs de demander un devis.

## Périmètre actuel

- Catalogue public : catégories et produits.
- Formulaire de demande de devis.
- Pas de comptes administrateurs pour l'instant : ils viendront plus tard
  (back-office pour gérer le catalogue et traiter les devis).

## Catalogue

### Catégories

- Nom (obligatoire).
- Slug unique, pour l'URL (ex. `/produits/tubes`).
- Description (facultative).
- Une catégorie contient plusieurs produits.
- On ne peut pas supprimer une catégorie qui contient encore des produits.

### Produits

- Nom (obligatoire).
- Slug unique sur tout le site, pour l'URL (ex. `/produits/poutrelle-ipe-200`).
- Description (facultative).
- Image (facultative) : on stocke l'URL ou le chemin, jamais le fichier en base.
- Visible ou non : un produit est **caché par défaut** ; le site public n'affiche
  que les produits visibles.
- Chaque produit appartient à exactement une catégorie.

## Demandes de devis

### Champs

| Champ               | Obligatoire | Remarque                                      |
| ------------------- | ----------- | --------------------------------------------- |
| Nom                 | oui         |                                               |
| Société             | non         | un particulier peut aussi demander un devis   |
| Téléphone           | oui         |                                               |
| Email               | oui         | format vérifié par l'API                      |
| Message             | oui         |                                               |
| Consentement RGPD   | oui         | doit valoir `true`, vérifié par l'API         |
| Produit concerné    | non         | absent = demande de devis générale            |
| Statut              | —           | `NEW` par défaut                              |

### Statuts

`NEW` (nouveau) → `IN_PROGRESS` (en cours) → `DONE` (traité).

### Règles

- Une demande n'est jamais perdue : si le produit concerné est supprimé, la
  demande reste et le lien vers le produit est vidé.
- La date de création de la demande sert de preuve de la date du consentement RGPD.
- L'admin filtrera surtout les demandes **par statut** et **par date**
  (index prévus en base).

## Base de données

- PostgreSQL 17 (Docker), Prisma 7 dans `apps/api`.
- Schéma : `apps/api/prisma/schema.prisma`.
- Conventions : tables au pluriel en `snake_case` (`categories`, `products`,
  `quote_requests`), colonnes en `snake_case` (`created_at`, `category_id`…)
  via `@map` / `@@map`. Le code TypeScript garde le `camelCase`.
- Les migrations sont lancées par le développeur, pas par l'agent.
