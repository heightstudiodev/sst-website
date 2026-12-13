import { SITE_CONTACT } from '@/lib/site';

// Bandeau « Coordonnées de démonstration », affiché tant que
// SITE_CONTACT.isDemo vaut true (lib/site.ts). Ne rend rien sinon.
// compact : petite mention (pied de page) au lieu de l'encart complet.
export function DemoNotice({ compact = false }: { compact?: boolean }) {
  if (!SITE_CONTACT.isDemo) return null;

  if (compact) {
    return (
      <p className="mt-2 inline-block rounded bg-signal px-2 py-0.5 text-xs font-semibold text-steel">
        Coordonnées de démonstration
      </p>
    );
  }

  return (
    <div role="note" className="rounded-sm border-l-4 border-signal bg-plate p-5">
      <p className="font-semibold text-steel">Coordonnées de démonstration</p>
      <p className="mt-1 text-sm text-muted">
        Les coordonnées ci-dessous sont fictives, en attendant les vraies informations de SST.
        Le téléphone et WhatsApp ne sont donc pas cliquables.
      </p>
    </div>
  );
}
