// Types et libellés des demandes de devis, partagés par les pages admin.
// Pas de 'server-only' ici : le formulaire de statut (composant client) s'en sert aussi.

export const QUOTE_STATUSES = ['NEW', 'IN_PROGRESS', 'DONE'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  NEW: 'Nouveau',
  IN_PROGRESS: 'En cours',
  DONE: 'Traité',
};

// Garde de type : tout ce qui vient d'une URL ou d'un formulaire est du texte non fiable
export function isQuoteStatus(value: unknown): value is QuoteStatus {
  return typeof value === 'string' && (QUOTE_STATUSES as readonly string[]).includes(value);
}

export type QuoteListItem = {
  id: number;
  name: string;
  company: string | null;
  email: string;
  phone: string;
  status: QuoteStatus;
  createdAt: string; // date ISO envoyée par l'API
  product: { id: number; name: string } | null;
};

export type QuoteList = { items: QuoteListItem[]; total: number; page: number; limit: number };

export type QuoteDetail = QuoteListItem & {
  message: string;
  gdprConsent: boolean;
  updatedAt: string;
  product: { id: number; name: string; slug: string } | null;
};

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
