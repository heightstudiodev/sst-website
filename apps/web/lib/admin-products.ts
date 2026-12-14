// Types et outils des produits côté admin, partagés par les pages et le formulaire.
// Pas de 'server-only' ici : le formulaire (composant client) s'en sert aussi.

// ⚠️ À garder synchronisé à la main avec PRODUCT_SELECT
// (apps/api/src/products/admin-products.service.ts).
export type AdminProduct = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null; // chemin de l'API : /uploads/<uuid>.webp
  isVisible: boolean;
  categoryId: number;
  category: { id: number; name: string };
  createdAt: string;
  updatedAt: string;
};

export type AdminProductList = {
  items: AdminProduct[];
  total: number;
  page: number;
  limit: number;
};

// Mêmes règles que l'API (CreateProductDto) : on prévient l'admin avant l'envoi.
// L'API revérifie tout de son côté.
export const NAME_MIN = 2;
export const NAME_MAX = 120;
export const SLUG_MIN = 2;
export const SLUG_MAX = 100;
export const DESCRIPTION_MAX = 2000;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo, comme l'API
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Copie de slugify de l'API (les deux apps ne partagent pas de code) :
// sert seulement à l'APERÇU du slug. C'est l'API qui génère le vrai.
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/, '');
}
