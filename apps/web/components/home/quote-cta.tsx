import Link from 'next/link';
import { SITE_CONTACT } from '@/lib/site';
import { primaryButton, secondaryButtonOnNavy, sectionTitle } from '@/components/ui/styles';

// 9. Appel au devis sur fond marine : devis + WhatsApp
export function QuoteCta() {
  const whatsappUrl = SITE_CONTACT.whatsappUrl;

  const whatsappContent = (
    <>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5A8.4 8.4 0 1 1 21 11.5z" />
      </svg>
      Écrire sur WhatsApp
    </>
  );

  return (
    <section aria-labelledby="parlons-en" className="px-6 pt-[72px] pb-[88px]">
      <div className="mx-auto max-w-[1152px] overflow-hidden rounded-2xl bg-navy text-white">
        <div className="flex flex-wrap items-center justify-between gap-8 px-10 py-12">
          <div className="min-w-0 flex-[1_1_460px]">
            <h2 id="parlons-en" className={`${sectionTitle} mb-2.5`}>Un projet ? Parlons-en.</h2>
            <p className="text-lg text-on-navy">
              Décrivez votre besoin, nous revenons vers vous avec une offre claire.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/devis" className={primaryButton}>Demander un devis</Link>
            {/* Pas de numéro inventé : le bouton n'est un lien qu'une fois le numéro fourni */}
            {whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={secondaryButtonOnNavy}>
                {whatsappContent}
              </a>
            ) : (
              <p className="text-sm text-on-navy">WhatsApp : [NUMÉRO WHATSAPP]</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
