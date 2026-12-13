import Link from 'next/link';
import { WhatsappButton } from '@/components/ui/whatsapp-button';
import { container, primaryButton, sectionTitle } from '@/components/ui/styles';

// 9. Appel au devis : bande graphite pleine largeur, filet jaune en haut
export function QuoteCta() {
  return (
    <section aria-labelledby="parlons-en" className="mt-24 border-t-4 border-signal bg-steel text-white">
      <div className={`${container} flex flex-wrap items-center justify-between gap-8 py-14`}>
        <div className="min-w-0 flex-[1_1_460px]">
          <h2 id="parlons-en" className={`${sectionTitle} mb-2.5`}>Un projet ? Parlons-en.</h2>
          <p className="text-lg text-on-steel">
            Décrivez votre besoin, nous revenons vers vous avec une offre claire.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/devis" className={primaryButton}>Demander un devis</Link>
          {/* Vrai lien wa.me seulement hors démo et avec un numéro (lib/site.ts) */}
          <WhatsappButton onNavy />
        </div>
      </div>
    </section>
  );
}
