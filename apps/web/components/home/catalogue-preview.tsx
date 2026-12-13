import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { getCategories } from '@/lib/categories';
import { getCategoryImage } from '@/lib/category-images';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { card, container, sectionTitle } from '@/components/ui/styles';
import CatalogueErrorBoundary from './catalogue-error-boundary';

// Aperçu : les premières catégories ; le lien « Voir tout » mène au catalogue complet
const PREVIEW_COUNT = 4;

const grid = 'grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-5';

// 5. Catalogue : le titre s'affiche tout de suite (partie statique) ;
// seules les cartes attendent l'API (GET /categories).
export function CataloguePreview() {
  return (
    <section id="catalogue" className={`${container} scroll-mt-6 pt-24 pb-8`}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={sectionTitle}>Nos produits</h2>
        </div>
        <Link href="/catalogue" className="font-semibold text-signal-dark underline-offset-4 hover:underline">
          Voir tout le catalogue
        </Link>
      </div>

      {/* Erreur : CatalogueErrorBoundary. Chargement : Suspense + squelette. */}
      <CatalogueErrorBoundary>
        <Suspense fallback={<CategoryCardsSkeleton />}>
          <CategoryCards />
        </Suspense>
      </CatalogueErrorBoundary>
    </section>
  );
}

// Composant async (serveur) : lit les catégories dans l'API
async function CategoryCards() {
  const categories = (await getCategories()).slice(0, PREVIEW_COUNT);

  if (categories.length === 0) {
    return <p className="text-muted">Le catalogue sera bientôt disponible.</p>;
  }

  return (
    <ul className={grid}>
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href="/catalogue"
            className={`${card} flex h-full flex-col overflow-hidden text-ink hover:border-signal`}
          >
            {getCategoryImage(category.slug) ? (
              // Photo décorative : le nom de la catégorie est écrit juste en dessous
              <div className="relative h-[160px]">
                <Image
                  src={getCategoryImage(category.slug)!}
                  alt=""
                  fill
                  sizes="(min-width: 1200px) 280px, (min-width: 640px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <ImagePlaceholder label={`[PHOTO ${category.name}]`} heightClass="h-[160px]" />
            )}
            <div className="p-[18px]">
              <p className="font-heading text-[19px] font-bold">{category.name}</p>
              {category.description && (
                <p className="mt-1 text-sm text-muted">{category.description}</p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Affiché pendant l'appel à l'API : des cartes grises de la même taille
function CategoryCardsSkeleton() {
  return (
    <div className={`${grid} animate-pulse`} aria-hidden="true">
      {Array.from({ length: PREVIEW_COUNT }, (_, i) => (
        <div key={i} className={`${card} overflow-hidden`}>
          <div className="h-[140px] bg-placeholder" />
          <div className="flex flex-col gap-2 p-[18px]">
            <div className="h-5 w-2/3 rounded bg-placeholder" />
            <div className="h-4 w-full rounded bg-placeholder" />
          </div>
        </div>
      ))}
    </div>
  );
}
