'use server';
// Tout ce fichier s'exécute sur le serveur Next : le navigateur n'appelle jamais
// l'API directement, et API_URL n'est jamais exposée au visiteur.

import { headers } from 'next/headers';

// Ce que l'action renvoie au formulaire (lu par useActionState côté client).
export type QuoteFormState = {
  status: 'idle' | 'success' | 'error';
  messages: string[]; // messages à afficher (erreurs de l'API ou confirmation)
  // Valeurs saisies, renvoyées en cas d'erreur : React vide le formulaire après
  // chaque envoi, on s'en sert comme defaultValue pour ne rien faire retaper.
  values?: Record<string, string>;
};

// Lit un champ texte du formulaire ; absent ou vide → undefined.
function field(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

// Le champ caché productId peut être modifié par le visiteur. On n'envoie
// qu'un vrai entier positif : Number('abc') donne NaN, que JSON.stringify
// transformerait en null.
function toProductId(raw: string): number | undefined {
  const id = Number(raw);
  return raw !== '' && Number.isInteger(id) && id > 0 ? id : undefined;
}

// IP du visiteur, telle que la voit le serveur Next. Comme c'est Next (et pas le
// navigateur) qui appelle l'API, on la transmet pour que l'API limite les
// demandes par visiteur. x-forwarded-for peut contenir une chaîne
// « client, proxy1, proxy2 » : le visiteur est le premier.
async function getClientIp(): Promise<string | undefined> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || h.get('x-real-ip')?.trim() || undefined;
}

// Message du 429 : Retry-After donne le nombre de secondes à attendre.
function tooManyRequestsMessage(retryAfter: string | null): string {
  const seconds = Number(retryAfter);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 'Vous avez envoyé plusieurs demandes en peu de temps. Réessayez dans quelques minutes.';
  }
  const minutes = Math.ceil(seconds / 60);
  return `Vous avez envoyé plusieurs demandes en peu de temps. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`;
}

// Signature imposée par useActionState : (état précédent, données du formulaire).
export async function createQuoteRequest(
  _prevState: QuoteFormState,
  formData: FormData,
): Promise<QuoteFormState> {
  const values = {
    name: field(formData, 'name') ?? '',
    company: field(formData, 'company') ?? '',
    phone: field(formData, 'phone') ?? '',
    email: field(formData, 'email') ?? '',
    message: field(formData, 'message') ?? '',
    productId: field(formData, 'productId') ?? '',
    gdprConsent: formData.get('gdprConsent') === 'on' ? 'on' : '',
  };

  // On transforme le FormData (tout est texte) en JSON typé pour l'API.
  // La vraie validation reste dans l'API (DTO) : c'est elle la source de vérité.
  const body = {
    name: values.name,
    company: values.company || undefined, // facultatif : absent plutôt que ""
    phone: values.phone,
    email: values.email,
    message: values.message,
    // Une case cochée envoie "on" ; décochée, elle n'est pas envoyée du tout.
    gdprConsent: values.gdprConsent === 'on',
    productId: toProductId(values.productId),
    // Honeypot : vide pour un humain. Transmis tel quel, c'est l'API qui décide.
    // Pas dans `values` : on ne le réaffiche jamais.
    website: field(formData, 'website'),
  };

  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    console.error('API_URL manquante dans apps/web/.env.local');
    return {
      status: 'error',
      messages: ['Le service est momentanément indisponible. Réessayez plus tard.'],
      values,
    };
  }

  // En-têtes pour le rate limiting : le jeton prouve à l'API que l'IP transmise
  // vient bien de ce serveur. Sans eux, tous les visiteurs partageraient une limite.
  const requestHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  const internalToken = process.env.INTERNAL_API_TOKEN;
  const clientIp = await getClientIp();
  if (internalToken && clientIp) {
    requestHeaders['X-Internal-Token'] = internalToken;
    requestHeaders['X-Client-IP'] = clientIp;
  } else if (!internalToken) {
    console.error('INTERNAL_API_TOKEN manquant dans apps/web/.env.local : limite de devis partagée par tous les visiteurs');
  }

  let res: Response;
  try {
    res = await fetch(`${apiUrl}/quote-requests`, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (error) {
    // L'API ne répond pas (arrêtée, réseau…)
    console.error('Envoi du devis impossible :', error);
    return {
      status: 'error',
      messages: ["Impossible d'envoyer votre demande pour le moment. Réessayez plus tard."],
      values,
    };
  }

  if (res.status === 400) {
    // Erreurs de validation de l'API : message est un tableau (ValidationPipe)
    // ou une chaîne (BadRequestException du service, ex. produit introuvable).
    const data = await res.json().catch(() => null);
    const raw: unknown = data?.message;
    const messages = Array.isArray(raw)
      ? raw.map(String)
      : [typeof raw === 'string' ? raw : 'Certains champs sont invalides.'];
    return { status: 'error', messages, values };
  }

  if (res.status === 429) {
    // Rate limiting : 5 demandes par visiteur toutes les 10 minutes
    return {
      status: 'error',
      messages: [tooManyRequestsMessage(res.headers.get('retry-after'))],
      values,
    };
  }

  if (!res.ok) {
    console.error(`L'API a répondu ${res.status} sur POST /quote-requests`);
    return {
      status: 'error',
      messages: ['Une erreur est survenue. Réessayez plus tard.'],
      values,
    };
  }

  // Succès : on ne renvoie pas les valeurs, le formulaire repart vide.
  return {
    status: 'success',
    messages: ['Merci ! Votre demande de devis a bien été envoyée. Nous vous recontactons rapidement.'],
  };
}
