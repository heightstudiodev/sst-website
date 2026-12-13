import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { card } from '@/components/ui/styles';
import { adminFetch } from '@/lib/admin-api';
import { formatDate, type QuoteDetail } from '@/lib/quote-requests';
import { StatusBadge } from '../status-badge';
import { StatusForm } from './status-form';

export default function QuoteRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mt-8 text-muted">Chargement de la demande…</p>}>
      <QuoteRequestDetail params={params} />
    </Suspense>
  );
}

async function QuoteRequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  // /admin/devis/abc ou /admin/devis/-5 : pas la peine d'interroger l'API
  if (!Number.isInteger(id) || id < 1) notFound();

  const res = await adminFetch(`/admin/quote-requests/${id}`);
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET /admin/quote-requests/${id} a répondu ${res.status}`);
  const request = (await res.json()) as QuoteDetail;

  return (
    <section className="mt-8">
      <Link href="/admin/devis" className="font-semibold text-steel underline">
        ← Toutes les demandes
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-3xl font-bold">Demande n° {request.id}</h1>
        <StatusBadge status={request.status} />
      </div>
      <p className="mt-1 text-muted">Reçue le {formatDate(request.createdAt)}</p>

      <div className={`${card} mt-6 p-6`}>
        <h2 className="font-semibold">Coordonnées</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">Nom</dt>
          <dd>{request.name}</dd>
          {request.company && (
            <>
              <dt className="text-muted">Société</dt>
              <dd>{request.company}</dd>
            </>
          )}
          <dt className="text-muted">Email</dt>
          <dd>
            <a href={`mailto:${encodeURIComponent(request.email)}`} className="text-steel underline">
              {request.email}
            </a>
          </dd>
          <dt className="text-muted">Téléphone</dt>
          <dd>
            {/* Le numéro vient d'un visiteur : on ne garde que chiffres et + dans le lien */}
            <a href={`tel:${request.phone.replace(/[^\d+]/g, '')}`} className="text-steel underline">
              {request.phone}
            </a>
          </dd>
          {request.product && (
            <>
              <dt className="text-muted">Produit</dt>
              <dd>
                <Link href={`/produits/${request.product.slug}`} className="text-steel underline">
                  {request.product.name}
                </Link>
              </dd>
            </>
          )}
        </dl>
      </div>

      <div className={`${card} mt-4 p-6`}>
        <h2 className="font-semibold">Message</h2>
        {/* Texte brut : React échappe tout, un message piégé s'affiche tel quel.
            whitespace-pre-wrap conserve les retours à la ligne du visiteur. */}
        <p className="mt-3 whitespace-pre-wrap">{request.message}</p>
      </div>

      <div className={`${card} mt-4 p-6`}>
        <h2 className="font-semibold">Traitement</h2>
        <div className="mt-3">
          <StatusForm id={request.id} status={request.status} />
        </div>
      </div>
    </section>
  );
}
