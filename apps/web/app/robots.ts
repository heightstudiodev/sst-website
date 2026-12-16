import type { MetadataRoute } from 'next';
import { IS_DEMO, SITE_URL } from '@/lib/seo';

// /robots.txt : tout le site public est indexable, sauf l'espace admin.
// (Les pages admin ont aussi robots: noindex dans leurs métadonnées : double sécurité,
// car robots.txt est une consigne de politesse, pas une protection.)
export default function robots(): MetadataRoute.Robots {
  // Site de démonstration : rien à explorer, et pas de sitemap à annoncer
  if (IS_DEMO) return { rules: { userAgent: '*', disallow: '/' } };

  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
