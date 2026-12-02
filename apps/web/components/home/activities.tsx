import { Eyebrow } from '@/components/ui/eyebrow';
import { card, container, sectionTitle } from '@/components/ui/styles';

// 4. Nos activités : 3 cartes avec bordure haute dorée de 4 px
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
    <section id="activites" className={`${container} scroll-mt-6 pt-[88px] pb-8`}>
      <Eyebrow className="mb-2">Nos activités</Eyebrow>
      <h2 className={`${sectionTitle} mb-10 max-w-[720px]`}>
        Trois métiers, un seul objectif : le bon métal, au bon prix, au bon moment.
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
        {ACTIVITIES.map((activity) => (
          <article key={activity.title} className={`${card} flex flex-col gap-3 border-t-4 border-t-gold p-7`}>
            <h3 className="font-heading text-[22px] font-bold">{activity.title}</h3>
            <p className="text-muted">{activity.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
