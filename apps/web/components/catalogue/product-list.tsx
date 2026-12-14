import Link from 'next/link';
import type { Product } from '@/lib/categories';
import { ProductImage } from './product-image';
import { getCategoryImage } from '@/lib/category-images';

// Grille : 1 colonne sur mobile, 2 dès 640 px, dans un conteneur de 896 px max (max-w-4xl).
// sizes le dit au navigateur pour qu'il télécharge la bonne taille d'image.
export const PRODUCT_GRID = 'mt-4 grid gap-4 sm:grid-cols-2';
export const PRODUCT_CARD_SIZES = '(min-width: 928px) 432px, (min-width: 640px) 46vw, 92vw';

// La grille de produits, partagée par /catalogue et /catalogue/[slug]
export function ProductList({
  products,
  categorySlug,
}: {
  products: Product[];
  categorySlug: string; // sert à retrouver la photo de la catégorie
}) {
  if (products.length === 0) {
    return <p className="mt-4 text-sm text-muted">Aucun produit pour le moment.</p>;
  }

  return (
    <ul className={PRODUCT_GRID}>
      {products.map((product) => (
        <li
          key={product.id}
          className="overflow-hidden rounded-sm border border-line bg-white hover:border-signal"
        >
          <Link href={`/produits/${product.slug}`} className="block">
            <ProductImage
              name={product.name}
              imageUrl={product.imageUrl}
              fallback={getCategoryImage(categorySlug)}
              sizes={PRODUCT_CARD_SIZES}
            />
            <div className="p-4">
              <h3 className="font-semibold">{product.name}</h3>
              {product.description && <p className="text-sm text-muted">{product.description}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Squelette de la grille, mêmes dimensions que les vraies cartes (pour loading.tsx)
export function ProductListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className={`${PRODUCT_GRID} animate-pulse`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-sm border border-line bg-white">
          <div className="aspect-[4/3] w-full bg-placeholder" />
          <div className="flex flex-col gap-2 p-4">
            <div className="h-5 w-2/3 rounded bg-placeholder" />
            <div className="h-4 w-full rounded bg-placeholder" />
          </div>
        </li>
      ))}
    </ul>
  );
}
