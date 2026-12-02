import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { ThrottlerGetTrackerFunction } from '@nestjs/throttler';

// 5 demandes de devis par visiteur toutes les 10 minutes
export const QUOTE_THROTTLE = { ttl: 10 * 60_000, limit: 5 } as const;

// En-têtes envoyés par le serveur Next (Server Action) : le jeton prouve que
// c'est bien lui, et X-Client-IP donne l'IP du visiteur.
export const INTERNAL_TOKEN_HEADER = 'x-internal-token';
export const CLIENT_IP_HEADER = 'x-client-ip';

// Compare deux chaînes en temps constant. On compare leurs empreintes SHA-256 :
// timingSafeEqual exige deux buffers de même longueur, et une comparaison « === »
// s'arrête au premier caractère différent, ce qui permettrait de deviner le
// jeton caractère par caractère en mesurant le temps de réponse.
function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// Décide « qui » compte pour le rate limiting.
// Les demandes de devis arrivent du serveur Next, pas du navigateur : sans ce
// réglage, tous les visiteurs partageraient le compteur de l'IP du serveur Next.
export function makeQuoteTracker(internalToken: string): ThrottlerGetTrackerFunction {
  return (req) => {
    const headers = req.headers as Record<string, string | string[] | undefined>;
    const token = headers[INTERNAL_TOKEN_HEADER];
    const clientIp = headers[CLIENT_IP_HEADER];

    // On ne croit X-Client-IP que si le jeton est le bon ET que c'est une vraie IP.
    // Sinon (appel direct à l'API, en-tête inventé…), on compte l'IP de la connexion.
    if (
      typeof token === 'string' &&
      safeEqual(token, internalToken) &&
      typeof clientIp === 'string' &&
      isIP(clientIp) !== 0
    ) {
      return `client:${clientIp}`;
    }
    return `ip:${String(req.ip)}`;
  };
}
