# sst-website
Site vitrine SST – Next.js + NestJS

## Déploiement de démo

Le site de démo tourne avec des données fictives : `apps/web` sur Vercel,
`apps/api` sur Render. Les variables se règlent chez l'hébergeur, jamais dans le dépôt.

| Où | Variable | Valeur | Effet |
| --- | --- | --- | --- |
| Vercel | `NEXT_PUBLIC_DEMO` | `true` | Métadonnées `noindex`, `sitemap.xml` vide et absent de `robots.txt`, bandeau « Site de démonstration » sur toutes les pages. |
| Render | `NODE_ENV` | `production` | Swagger (`/docs`) est fermé. |
| Render | `ENABLE_DOCS` | absente | `true` rouvre Swagger en production, par exemple pour une présentation. |
| Render | `MAIL_TO_SST` | une boîte de test | Même en démo, le formulaire de devis enregistre la demande et envoie de vrais emails. Ne jamais mettre ici l'adresse de SST. |

- `NEXT_PUBLIC_DEMO` est lue pendant le build : après l'avoir changée, il faut
  redéployer le site.
- `robots.txt` n'interdit pas l'exploration de la démo, et c'est voulu : Google doit
  pouvoir ouvrir une page pour y lire `noindex`.
- Sans cette variable (ou avec une autre valeur que `true`), le site est normal et
  indexable. **Ne pas la définir sur le vrai site.**
