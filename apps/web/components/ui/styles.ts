// Classes Tailwind des composants de la charte, écrites une seule fois.
// Ce sont de simples chaînes : on les applique aussi bien à un <Link>
// qu'à un <a> ou un <button>.

// Bouton principal : jaune de signalisation, texte graphite, coins presque droits
const primaryBase =
  'inline-flex items-center justify-center gap-2 rounded-sm bg-signal font-semibold text-steel-900 hover:bg-signal-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal';
export const primaryButton = `${primaryBase} px-7 py-[15px]`;
export const primaryButtonSm = `${primaryBase} px-5 py-3`; // version compacte (en-tête)

// Bouton secondaire sur fond graphite : contour clair, texte blanc.
// py-[14px] + bordure 1px = même hauteur que le bouton principal.
export const secondaryButtonOnSteel =
  'inline-flex items-center justify-center gap-2 rounded-sm border border-steel-400 px-7 py-[14px] font-semibold text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-light';

// Bouton secondaire sur fond clair : contour et texte graphite
export const secondaryButtonOnLight =
  'inline-flex items-center justify-center gap-2 rounded-sm border border-steel px-5 py-3 font-semibold text-steel hover:bg-steel hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel';

// Carte : fond blanc, bordure fine, coins presque droits
export const card = 'rounded-sm border border-line bg-white';

// Grand titre de section (H2) : condensé, serré
export const sectionTitle =
  'font-heading text-[clamp(32px,4vw,48px)] leading-[1.05] font-semibold';

// Conteneur centré commun à toutes les sections
export const container = 'mx-auto w-full max-w-[1200px] px-6';
