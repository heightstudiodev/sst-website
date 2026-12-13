import Image from 'next/image';
import { card, container, sectionTitle } from '@/components/ui/styles';
import chargement from '@/public/images/terrain-chargement.jpg';
import camion from '@/public/images/terrain-camion.jpg';
import quai from '@/public/images/terrain-quai.jpg';

// 7. Sur le terrain : trois images d'illustration, avec une légende qui décrit
// l'activité (aucun nom de client ni chiffre inventé).
// À remplacer par de vraies photos de chantiers SST quand elles existeront.
const SCENES = [
  { image: chargement, title: 'Chargement de bobines', text: 'Levage et mise à bord au quai du port.', alt: "Une bobine d'acier soulevée par une grue portuaire au-dessus du quai, devant un cargo" },
  { image: camion, title: 'Transport de tôles', text: 'Chargement sanglé au départ du site de stockage.', alt: "Camion à plateau chargé de tôles d'acier sanglées dans une cour industrielle" },
  { image: quai, title: 'Quai à conteneurs', text: 'Manutention et expédition par voie maritime.', alt: "Portique de quai et conteneurs empilés dans un port, avec un cargo à couple" },
];

export function Realisations() {
  return (
    <section id="realisations" aria-labelledby="terrain-titre" className={`${container} scroll-mt-6 pt-24 pb-8`}>
      <h2 id="terrain-titre" className={`${sectionTitle} mb-10`}>Sur le terrain</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
        {SCENES.map((scene) => (
          <figure key={scene.title} className={`${card} overflow-hidden`}>
            <div className="relative h-[190px]">
              <Image src={scene.image} alt={scene.alt} fill sizes="(min-width: 1200px) 380px, (min-width: 640px) 45vw, 100vw" className="object-cover" />
            </div>
            <figcaption className="p-5">
              <p className="font-heading text-xl font-semibold">{scene.title}</p>
              <p className="mt-1 text-[15px] text-muted">{scene.text}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
