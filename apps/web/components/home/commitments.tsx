import { container } from '@/components/ui/styles';

// 3. Bandeau d'engagements : bande jaune pleine largeur, comme le marquage d'un engin de chantier.
// Pas d'icônes : le texte suffit.
const COMMITMENTS = [
  { title: 'Qualité contrôlée', text: "Chaque lot est vérifié avant l'expédition." },
  { title: 'Trading international', text: 'Achat et vente dans le monde entier.' },
  { title: 'Un interlocuteur dédié', text: 'Nous suivons votre projet de A à Z.' },
];

export function Commitments() {
  return (
    <section aria-label="Nos engagements" className="bg-signal text-steel-900">
      <ul className={`${container} grid divide-y divide-steel-900/20 md:grid-cols-3 md:divide-x md:divide-y-0`}>
        {COMMITMENTS.map((item) => (
          <li key={item.title} className="py-6 md:px-8 md:first:pl-0 md:last:pr-0">
            <p className="font-heading text-2xl leading-tight font-semibold">{item.title}</p>
            <p className="mt-1 text-[15px]">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
