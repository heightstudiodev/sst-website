import type { Metadata } from 'next';
import { unstable_rethrow } from 'next/navigation';
import { Suspense } from 'react';
import { QuoteForm } from './quote-form';

export const metadata: Metadata = {
  title: 'Demande de devis — SST',
  description:
    "Demandez un devis gratuit à Steel Service Trading : ferraille, tôles et bobines d'acier. Réponse rapide.",
  // Sans ?productId : toutes les variantes de la page pointent vers la même adresse
  alternates: { canonical: '/devis' },
};

// Plus grande valeur d'une colonne Int de PostgreSQL : même limite que l'API
const MAX_INT32 = 2_147_483_647;

// Ce dont la page a besoin : GET /products/by-id/:id renvoie { id, name, slug }
type QuoteProduct = { id: number; name: string };

// Lit ?productId=… : renvoie un entier positif, ou undefined si absent ou invalide.
// Un tableau (?productId=1&productId=2), "abc", "-1", "1.5" ou "0" → undefined.
function parseProductId(raw: string | string[] | undefined): number | undefined {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return id >= 1 && id <= MAX_INT32 ? id : undefined;
}

// Va chercher le produit. Tout échec (404, API arrêtée…) renvoie null :
// la page affiche alors le formulaire normal, sans erreur pour le visiteur.
async function getQuoteProduct(id: number): Promise<QuoteProduct | null> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    console.error('API_URL manquante dans apps/web/.env.local');
    return null;
  }
  try {
    const res = await fetch(`${apiUrl}/products/by-id/${id}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000), // le formulaire ne doit pas attendre trop longtemps
    });
    if (res.status === 404) return null; // inexistant ou caché : cas normal, pas de log
    if (!res.ok) {
      console.error(`L'API a répondu ${res.status} sur GET /products/by-id/${id}`);
      return null;
    }
    const data: unknown = await res.json();
    // On vérifie la forme avant de s'en servir (on ne fait pas confiance aveuglément)
    if (
      typeof data === 'object' && data !== null &&
      'id' in data && typeof data.id === 'number' &&
      'name' in data && typeof data.name === 'string'
    ) {
      return { id: data.id, name: data.name };
    }
    console.error('Réponse inattendue de GET /products/by-id');
    return null;
  } catch (error) {
    // Pendant un pré-rendu, Next interrompt volontairement ce fetch « no-store »
    // en lançant une erreur interne : on la relance pour qu'il la gère lui-même.
    unstable_rethrow(error);
    console.error('Chargement du produit pour le devis impossible :', error);
    return null;
  }
}

// Partie dynamique : lit l'URL et appelle l'API, donc elle attend la requête.
// Elle est dans un <Suspense> : le reste de la page s'affiche sans l'attendre.
async function QuoteSection({
  searchParams,
}: Pick<PageProps<'/devis'>, 'searchParams'>) {
  const productId = parseProductId((await searchParams).productId);
  const product = productId === undefined ? null : await getQuoteProduct(productId);

  return (
    <>
      {product && (
        <p className="mt-6 rounded-sm border border-line border-l-4 border-l-signal bg-white p-3 text-steel">
          Devis pour : <strong>{product.name}</strong>
        </p>
      )}
      <QuoteForm productId={product?.id} />
    </>
  );
}

// Affiché pendant que QuoteSection charge (le temps d'un appel à l'API)
function QuoteSectionSkeleton() {
  return (
    <div className="mt-6 flex animate-pulse flex-col gap-4" aria-hidden>
      <div className="h-10 rounded bg-placeholder" />
      <div className="h-10 rounded bg-placeholder" />
      <div className="h-32 rounded bg-placeholder" />
    </div>
  );
}

// Pas async : la page n'attend pas searchParams elle-même. Le titre et l'intro
// font partie de la partie statique (cacheComponents) et s'affichent tout de suite.
export default function DevisPage({ searchParams }: PageProps<'/devis'>) {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Demande de devis</h1>
      <p className="mt-2 text-muted">
        Décrivez votre besoin (produits, quantités, dimensions…) : nous vous
        répondons rapidement.
      </p>
      <Suspense fallback={<QuoteSectionSkeleton />}>
        <QuoteSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
