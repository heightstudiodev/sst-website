import type { Metadata } from 'next';
import { card, container } from '@/components/ui/styles';
import { LoginForm } from './login-form';

// Page d'administration : on demande aux moteurs de recherche de ne pas l'indexer
export const metadata: Metadata = {
  title: 'Connexion — SST admin',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className={`${container} py-16`}>
      <div className={`${card} mx-auto max-w-md p-8`}>
        <h1 className="font-heading text-2xl font-bold">Espace administrateur</h1>
        <p className="mt-2 text-muted">Connectez-vous pour gérer les demandes de devis et le catalogue.</p>
        <LoginForm />
      </div>
    </main>
  );
}