import { container } from '@/components/ui/styles';

// 3. Bandeau des engagements (fond blanc)
// Icônes en SVG : aria-hidden, car elles sont décoratives (le texte suffit).
const COMMITMENTS = [
  {
    title: 'Qualité contrôlée',
    text: "Chaque lot est vérifié avant l'expédition.",
    icon: (
      <>
        <path d="M9 12l2 2 4-4" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
  },
  {
    title: 'Trading international',
    text: 'Achat et vente dans le monde entier.',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </>
    ),
  },
  {
    title: 'Un interlocuteur dédié',
    text: 'Nous suivons votre projet de A à Z.',
    icon: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" />
      </>
    ),
  },
];

export function Commitments() {
  return (
    <section aria-label="Nos engagements" className="border-b border-line bg-white">
      <ul className={`${container} grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6 py-8`}>
        {COMMITMENTS.map((item) => (
          <li key={item.title} className="flex items-start gap-3.5">
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              className="flex-none text-gold-dark">
              {item.icon}
            </svg>
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="text-[15px] text-muted">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
