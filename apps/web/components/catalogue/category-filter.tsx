import Link from 'next/link';
import type { Category } from '@/lib/categories';

// Boutons de filtre : « Toutes » + une catégorie par bouton.
// Ce sont de vrais liens (/catalogue/tole) : le filtre se partage par lien,
// marche sans JavaScript et se copie depuis la barre d'adresse.
export function CategoryFilter({
  categories,
  activeSlug,
}: {
  categories: Category[];
  activeSlug?: string; // undefined = « Toutes »
}) {
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold ${
      active ? 'border-steel bg-steel text-white' : 'border-line bg-white text-steel hover:border-steel'
    }`;

  return (
    <nav aria-label="Filtrer par catégorie" className="mt-6 flex flex-wrap gap-2">
      {/* aria-current : un lecteur d'écran annonce quel filtre est actif */}
      <Link href="/catalogue" className={chip(!activeSlug)} aria-current={!activeSlug ? 'page' : undefined}>
        Toutes
      </Link>
      {categories.map((category) => {
        const active = category.slug === activeSlug;
        return (
          <Link
            key={category.id}
            href={`/catalogue/${category.slug}`}
            className={chip(active)}
            aria-current={active ? 'page' : undefined}
          >
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
