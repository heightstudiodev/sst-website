import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoNotice } from '@/components/ui/demo-notice';
import { WhatsappButton } from '@/components/ui/whatsapp-button';
import { card, primaryButton } from '@/components/ui/styles';
import { SITE_CONTACT, mailtoHref, mapsHref, orPlaceholder, phoneHref } from '@/lib/site';

// Page statique : les coordonnées viennent de lib/site.ts, Next la génère au build.
export const metadata: Metadata = {
  alternates: { canonical: '/contact' }, // adresse officielle de la page (évite les doublons)
  title: 'Contact — SST',
  description:
    'Adresse, téléphone, email et WhatsApp de Steel Service Trading (SST), négociant en acier au Maroc.',
};

// Icônes décoratives (aria-hidden) : le titre de chaque carte suffit
const ICONS = {
  address: (
    <>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
};

function ContactCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className={`${card} flex flex-col gap-3 border-t-4 border-t-signal p-6`}>
      <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        className="text-signal-dark">
        {icon}
      </svg>
      <h2 className="font-heading text-xl font-bold text-steel">{title}</h2>
      <div className="text-ink">{children}</div>
    </article>
  );
}

export default function ContactPage() {
  const tel = phoneHref();    // null en démo : le numéro est affiché sans lien
  const mailto = mailtoHref();
  const maps = mapsHref();
  const linkClass = 'font-semibold text-signal-dark underline underline-offset-4 hover:no-underline';

  return (
    <main className="mx-auto w-full max-w-[1200px] px-6 pt-14 pb-20">
      <h1 className="font-heading text-[clamp(32px,4vw,44px)] leading-[1.1] font-bold text-steel">
        Contactez SST
      </h1>
      <p className="mt-3 max-w-[640px] text-lg text-muted">
        Une question sur un produit, un délai ou une livraison ? Écrivez-nous, appelez-nous ou
        envoyez directement une demande de devis.
      </p>

      <div className="mt-8">
        <DemoNotice />
      </div>

      <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
        <ContactCard title="Adresse" icon={ICONS.address}>
          <address className="not-italic">{orPlaceholder(SITE_CONTACT.address, '[ADRESSE]')}</address>
          {maps && (
            // Simple lien vers Google Maps (pas d'iframe intégrée : pas de cookies tiers)
            <a href={maps} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-block ${linkClass}`}>
              Voir sur la carte ↗<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
            </a>
          )}
        </ContactCard>

        <ContactCard title="Téléphone" icon={ICONS.phone}>
          {tel ? (
            <a href={tel} className={linkClass}>{SITE_CONTACT.phoneDisplay}</a>
          ) : (
            <p>{orPlaceholder(SITE_CONTACT.phoneDisplay, '[TÉLÉPHONE]')}</p>
          )}
        </ContactCard>

        <ContactCard title="Email" icon={ICONS.email}>
          {mailto ? (
            <a href={mailto} className={linkClass}>{SITE_CONTACT.email}</a>
          ) : (
            <p>[EMAIL]</p>
          )}
        </ContactCard>
      </div>

      <section aria-labelledby="actions-contact" className="mt-12 rounded-sm bg-steel px-8 py-10 text-white">
        <h2 id="actions-contact" className="font-heading text-[clamp(24px,3vw,32px)] font-bold">
          Un projet ? Parlons-en.
        </h2>
        <p className="mt-2 text-on-steel">
          Décrivez votre besoin, nous revenons vers vous avec une offre claire.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/devis" className={primaryButton}>Demander un devis</Link>
          <WhatsappButton onNavy />
        </div>
      </section>
    </main>
  );
}
