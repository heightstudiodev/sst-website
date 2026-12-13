// Affiché par Next pendant que page.tsx attend l'API (exigé par `cacheComponents`).
export default function CategoryLoading() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Catalogue</h1>
      <p className="mt-8 text-muted">Chargement de la catégorie…</p>
    </main>
  );
}
