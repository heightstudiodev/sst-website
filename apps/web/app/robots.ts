import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// /robots.txt : tout le site public est indexable, sauf l'espace admin.
// (Les pages admin ont aussi robots: noindex dans leurs métadonnées : double sécurité,
// car robots.txt est une consigne de politesse, pas une protection.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
