'use client';
// Un error boundary est forcément un composant client : c'est React, dans le
// navigateur, qui remplace la partie en erreur par ce fallback.

import Link from 'next/link';
import { catchError, type ErrorInfo } from 'next/error';

// catchError (Next 16) : le même rôle que error.tsx, mais pour une seule
// partie de la page. Si l'API est arrêtée, seule la section Catalogue affiche
// ce message ; le reste de l'accueil s'affiche normalement.
function CatalogueError(_props: object, { retry }: ErrorInfo) {
  return (
    <div role="alert" className="rounded-sm border border-line bg-white p-6">
      <p className="text-muted">
        Le catalogue est momentanément indisponible. Merci de réessayer dans quelques instants.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {/* retry() relance le rendu de la section, sans recharger toute la page */}
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-sm bg-steel px-4 py-2 font-semibold text-white hover:bg-steel-700"
        >
          Réessayer
        </button>
        <Link href="/catalogue" className="font-semibold text-signal-dark underline">
          Ouvrir le catalogue
        </Link>
      </div>
    </div>
  );
}

export default catchError(CatalogueError);
