import { container, sectionTitle } from '@/components/ui/styles';

// 4. Nos activités : titre à gauche, liste à droite séparée par des filets (pas de cartes).
const ACTIVITIES = [
  {
    title: 'Ferraille recyclée',
    text: 'Achat et revente de ferraille recyclée en bon état, triée et contrôlée, au départ du Maroc.',
  },
  {
    title: 'Tôles et bobines',
    text: "Trading de tôles et de bobines d'acier pour l'industrie et la construction, partout dans le monde.",
  },
  {
    title: 'Négociation pour usines',
    text: "Nous achetons et négocions pour le compte d'usines, et participons activement à leurs projets.",
  },
];

export function Activities() {
  return (
    // scroll-mt : laisse un peu d'air au-dessus quand on arrive via /#activites
    <section id="activites" aria-labelledby="activites-titre" className={`${container} grid scroll-mt-6 gap-10 pt-24 pb-8 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
      <h2 id="activites-titre" className={`${sectionTitle} max-w-[460px]`}>
        Trois métiers, un seul objectif : le bon métal, au bon prix, au bon moment.
      </h2>
      <ul className="border-t border-steel">
        {ACTIVITIES.map((activity) => (
          <li key={activity.title} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[200px_1fr] sm:gap-8">
            <h3 className="font-heading text-2xl leading-tight font-semibold">{activity.title}</h3>
            <p className="text-muted">{activity.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
