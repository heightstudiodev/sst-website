import { Suspense } from 'react';
import { card } from '@/components/ui/styles';
import { getAdmin } from '@/lib/auth';

export default function AdminHomePage() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  // On revérifie ICI aussi : voir l'explication plus bas
  await getAdmin();

  return (
    <section className="mt-8">
      <h1 className="font-heading text-3xl font-bold">Tableau de bord</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className={`${card} p-6`}>
          <h2 className="font-semibold">Demandes de devis</h2>
          <p className="mt-1 text-muted">Bientôt : liste et suivi des demandes (SST-27).</p>
        </div>
        <div className={`${card} p-6`}>
          <h2 className="font-semibold">Catalogue</h2>
          <p className="mt-1 text-muted">Bientôt : gestion des produits (SST-28).</p>
        </div>
      </div>
    </section>
  );
}