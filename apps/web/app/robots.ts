import type { MetadataRoute } from 'next';
import { IS_DEMO, SITE_URL } from '@/lib/seo';

// /robots.txt : tout le site public est indexable, sauf l'espace admin.
// (Les pages admin ont aussi robots: noindex dans leurs métadonnées : double sécurité,
// car robots.txt est une consigne de politesse, pas une protection.)
export default function robots(): MetadataRoute.Robots {
  // Site de démonstration : l'exploration reste permise, sinon Google ne pourrait pas
  // lire le noindex des pages (app/layout.tsx). Seul le sitemap n'est plus annoncé.
  if (IS_DEMO) return { rules: { userAgent: '*', allow: '/', disallow: '/admin' } };

  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
