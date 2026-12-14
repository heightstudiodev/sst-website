import { ProductListSkeleton } from '@/components/catalogue/product-list';

// Affiché par Next pendant que page.tsx attend l'API (exigé par `cacheComponents`).
// Les cartes grises ont la taille des vraies : rien ne bouge quand elles arrivent.
export default function CategoryLoading() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Catalogue</h1>
      <p className="sr-only" role="status">Chargement de la catégorie…</p>
      <ProductListSkeleton />
    </main>
  );
}
