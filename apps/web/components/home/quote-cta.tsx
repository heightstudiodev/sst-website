import Link from 'next/link';
import { WhatsappButton } from '@/components/ui/whatsapp-button';
import { primaryButton, sectionTitle } from '@/components/ui/styles';

// 9. Appel au devis sur fond marine : devis + WhatsApp
export function QuoteCta() {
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
            {/* Vrai lien wa.me seulement hors démo et avec un numéro (lib/site.ts) */}
            <WhatsappButton onNavy />
          </div>
        </div>
      </div>
    </section>
  );
}
