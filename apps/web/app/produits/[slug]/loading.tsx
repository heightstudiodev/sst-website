// Affiché automatiquement par Next pendant que page.tsx attend l'API.
// Next enveloppe la page dans un <Suspense> avec ce composant comme fallback,
// ce qu'exige `cacheComponents` pour une page qui lit des données non mises en cache.
export default function CatalogueLoading() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Catalogue</h1>
      <p className="mt-8 text-muted">Chargement du catalogue…</p>
    </main>
  );
}
