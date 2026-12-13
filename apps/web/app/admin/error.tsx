'use client';

import { useEffect } from 'react';

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="font-heading text-3xl font-bold text-navy">Administration</h1>
      <p className="mt-8 text-muted">
        L&apos;espace admin est momentanément indisponible. Réessayez dans quelques instants.
      </p>
      <button onClick={() => retry()}
        className="mt-4 rounded-lg bg-navy px-4 py-2 font-semibold text-white hover:bg-navy-700">
        Réessayer
      </button>
    </main>
  );
}