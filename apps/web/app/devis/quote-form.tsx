'use client';
// Composant client : il a besoin de useActionState (un hook) pour afficher
// le résultat de l'envoi et l'état « en cours ».

import { useActionState } from 'react';
import { createQuoteRequest, type QuoteFormState } from './actions';

const initialState: QuoteFormState = { status: 'idle', messages: [] };

// productId : facultatif, pour une demande liée à un produit précis.
export function QuoteForm({ productId }: { productId?: number }) {
  // state   = dernier état renvoyé par l'action
  // action  = à passer au <form> ; appelle createQuoteRequest sur le serveur
  // pending = true pendant l'envoi
  const [state, action, pending] = useActionState(createQuoteRequest, initialState);
  const v = state.values ?? {}; // valeurs à réafficher après une erreur

  const inputClass =
    'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-blue-800 focus:outline-none';

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      {productId !== undefined && (
        <input type="hidden" name="productId" value={productId} />
      )}

      <label className="block">
        <span className="font-medium">Nom *</span>
        <input name="name" required maxLength={100} autoComplete="name"
          defaultValue={v.name} className={inputClass} />
      </label>

      <label className="block">
        <span className="font-medium">Société</span>
        <input name="company" maxLength={100} autoComplete="organization"
          defaultValue={v.company} className={inputClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-medium">Téléphone *</span>
          <input name="phone" type="tel" required autoComplete="tel"
            defaultValue={v.phone} className={inputClass} />
        </label>

        <label className="block">
          <span className="font-medium">Email *</span>
          <input name="email" type="email" required maxLength={254} autoComplete="email"
            defaultValue={v.email} className={inputClass} />
        </label>
      </div>

      <label className="block">
        <span className="font-medium">Votre demande *</span>
        <textarea name="message" required maxLength={2000} rows={6}
          defaultValue={v.message} className={inputClass} />
      </label>

      <label className="flex items-start gap-2 text-sm text-gray-700">
        <input name="gdprConsent" type="checkbox" required
          defaultChecked={v.gdprConsent === 'on'} className="mt-1" />
        <span>
          J&apos;accepte que SST utilise ces informations pour traiter ma demande
          de devis et me recontacter. *
        </span>
      </label>

      {/* aria-live : les lecteurs d'écran annoncent le message quand il change */}
      <div aria-live="polite">
        {state.messages.length > 0 && (
          <ul
            className={`rounded p-3 text-sm ${
              state.status === 'success'
                ? 'bg-green-50 text-green-800'
                : 'bg-red-50 text-red-800'
            }`}
          >
            {state.messages.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="submit"
        disabled={pending} // empêche le double envoi
        className="self-start rounded bg-green-700 px-5 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
      >
        {pending ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>

      <p className="text-xs text-gray-500">* Champs obligatoires</p>
    </form>
  );
}
