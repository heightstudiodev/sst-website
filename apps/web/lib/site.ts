// Informations du site, regroupées ici pour être complétées en un seul endroit.
// Charte : ne rien inventer. Tant qu'une valeur vaut null, le site affiche
// l'emplacement [ENTRE CROCHETS] et ne crée pas de lien.

export const SITE_CONTACT = {
  // true = coordonnées FICTIVES : aucun lien tel: ni wa.me n'est créé, un
  // bandeau « Coordonnées de démonstration » s'affiche, et les pages légales
  // gardent leurs [EMPLACEMENTS]. Passer à false avec les vraies valeurs.
  isDemo: true,
  address: 'Zone industrielle, Casablanca, Maroc (adresse de démonstration)' as string | null,
  // Ce que Google Maps cherche (l'adresse, sans la mention « démonstration »)
  mapsQuery: 'Zone industrielle, Casablanca, Maroc' as string | null,
  phoneDisplay: '+212 5 XX XX XX XX' as string | null, // tel qu'affiché
  phoneE164: null as string | null,      // pour le lien tel:, ex. +212522000000
  email: 'contact@example.com' as string | null, // example.com : domaine réservé aux exemples
  whatsappNumber: null as string | null, // pour wa.me, chiffres seuls, ex. 212600000000
  snapcoolUrl: 'https://snapcool.173-212-225-89.sslip.io/' as string | null,
};

// Liens calculés à un seul endroit : impossible de créer par erreur un lien
// tel: ou wa.me vers un numéro de démonstration.
export function phoneHref(): string | null {
  if (SITE_CONTACT.isDemo || !SITE_CONTACT.phoneE164) return null;
  return `tel:${SITE_CONTACT.phoneE164}`;
}

export function whatsappHref(): string | null {
  if (SITE_CONTACT.isDemo || !SITE_CONTACT.whatsappNumber) return null;
  return `https://wa.me/${SITE_CONTACT.whatsappNumber}`;
}

export function mailtoHref(): string | null {
  return SITE_CONTACT.email ? `mailto:${SITE_CONTACT.email}` : null;
}

// Simple lien (pas d'iframe) : aucun cookie Google tant qu'on ne clique pas
export function mapsHref(): string | null {
  if (!SITE_CONTACT.mapsQuery) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE_CONTACT.mapsQuery)}`;
}

// Coordonnées pour les pages légales : jamais de valeurs fictives dans un
// document légal. En démo, tout vaut null → les pages affichent [ADRESSE]…
export const LEGAL_CONTACT = SITE_CONTACT.isDemo
  ? { address: null, phone: null, email: null }
  : { address: SITE_CONTACT.address, phone: SITE_CONTACT.phoneDisplay, email: SITE_CONTACT.email };

// Informations légales (pages /mentions-legales et /confidentialite).
// Même règle : null = inconnu, la page affiche l'emplacement à la place.
export const LEGAL_INFO = {
  companyName: 'Steel Service Trading', // raison sociale (nom affiché sur le site)
  legalForm: null as string | null,     // [FORME JURIDIQUE] ex. SARL
  capital: null as string | null,       // [CAPITAL SOCIAL]
  rcNumber: null as string | null,      // [N° RC] + ville du tribunal
  ice: null as string | null,           // [ICE] identifiant commun de l'entreprise (Maroc)
  publicationDirector: null as string | null, // [DIRECTEUR DE PUBLICATION]
  cndpNumber: null as string | null,    // [N° DE DÉCLARATION CNDP]
  host: {
    name: null as string | null,        // [HÉBERGEUR]
    address: null as string | null,     // [ADRESSE DE L'HÉBERGEUR]
    phone: null as string | null,       // [TÉLÉPHONE DE L'HÉBERGEUR]
  },
};

// Affiche la valeur si elle est connue, sinon l'emplacement [ENTRE CROCHETS]
export function orPlaceholder(value: string | null, placeholder: string): string {
  return value ?? placeholder;
}

// Menu principal, partagé par le menu ordinateur et le menu burger.
// Liens absolus (/…) : ils marchent depuis n'importe quelle page du site.
export const NAV_LINKS = [
  { href: '/#activites', label: 'Activités' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/#realisations', label: 'Sur le terrain' },
  { href: '/contact', label: 'Contact' },
] as const;
