import Link from 'next/link';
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
        <Link href="/admin/devis" className={`${card} p-6 hover:border-steel`}>
          <h2 className="font-semibold">Demandes de devis</h2>
          <p className="mt-1 text-muted">Voir les demandes, ouvrir le détail et changer leur statut.</p>
        </Link>
        <Link href="/admin/catalogue" className={`${card} p-6 hover:border-steel`}>
          <h2 className="font-semibold">Catalogue</h2>
          <p className="mt-1 text-muted">Ajouter, modifier, cacher des produits et gérer leurs photos.</p>
        </Link>
      </div>
    </section>
  );
}