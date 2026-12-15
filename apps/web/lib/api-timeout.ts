// Délais maximum des appels du serveur Next vers l'API. Sans délai, un fetch
// vers une API bloquée attend indéfiniment : la page ou le formulaire reste
// figé et le serveur Next garde la requête ouverte.
// (lib/categories.ts et app/devis/page.tsx ont déjà leur propre délai de 5 s.)

/** Lectures (GET) : la page attend la réponse, on abandonne vite. */
export const API_READ_TIMEOUT_MS = 5_000;

/** Connexion et écritures (POST, PATCH, PUT, DELETE) : un envoi d'image peut prendre du temps. */
export const API_WRITE_TIMEOUT_MS = 10_000;

/** Message montré au visiteur quand le délai est dépassé. Jamais de détail technique. */
export const API_TIMEOUT_MESSAGE = 'Le serveur met trop de temps à répondre, réessayez.';

/** Délai adapté à la méthode HTTP : lecture pour GET/HEAD, écriture pour le reste. */
export function apiTimeoutFor(method: string | undefined): number {
  const m = (method ?? 'GET').toUpperCase();
  return m === 'GET' || m === 'HEAD' ? API_READ_TIMEOUT_MS : API_WRITE_TIMEOUT_MS;
}

/**
 * Vrai si fetch a échoué parce que AbortSignal.timeout(...) a expiré.
 * fetch rejette alors avec une DOMException nommée « TimeoutError ».
 */
export function isTimeoutError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name: unknown }).name === 'TimeoutError'
  );
}
