'use client'; // un error boundary doit être un composant client

import { useEffect } from 'react';
import Link from 'next/link';

// Affiché par Next si la fiche produit ne peut pas être chargée (API arrêtée,
// délai de 5 s dépassé…). En production, Next masque le détail de l'erreur :
// le message couvre donc les deux cas, sans détail technique.
export default function ProductError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Produit</h1>
      <p className="mt-8 text-muted">
        Le serveur met trop de temps à répondre ou est momentanément indisponible. Réessayez
        dans quelques instants.
      </p>
      <button
        onClick={() => retry()}
        className="mt-4 rounded-sm bg-steel px-4 py-2 font-semibold text-white hover:bg-steel-700"
      >
        Réessayer
      </button>
      <p className="mt-6">
        <Link href="/catalogue" className="text-sm text-signal-dark hover:underline">
          ← Retour au catalogue
        </Link>
      </p>
    </main>
  );
}
