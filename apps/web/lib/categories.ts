import { connection } from 'next/server';

// Lecture du catalogue (GET /categories), partagée par /catalogue et l'accueil.

// Types : la forme des données renvoyées par l'API.
// ⚠️ À garder synchronisés à la main avec le `select` de
// CategoriesService.findAll (apps/api/src/categories/).
export type Product = {
  id: number;
  name: string;
  slug: string;
  description: string | null;  // null = pas de description
  imageUrl: string | null;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  products: Product[];         // tableau de produits
};

// Va chercher les catégories dans l'API (s'exécute sur le serveur).
// Lève une erreur en cas d'échec : c'est l'appelant qui décide quoi afficher
// (error.tsx pour /catalogue, un message dans la section pour l'accueil).
export async function getCategories(): Promise<Category[]> {
  // Attend une vraie visite : rien de ce qui suit ne s'exécute pendant le build,
  // donc API_URL n'a besoin d'exister qu'au lancement du site.
  await connection();

  const apiUrl = process.env.API_URL;
  if (!apiUrl) {               // échoue tôt avec un message clair si la variable manque
    throw new Error('API_URL manquante : copie apps/web/.env.example vers apps/web/.env.local');
  }

  const res = await fetch(`${apiUrl}/categories`, {
    cache: 'no-store',         // toujours des données fraîches (pas de cache pour l'instant)
    signal: AbortSignal.timeout(5000),  // abandonne après 5 s si l'API ne répond pas
  });
  if (!res.ok) {               // si l'API répond une erreur (404, 500…)
    throw new Error(`Impossible de charger le catalogue (HTTP ${res.status})`);
  }

  const data: unknown = await res.json();  // unknown : on ne fait pas confiance aveuglément
  if (!isCategoryList(data)) {             // vérifie la forme avant de l'utiliser
    throw new Error("Réponse inattendue de l'API /categories");
  }
  return data;
}

// Vérifie que l'API a bien renvoyé un tableau de catégories contenant chacune
// un tableau `products`. Le `data is Category[]` dit à TypeScript que, si la
// fonction renvoie true, `data` peut être utilisé comme un Category[].
function isCategoryList(data: unknown): data is Category[] {
  return (
    Array.isArray(data) &&
    data.every(
      (c) => typeof c === 'object' && c !== null && Array.isArray(c.products),
    )
  );
}
