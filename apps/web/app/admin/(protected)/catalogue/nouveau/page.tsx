import Link from 'next/link';
import { Suspense } from 'react';
import { card } from '@/components/ui/styles';
import { getAdmin } from '@/lib/auth';
import { getCategories } from '@/lib/categories';
import { ProductForm } from '../product-form';

export default function NewProductPage() {
  return (
    <section className="mt-8">
      <Link href="/admin/catalogue" className="font-semibold text-steel underline">
        ← Tout le catalogue
      </Link>
      <h1 className="mt-4 font-heading text-3xl font-bold">Nouveau produit</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Chargement…</p>}>
        <NewProduct />
      </Suspense>
    </section>
  );
}

async function NewProduct() {
  // Cette page n'appelle pas adminFetch : on vérifie la session ici
  await getAdmin();
  const categories = await getCategories();

  return (
    <div className={`${card} mt-6 p-6`}>
      <ProductForm categories={categories.map(({ id, name }) => ({ id, name }))} />
    </div>
  );
}
