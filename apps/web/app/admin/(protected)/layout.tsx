import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { container } from '@/components/ui/styles';
import { getAdmin } from '@/lib/auth';
import { logout } from './actions';

export const metadata: Metadata = {
  title: 'Administration — SST',
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  // Lire le cookie = lire la requête : obligatoire derrière un <Suspense> (cacheComponents)
  return (
    <Suspense fallback={<p className={`${container} py-10 text-muted`}>Vérification de la session…</p>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  const admin = await getAdmin();
  return (
    <div className={`${container} py-10`}>
      <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
        <p className="text-muted">
          Connecté : <strong className="text-ink">{admin.email}</strong>
        </p>
        <form action={logout}>
          <button type="submit" className="font-semibold text-steel underline hover:no-underline">
            Se déconnecter
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}