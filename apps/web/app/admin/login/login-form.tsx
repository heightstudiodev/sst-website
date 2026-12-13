'use client';
// Composant client : useActionState affiche l'erreur et l'état « en cours ».

import { useActionState } from 'react';
import { primaryButton } from '@/components/ui/styles';
import { login, type LoginState } from './actions';

const initialState: LoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initialState);

  const inputClass =
    'mt-1 w-full rounded-sm border border-line bg-white px-3 py-2 focus:border-steel focus:outline-none';

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <label className="block">
        <span className="font-medium">Email</span>
        <input name="email" type="email" required maxLength={254} autoComplete="username"
          defaultValue={state.email} className={inputClass} />
      </label>

      <label className="block">
        <span className="font-medium">Mot de passe</span>
        {/* type="password" masque la saisie ; current-password aide le gestionnaire de mots de passe */}
        <input name="password" type="password" required maxLength={200}
          autoComplete="current-password" className={inputClass} />
      </label>

      {/* role="alert" : un lecteur d'écran annonce l'erreur dès qu'elle apparaît */}
      {state.error && (
        <p role="alert" className="rounded-sm border border-danger px-3 py-2 text-danger">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButton} disabled:opacity-60`}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  );
}