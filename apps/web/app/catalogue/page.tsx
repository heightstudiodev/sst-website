// Types : la forme des données renvoyées par l'API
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
  const res = await fetch(`${process.env.API_URL}/categories`, {
    cache: 'no-store',         // toujours des données fraîches (pas de cache pour l'instant)
  });
  if (!res.ok) {               // si l'API répond une erreur (404, 500…)
    throw new Error('Impossible de charger le catalogue');
  }
  return res.json();           // transforme la réponse JSON en objets
}

// La page : un composant ASYNC, possible car il tourne sur le serveur
export default async function CataloguePage() {
  const categories = await getCategories();  // pas de useState, pas de useEffect

  return (
    <main className="mx-auto max-w-4xl p-6">         {/* centré, largeur max, marges */}
      <h1 className="text-3xl font-bold text-green-700">Catalogue</h1>

      {categories.map((category) => (                // une section par catégorie
        <section key={category.id} className="mt-8">  {/* key : obligatoire dans une liste React */}
          <h2 className="text-2xl font-semibold text-blue-800">{category.name}</h2>
          {category.description && (                  // affiche seulement s'il y a une description
            <p className="text-gray-600">{category.description}</p>
          )}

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
        </section>
      ))}
    </main>
  );
}