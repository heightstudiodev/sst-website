// Bandeau affiché en haut de toutes les pages du site de démonstration
// (app/layout.tsx, seulement si IS_DEMO).
// Server Component sans état ni donnée de requête : du simple HTML prérendu,
// aucun JavaScript envoyé, aucun style en ligne (rien à changer dans la CSP).
// <aside> + aria-label : un lecteur d'écran peut y aller comme à une zone de la page.
export function DemoBanner() {
  return (
    <aside
      aria-label="Site de démonstration"
      className="bg-signal px-6 py-1.5 text-center text-sm font-medium text-steel-900"
    >
      <p>Site de démonstration : données fictives, rien n&apos;est envoyé à SST</p>
    </aside>
  );
}
