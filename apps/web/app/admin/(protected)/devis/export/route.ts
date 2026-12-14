import type { NextRequest } from 'next/server';
import { adminFetch } from '@/lib/admin-api';
import { isQuoteStatus } from '@/lib/quote-requests';

// GET /admin/devis/export?status=NEW : télécharge les demandes en CSV.
// Le fichier contient des données personnelles. L'accès est vérifié deux fois :
// proxy.ts (cookie présent) puis l'API (JwtAuthGuard), via adminFetch, qui renvoie
// vers la connexion si le jeton manque ou est refusé.
// Lire request.nextUrl rend la route dynamique : jamais pré-rendue ni mise en cache.
export async function GET(request: NextRequest) {
  // L'URL est modifiable : seul un statut connu est transmis à l'API
  const status = request.nextUrl.searchParams.get('status');
  const query = isQuoteStatus(status) ? `?status=${status}` : '';

  const res = await adminFetch(`/admin/quote-requests/export${query}`);
  if (!res.ok) {
    console.error(`GET /admin/quote-requests/export a répondu ${res.status}`);
    return new Response("L'export a échoué. Réessayez.", {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  // Le corps est relayé tel quel (flux), avec les en-têtes utiles de l'API
  return new Response(res.body, {
    headers: {
      'Content-Type': res.headers.get('Content-Type') ?? 'text/csv; charset=utf-8',
      'Content-Disposition':
        res.headers.get('Content-Disposition') ?? 'attachment; filename="demandes-devis.csv"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
