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
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {               // échoue tôt avec un message clair si la variable manque
    throw new Error('API_URL manquante : copie apps/web/.env.example vers apps/web/.env.local');
  }

  const res = await fetch(`${apiUrl}/categories`, {
    cache: 'no-store',         // toujours des données fraîches (pas de cache pour l'instant)
  });
  if (!res.ok) {               // si l'API répond une erreur (404, 500…)
    throw new Error('Impossible de charger le catalogue');
  }

  const data: unknown = await res.json();  // unknown : on ne fait pas confiance aveuglément
  if (!Array.isArray(data)) {              // vérifie qu'on a bien reçu un tableau
    throw new Error("Réponse inattendue de l'API /categories");
  }
  return data as Category[];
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
                <li key={product.id} className="rounded-lg border p-4">
                  <h3 className="font-semibold">{product.name}</h3>
                  {product.description && (
                    <p className="text-sm text-gray-600">{product.description}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
