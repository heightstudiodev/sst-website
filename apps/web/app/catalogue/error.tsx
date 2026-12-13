'use client'; // un error boundary doit être un composant client

import { useEffect } from 'react';

// Affiché automatiquement par Next si page.tsx lève une erreur
// (API arrêtée, réponse invalide, API_URL manquante…).
export default function CatalogueError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;           // relance le chargement de la page
}) {
  useEffect(() => {
    console.error(error);      // garde une trace dans la console du navigateur
  }, [error]);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Catalogue</h1>
      <p className="mt-8 text-muted">
        Le catalogue est momentanément indisponible. Merci de réessayer dans quelques instants.
      </p>
      <button
        onClick={() => retry()}
        className="mt-4 rounded-sm bg-steel px-4 py-2 font-semibold text-white hover:bg-steel-700"
      >
        Réessayer
      </button>
    </main>
  );
}
