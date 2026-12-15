'use client';

import { useEffect } from 'react';

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-steel">Administration</h1>
      <p className="mt-8 text-muted">
        {/* En production, Next masque le détail de l'erreur : on ne sait pas si c'est un
            délai dépassé ou une panne, le message couvre les deux. */}
        Le serveur met trop de temps à répondre ou est momentanément indisponible. Réessayez
        dans quelques instants.
      </p>
      <button onClick={() => retry()}
        className="mt-4 rounded-sm bg-steel px-4 py-2 font-semibold text-white hover:bg-steel-700">
        Réessayer
      </button>
    </main>
  );
}