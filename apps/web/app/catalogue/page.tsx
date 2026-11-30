import { connection } from 'next/server';
import Link from 'next/link';

// Types : la forme des données renvoyées par l'API.
// ⚠️ À garder synchronisés à la main avec le `select` de
// CategoriesService.findAll (apps/api/src/categories/).
type Product = {
  id: number;
  name: string;
  slug: string;
  description: string | null;  // null = pas de description
  imageUrl: string | null;
};

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  products: Product[];         // tableau de produits
};

// Va chercher les catégories dans l'API (s'exécute sur le serveur)
async function getCategories(): Promise<Category[]> {
  // Attend une vraie visite : rien de ce qui suit ne s'exécute pendant le build,
  // donc API_URL n'a besoin d'exister qu'au lancement du site (loading.tsx s'affiche en attendant).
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

// La page : un composant ASYNC, possible car il tourne sur le serveur.
// Pendant le chargement, Next affiche loading.tsx ; en cas d'erreur, error.tsx.
export default async function CataloguePage() {
  const categories = await getCategories();  // pas de useState, pas de useEffect

  return (
    <main className="mx-auto max-w-4xl p-6">         {/* centré, largeur max, marges */}
      <h1 className="text-3xl font-bold text-green-700">Catalogue</h1>

      {categories.length === 0 && (                    // aucun catalogue pour l'instant
        <p className="mt-8 text-gray-600">Le catalogue sera bientôt disponible.</p>
      )}

      {categories.map((category) => (                // une section par catégorie
        <section key={category.id} className="mt-8">  {/* key : obligatoire dans une liste React */}
          <h2 className="text-2xl font-semibold text-blue-800">{category.name}</h2>
          {category.description && (                  // affiche seulement s'il y a une description
            <p className="text-gray-600">{category.description}</p>
          )}

          {category.products.length === 0 ? (         // catégorie sans produit visible
            <p className="mt-4 text-sm text-gray-500">Aucun produit pour le moment.</p>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2"> {/* 1 colonne sur mobile, 2 dès ~640px */}
              {category.products.map((product) => (
              <li key={product.id} className="rounded-lg border p-4 hover:border-green-700">
                <Link href={`/produits/${product.slug}`} className="block">
                  <h3 className="font-semibold">{product.name}</h3>
                  {product.description && (
                    <p className="text-sm text-gray-600">{product.description}</p>
                  )}
                </Link>
              </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
