import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './session-cookie';

const SESSION_MAX_AGE = 8 * 60 * 60; // 8 h : même durée que le JWT (expiresIn: '8h')

// Range le jeton reçu de l'API dans un cookie du navigateur
export async function createSession(accessToken: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, accessToken, {
    httpOnly: true,                                  // illisible par le JavaScript
    secure: process.env.NODE_ENV === 'production',   // HTTPS uniquement en production
    sameSite: 'lax',                                 // pas envoyé depuis un autre site (anti-CSRF)
    path: '/',
    maxAge: SESSION_MAX_AGE,                         // le cookie disparaît avec le jeton
  });
}

// Le jeton, ou undefined si le visiteur n'est pas connecté
export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

// Déconnexion : le navigateur efface le cookie
export async function deleteSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}