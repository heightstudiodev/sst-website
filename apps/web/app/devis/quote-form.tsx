'use client';
// Composant client : il a besoin de useActionState (un hook) pour afficher
// le résultat de l'envoi et l'état « en cours ».

import Link from 'next/link';
import { useActionState } from 'react';
import { createQuoteRequest, type QuoteFormState } from './actions';
import { HONEYPOT_FIELD } from '@/lib/honeypot';

const initialState: QuoteFormState = { status: 'idle', messages: [] };

// productId : facultatif, pour une demande liée à un produit précis.
export function QuoteForm({ productId }: { productId?: number }) {
  // state   = dernier état renvoyé par l'action
  // action  = à passer au <form> ; appelle createQuoteRequest sur le serveur
  // pending = true pendant l'envoi
  const [state, action, pending] = useActionState(createQuoteRequest, initialState);
  const v = state.values ?? {}; // valeurs à réafficher après une erreur

  const inputClass =
    'mt-1 w-full rounded-sm border border-line bg-white px-3 py-2 focus:border-steel focus:outline-none';

  return (
    <form action={action} className="relative mt-6 flex flex-col gap-4">
      {productId !== undefined && (
        <input type="hidden" name="productId" value={productId} />
      )}

      {/* Honeypot anti-spam : invisible pour un humain, seuls les robots le
          remplissent. Décalé hors de l'écran plutôt que display:none, que
          certains robots savent repérer. aria-hidden : ignoré par les lecteurs
          d'écran ; tabIndex -1 : sauté par la touche Tab ; autoComplete off :
          jamais rempli par le navigateur. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Laisser ce champ vide
          {/* Nom et libellé neutres + attributs qui demandent à Chrome et aux gestionnaires
              de mots de passe (LastPass, 1Password, Bitwarden, Dashlane) de l'ignorer */}
          <input
            name={HONEYPOT_FIELD}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
            data-lpignore="true"
            data-1p-ignore
            data-bwignore
            data-form-type="other"
          />
        </label>
      </div>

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

      <label className="flex items-start gap-2 text-sm text-muted">
        <input name="gdprConsent" type="checkbox" required
          defaultChecked={v.gdprConsent === 'on'} className="mt-1" />
        <span>
          J&apos;accepte que SST utilise ces informations pour traiter ma demande
          de devis et me recontacter (voir la{' '}
          {/* Nouvel onglet : le visiteur ne perd pas ce qu'il a déjà saisi */}
          <Link href="/confidentialite" target="_blank" rel="noopener noreferrer"
            className="text-steel underline hover:no-underline">
            Politique de confidentialité
          </Link>
          ). *
        </span>
      </label>

      {/* aria-live : les lecteurs d'écran annoncent le message quand il change */}
      <div aria-live="polite">
        {state.messages.length > 0 && (
          <ul
            className={`rounded p-3 text-sm ${
              state.status === 'success'
                ? 'bg-success-bg text-success'
                : 'bg-danger-bg text-danger'
            }`}
          >
            {state.messages.map((m, i) => (
              <li key={`${i}-${m}`}>{m}</li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="submit"
        disabled={pending} // empêche le double envoi
        className="self-start rounded-sm bg-signal px-7 py-[15px] font-semibold text-steel-900 hover:bg-signal-light disabled:opacity-60"
      >
        {pending ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>

      <p className="text-xs text-muted">* Champs obligatoires</p>
    </form>
  );
}
