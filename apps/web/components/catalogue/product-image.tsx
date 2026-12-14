import Image, { type StaticImageData } from 'next/image';

// Seuls les chemins produits par l'API sont acceptés (voir next.config.ts) :
// une autre valeur ferait planter next/image, on affiche alors le bloc par défaut.
const UPLOAD_PATH = /^\/uploads\/[A-Za-z0-9-]+\.webp$/;

// Photo d'un produit, dans un cadre 4/3 fixe : la page ne « saute » pas pendant
// le chargement. Ordre : photo envoyée par l'admin, sinon photo de sa catégorie
// (fallback), sinon bloc gris de même taille avec un pictogramme.
export function ProductImage({
  name,
  imageUrl,
  fallback,
  sizes,
  preload = false,
}: {
  name: string;
  imageUrl?: string | null;
  // Photo de la catégorie, utilisée quand le produit n'a pas la sienne
  fallback?: StaticImageData;
  sizes: string;
  // Next 16 : « preload » remplace « priority » (déprécié). À réserver à la plus
  // grande image visible au chargement (LCP), une seule par page.
  preload?: boolean;
}) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-placeholder">
      {(imageUrl && UPLOAD_PATH.test(imageUrl)) || fallback ? (
        <Image
          src={imageUrl && UPLOAD_PATH.test(imageUrl) ? imageUrl : fallback!}
          alt={name}
          fill
          sizes={sizes}
          preload={preload}
          // Sans preload : chargement différé (seulement quand l'image approche de l'écran)
          loading={preload ? undefined : 'lazy'}
          className="object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-steel-400">
          {/* Décoratif : le nom du produit est écrit à côté */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-12 w-12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="1" />
            <circle cx="9" cy="10" r="2" />
            <path d="m21 16-5-5-9 9" />
          </svg>
        </div>
      )}
    </div>
  );
}
