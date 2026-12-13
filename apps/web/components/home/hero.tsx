import Image from 'next/image';
import Link from 'next/link';
import heroPort from '@/public/images/hero-port.jpg';
import { container, primaryButton, secondaryButtonOnSteel } from '@/components/ui/styles';

// 2. Accroche : la photo du port en plein écran, texte à gauche sur un dégradé graphite.
export function Hero() {
  return (
    <section id="accueil" className="relative isolate overflow-hidden bg-steel-900 text-white">
      {/* fill : l'image remplit la section, object-cover la recadre */}
      <Image
        src={heroPort}
        alt="Grappin chargeant de la ferraille près d'un cargo à quai, au coucher du soleil"
        fill
        sizes="100vw"
        loading="eager" // visible dès l'arrivée : pas de chargement différé
        className="-z-20 object-cover object-[70%_center]"
      />
      {/* Dégradé : lisibilité du texte à gauche, photo visible à droite */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-steel-900 from-25% via-steel-900/75 to-steel-900/10" />

      <div className={`${container} py-24 md:py-36`}>
        <div className="flex max-w-[680px] flex-col gap-7 border-l-4 border-signal pl-6 md:pl-8">
          <h1 className="font-heading text-[clamp(46px,7.5vw,88px)] leading-[0.98] font-semibold">
            Ferraille recyclée et acier, du Maroc vers le monde entier.
          </h1>
          <p className="max-w-[520px] text-lg text-on-steel">
            SST achète, contrôle et revend de la ferraille recyclée en bon état, des tôles et des
            bobines. Nous négocions pour le compte d&apos;usines et suivons chaque projet, de la
            demande au chargement.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/devis" className={primaryButton}>Demander un devis</Link>
            <Link href="/catalogue" className={secondaryButtonOnSteel}>Voir le catalogue</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
