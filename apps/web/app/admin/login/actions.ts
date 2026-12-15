'use server';
// Tout ce fichier s'exécute sur le serveur Next. Le navigateur n'appelle jamais l'API.

import { redirect } from 'next/navigation';
import { API_TIMEOUT_MESSAGE, API_WRITE_TIMEOUT_MS, isTimeoutError } from '@/lib/api-timeout';
import { getClientIp } from '@/lib/client-ip';
import { createSession } from '@/lib/session';

// Ce que l'action renvoie au formulaire. Jamais le mot de passe : seulement l'email,
// pour ne pas le faire retaper après une erreur.
export type LoginState = { error?: string; email?: string };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

function tooManyAttemptsMessage(retryAfter: string | null): string {
  const seconds = Number(retryAfter);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 'Trop de tentatives. Réessayez dans quelques minutes.';
  }
  const minutes = Math.ceil(seconds / 60);
  return `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`;
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = text(formData, 'email').trim();
  const password = text(formData, 'password'); // pas de trim : un espace peut faire partie du mot de passe

  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    console.error('API_URL manquante dans apps/web/.env.local');
    return { error: 'Service momentanément indisponible. Réessayez plus tard.', email };
  }

  // Mêmes en-têtes que pour les devis : l'API limite les essais par VISITEUR
  const requestHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  const internalToken = process.env.INTERNAL_API_TOKEN;
  const clientIp = await getClientIp();
  if (internalToken && clientIp) {
    requestHeaders['X-Internal-Token'] = internalToken;
    requestHeaders['X-Client-IP'] = clientIp;
  }

  let res: Response;
  try {
    res = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_WRITE_TIMEOUT_MS), // abandonne si l'API ne répond pas
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      console.error('POST /auth/login : délai dépassé');
      return { error: API_TIMEOUT_MESSAGE, email }; // aucun détail technique pour le visiteur
    }
    console.error('Connexion impossible (API injoignable) :', error);
    return { error: 'Service momentanément indisponible. Réessayez plus tard.', email };
  }

  if (res.status === 429) {
    return { error: tooManyAttemptsMessage(res.headers.get('retry-after')), email };
  }

  // 400 (format invalide) et 401 (mauvais identifiants) : MÊME message, comme côté API
  if (res.status === 400 || res.status === 401) {
    return { error: 'Email ou mot de passe incorrect.', email };
  }

  if (!res.ok) {
    console.error(`L'API a répondu ${res.status} sur POST /auth/login`);
    return { error: 'Une erreur est survenue. Réessayez plus tard.', email };
  }

  // On ne fait pas confiance à la forme de la réponse : on vérifie le type
  const data: unknown = await res.json().catch(() => null);
  const accessToken =
    typeof data === 'object' && data !== null && 'accessToken' in data
      ? (data as { accessToken: unknown }).accessToken
      : undefined;
  if (typeof accessToken !== 'string' || accessToken === '') {
    console.error('Réponse /auth/login sans accessToken');
    return { error: 'Une erreur est survenue. Réessayez plus tard.', email };
  }

  await createSession(accessToken); // pose le cookie httpOnly (étape 1)
  redirect('/admin');               // en dehors du try/catch, voir plus bas
}