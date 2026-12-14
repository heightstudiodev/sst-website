import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { cache } from 'react';
import { ProductImage } from '@/components/catalogue/product-image';
import { API_READ_TIMEOUT_MS } from '@/lib/api-timeout';
import { DEFAULT_OPEN_GRAPH } from '@/lib/seo';
import { getCategoryImage } from '@/lib/category-images';

// La forme des données renvoyées par GET /products/:slug
type Product = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  category: { name: string; slug: string };
};

// Appelle l'API ; renvoie null si le produit n'existe pas.
// cache() : appelée par generateMetadata ET par la page pendant la même requête,
// elle ne contacte l'API qu'une fois.
const getProduct = cache(async (slug: string): Promise<Product | null> => {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error('API_URL manquante dans apps/web/.env.local');
  }
  // encodeURIComponent : le slug vient de l'URL, il ne doit pas changer le chemin appelé
  // Délai dépassé : l'erreur remonte à error.tsx, qui affiche un message et « Réessayer »
  const res = await fetch(`${apiUrl}/products/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(API_READ_TIMEOUT_MS),
  });
  if (res.status === 404) return null;           // produit introuvable → on gère plus bas
  if (!res.ok) throw new Error('Impossible de charger le produit'); // autre erreur → error.tsx
  return res.json();
});

// Titre et description propres à chaque produit (référencement, partage).
// Avec cacheComponents, ils sont calculés à la requête, comme la page elle-même.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Produit introuvable — SST' };

  const title = `${product.name} — SST`;
  const description =
    product.description?.slice(0, 160) ??
    `${product.name} (${product.category.name}) : demandez un devis à Steel Service Trading.`;
  return {
    title,
    description,
    alternates: { canonical: `/produits/${product.slug}` },
    openGraph: {
      ...DEFAULT_OPEN_GRAPH,
      title,
      description,
      // Photo du produit si elle existe ; sinon l'image du site
      ...(product.imageUrl ? { images: [{ url: product.imageUrl, alt: product.name }] } : {}),
    },
  };
}

// params : Next.js y met la partie variable de l'URL.
// Depuis Next 15, c'est une Promise : il faut l'attendre.
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;                 // = useParams() de React Router
  const product = await getProduct(slug);

  if (!product) notFound();                      // affiche la page 404 de Next.js

  return (
    <main className="mx-auto max-w-3xl p-6">
      {/* Plus grande image visible au chargement (LCP) : préchargée.
          Largeur : 768 px max (max-w-3xl moins les marges), toute la largeur sur mobile. */}
      <div className="overflow-hidden rounded-sm border border-line">
        <ProductImage
          name={product.name}
          imageUrl={product.imageUrl}
          fallback={getCategoryImage(product.category.slug)}
          sizes="(min-width: 816px) 720px, 92vw"
          preload
        />
      </div>
      <p className="mt-6 text-sm text-muted">{product.category.name}</p>
      <h1 className="font-heading text-3xl font-bold text-steel">{product.name}</h1>
      {product.description && (
        <p className="mt-4 text-muted">{product.description}</p>
      )}
      {/* Link plutôt que <a> : navigation côté client et préchargement de Next */}
      <Link
        href={`/devis?productId=${product.id}`}
        className="mt-6 mb-6 inline-block rounded-sm bg-signal px-7 py-[15px] font-semibold text-steel-900 hover:bg-signal-light"
      >
        Demander un devis
      </Link>
      <br />
        <Link href="/catalogue" className="text-sm text-signal-dark hover:underline">
            ← Retour au catalogue
        </Link>
    </main>
  );
}