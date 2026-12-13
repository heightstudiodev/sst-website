import Image from 'next/image';
import Link from 'next/link';
import logo from '@/public/images/logo-sst.png';
import { NAV_LINKS } from '@/lib/site';
import { container, primaryButtonSm } from '@/components/ui/styles';
import { MobileNav } from './mobile-nav';

// En-tête commun à tout le site (placé dans app/layout.tsx).
// Server Component : seul le menu burger (MobileNav) a besoin de JavaScript.
export function SiteHeader() {
  return (
    <header className="relative border-b border-line bg-white">
      <div className={`${container} flex items-center justify-between gap-4 py-2.5`}>
        <Link href="/" aria-label="SST – Steel Service Trading, accueil" className="flex items-center">
          {/* Import statique : Next connaît la taille réelle du fichier.
              width/height = taille affichée (64 px de haut, ratio 3:2 du logo) :
              Next génère une image à cette taille, pas l'original de 1536 px. */}
          <Image
            src={logo}
            alt="Logo Steel Service Trading"
            width={96}
            height={64}
            loading="eager" // visible dès l'arrivée : pas de chargement différé
            className="h-16 w-auto"
          />
        </Link>

        {/* Menu complet à partir de md (768 px) */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="font-medium text-ink hover:text-signal-dark">
              {link.label}
            </Link>
          ))}
          <Link href="/devis" className={primaryButtonSm}>
            Demander un devis
          </Link>
        </nav>

        {/* Menu burger en dessous de md */}
        <MobileNav />
      </div>
    </header>
  );
}
