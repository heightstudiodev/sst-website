import type { Metadata } from 'next';
import { QuoteForm } from './quote-form';

export const metadata: Metadata = {
  title: 'Demande de devis — SST',
};

// Page serveur : elle ne fait qu'afficher le formulaire (composant client).
export default function DevisPage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-3xl font-bold text-green-700">Demande de devis</h1>
      <p className="mt-2 text-gray-600">
        Décrivez votre besoin (produits, quantités, dimensions…) : nous vous
        répondons rapidement.
      </p>
      <QuoteForm />
    </main>
  );
}
