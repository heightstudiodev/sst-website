import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { card } from '@/components/ui/styles';
import { adminFetch } from '@/lib/admin-api';
import type { AdminProduct } from '@/lib/admin-products';
import { getCategories } from '@/lib/categories';
import { ProductForm } from '../product-form';
import { VisibilityBadge } from '../visibility-badge';

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function EditProductPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<p className="mt-8 text-muted">Chargement du produit…</p>}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id: rawId }, { cree }] = await Promise.all([params, searchParams]);
  const id = Number(rawId);
  // /admin/catalogue/abc ou /admin/catalogue/-5 : pas la peine d'interroger l'API
  if (!Number.isInteger(id) || id < 1) notFound();

  const [res, categories] = await Promise.all([
    adminFetch(`/admin/products/${id}`),
    getCategories(),
  ]);
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET /admin/products/${id} a répondu ${res.status}`);
  const product = (await res.json()) as AdminProduct;

  // L'image est servie par l'API : adresse complète calculée ici, côté serveur.
  // Le site public la chargera via next/image (SST-17).
  const imageSrc = product.imageUrl ? `${process.env.API_URL}${product.imageUrl}` : null;

  return (
    <section className="mt-8">
      <Link href="/admin/catalogue" className="font-semibold text-steel underline">
        ← Tout le catalogue
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-3xl font-bold">{product.name}</h1>
        <VisibilityBadge visible={product.isVisible} />
      </div>
      {product.isVisible && (
        <p className="mt-1">
          <Link href={`/produits/${product.slug}`} className="text-steel underline">
            Voir la page publique
          </Link>
        </p>
      )}

      {cree === '1' && (
        <p role="status" className="mt-4 rounded-sm bg-success-bg p-3 text-success">
          Produit créé. Il est {product.isVisible ? 'visible' : 'caché'} ; vous pouvez maintenant
          ajouter sa photo.
        </p>
      )}

      <div className={`${card} mt-6 p-6`}>
        <ProductForm
          categories={categories.map(({ id, name }) => ({ id, name }))}
          product={product}
          imageSrc={imageSrc}
        />
      </div>
    </section>
  );
}
