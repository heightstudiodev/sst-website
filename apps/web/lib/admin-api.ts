import 'server-only';
import { redirect } from 'next/navigation';
import { getSessionToken } from './session';

// Appelle l'API en tant qu'admin connecté : ajoute le jeton du cookie dans l'en-tête.
// - pas de cookie, ou jeton refusé (401) → retour à la page de connexion
// - API injoignable → l'erreur remonte, error.tsx s'en occupe
// - tout autre code (400, 404, 500…) est rendu tel quel : c'est à l'appelant d'en décider
export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getSessionToken();
  if (!token) redirect('/admin/login');

  const apiUrl = process.env.API_URL;
  if (!apiUrl) throw new Error('API_URL manquante dans apps/web/.env.local');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${apiUrl}${path}`, { ...init, headers, cache: 'no-store' });
  if (res.status === 401) redirect('/admin/login');
  return res;
}
