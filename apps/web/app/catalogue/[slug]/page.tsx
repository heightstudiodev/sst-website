import { notFound } from 'next/navigation';
import { CategoryFilter } from '@/components/catalogue/category-filter';
import { ProductList } from '@/components/catalogue/product-list';
import { getCategories } from '@/lib/categories';

// /catalogue/tole : une seule catégorie. Le lien se partage tel quel.
// Depuis Next 15, params est une Promise : il faut l'attendre.
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = await getCategories();

  // On cherche le slug dans la liste reçue de l'API. Le slug de l'URL n'est jamais
  // réutilisé tel quel (ni dans une requête, ni dans la page) : il sert seulement à comparer.
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound(); // catégorie inconnue → page 404

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">{category.name}</h1>
      {category.description && <p className="mt-2 text-muted">{category.description}</p>}

      <CategoryFilter categories={categories} activeSlug={category.slug} />
      <ProductList products={category.products} />
    </main>
  );
}
