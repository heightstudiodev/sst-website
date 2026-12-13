import type { StaticImageData } from 'next/image';
import ferraille from '@/public/images/categorie-ferraille.jpg';
import toles from '@/public/images/categorie-toles.jpg';
import bobines from '@/public/images/categorie-bobines.jpg';

// Photo de chaque catégorie, trouvée par son slug (celui de la base).
// Import statique : Next connaît la taille réelle et génère les bonnes tailles.
// Une catégorie sans photo ici garde l'emplacement [PHOTO] gris.
const CATEGORY_IMAGES: Record<string, StaticImageData> = {
  ferraille,
  toles,
  bobines,
};

export function getCategoryImage(slug: string): StaticImageData | undefined {
  return CATEGORY_IMAGES[slug];
}
