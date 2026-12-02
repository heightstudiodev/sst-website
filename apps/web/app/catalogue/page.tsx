import Link from 'next/link';
import { getCategories } from '@/lib/categories';

// La page : un composant ASYNC, possible car il tourne sur le serveur.
// Pendant le chargement, Next affiche loading.tsx ; en cas d'erreur, error.tsx.
export default async function CataloguePage() {
  const categories = await getCategories();  // pas de useState, pas de useEffect

  return (
    <main className="mx-auto max-w-4xl p-6">         {/* centré, largeur max, marges */}
      <h1 className="font-heading text-3xl font-bold text-navy">Catalogue</h1>

      {categories.length === 0 && (                    // aucun catalogue pour l'instant
        <p className="mt-8 text-muted">Le catalogue sera bientôt disponible.</p>
      )}

      {categories.map((category) => (                // une section par catégorie
        <section key={category.id} className="mt-8">  {/* key : obligatoire dans une liste React */}
          <h2 className="font-heading text-2xl font-semibold text-navy">{category.name}</h2>
          {category.description && (                  // affiche seulement s'il y a une description
            <p className="text-muted">{category.description}</p>
          )}

          {category.products.length === 0 ? (         // catégorie sans produit visible
            <p className="mt-4 text-sm text-muted">Aucun produit pour le moment.</p>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2"> {/* 1 colonne sur mobile, 2 dès ~640px */}
              {category.products.map((product) => (
              <li key={product.id} className="rounded-lg border border-line bg-white p-4 hover:border-gold">
                <Link href={`/produits/${product.slug}`} className="block">
                  <h3 className="font-semibold">{product.name}</h3>
                  {product.description && (
                    <p className="text-sm text-muted">{product.description}</p>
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
