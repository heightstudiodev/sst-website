import { Eyebrow } from '@/components/ui/eyebrow';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { card, container, sectionTitle } from '@/components/ui/styles';

// 7. Réalisations : en attente de vraies données (photos, clients, tonnages).
// Les emplacements [ENTRE CROCHETS] restent visibles tant que SST ne les a pas fournis.
const PLACEHOLDER_COUNT = 3;

export function Realisations() {
  return (
    <section id="realisations" className={`${container} scroll-mt-6 pt-[72px] pb-8`}>
      <Eyebrow className="mb-2">Réalisations</Eyebrow>
      <h2 className={`${sectionTitle} mb-8`}>Ils nous font confiance</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
        {Array.from({ length: PLACEHOLDER_COUNT }, (_, i) => (
          <article key={i} className={`${card} overflow-hidden`}>
            <ImagePlaceholder label="[PHOTO chantier ou cargaison]" heightClass="h-[170px]" />
            <div className="p-5">
              <p className="font-semibold">[CLIENT ou PROJET]</p>
              <p className="mt-1 text-[15px] text-muted">[Pays · produit · tonnage livré]</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
