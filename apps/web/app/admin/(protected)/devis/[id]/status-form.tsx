'use client';
// Composant client : useActionState affiche le résultat et l'état « en cours ».

import { useActionState } from 'react';
import { primaryButtonSm } from '@/components/ui/styles';
import { QUOTE_STATUSES, QUOTE_STATUS_LABELS, type QuoteStatus } from '@/lib/quote-requests';
import { updateQuoteStatus, type StatusState } from '../actions';

const initialState: StatusState = {};

export function StatusForm({ id, status }: { id: number; status: QuoteStatus }) {
  const [state, action, pending] = useActionState(updateQuoteStatus, initialState);

  return (
    // key : si le statut change côté serveur, le formulaire repart avec la nouvelle valeur
    <form key={status} action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="block">
        <span className="font-medium">Statut</span>
        <select
          name="status"
          defaultValue={status}
          className="mt-1 block rounded-sm border border-line bg-white px-3 py-2 focus:border-steel focus:outline-none"
        >
          {QUOTE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {QUOTE_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" disabled={pending} className={`${primaryButtonSm} disabled:opacity-60`}>
        {pending ? 'Enregistrement…' : 'Enregistrer'}
      </button>

      {state.error && (
        <p role="alert" className="w-full text-danger">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="w-full text-success">
          Statut mis à jour.
        </p>
      )}
    </form>
  );
}
