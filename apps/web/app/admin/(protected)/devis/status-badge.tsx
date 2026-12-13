import { QUOTE_STATUS_LABELS, type QuoteStatus } from '@/lib/quote-requests';

// Le libellé est écrit en toutes lettres : la couleur seule ne porte pas l'information
const STYLES: Record<QuoteStatus, string> = {
  NEW: 'bg-plate text-signal-dark',
  IN_PROGRESS: 'bg-placeholder text-steel',
  DONE: 'bg-success-bg text-success',
};

export function StatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${STYLES[status]}`}>
      {QUOTE_STATUS_LABELS[status]}
    </span>
  );
}
