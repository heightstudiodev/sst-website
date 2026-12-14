import Link from 'next/link';
import { Suspense } from 'react';
import { card, primaryButtonSm } from '@/components/ui/styles';
import { adminFetch } from '@/lib/admin-api';
import type { AdminProductList } from '@/lib/admin-products';
import { getCategories } from '@/lib/categories';
import { VisibilityBadge } from './visibility-badge';

const PAGE_SIZE = 20;

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
type Visibility = 'true' | 'false';
type Filters = { categoryId?: number; visible?: Visibility };

export default function AdminCataloguePage({ searchParams }: { searchParams: SearchParams }) {
  // Lire l'URL = lire la requête : derrière un <Suspense> (cacheComponents)
  return (
    <Suspense fallback={<p className="mt-8 text-muted">Chargement des produits…</p>}>
      <ProductTable searchParams={searchParams} />
    </Suspense>
  );
}

// /admin/catalogue?categoryId=2&visible=false&page=2
function listHref({ categoryId, visible }: Filters, page: number): string {
  const query = new URLSearchParams();
  if (categoryId) query.set('categoryId', String(categoryId));
  if (visible) query.set('visible', visible);
  if (page > 1) query.set('page', String(page));
  const qs = query.toString();
  return qs ? `/admin/catalogue?${qs}` : '/admin/catalogue';
}

function positiveInt(value: string | string[] | undefined): number | undefined {
  const n = Number(typeof value === 'string' ? value : NaN);
  return Number.isInteger(n) && n >= 1 ? n : undefined;
}

async function ProductTable({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  // L'URL est modifiable par n'importe qui : on ne transmet que des valeurs valides
  const filters: Filters = {
    categoryId: positiveInt(params.categoryId),
    visible: params.visible === 'true' || params.visible === 'false' ? params.visible : undefined,
  };
  const page = positiveInt(params.page) ?? 1;

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (filters.categoryId) query.set('categoryId', String(filters.categoryId));
  if (filters.visible) query.set('visible', filters.visible);

  const [res, categories] = await Promise.all([
    adminFetch(`/admin/products?${query}`),
    getCategories(),
  ]);
  if (!res.ok) throw new Error(`GET /admin/products a répondu ${res.status}`);
  const { items, total } = (await res.json()) as AdminProductList;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filterClass = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold ${
      active ? 'border-steel bg-steel text-white' : 'border-line bg-white text-steel hover:border-steel'
    }`;

  const visibilityFilters: { label: string; value?: Visibility }[] = [
    { label: 'Tous' },
    { label: 'Visibles', value: 'true' },
    { label: 'Cachés', value: 'false' },
  ];

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold">Catalogue</h1>
        <Link href="/admin/catalogue/nouveau" className={primaryButtonSm}>
          Ajouter un produit
        </Link>
      </div>

      <nav aria-label="Filtrer par visibilité" className="mt-6 flex flex-wrap gap-2">
        {visibilityFilters.map((f) => (
          <Link
            key={f.label}
            href={listHref({ ...filters, visible: f.value }, 1)}
            className={filterClass(filters.visible === f.value)}
            aria-current={filters.visible === f.value ? 'page' : undefined}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <nav aria-label="Filtrer par catégorie" className="mt-3 flex flex-wrap gap-2">
        <Link
          href={listHref({ ...filters, categoryId: undefined }, 1)}
          className={filterClass(!filters.categoryId)}
          aria-current={!filters.categoryId ? 'page' : undefined}
        >
          Toutes les catégories
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={listHref({ ...filters, categoryId: c.id }, 1)}
            className={filterClass(filters.categoryId === c.id)}
            aria-current={filters.categoryId === c.id ? 'page' : undefined}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      <p className="mt-4 text-muted">
        {total} produit{total > 1 ? 's' : ''}
      </p>

      {items.length === 0 ? (
        <p className={`${card} mt-4 p-6 text-muted`}>Aucun produit pour ces filtres.</p>
      ) : (
        <div className={`${card} mt-4 overflow-x-auto`}>
          <table className="w-full text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>
                <th scope="col" className="p-3 font-medium">Nom</th>
                <th scope="col" className="p-3 font-medium">Catégorie</th>
                <th scope="col" className="p-3 font-medium">Visibilité</th>
                <th scope="col" className="p-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-sm text-muted">/produits/{p.slug}</p>
                  </td>
                  <td className="p-3">{p.category.name}</td>
                  <td className="p-3">
                    <VisibilityBadge visible={p.isVisible} />
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      href={`/admin/catalogue/${p.id}`}
                      className="font-semibold text-steel underline hover:no-underline"
                    >
                      Modifier<span className="sr-only"> {p.name}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
          {page > 1 ? (
            <Link href={listHref(filters, page - 1)} className="font-semibold text-steel underline">
              ← Précédente
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} sur {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={listHref(filters, page + 1)} className="font-semibold text-steel underline">
              Suivante →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
