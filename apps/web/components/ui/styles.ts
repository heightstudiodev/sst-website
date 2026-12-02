// Classes Tailwind des composants de la charte, écrites une seule fois.
// Ce sont de simples chaînes : on les applique aussi bien à un <Link>
// qu'à un <a> ou un <button>.

// Bouton principal : fond doré, texte marine, gras
const primaryBase =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gold font-semibold text-navy hover:bg-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';
export const primaryButton = `${primaryBase} px-[26px] py-[15px]`; // padding 15×26 de la charte
export const primaryButtonSm = `${primaryBase} px-5 py-3`;        // version compacte (en-tête)

// Bouton secondaire sur fond marine : contour, texte blanc.
// py-[14px] + bordure 1px = même hauteur que le bouton principal.
export const secondaryButtonOnNavy =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-navy-400 px-[26px] py-[14px] font-semibold text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light';

// Bouton secondaire sur fond clair : contour et texte marine
export const secondaryButtonOnLight =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-navy px-5 py-3 font-semibold text-navy hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy';

// Carte : fond blanc, bordure, coins arrondis
export const card = 'rounded-xl border border-line bg-white';

// Grand titre de section (H2)
export const sectionTitle =
  'font-heading text-[clamp(28px,3.4vw,40px)] leading-[1.15] font-bold';

// Conteneur centré commun à toutes les sections
export const container = 'mx-auto w-full max-w-[1200px] px-6';
