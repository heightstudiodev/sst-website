# 0002 — Stockage des images des produits

- **Statut** : accepté
- **Date** : 2026-12-14
- **Ticket** : SST-28

## Contexte

L'admin doit pouvoir associer une photo à chaque produit. Le cahier des charges
impose de stocker en base **l'URL ou le chemin** de l'image, jamais le fichier
lui-même (colonne `products.image_url`).

Il faut donc choisir où vivent les fichiers. Deux options :

- **Disque local de l'API** : rien à configurer, gratuit, simple à tester.
- **Stockage objet** (S3, Cloudflare R2, Supabase Storage…) : survit aux
  redéploiements et se partage entre plusieurs serveurs, mais demande un compte,
  des clés et un peu de configuration.

## Décision

1. **Pour l'instant, les images sont stockées sur le disque local de l'API**, dans
   le dossier `UPLOAD_DIR` (`uploads` par défaut, ignoré par Git).
2. L'API les sert elle-même sur `/uploads/<uuid>.webp` (`useStaticAssets` dans
   `main.ts`), sans liste du dossier, sans fichier caché, avec
   `X-Content-Type-Options: nosniff` et un cache d'un an (`immutable`) : chaque
   nom est unique, une image ne change jamais d'adresse.
3. Une image envoyée n'est **jamais enregistrée telle quelle** :
   - type vérifié par le **contenu** (`file-type`) : JPEG, PNG ou WebP seulement ;
   - 5 Mo maximum, 40 millions de pixels maximum ;
   - **ré-encodée en WebP** par `sharp` (largeur 1600 px maximum) : les
     métadonnées EXIF (dont la position GPS) et tout contenu caché disparaissent ;
   - nom de fichier généré (`randomUUID()`), jamais celui envoyé par le navigateur.
4. En base, `image_url` contient le chemin public (`/uploads/<uuid>.webp`).
   Remplacer ou retirer l'image supprime l'ancien fichier ; le nom à supprimer est
   lu en base et réduit à son `basename`, jamais tiré d'une valeur du client.

## Conséquences

- **Limite connue** : chez la plupart des hébergeurs (Render, Railway, Heroku,
  conteneurs Docker sans volume…), le disque est **éphémère** : il est vidé à
  chaque redéploiement, et les images seraient perdues alors que la base garde
  leurs chemins. Le disque n'est pas non plus partagé si l'API tourne sur
  plusieurs instances.
- **À revoir au ticket de déploiement (SST-32)** : soit un volume persistant
  monté sur `UPLOAD_DIR`, soit (de préférence) un stockage objet. Le passage au
  stockage objet ne touche que `AdminProductsService.setImage` / `removeImage`
  et la façon de servir les fichiers ; `image_url` contiendrait alors une URL
  complète.
- Les sauvegardes doivent inclure le dossier `UPLOAD_DIR` en plus de la base.
- Le site public (SST-17) doit savoir charger les images depuis l'API.
