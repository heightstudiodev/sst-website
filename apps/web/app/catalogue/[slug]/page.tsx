import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { CategoryFilter } from '@/components/catalogue/category-filter';
import { ProductList } from '@/components/catalogue/product-list';
import { getCategories } from '@/lib/categories';

// cache() : generateMetadata et la page partagent le même appel à l'API
const loadCategories = cache(getCategories);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = (await loadCategories()).find((c) => c.slug === slug);
  if (!category) return { title: 'Catégorie introuvable — SST' };
  return {
    title: `${category.name} — Catalogue SST`,
    description:
      category.description ??
      `${category.name} : les produits de Steel Service Trading dans cette catégorie.`,
    alternates: { canonical: `/catalogue/${category.slug}` },
  };
}

// /catalogue/tole : une seule catégorie. Le lien se partage tel quel.
// Depuis Next 15, params est une Promise : il faut l'attendre.
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = await loadCategories();

  // On cherche le slug dans la liste reçue de l'API. Le slug de l'URL n'est jamais
  // réutilisé tel quel (ni dans une requête, ni dans la page) : il sert seulement à comparer.
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound(); // catégorie inconnue → page 404

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">{category.name}</h1>
      {category.description && <p className="mt-2 text-muted">{category.description}</p>}

      <CategoryFilter categories={categories} activeSlug={category.slug} />
      {/* Titres dans l'ordre (h1 → h2 → h3) : les cartes produits sont des h3 */}
      <h2 className="sr-only">Produits</h2>
      <ProductList products={category.products} categorySlug={category.slug} />
    </main>
  );
}
