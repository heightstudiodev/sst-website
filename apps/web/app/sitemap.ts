import type { MetadataRoute } from 'next';
import { unstable_rethrow } from 'next/navigation';
import { getCategories } from '@/lib/categories';
import { IS_DEMO, SITE_URL } from '@/lib/seo';

// Pages fixes du site public (l'admin n'y figure jamais)
const STATIC_PATHS = ['/', '/catalogue', '/devis', '/contact', '/mentions-legales', '/confidentialite'];

// /sitemap.xml : pages fixes + catégories + produits VISIBLES (l'API ne renvoie
// que ceux-là). getCategories() appelle connection() : le sitemap est calculé à
// chaque visite, jamais pendant le build, et suit donc les ajouts de l'admin.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Site de démonstration : aucune page à proposer aux moteurs de recherche
  if (IS_DEMO) return [];

  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path === '/' ? '' : path}`,
  }));

  try {
    const categories = await getCategories();
    for (const category of categories) {
      entries.push({ url: `${SITE_URL}/catalogue/${category.slug}` });
      for (const product of category.products) {
        entries.push({ url: `${SITE_URL}/produits/${product.slug}` });
      }
    }
  } catch (error) {
    // Les signaux internes de Next (dont la fin du pré-rendu au build) doivent remonter
    unstable_rethrow(error);
    // API indisponible : un sitemap partiel vaut mieux qu'une erreur 500
    console.error('Sitemap : catalogue indisponible, pages fixes seulement :', error);
  }

  return entries;
}
