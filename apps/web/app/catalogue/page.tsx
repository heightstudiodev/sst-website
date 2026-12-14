import type { Metadata } from 'next';
import Link from 'next/link';
import { CategoryFilter } from '@/components/catalogue/category-filter';
import { ProductList } from '@/components/catalogue/product-list';
import { getCategories } from '@/lib/categories';

export const metadata: Metadata = {
  title: 'Catalogue — SST',
  description:
    "Catalogue de Steel Service Trading : ferraille recyclée, tôles et bobines d'acier, classées par catégorie.",
  alternates: { canonical: '/catalogue' },
};

// La page : un composant ASYNC, possible car il tourne sur le serveur.
// Pendant le chargement, Next affiche loading.tsx ; en cas d'erreur, error.tsx.
export default async function CataloguePage() {
  const categories = await getCategories();  // pas de useState, pas de useEffect

  return (
    <main className="mx-auto max-w-4xl p-6">         {/* centré, largeur max, marges */}
      <h1 className="font-heading text-3xl font-bold text-steel">Catalogue</h1>

      {categories.length === 0 ? (                   // aucun catalogue pour l'instant
        <p className="mt-8 text-muted">Le catalogue sera bientôt disponible.</p>
      ) : (
        <CategoryFilter categories={categories} />
      )}

      {categories.map((category) => (                // une section par catégorie
        <section key={category.id} className="mt-8">  {/* key : obligatoire dans une liste React */}
          <h2 className="font-heading text-2xl font-semibold text-steel">
            {/* Le titre mène à la page de la catégorie seule */}
            <Link href={`/catalogue/${category.slug}`} className="hover:underline">
              {category.name}
            </Link>
          </h2>
          {category.description && (                  // affiche seulement s'il y a une description
            <p className="text-muted">{category.description}</p>
          )}
          <ProductList products={category.products} categorySlug={category.slug} />
        </section>
      ))}
    </main>
  );
}
