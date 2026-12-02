import { SITE_CONTACT } from '@/lib/site';
import { container, secondaryButtonOnLight } from '@/components/ui/styles';

// 8. Encart « Une marque du groupe SST : SnapCool »
export function GroupBanner() {
  const url = SITE_CONTACT.snapcoolUrl;

  return (
    <section aria-labelledby="groupe-sst" className={`${container} pt-[72px] pb-8`}>
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-cream p-8">
        <div className="min-w-0 flex-[1_1_420px]">
          <p className="mb-1.5 text-sm font-semibold text-gold-dark">Une marque du groupe SST</p>
          <h2 id="groupe-sst" className="mb-2 font-heading text-[28px] font-bold">SnapCool</h2>
          <p className="text-muted">
            Chambres froides, bâtiments et structures métalliques modulaires au Maroc.
          </p>
        </div>
        {/* Pas de lien inventé : tant que l'adresse n'est pas fournie, on affiche l'emplacement */}
        {url ? (
          // Site externe : nouvel onglet, noopener pour la sécurité
          <a href={url} target="_blank" rel="noopener noreferrer" className={secondaryButtonOnLight}>
            Découvrir SnapCool →
          </a>
        ) : (
          <p className="text-sm text-muted">[LIEN SNAPCOOL]</p>
        )}
      </div>
    </section>
  );
}
