import Link from 'next/link';
import { Suspense } from 'react';
import { card, secondaryButtonOnLight } from '@/components/ui/styles';
import { adminFetch } from '@/lib/admin-api';
import {
  QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  formatDate,
  isQuoteStatus,
  type QuoteList,
  type QuoteStatus,
} from '@/lib/quote-requests';
import { StatusBadge } from './status-badge';

const PAGE_SIZE = 20;

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function QuoteRequestsPage({ searchParams }: { searchParams: SearchParams }) {
  // Lire l'URL = lire la requête : derrière un <Suspense> (cacheComponents)
  return (
    <Suspense fallback={<p className="mt-8 text-muted">Chargement des demandes…</p>}>
      <QuoteRequestList searchParams={searchParams} />
    </Suspense>
  );
}

// /admin/devis?status=NEW&page=2 → lien vers une autre page ou un autre filtre
function listHref(status: QuoteStatus | undefined, page: number): string {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (page > 1) query.set('page', String(page));
  const qs = query.toString();
  return qs ? `/admin/devis?${qs}` : '/admin/devis';
}

async function QuoteRequestList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  // L'URL est modifiable par n'importe qui : on ne transmet que des valeurs valides
  const status = isQuoteStatus(params.status) ? params.status : undefined;
  const rawPage = Number(typeof params.page === 'string' ? params.page : 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (status) query.set('status', status);

  const res = await adminFetch(`/admin/quote-requests?${query}`);
  if (!res.ok) throw new Error(`GET /admin/quote-requests a répondu ${res.status}`);
  const { items, total } = (await res.json()) as QuoteList;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filterClass = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold ${
      active ? 'border-steel bg-steel text-white' : 'border-line bg-white text-steel hover:border-steel'
    }`;

  return (
    <section className="mt-8">
      <h1 className="font-heading text-3xl font-bold">Demandes de devis</h1>

      <nav aria-label="Filtrer par statut" className="mt-6 flex flex-wrap gap-2">
        {/* aria-current : un lecteur d'écran annonce quel filtre est actif */}
        <Link
          href={listHref(undefined, 1)}
          className={filterClass(!status)}
          aria-current={!status ? 'page' : undefined}
        >
          Toutes
        </Link>
        {QUOTE_STATUSES.map((s) => (
          <Link
            key={s}
            href={listHref(s, 1)}
            className={filterClass(status === s)}
            aria-current={status === s ? 'page' : undefined}
          >
            {QUOTE_STATUS_LABELS[s]}
          </Link>
        ))}
      </nav>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {total} demande{total > 1 ? 's' : ''}
          {status ? ` « ${QUOTE_STATUS_LABELS[status]} »` : ''}
        </p>
        {/* <a> simple, PAS <Link> : Link précharge sa cible, ce qui lancerait l'export
            (et un téléchargement) au simple affichage de la page. */}
        <a
          href={status ? `/admin/devis/export?status=${status}` : '/admin/devis/export'}
          className={secondaryButtonOnLight}
        >
          Exporter en CSV{status ? ` (« ${QUOTE_STATUS_LABELS[status]} »)` : ' (toutes)'}
        </a>
      </div>

      {items.length === 0 ? (
        <p className={`${card} mt-4 p-6 text-muted`}>Aucune demande pour le moment.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/admin/devis/${item.id}`}
                className={`${card} flex flex-wrap items-center justify-between gap-3 p-4 hover:border-steel`}
              >
                <div>
                  <p className="font-semibold">
                    {item.name}
                    {item.company ? ` · ${item.company}` : ''}
                  </p>
                  <p className="text-sm text-muted">
                    {formatDate(item.createdAt)}
                    {item.product ? ` · ${item.product.name}` : ''}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
          {page > 1 ? (
            <Link href={listHref(status, page - 1)} className="font-semibold text-steel underline">
              ← Précédente
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} sur {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={listHref(status, page + 1)} className="font-semibold text-steel underline">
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
