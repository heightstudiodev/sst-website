import 'server-only';
import { redirect } from 'next/navigation';
import { apiTimeoutFor, isTimeoutError } from './api-timeout';
import { getSessionToken } from './session';

// Code renvoyé par adminFetch quand l'API met trop de temps à répondre
// (504 Gateway Timeout : « le serveur suivant n'a pas répondu à temps »).
export const API_TIMEOUT_STATUS = 504;

// Appelle l'API en tant qu'admin connecté : ajoute le jeton du cookie dans l'en-tête.
// - pas de cookie, ou jeton refusé (401) → retour à la page de connexion
// - délai dépassé (5 s en lecture, 10 s en écriture) → réponse 504 fabriquée ici,
//   que l'appelant traite comme les autres codes d'erreur (message dans le formulaire)
// - API injoignable → l'erreur remonte, error.tsx s'en occupe
// - tout autre code (400, 404, 500…) est rendu tel quel : c'est à l'appelant d'en décider
export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getSessionToken();
  if (!token) redirect('/admin/login');

  const apiUrl = process.env.API_URL;
  if (!apiUrl) throw new Error('API_URL manquante dans apps/web/.env.local');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${apiUrl}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(apiTimeoutFor(init.method)),
    });
  } catch (error) {
    if (!isTimeoutError(error)) throw error;
    console.error(`${init.method ?? 'GET'} ${path} : délai dépassé`);
    return new Response(null, { status: API_TIMEOUT_STATUS, statusText: 'Gateway Timeout' });
  }
  // redirect() lève une erreur spéciale : il reste en dehors du try/catch
  if (res.status === 401) redirect('/admin/login');
  return res;
}
