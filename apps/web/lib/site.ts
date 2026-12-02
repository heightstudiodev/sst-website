// Informations du site, regroupées ici pour être complétées en un seul endroit.
// Charte : ne rien inventer. Tant qu'une valeur vaut null, le site affiche
// l'emplacement [ENTRE CROCHETS] et ne crée pas de lien.

export const SITE_CONTACT = {
  address: null as string | null,       // [ADRESSE]
  phone: null as string | null,         // [TÉLÉPHONE]
  email: null as string | null,         // [EMAIL]
  // Lien complet, ex. https://wa.me/212600000000 (numéro sans + ni espaces)
  whatsappUrl: null as string | null,   // [NUMÉRO WHATSAPP]
  snapcoolUrl: 'https://snapcool.173-212-225-89.sslip.io/' as string | null,
};

// Menu principal, partagé par le menu ordinateur et le menu burger.
// Liens absolus (/#…) : ils marchent depuis n'importe quelle page du site.
export const NAV_LINKS = [
  { href: '/#activites', label: 'Activités' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/#realisations', label: 'Réalisations' },
  { href: '#contact', label: 'Contact' }, // le pied de page est sur toutes les pages
] as const;
