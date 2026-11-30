// Affiché automatiquement par Next pendant que page.tsx attend l'API.
// Next enveloppe la page dans un <Suspense> avec ce composant comme fallback,
// ce qu'exige `cacheComponents` pour une page qui lit des données non mises en cache.
export default function CatalogueLoading() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold text-green-700">Catalogue</h1>
      <p className="mt-8 text-gray-600">Chargement du catalogue…</p>
    </main>
  );
}
