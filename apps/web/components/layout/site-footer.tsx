import Link from 'next/link';
import { SITE_CONTACT, orPlaceholder } from '@/lib/site';
import { DemoNotice } from '@/components/ui/demo-notice';
import { container } from '@/components/ui/styles';

// Pied de page commun à tout le site (placé dans app/layout.tsx).
// Coordonnées résumées ; le détail (carte, WhatsApp…) est sur /contact.
export function SiteFooter() {
  return (
    <footer className="border-t-4 border-signal bg-steel-900 text-on-steel">
      <div className={`${container} grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-8 py-12`}>
        <div>
          <p className="mb-2 font-heading text-lg font-bold text-white">Steel Service Trading</p>
          <p className="text-[15px]">Trading de ferraille, tôles et bobines depuis le Maroc.</p>
        </div>

        <div>
          <p className="mb-2 font-semibold text-white">Contact</p>
          {/* Coordonnées de lib/site.ts ; en démo, aucun lien tel: (voir /contact) */}
          <address className="text-[15px] not-italic">
            {orPlaceholder(SITE_CONTACT.address, '[ADRESSE]')}
            <br />
            {orPlaceholder(SITE_CONTACT.phoneDisplay, '[TÉLÉPHONE]')}
            <br />
            {orPlaceholder(SITE_CONTACT.email, '[EMAIL]')}
          </address>
          <DemoNotice compact />
          <p className="mt-3 text-[15px]">
            <Link href="/contact" className="underline hover:text-white">Toutes nos coordonnées</Link>
          </p>
        </div>

        <div>
          <p className="mb-2 font-semibold text-white">Informations</p>
          <ul className="flex flex-col gap-1 text-[15px]">
            <li><Link href="/mentions-legales" className="underline hover:text-white">Mentions légales</Link></li>
            <li><Link href="/confidentialite" className="underline hover:text-white">Politique de confidentialité</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
