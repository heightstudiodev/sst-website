import { Eyebrow } from '@/components/ui/eyebrow';
import { container, sectionTitle } from '@/components/ui/styles';

// 6. Comment ça marche : 3 étapes numérotées.
// [DÉLAI] : à fournir par SST, on ne l'invente pas.
const STEPS = [
  {
    title: 'Vous décrivez votre besoin',
    text: 'Produit, quantité, destination : en ligne ou sur WhatsApp.',
  },
  {
    title: 'Nous vous envoyons un devis',
    text: 'Sous [DÉLAI], avec prix, qualité et conditions de livraison.',
  },
  {
    title: 'Contrôle et expédition',
    text: "Lot vérifié, documents prêts, chargement suivi jusqu'au bout.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="comment-ca-marche" className={`${container} pt-[72px] pb-8`}>
      <Eyebrow className="mb-2">Comment ça marche</Eyebrow>
      <h2 id="comment-ca-marche" className={`${sectionTitle} mb-8`}>
        De votre demande au chargement
      </h2>
      {/* <ol> : une liste ordonnée, les lecteurs d'écran annoncent « 1 sur 3 » */}
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border-t-[3px] border-gold-dark pt-5">
            <p aria-hidden="true" className="font-heading text-[32px] font-bold text-gold-dark">
              {String(index + 1).padStart(2, '0')}
            </p>
            <p className="mt-1.5 mb-1 text-lg font-semibold">{step.title}</p>
            <p className="text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
