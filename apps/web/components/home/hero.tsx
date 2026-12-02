import Image from 'next/image';
import Link from 'next/link';
import heroPort from '@/public/images/hero-port.png';
import { Eyebrow } from '@/components/ui/eyebrow';
import { container, primaryButton, secondaryButtonOnNavy } from '@/components/ui/styles';

// 2. Accroche sur fond marine, photo du port à droite (cadre doré)
export function Hero() {
  return (
    <section id="accueil" className="bg-navy text-white">
      <div className={`${container} flex flex-wrap items-center gap-12 pt-[72px] pb-20`}>
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-6">
          <Eyebrow onNavy>Trading de métaux depuis le Maroc</Eyebrow>
          <h1 className="font-heading text-[clamp(36px,5vw,58px)] leading-[1.08] font-bold">
            Ferraille recyclée et acier, du Maroc vers le monde entier.
          </h1>
          <p className="max-w-[560px] text-lg text-on-navy">
            SST achète, contrôle et revend de la ferraille recyclée en bon état, des tôles et des
            bobines. Nous négocions pour le compte d&apos;usines et suivons chaque projet, de la
            demande au chargement.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/devis" className={primaryButton}>Demander un devis</Link>
            <Link href="/catalogue" className={secondaryButtonOnNavy}>Voir le catalogue</Link>
          </div>
        </div>

        {/* relative + fill : l'image remplit ce cadre, object-cover la recadre */}
        <div className="relative h-[380px] min-w-0 flex-[1_1_400px] overflow-hidden rounded-xl border-2 border-gold-light bg-navy-700">
          <Image
            src={heroPort}
            alt="Grappin chargeant de la ferraille près d'un cargo à quai, au coucher du soleil"
            fill
            // sizes : largeur affichée selon l'écran, pour que Next envoie la bonne taille
            sizes="(min-width: 1200px) 560px, 100vw"
            loading="eager" // visible dès l'arrivée : pas de chargement différé
            className="object-cover object-[40%_center]"
          />
        </div>
      </div>
    </section>
  );
}
