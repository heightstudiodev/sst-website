import Link from 'next/link';
import type { Product } from '@/lib/categories';

// La grille de produits, partagée par /catalogue et /catalogue/[slug]
export function ProductList({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="mt-4 text-sm text-muted">Aucun produit pour le moment.</p>;
  }

  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2"> {/* 1 colonne sur mobile, 2 dès ~640px */}
      {products.map((product) => (
        <li key={product.id} className="rounded-sm border border-line bg-white p-4 hover:border-signal">
          <Link href={`/produits/${product.slug}`} className="block">
            <h3 className="font-semibold">{product.name}</h3>
            {product.description && <p className="text-sm text-muted">{product.description}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
