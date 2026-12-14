import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { API_READ_TIMEOUT_MS } from './api-timeout';
import { getSessionToken } from './session';

export type Admin = { id: number; email: string };

// Renvoie l'admin connecté, ou redirige vers la connexion.
// cache() de React : appelée 3 fois pendant UN affichage (layout, page…),
// elle ne contacte l'API qu'une seule fois.
export const getAdmin = cache(async (): Promise<Admin> => {
  const token = await getSessionToken();
  if (!token) redirect('/admin/login'); // pas de cookie : pas connecté

  const apiUrl = process.env.API_URL;
  if (!apiUrl) throw new Error('API_URL manquante dans apps/web/.env.local');

  // Le jeton voyage dans l'en-tête standard. L'API (JwtAuthGuard) le vérifie.
  const res = await fetch(`${apiUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    // Délai dépassé : l'erreur remonte à app/admin/error.tsx (pas de déconnexion)
    signal: AbortSignal.timeout(API_READ_TIMEOUT_MS),
  });

  // 401 : jeton falsifié, expiré ou illisible → retour à la connexion
  if (res.status === 401) redirect('/admin/login');
  // Autre problème (API en panne…) : ce n'est PAS la faute du visiteur, on ne le déconnecte pas
  if (!res.ok) throw new Error(`GET /auth/me a répondu ${res.status}`);

  const data: unknown = await res.json().catch(() => null);
  if (
    typeof data !== 'object' || data === null ||
    typeof (data as Admin).id !== 'number' ||
    typeof (data as Admin).email !== 'string'
  ) {
    throw new Error('Réponse /auth/me invalide');
  }
  return { id: (data as Admin).id, email: (data as Admin).email };
});