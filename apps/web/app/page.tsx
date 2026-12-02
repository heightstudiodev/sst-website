import { Hero } from '@/components/home/hero';
import { Commitments } from '@/components/home/commitments';
import { Activities } from '@/components/home/activities';
import { CataloguePreview } from '@/components/home/catalogue-preview';
import { HowItWorks } from '@/components/home/how-it-works';
import { Realisations } from '@/components/home/realisations';
import { GroupBanner } from '@/components/home/group-banner';
import { QuoteCta } from '@/components/home/quote-cta';

// Page d'accueil : les sections de la charte (docs/design/charte-graphique.md),
// dans l'ordre. L'en-tête (1) et le pied de page (10) sont dans app/layout.tsx.
export default function Home() {
  return (
    <main>
      <Hero />
      <Commitments />
      <Activities />
      <CataloguePreview />
      <HowItWorks />
      <Realisations />
      <GroupBanner />
      <QuoteCta />
    </main>
  );
}
