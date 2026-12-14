// Affiché automatiquement par Next pendant que page.tsx attend l'API.
// Next enveloppe la page dans un <Suspense> avec ce composant comme fallback,
// ce qu'exige `cacheComponents` pour une page qui lit des données non mises en cache.
// Même gabarit que la fiche (image 4/3 en tête) : rien ne bouge quand elle arrive.
export default function ProductLoading() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <p className="sr-only" role="status">Chargement du produit…</p>
      <div className="animate-pulse" aria-hidden="true">
        <div className="aspect-[4/3] w-full rounded-sm bg-placeholder" />
        <div className="mt-6 h-4 w-24 rounded bg-placeholder" />
        <div className="mt-2 h-8 w-2/3 rounded bg-placeholder" />
        <div className="mt-4 h-4 w-full rounded bg-placeholder" />
      </div>
    </main>
  );
}
