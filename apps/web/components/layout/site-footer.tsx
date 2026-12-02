import Link from 'next/link';
import { SITE_CONTACT } from '@/lib/site';
import { container } from '@/components/ui/styles';

// Pied de page commun à tout le site (placé dans app/layout.tsx).
// id="contact" : cible du lien « Contact » du menu.
export function SiteFooter() {
  return (
    <footer id="contact" className="bg-navy-900 text-on-navy">
      <div className={`${container} grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-8 py-12`}>
        <div>
          <p className="mb-2 font-heading text-lg font-bold text-white">Steel Service Trading</p>
          <p className="text-[15px]">Trading de ferraille, tôles et bobines depuis le Maroc.</p>
        </div>

        <div>
          <p className="mb-2 font-semibold text-white">Contact</p>
          {/* Coordonnées à fournir : on n'invente rien (lib/site.ts) */}
          <address className="text-[15px] not-italic">
            {SITE_CONTACT.address ?? '[ADRESSE]'}
            <br />
            {SITE_CONTACT.phone ?? '[TÉLÉPHONE]'}
            <br />
            {SITE_CONTACT.email ?? '[EMAIL]'}
          </address>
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
